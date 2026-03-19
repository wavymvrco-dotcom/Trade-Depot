import { storage } from "./storage";
import { generateAiSignal } from "./ai-engine";
import { fetchLivePrices } from "./marketdata";

let running = false;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function pipSize(symbol: string) {
  return symbol.includes("JPY") ? 0.01 : 0.0001;
}

function pipDollarValue(symbol: string, lots: number) {
  // Standard lot ($10/pip) × lot size. JPY pairs ≈ $7/pip/lot (simplified)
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
// ratchet the SL up to lock in TRAIL_LOCK_PCT of that same distance.
// Then keep trailing: SL never moves backward.

const TRAIL_TRIGGER_PCT = 0.40; // activate trailing once 40% of TP distance is in profit
const TRAIL_LOCK_PCT    = 0.15; // lock in at least 15% of TP distance as profit

async function applyTrailingStop(
  position: { id: string; type: string; symbol: string; entryPrice: number; stopLoss: number | null; takeProfit: number | null },
  currentPrice: number
) {
  const { type, entryPrice, stopLoss, takeProfit } = position;
  if (!takeProfit) return null; // no TP → can't trail

  const tpDistance = Math.abs(takeProfit - entryPrice);
  if (tpDistance === 0) return null;

  const currentProfit = type === "BUY"
    ? currentPrice - entryPrice
    : entryPrice - currentPrice;

  // Only activate if price has moved TRAIL_TRIGGER_PCT of TP distance in our favour
  if (currentProfit < tpDistance * TRAIL_TRIGGER_PCT) return null;

  // New SL = entry + TRAIL_LOCK_PCT of TP distance (in our direction)
  const lockDistance = tpDistance * TRAIL_LOCK_PCT;
  const newSL = type === "BUY"
    ? entryPrice + lockDistance
    : entryPrice - lockDistance;

  // Trail further: new SL also follows current price minus TRAIL_LOCK_PCT
  const trailedSL = type === "BUY"
    ? currentPrice - lockDistance
    : currentPrice + lockDistance;

  // Take the best (most protective) SL that doesn't worsen
  const bestNewSL = type === "BUY"
    ? Math.max(newSL, trailedSL)
    : Math.min(newSL, trailedSL);

  // Only update if new SL is better than current SL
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

    for (const pos of openPositions) {
      const price = prices[pos.symbol];
      if (!price) continue;

      const currentPrice = pos.type === "BUY" ? price.bid : price.ask;
      const lots = pos.size || 0.1;

      // ── 1. Apply trailing stop (update SL if needed) ──────────────────────
      const newSL = await applyTrailingStop(
        { id: pos.id, type: pos.type, symbol: pos.symbol, entryPrice: pos.entryPrice, stopLoss: pos.stopLoss ?? null, takeProfit: pos.takeProfit ?? null },
        currentPrice
      );
      if (newSL !== null) {
        await storage.updatePosition(pos.id, { stopLoss: newSL, currentPrice });
        console.log(`[AutoTrade] Trailing SL updated → ${newSL} for ${pos.symbol} (${pos.type})`);
      } else {
        // Still update current price even if SL didn't move
        await storage.updatePosition(pos.id, { currentPrice });
      }

      // Reload position to get potentially updated SL
      const sl = newSL ?? pos.stopLoss;
      const tp = pos.takeProfit;

      // ── 2. Check Take Profit ───────────────────────────────────────────────
      const tpHit = tp != null && (
        (pos.type === "BUY"  && currentPrice >= tp) ||
        (pos.type === "SELL" && currentPrice <= tp)
      );

      // ── 3. Check Stop Loss ────────────────────────────────────────────────
      const slHit = sl != null && (
        (pos.type === "BUY"  && currentPrice <= sl) ||
        (pos.type === "SELL" && currentPrice >= sl)
      );

      if (tpHit || slHit) {
        const profit = calcProfit(pos.type, pos.entryPrice, currentPrice, pos.symbol, lots);
        await storage.closePosition(pos.id, currentPrice, profit);

        const reason = tpHit ? "Take Profit" : "Stop Loss";
        const emoji  = tpHit ? "✅" : (slHit && sl !== pos.stopLoss ? "🔒" : "🛑");

        await storage.createNotification({
          userId: user.id,
          type: "trade",
          title: `${emoji} Position Closed — ${reason}`,
          message: `${pos.symbol} ${pos.type} closed at ${currentPrice.toFixed(5)}. P&L: ${profit >= 0 ? "+" : ""}$${profit}`,
          read: false,
        });

        console.log(`[AutoTrade] ${reason} hit — closed ${pos.symbol} ${pos.type} @ ${currentPrice} | P&L: $${profit} | User: ${user.username}`);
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

    // Always check open positions first (TP/SL + trailing stops)
    await checkOpenPositions(prices);

    // Then handle signal generation & execution for users with auto-trade ON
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
          // Auto-execute pending signal
          await storage.updateSignalStatus(pending.id, "executed");
          const entryPrice = pending.entryPrice || prices[pending.symbol]?.bid || 1;
          const accountSize = (strategy as any).accountSize || 10000;
          const riskPct = strategy.riskPercent || 2;
          const lots = Math.max(0.01, parseFloat(((accountSize * (riskPct / 100)) / 1000).toFixed(2)));

          await storage.createPosition({
            userId: user.id,
            symbol: pending.symbol,
            type: pending.action.includes("BUY") ? "BUY" : "SELL",
            size: lots,
            entryPrice,
            currentPrice: entryPrice,
            stopLoss: pending.stopLoss || null,
            takeProfit: pending.takeProfit || null,
            profit: 0,
            status: "open",
            aiSignal: true,
          });
          await storage.createNotification({
            userId: user.id,
            type: "trade",
            title: `⚡ Auto-Trade: ${pending.action} ${pending.symbol}`,
            message: `Entered at ${entryPrice}. SL: ${pending.stopLoss ?? "none"} | TP: ${pending.takeProfit ?? "none"}. ${pending.reasoning.substring(0, 80)}…`,
            read: false,
          });
          console.log(`[AutoTrade] Opened ${pending.action} ${pending.symbol} @ ${entryPrice} for ${user.username}`);
        } else {
          // Generate a new signal — will be executed next pass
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
  // Run once immediately on startup (after 5s delay to let DB settle)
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
        console.log(`[Alert] ${alert.symbol} triggered at ${currentPrice} for user ${alert.userId}`);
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
