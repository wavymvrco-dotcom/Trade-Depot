import { storage } from "./storage";
import { generateAiSignal } from "./ai-engine";
import { fetchLivePrices } from "./marketdata";

let running = false;

async function runAutoTradePass() {
  if (running) return;
  running = true;
  try {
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
          // Auto-execute any pending signal
          await storage.updateSignalStatus(pending.id, "executed");
          const prices = await fetchLivePrices().catch(() => ({})) as Record<string, { bid: number; ask: number }>;
          const entryPrice = pending.entryPrice || prices[pending.symbol]?.bid || 1;
          await storage.createPosition({
            userId: user.id,
            symbol: pending.symbol,
            type: pending.action.includes("BUY") ? "BUY" : "SELL",
            size: strategy.riskPercent ? Math.max(0.01, Math.round((((strategy as any).accountSize || 10000) * (strategy.riskPercent / 100)) / (entryPrice * 100) * 100) / 100) : 0.01,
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
            title: `Auto-Trade: ${pending.action} ${pending.symbol}`,
            message: `Auto-trade executed at ${entryPrice}. ${pending.reasoning.substring(0, 100)}...`,
            read: false,
          });
          console.log(`[AutoTrade] Executed ${pending.action} ${pending.symbol} for ${user.username}`);
        } else {
          // Generate a new signal — it will be auto-executed next pass
          await generateAiSignal(user.id);
          console.log(`[AutoTrade] Generated new signal for ${user.username}`);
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
  setInterval(runAutoTradePass, 60_000);
}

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
          title: `Price Alert: ${alert.symbol}`,
          message: `${alert.symbol} hit ${currentPrice.toFixed(5)} — your alert target of ${alert.targetPrice} (${alert.direction}) was reached. ${alert.label || ""}`,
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
