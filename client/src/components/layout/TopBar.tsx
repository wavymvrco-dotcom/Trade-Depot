import { useState, useEffect } from "react";
import { LineChart, TrendingUp, DollarSign, Percent, AlertCircle, Menu, LogOut, User } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { usePositions, usePositionHistory } from "@/hooks/useApi";
import type { Position } from "@shared/schema";

export function TopBar({ onMenuClick }: { onMenuClick: () => void }) {
  const { user, logout } = useAuth();
  const { data: rawOpen = [] } = usePositions();
  const { data: rawHistory = [] } = usePositionHistory();

  const openPositions = rawOpen as Position[];
  const history = rawHistory as Position[];

  const [equity, setEquity] = useState(10450.20);
  const balance = 10450.20;

  useEffect(() => {
    const openPL = openPositions.reduce((s, p) => s + (p.profit || 0), 0);
    setEquity(balance + openPL + (Math.random() - 0.5) * 2);
  }, [openPositions]);

  useEffect(() => {
    const interval = setInterval(() => {
      setEquity(prev => prev + (Math.random() - 0.5) * 3);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const wins = history.filter((p) => p.profit > 0).length;
  const winRate = history.length > 0 ? Math.round((wins / history.length) * 100) : 0;
  const equityChange = equity - balance;
  const equityPercent = (equityChange / balance) * 100;

  return (
    <div className="h-16 border-b border-border bg-card/40 backdrop-blur-md flex items-center justify-between px-4 md:px-6 gap-4">
      <Button variant="ghost" size="icon" className="md:hidden h-10 w-10" onClick={onMenuClick}>
        <Menu className="h-5 w-5" />
      </Button>

      {/* Logo */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
          <LineChart className="w-5 h-5 text-white" />
        </div>
        <span className="font-bold text-sm tracking-tight hidden sm:block">TradeAI</span>
      </div>

      {/* Live Stats */}
      <div className="flex-1 flex items-center gap-4 md:gap-8 text-xs overflow-x-auto">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
            <DollarSign className="w-4 h-4 text-primary" />
          </div>
          <div>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Balance</p>
            <p className="font-mono font-bold text-sm">${balance.toLocaleString("en-US", { minimumFractionDigits: 2 })}</p>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="flex items-center gap-2.5 shrink-0">
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${equityChange >= 0 ? "bg-green-500/10" : "bg-destructive/10"}`}>
            <TrendingUp className={`w-4 h-4 ${equityChange >= 0 ? "text-green-500" : "text-destructive"}`} />
          </div>
          <div>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Equity</p>
            <p className={`font-mono font-bold text-sm ${equityChange >= 0 ? "text-green-500" : "text-destructive"}`}>
              ${equity.toFixed(2)} <span className="text-[10px]">({equityPercent >= 0 ? "+" : ""}{equityPercent.toFixed(2)}%)</span>
            </p>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="items-center gap-2.5 shrink-0 hidden md:flex">
          <div className="w-9 h-9 rounded-lg bg-accent/20 flex items-center justify-center">
            <Percent className="w-4 h-4 text-accent" />
          </div>
          <div>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Win Rate</p>
            <p className="font-mono font-bold text-sm text-accent">
              {history.length > 0 ? `${winRate}%` : "—"}
            </p>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="items-center gap-2.5 shrink-0 hidden lg:flex">
          <div className="w-9 h-9 rounded-lg bg-orange-500/10 flex items-center justify-center">
            <AlertCircle className="w-4 h-4 text-orange-500" />
          </div>
          <div>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Open Trades</p>
            <p className="font-mono font-bold text-sm text-orange-500">{openPositions.length}</p>
          </div>
        </motion.div>
      </div>

      {/* Right: User + Live indicator */}
      <div className="flex items-center gap-3 ml-auto shrink-0">
        <div className="items-center gap-1.5 hidden sm:flex">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          <span className="text-xs text-muted-foreground">Live</span>
        </div>

        {user && (
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center font-bold text-xs text-primary">
              {user.username.charAt(0).toUpperCase()}
            </div>
            <span className="text-xs font-medium hidden md:block text-muted-foreground">{user.username}</span>
            <Button
              variant="ghost"
              size="icon"
              className="w-8 h-8 text-muted-foreground hover:text-destructive"
              onClick={logout}
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
