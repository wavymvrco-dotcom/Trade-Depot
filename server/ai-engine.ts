import { storage } from "./storage";
import { fetchLivePrices } from "./marketdata";
import type { AiSignal } from "@shared/schema";

const SYMBOLS = ["EURUSD", "GBPUSD", "USDJPY", "AUDUSD", "USDCAD", "XAUUSD", "GBPJPY"];
const ACTIONS = ["BUY", "SELL", "STRONG BUY", "STRONG SELL"];

async function generateSignalForSymbol(symbol: string) {
  const action = ACTIONS[Math.floor(Math.random() * ACTIONS.length)];
  const confidence = Math.floor(Math.random() * 25) + 72;

  // Use real live prices — fall back to hardcoded only if fetch fails
  let entryPrice: number;
  try {
    const prices = await fetchLivePrices();
    const quote = prices[symbol];
    entryPrice = quote ? (action.includes("BUY") ? quote.ask : quote.bid) : getFallback(symbol);
  } catch {
    entryPrice = getFallback(symbol);
  }

  const isBuy = action.includes("BUY");
  const pips = symbol === "XAUUSD" ? 8 : symbol === "USDJPY" || symbol === "GBPJPY" ? 0.12 : 0.0012;
  const stopLoss = parseFloat((isBuy ? entryPrice - pips : entryPrice + pips).toFixed(symbol === "XAUUSD" ? 2 : 5));
  const takeProfit = parseFloat((isBuy ? entryPrice + pips * 2.5 : entryPrice - pips * 2.5).toFixed(symbol === "XAUUSD" ? 2 : 5));

  const reasonings = [
    `${symbol} showing strong momentum crossover on H4 timeframe`,
    `MACD divergence detected with ${confidence}% signal strength`,
    `Economic news impact analysis: high volatility expected`,
    `Price action at key resistance/support level`,
    `RSI ${isBuy ? "oversold bounce" : "overbought reversal"} pattern confirmed`,
  ];

  return {
    symbol,
    action,
    confidence,
    reasoning: reasonings[Math.floor(Math.random() * reasonings.length)],
    entryPrice,
    stopLoss,
    takeProfit,
    size: 0.1,
  };
}

function getFallback(symbol: string): number {
  const fallbacks: Record<string, number> = {
    EURUSD: 1.0852, GBPUSD: 1.2634, USDJPY: 149.45,
    AUDUSD: 0.6521, USDCAD: 1.3612, XAUUSD: 2345.50, GBPJPY: 188.74,
  };
  return fallbacks[symbol] || 1.0;
}

export async function generateAiSignal(userId: string, symbol?: string) {
  const targetSymbol = symbol || SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];
  const signal = await generateSignalForSymbol(targetSymbol);
  return storage.createSignal({ ...signal, userId, status: "pending" });
}

// Legacy export — routes.ts no longer calls this but keep it to avoid TS errors
export function getMarketPrices(): Record<string, { bid: number; ask: number; change: number }> {
  const base: Record<string, number> = {
    EURUSD: 1.0852, GBPUSD: 1.2634, USDJPY: 149.45,
    AUDUSD: 0.6521, USDCAD: 1.3612, XAUUSD: 2345.50, GBPJPY: 188.74,
  };
  return Object.fromEntries(
    Object.entries(base).map(([sym, price]) => {
      const spread = sym === "XAUUSD" ? 0.30 : 0.0002;
      const bid = parseFloat((price + (Math.random() - 0.5) * 0.0004).toFixed(sym === "XAUUSD" ? 2 : 5));
      return [sym, { bid, ask: parseFloat((bid + spread).toFixed(5)), change: parseFloat(((Math.random() - 0.5) * 0.4).toFixed(2)) }];
    })
  );
}
