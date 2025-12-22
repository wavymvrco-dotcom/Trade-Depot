import { useState, useEffect } from "react";
import { LineChart, TrendingUp, DollarSign, Percent, AlertCircle, Menu } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";

export function TopBar({ onMenuClick }: { onMenuClick: () => void }) {
  const [stats, setStats] = useState({
    balance: 10450.20,
    equity: 10432.50,
    drawdown: -0.17,
    winRate: 68,
  });

  useEffect(() => {
    // Simulate live updates (less frequent for better performance)
    const interval = setInterval(() => {
      setStats(prev => ({
        ...prev,
        equity: prev.equity + (Math.random() - 0.5) * 5,
        drawdown: prev.drawdown + (Math.random() - 0.5) * 0.05,
      }));
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const equityChange = stats.equity - stats.balance;
  const equityPercent = (equityChange / stats.balance) * 100;

  return (
    <div className="h-16 border-b border-border bg-card/40 glass backdrop-blur-md flex items-center justify-between px-4 md:px-6 gap-4 md:gap-8">
      {/* Mobile Menu Button */}
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden h-10 w-10"
        onClick={onMenuClick}
      >
        <Menu className="h-5 w-5" />
      </Button>

      {/* Logo */}
      <div className="flex items-center gap-2 mr-4">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center animate-pulse-soft">
          <LineChart className="w-5 h-5 text-white" />
        </div>
        <span className="font-bold text-sm tracking-tight">TradeAI</span>
      </div>

      {/* Live Stats */}
      <div className="flex-1 flex items-center gap-2 md:gap-8 text-xs overflow-x-auto">
        {/* Balance */}
        <motion.div
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-3"
        >
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
            <DollarSign className="w-5 h-5 text-primary" />
          </div>
          <div className="space-y-0.5">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Balance</p>
            <p className="font-mono font-bold text-foreground text-sm">
              ${stats.balance.toFixed(2)}
            </p>
          </div>
        </motion.div>

        {/* Equity */}
        <motion.div
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className="flex items-center gap-3"
        >
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
            equityChange >= 0 ? "bg-green-500/10" : "bg-destructive/10"
          }`}>
            <TrendingUp className={`w-5 h-5 ${equityChange >= 0 ? "text-green-500" : "text-destructive"}`} />
          </div>
          <div className="space-y-0.5">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Equity</p>
            <p className={`font-mono font-bold text-sm ${equityChange >= 0 ? "text-green-500" : "text-destructive"}`}>
              ${stats.equity.toFixed(2)} ({equityPercent > 0 ? '+' : ''}{equityPercent.toFixed(2)}%)
            </p>
          </div>
        </motion.div>

        {/* Drawdown */}
        <motion.div
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="flex items-center gap-3"
        >
          <div className="w-10 h-10 rounded-lg bg-orange-500/10 flex items-center justify-center">
            <AlertCircle className="w-5 h-5 text-orange-500" />
          </div>
          <div className="space-y-0.5">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Drawdown</p>
            <p className="font-mono font-bold text-orange-500 text-sm">{stats.drawdown.toFixed(2)}%</p>
          </div>
        </motion.div>

        {/* Win Rate */}
        <motion.div
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
          className="flex items-center gap-3"
        >
          <div className="w-10 h-10 rounded-lg bg-accent/20 flex items-center justify-center">
            <Percent className="w-5 h-5 text-accent" />
          </div>
          <div className="space-y-0.5">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Win Rate</p>
            <p className="font-mono font-bold text-accent text-sm">{stats.winRate}%</p>
          </div>
        </motion.div>
      </div>

      {/* Right section - Status */}
      <div className="flex items-center gap-3 ml-auto">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse-soft"></div>
          <span className="text-xs text-muted-foreground">Live</span>
        </div>
      </div>
    </div>
  );
}