import { storage } from "./storage";
import { generateAiSignal } from "./ai-engine";
import { fetchLivePrices } from "./marketdata";
import { placeOandaOrder, closeOandaTrade } from "./brokers/oanda";

let running = false;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function pipSize(symbol: string) {
  if (symbol.startsWith("XAU") || symbol.startsWith("XAG")) return 0.01;
  return symbol.includes("JPY") ? 0.01 : 0.0001;
}

function pipDollarValue(symbol: string, lots: number) {
  if (symbol.startsWith("XAU") || symbol.startsWith("XAG")) return 1 * lots;
  const base = symbol.includes("JPY") ? 7 : 10;
  return base * lots;
}

function calcProfit(type: string, entryPrice: number, exitPrice: number, symbol: string, lots: number) {
  const pip = pipSize(symbol);
  const pips = type === "BUY"
    ? (exitPrice - entryPrice) / pip
    : (entryPrice - exitPrice) / pip;
  return parseFloat((pips * pipDollarValue(symbol, lots)).toFixed(2));
}

// ─── Smart Trailing Stop ──────────────────────────────────────────────────────
// Once price moves TRAIL_TRIGGER_PCT of the TP distance in our favour,
// ratchet the SL to lock in at least TRAIL_LOCK_PCT of that distance.

const TRAIL_TRIGGER_PCT = 0.40;
const TRAIL_LOCK_PCT    = 0.15;

async function applyTrailingStop(
  position: { id: string; type: string; symbol: string; entryPrice: number; stopLoss: number | null; takeProfit: number | null },
  currentPrice: number
) {
  const { type, entryPrice, stopLoss, takeProfit } = position;
  if (!takeProfit) return null;

  const tpDistance = Math.abs(takeProfit - entryPrice);
  if (tpDistance === 0) return null;

  const currentProfit = type === "BUY"
    ? currentPrice - entryPrice
    : entryPrice - currentPrice;

  if (currentProfit < tpDistance * TRAIL_TRIGGER_PCT) return null;

  const lockDistance = tpDistance * TRAIL_LOCK_PCT;
  const newSL = type === "BUY"
    ? entryPrice + lockDistance
    : entryPrice - lockDistance;

  const trailedSL = type === "BUY"
    ? currentPrice - lockDistance
    : currentPrice + lockDistance;

  const bestNewSL = type === "BUY"
    ? Math.max(newSL, trailedSL)
    : Math.min(newSL, trailedSL);

  const shouldUpdate = stopLoss == null
    || (type === "BUY"  && bestNewSL > stopLoss)
    || (type === "SELL" && bestNewSL < stopLoss);

  if (!shouldUpdate) return null;
  return parseFloat(bestNewSL.toFixed(5));
}

// ─── Check open positions: trail SL, then close on TP/SL hit ─────────────────

async function checkOpenPositions(prices: Record<string, { bid: number; ask: number }>) {
  const allUsers = await storage.getAllUsers();

  for (const user of allUsers) {
    const openPositions = await storage.getOpenPositions(user.id);
    if (openPositions.length === 0) continue;

    const settings = await storage.getUserSettings(user.id);

    for (const pos of openPositions) {
      const price = prices[pos.symbol];
      if (!price) continue;

      const currentPrice = pos.type === "BUY" ? price.bid : price.ask;
      const lots = pos.size || 0.1;

      // ── 1. Apply trailing stop ─────────────────────────────────────────────
      const newSL = await applyTrailingStop(
        { id: pos.id, type: pos.type, symbol: pos.symbol, entryPrice: pos.entryPrice, stopLoss: pos.stopLoss ?? null, takeProfit: pos.takeProfit ?? null },
        currentPrice
      );
      const floatingProfit = calcProfit(pos.type, pos.entryPrice, currentPrice, pos.symbol, lots);
      if (newSL !== null) {
        await storage.updatePosition(pos.id, { stopLoss: newSL, currentPrice, profit: floatingProfit });
        console.log(`[AutoTrade] Trailing SL → ${newSL} for ${pos.symbol} (${pos.type})`);
      } else {
        await storage.updatePosition(pos.id, { currentPrice, profit: floatingProfit });
      }

      const sl = newSL ?? pos.stopLoss;
      const tp = pos.takeProfit;

      // ── 2. Check TP/SL ────────────────────────────────────────────────────
      const tpHit = tp != null && (
        (pos.type === "BUY"  && currentPrice >= tp) ||
        (pos.type === "SELL" && currentPrice <= tp)
      );
      const slHit = sl != null && (
        (pos.type === "BUY"  && currentPrice <= sl) ||
        (pos.type === "SELL" && currentPrice >= sl)
      );

      if (tpHit || slHit) {
        const profit = calcProfit(pos.type, pos.entryPrice, currentPrice, pos.symbol, lots);

        // ── Close on real broker if applicable ────────────────────────────
        if (settings?.brokerType === "oanda" && settings.brokerApiKey && settings.brokerAccountId && (pos as any).brokerTradeId) {
          closeOandaTrade(settings.brokerApiKey, settings.brokerAccountId, (pos as any).brokerTradeId)
            .catch(e => console.warn(`[OANDA] Failed to close trade on broker: ${e.message}`));
        }

        await storage.closePosition(pos.id, currentPrice, profit);

        const reason = tpHit ? "Take Profit" : "Stop Loss";
        const emoji  = tpHit ? "✅" : (newSL !== null ? "🔒" : "🛑");

        await storage.createNotification({
          userId: user.id,
          type: "trade",
          title: `${emoji} Position Closed — ${reason}`,
          message: `${pos.symbol} ${pos.type} closed at ${currentPrice.toFixed(5)}. P&L: ${profit >= 0 ? "+" : ""}$${profit}`,
          read: false,
        });

        console.log(`[AutoTrade] ${reason} → closed ${pos.symbol} ${pos.type} @ ${currentPrice} | P&L: $${profit} | ${user.username}`);
      }
    }
  }
}

