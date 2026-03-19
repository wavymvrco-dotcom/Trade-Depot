import { storage } from "./storage";
import { fetchLivePrices } from "./marketdata";
import type { AiSignal } from "@shared/schema";

const SYMBOLS = ["EURUSD", "GBPUSD", "USDJPY", "AUDUSD", "USDCAD", "XAUUSD", "GBPJPY"];
const ACTIONS = ["BUY", "SELL", "STRONG BUY", "STRONG SELL"];

function generateSignalForSymbol(symbol: string) {
  const action = ACTIONS[Math.floor(Math.random() * ACTIONS.length)];
  const confidence = Math.floor(Math.random() * 25) + 72;

  const basePrices: Record<string, number> = {
    EURUSD: 1.0852, GBPUSD: 1.2634, USDJPY: 149.45,
    AUDUSD: 0.6521, USDCAD: 1.3612, XAUUSD: 2345.50, GBPJPY: 188.74
  };
  const base = basePrices[symbol] || 1.0;
  const isBuy = action.includes("BUY");
  const pips = symbol === "XAUUSD" ? 8 : 0.0012;
  const entryPrice = base;
  const stopLoss = isBuy ? base - pips : base + pips;
  const takeProfit = isBuy ? base + pips * 2.5 : base - pips * 2.5;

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

export function generateAiSignal(userId: string, symbol?: string) {
  const targetSymbol = symbol || SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];
  const signal = generateSignalForSymbol(targetSymbol);
  return storage.createSignal({ ...signal, userId, status: "pending" });
}

export function getMarketPrices(): Record<string, { bid: number; ask: number; change: number }> {
  const base = {
    EURUSD: 1.0852, GBPUSD: 1.2634, USDJPY: 149.45,
    AUDUSD: 0.6521, USDCAD: 1.3612, XAUUSD: 2345.50, GBPJPY: 188.74
  };

  return Object.fromEntries(
    Object.entries(base).map(([sym, price]) => {
      const spread = sym === "XAUUSD" ? 0.30 : 0.0002;
      const fluctuation = (Math.random() - 0.5) * 0.0004;
      const bid = parseFloat((price + fluctuation).toFixed(sym === "XAUUSD" ? 2 : 5));
      const ask = parseFloat((bid + spread).toFixed(sym === "XAUUSD" ? 2 : 5));
      const change = parseFloat(((Math.random() - 0.5) * 0.4).toFixed(2));
      return [sym, { bid, ask, change }];
    })
  );
}
