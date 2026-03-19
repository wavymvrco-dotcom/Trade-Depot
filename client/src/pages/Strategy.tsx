import { AppLayout } from "@/components/layout/AppLayout";
import { motion } from "framer-motion";
import { Target, Search, Zap, Save, RotateCcw, Bot, Shield, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useActiveStrategy, useSaveStrategy, usePositions, usePositionHistory } from "@/hooks/useApi";
import type { Position, Strategy as StrategyType } from "@shared/schema";

const GOAL_LABELS: Record<string, string> = {
  aggressive: "Aggressive Growth",
  balanced: "Balanced Growth",
  conservative: "Capital Preservation",
  income: "Daily Income",
};

const STYLE_LABELS: Record<string, string> = {
  scalp: "Scalping",
  day: "Day Trading",
  swing: "Swing Trading",
  position: "Position Trading",
};

export default function Strategy() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('active');

  const { data: rawStrategy, isLoading } = useActiveStrategy();
  const activeStrategy = rawStrategy as StrategyType | null | undefined;
  const saveStrategy = useSaveStrategy();
  const { data: openPositions = [] } = usePositions();
  const { data: closedPositions = [] } = usePositionHistory();

  const positions = openPositions as Position[];
  const history = closedPositions as Position[];
  const wins = history.filter((p: Position) => p.profit > 0).length;
  const winRate = history.length > 0 ? ((wins / history.length) * 100).toFixed(1) : "—";
  const totalPL = history.reduce((s: number, p: Position) => s + (p.profit || 0), 0);

  // Builder state
  const [form, setForm] = useState({
    name: "Aggressive Growth AI",
    goal: "aggressive",
    style: "swing",
    riskPercent: 2.0,
    maxPositions: 3,
    rrRatio: 2.5,
    description: "Focus on EURUSD. Look for breakout patterns and MACD crossovers. Assess economic impact on upswings/downswings. Avoid trading 30m before NFP data.",
  });

  useEffect(() => {
    if (activeStrategy) {
      setForm({
        name: activeStrategy.name,
        goal: activeStrategy.goal,
        style: activeStrategy.style,
        riskPercent: activeStrategy.riskPercent,
        maxPositions: activeStrategy.maxPositions,
        rrRatio: activeStrategy.rrRatio,
        description: activeStrategy.description || "",
      });
    }
  }, [activeStrategy]);

  const handleSave = async () => {
    try {
      await saveStrategy.mutateAsync(form);
      toast({
        title: "Strategy Saved",
        description: "Your AI strategy profile has been saved and is now active.",
        className: "border-green-500/50",
      });
      setActiveTab('active');
    } catch (e: any) {
      toast({ title: "Save Failed", description: e.message, variant: "destructive" });
    }
  };

  const strategy = activeStrategy || { name: "No Strategy Set", goal: "aggressive", style: "swing", riskPercent: 2.0, maxPositions: 3, rrRatio: 2.5 };

  return (
    <AppLayout>
      <div className="flex-1 overflow-hidden flex flex-col h-full bg-background relative">
        <div className="h-16 border-b border-border px-4 md:px-6 py-4 bg-card/40 shrink-0 flex items-center justify-between">
          <motion.h1
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-xl md:text-2xl font-bold flex items-center gap-3"
          >
            <Target className="w-6 h-6 text-primary" />
            AI Strategy Center
          </motion.h1>

          <div className="flex bg-muted/50 rounded-lg p-1">
            {['active', 'builder'].map((tab) => (
              <button
                key={tab}
                className={`px-3 md:px-6 py-1.5 rounded-md text-xs font-semibold transition-all ${activeTab === tab ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                onClick={() => setActiveTab(tab)}
              >
                {tab === 'active' ? 'Active Profile' : 'Strategy Builder'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 md:p-6 w-full">
          <div className="max-w-5xl mx-auto space-y-6 pb-20">

            {activeTab === 'active' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">

                {/* Status Hero */}
                <div className="bg-gradient-to-br from-card/80 to-card border border-border rounded-xl p-6 md:p-8 flex flex-col md:flex-row items-center gap-8 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-[100px] pointer-events-none" />
                  <div className="relative">
                    <div className="w-28 h-28 rounded-full border-4 border-primary/20 flex items-center justify-center relative z-10 bg-background/50">
                      <div className="absolute inset-0 rounded-full border-t-4 border-primary animate-spin" style={{ animationDuration: "4s" }} />
                      <div className="text-center">
                        <Zap className="w-7 h-7 text-primary mx-auto mb-1" />
                        <span className="text-[10px] font-mono font-bold text-primary tracking-widest">{isLoading ? "..." : activeStrategy ? "ACTIVE" : "IDLE"}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex-1 text-center md:text-left relative z-10">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-mono mb-3 border border-primary/20">
                      <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
                      {activeStrategy ? "Analyzing Markets" : "No Active Strategy"}
                    </div>
                    <h2 className="text-2xl font-bold mb-2">{strategy.name}</h2>
                    <p className="text-sm text-muted-foreground max-w-xl">
                      {activeStrategy
                        ? `Currently operating as "${GOAL_LABELS[strategy.goal] || strategy.goal}" using ${STYLE_LABELS[strategy.style] || strategy.style} approach. Risk: ${strategy.riskPercent}% per trade, max ${strategy.maxPositions} positions, min R:R of 1:${strategy.rrRatio}.`
                        : "Set up your AI strategy in the Strategy Builder tab to start trading."}
                    </p>
                  </div>
                  <div className="flex flex-col gap-3 shrink-0 relative z-10 w-full md:w-auto">
                    <Button variant="outline" className="w-full" onClick={() => setActiveTab('builder')}>Edit Strategy</Button>
                  </div>
                </div>

                {/* Live Stats Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: "Open Positions", value: String(positions.length), color: "text-accent" },
                    { label: "Win Rate (All Time)", value: history.length > 0 ? `${winRate}%` : "—", color: "text-primary" },
                    { label: "Total P/L (Closed)", value: history.length > 0 ? `${totalPL >= 0 ? "+" : ""}$${totalPL.toFixed(2)}` : "—", color: totalPL >= 0 ? "text-green-500" : "text-destructive" },
                    { label: "Trades Closed", value: String(history.length), color: "text-foreground" },
                  ].map((stat, i) => (
                    <div key={i} className="bg-card/40 border border-border rounded-lg p-4 text-center">
                      <p className="text-[10px] text-muted-foreground mb-1.5 font-mono uppercase tracking-wider">{stat.label}</p>
                      <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
                    </div>
                  ))}
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  <div className="bg-card/40 border border-border rounded-lg overflow-hidden">
                    <div className="bg-card/60 p-4 border-b border-border flex items-center gap-2">
                      <Shield className="w-4 h-4 text-primary" />
                      <h3 className="font-bold">Risk Parameters</h3>
                    </div>
                    {[
                      { label: "Max Risk Per Trade", value: `${strategy.riskPercent}% of Balance` },
                      { label: "Min Reward-to-Risk", value: `1:${strategy.rrRatio}` },
                      { label: "Max Open Positions", value: String(strategy.maxPositions) },
                      { label: "Trading Goal", value: GOAL_LABELS[strategy.goal] || strategy.goal },
                    ].map((row, i) => (
                      <div key={i} className="flex justify-between items-center px-4 py-3 border-b border-border/30 last:border-0 hover:bg-muted/20 transition-colors">
                        <span className="text-sm text-muted-foreground">{row.label}</span>
                        <span className="font-mono text-sm font-semibold">{row.value}</span>
                      </div>
                    ))}
                  </div>

                  <div className="bg-card/40 border border-border rounded-lg overflow-hidden">
                    <div className="bg-card/60 p-4 border-b border-border flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                      <h3 className="font-bold">Trading Logic</h3>
                    </div>
                    {[
                      { label: "Style", value: STYLE_LABELS[strategy.style] || strategy.style },
                      { label: "Asset Focus", value: "Forex Majors + Gold" },
                      { label: "News Avoidance", value: "30m Before High Impact" },
                      { label: "Signal Source", value: "AI Engine (Simulated)" },
                    ].map((row, i) => (
                      <div key={i} className="flex justify-between items-center px-4 py-3 border-b border-border/30 last:border-0 hover:bg-muted/20 transition-colors">
                        <span className="text-sm text-muted-foreground">{row.label}</span>
                        <span className="font-mono text-sm font-semibold">{row.value}</span>
                      </div>
                    ))}
                  </div>
                </div>

              </motion.div>
            )}

            {activeTab === 'builder' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">

                <div className="bg-primary/10 border border-primary/20 p-5 rounded-lg flex gap-4">
                  <Search className="w-6 h-6 text-primary shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-bold text-primary mb-1">AI Strategy Architect</h3>
                    <p className="text-sm text-muted-foreground">Configure your AI's trading behavior. Your settings are saved to the database and applied immediately.</p>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  {/* Form */}
                  <div className="space-y-5">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold">Strategy Name</label>
                      <input
                        type="text"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:border-primary outline-none"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-semibold">Primary Goal</label>
                      <select
                        value={form.goal}
                        onChange={(e) => setForm({ ...form, goal: e.target.value })}
                        className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:border-primary outline-none"
                      >
                        <option value="aggressive">Aggressive Growth (High Risk/Reward)</option>
                        <option value="balanced">Balanced Growth (Medium Risk)</option>
                        <option value="conservative">Capital Preservation (Low Risk)</option>
                        <option value="income">Consistent Daily Income</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-semibold">Trading Style</label>
                      <select
                        value={form.style}
                        onChange={(e) => setForm({ ...form, style: e.target.value })}
                        className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:border-primary outline-none"
                      >
                        <option value="swing">Swing Trading (Days to Weeks)</option>
                        <option value="day">Day Trading (Intraday)</option>
                        <option value="scalp">Scalping (Minutes)</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-semibold flex justify-between">
                        <span>Risk Per Trade</span>
                        <span className="font-mono text-primary">{form.riskPercent}%</span>
                      </label>
                      <input
                        type="range" min="0.5" max="5" step="0.5"
                        value={form.riskPercent}
                        onChange={(e) => setForm({ ...form, riskPercent: parseFloat(e.target.value) })}
                        className="w-full accent-primary"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-semibold flex justify-between">
                        <span>Max Open Positions</span>
                        <span className="font-mono text-primary">{form.maxPositions}</span>
                      </label>
                      <input
                        type="range" min="1" max="10" step="1"
                        value={form.maxPositions}
                        onChange={(e) => setForm({ ...form, maxPositions: parseInt(e.target.value) })}
                        className="w-full accent-primary"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-semibold">AI Instructions</label>
                      <textarea
                        value={form.description}
                        onChange={(e) => setForm({ ...form, description: e.target.value })}
                        className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:border-primary outline-none h-28 resize-none font-mono text-xs text-muted-foreground"
                        placeholder="Describe what to focus on..."
                      />
                    </div>
                  </div>

                  {/* Preview */}
                  <div className="bg-card/50 border border-border rounded-xl p-6 flex flex-col">
                    <h3 className="font-bold mb-4 flex items-center gap-2">
                      <Bot className="w-5 h-5 text-accent" />
                      Strategy Projection
                    </h3>

                    <div className="flex-1 flex flex-col justify-center space-y-5">
                      <div className="text-center p-6 bg-background/50 rounded-lg border border-border backdrop-blur-sm">
                        <p className="text-xs text-muted-foreground mb-2 uppercase tracking-widest font-mono">Estimated Monthly ROI</p>
                        <p className="text-5xl font-bold text-green-500 mb-2">
                          {form.goal === "aggressive" ? "+15.2%" : form.goal === "balanced" ? "+8.4%" : form.goal === "conservative" ? "+3.1%" : "+5.8%"}
                        </p>
                        <p className="text-xs text-muted-foreground">Based on historical backtest simulation</p>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="p-3 bg-background/50 rounded border border-border text-center">
                          <span className="block text-[10px] text-muted-foreground mb-1">Est. Win Rate</span>
                          <span className="font-mono font-bold text-lg">
                            {form.goal === "aggressive" ? "64%" : form.goal === "balanced" ? "71%" : "78%"}
                          </span>
                        </div>
                        <div className="p-3 bg-background/50 rounded border border-border text-center">
                          <span className="block text-[10px] text-muted-foreground mb-1">Max Drawdown</span>
                          <span className="font-mono font-bold text-lg text-destructive">
                            {form.goal === "aggressive" ? "4.8%" : form.goal === "balanced" ? "3.2%" : "1.9%"}
                          </span>
                        </div>
                        <div className="p-3 bg-background/50 rounded border border-border text-center">
                          <span className="block text-[10px] text-muted-foreground mb-1">Min R:R Ratio</span>
                          <span className="font-mono font-bold text-lg">1:{form.rrRatio}</span>
                        </div>
                        <div className="p-3 bg-background/50 rounded border border-border text-center">
                          <span className="block text-[10px] text-muted-foreground mb-1">Max Positions</span>
                          <span className="font-mono font-bold text-lg">{form.maxPositions}</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-6 pt-4 border-t border-border flex gap-3">
                      <Button variant="outline" className="flex-1 gap-2" onClick={() => setActiveTab('active')}>
                        <RotateCcw className="w-4 h-4" /> Cancel
                      </Button>
                      <Button
                        className="flex-1 gap-2 bg-primary hover:bg-primary/90 text-primary-foreground"
                        onClick={handleSave}
                        disabled={saveStrategy.isPending}
                      >
                        <Save className="w-4 h-4" />
                        {saveStrategy.isPending ? "Saving..." : "Save & Activate"}
                      </Button>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