// ─── Main auto-trade pass: generate & execute signals ─────────────────────────

async function runAutoTradePass() {
  if (running) return;
  running = true;
  try {
    const prices = await fetchLivePrices().catch(() => ({})) as Record<string, { bid: number; ask: number }>;

    await checkOpenPositions(prices);

    const allUsers = await storage.getAllUsers();
    for (const user of allUsers) {
      try {
        const settings = await storage.getUserSettings(user.id);
        if (!settings?.autoTrade) continue;

        const strategy = await storage.getActiveStrategy(user.id);
        if (!strategy) continue;

        const openPositions = await storage.getOpenPositions(user.id);
        if (openPositions.length >= (strategy.maxPositions || 3)) continue;

        const pending = await storage.getPendingSignal(user.id);
        if (pending) {
          await storage.updateSignalStatus(pending.id, "executed");
          const entryPrice = pending.entryPrice || prices[pending.symbol]?.bid || 1;
          const accountSize = (strategy as any).accountSize || 10000;
          const riskPct = strategy.riskPercent || 2;
          const lots = Math.max(0.01, parseFloat(((accountSize * (riskPct / 100)) / 1000).toFixed(2)));
          const tradeType = pending.action.includes("BUY") ? "BUY" : "SELL";

          // ── Execute on real broker if OANDA ────────────────────────────────
          let brokerTradeId: string | null = null;
          if (settings?.brokerType === "oanda" && settings.brokerApiKey && settings.brokerAccountId) {
            brokerTradeId = await placeOandaOrder(
              settings.brokerApiKey,
              settings.brokerAccountId,
              pending.symbol,
              tradeType,
              lots,
              pending.stopLoss,
              pending.takeProfit
            ).catch(e => { console.warn(`[OANDA] Order failed: ${e.message}`); return null; });
          }

          await storage.createPosition({
            userId: user.id,
            symbol: pending.symbol,
            type: tradeType,
            size: lots,
            entryPrice,
            currentPrice: entryPrice,
            stopLoss: pending.stopLoss || null,
            takeProfit: pending.takeProfit || null,
            profit: 0,
            status: "open",
            aiSignal: true,
            brokerTradeId,
          } as any);

          const brokerNote = brokerTradeId
            ? ` Sent to OANDA (Trade #${brokerTradeId}).`
            : settings?.brokerType === "oanda" ? " (OANDA order failed — DB only)." : "";

          await storage.createNotification({
            userId: user.id,
            type: "trade",
            title: `⚡ Auto-Trade: ${pending.action} ${pending.symbol}`,
            message: `Entered at ${entryPrice}. SL: ${pending.stopLoss ?? "none"} | TP: ${pending.takeProfit ?? "none"}.${brokerNote} ${pending.reasoning.substring(0, 60)}…`,
            read: false,
          });
          console.log(`[AutoTrade] Opened ${pending.action} ${pending.symbol} @ ${entryPrice} for ${user.username}${brokerTradeId ? ` [OANDA #${brokerTradeId}]` : ""}`);
        } else {
          await generateAiSignal(user.id);
          console.log(`[AutoTrade] New signal generated for ${user.username}`);
        }
      } catch (e: any) {
        console.warn(`[AutoTrade] Error for user ${user.id}: ${e.message}`);
      }
    }
  } finally {
    running = false;
  }
}

export function startAutoTradeWorker() {
  console.log("[AutoTrade] Worker started — checking every 60s");
  setTimeout(runAutoTradePass, 5_000);
  setInterval(runAutoTradePass, 60_000);
}

// ─── Price Alert Watcher ───────────────────────────────────────────────────────

export async function checkPriceAlerts() {
  try {
    const alerts = await storage.getUntriggeredAlerts();
    if (alerts.length === 0) return;

    const prices = await fetchLivePrices().catch(() => ({})) as Record<string, { bid: number }>;

    for (const alert of alerts) {
      const currentPrice = prices[alert.symbol]?.bid;
      if (!currentPrice) continue;

      const triggered =
        (alert.direction === "above" && currentPrice >= alert.targetPrice) ||
        (alert.direction === "below" && currentPrice <= alert.targetPrice);

      if (triggered) {
        await storage.triggerAlert(alert.id);
        await storage.createNotification({
          userId: alert.userId,
          type: "alert",
          title: `🔔 Price Alert: ${alert.symbol}`,
          message: `${alert.symbol} hit ${currentPrice.toFixed(5)} — your alert of ${alert.targetPrice} (${alert.direction}) was reached. ${alert.label || ""}`,
          read: false,
        });
        console.log(`[Alert] ${alert.symbol} triggered @ ${currentPrice} for user ${alert.userId}`);
      }
    }
  } catch (e: any) {
    console.warn("[Alert] Check failed:", e.message);
  }
}

export function startAlertWatcher() {
  console.log("[AlertWatcher] Watching price alerts every 30s");
  setInterval(checkPriceAlerts, 30_000);
}
