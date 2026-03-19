import { memo } from "react";
import { TrendingUp, TrendingDown } from "lucide-react";
import { useMarketPrices } from "@/hooks/useApi";

export const MarketTicker = memo(function MarketTicker() {
  const { data: prices } = useMarketPrices();

  if (!prices) return null;

  const pairs = Object.entries(prices as Record<string, { bid: number; ask: number; change: number }>);

  return (
    <div className="flex items-center gap-0 overflow-hidden shrink-0 border-b border-border/50 bg-background/80 h-8 px-2">
      <div className="flex items-center gap-6 animate-none flex-nowrap overflow-x-auto scrollbar-hide">
        {pairs.map(([symbol, data]) => (
          <div key={symbol} className="flex items-center gap-1.5 shrink-0 text-[11px] font-mono">
            <span className="text-muted-foreground font-semibold">{symbol}</span>
            <span className="font-bold">{data.bid.toFixed(symbol === "XAUUSD" ? 2 : 5)}</span>
            <span className={`flex items-center gap-0.5 text-[10px] ${data.change >= 0 ? "text-green-500" : "text-red-500"}`}>
              {data.change >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
              {data.change >= 0 ? "+" : ""}{data.change}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
});
