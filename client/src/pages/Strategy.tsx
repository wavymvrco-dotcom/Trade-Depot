import { AppLayout } from "@/components/layout/AppLayout";
import { motion } from "framer-motion";
import { Target, Search, ChevronRight, Zap, ArrowRight, Save, RotateCcw, Bot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

export default function Strategy() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('active');

  const handleSave = () => {
    toast({
      title: "Strategy Updated",
      description: "Your new AI parameters have been saved and applied to the market feed.",
      variant: "default",
      className: "border-green-500/50"
    });
  };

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
            <button 
              className={`px-3 md:px-6 py-1.5 rounded-md text-xs font-semibold transition-all ${activeTab === 'active' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
              onClick={() => setActiveTab('active')}
            >
              Active Profile
            </button>
            <button 
              className={`px-3 md:px-6 py-1.5 rounded-md text-xs font-semibold transition-all ${activeTab === 'builder' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
              onClick={() => setActiveTab('builder')}
            >
              Strategy Builder
            </button>
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 md:p-6 w-full">
          <div className="max-w-5xl mx-auto space-y-6 pb-20">
            
            {activeTab === 'active' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                
                {/* Status Hero */}
                <div className="bg-gradient-to-br from-card/80 to-card border border-border rounded-xl p-6 md:p-8 flex flex-col md:flex-row items-center gap-8 relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-[100px] pointer-events-none group-hover:bg-primary/10 transition-colors duration-700" />
                  
                  <div className="relative">
                    <div className="w-32 h-32 rounded-full border-4 border-primary/20 flex items-center justify-center relative z-10 bg-background/50 backdrop-blur-sm">
                      <div className="absolute inset-0 rounded-full border-t-4 border-primary animate-spin-slow"></div>
                      <div className="text-center">
                        <Zap className="w-8 h-8 text-primary mx-auto mb-1 animate-pulse-soft" />
                        <span className="text-xs font-mono font-bold text-primary tracking-widest">ACTIVE</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex-1 text-center md:text-left relative z-10">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-mono mb-4 border border-primary/20">
                      <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
                      Analyzing Markets
                    </div>
                    <h2 className="text-3xl font-bold mb-2">Aggressive Growth AI</h2>
                    <p className="text-muted-foreground max-w-xl">
                      Currently scanning 14 forex pairs for high-probability breakout patterns with a focus on maximum ROI. Evaluates real-time economic data to predict upswings and downswings before autonomous MQL5 execution.
                    </p>
                  </div>
                  
                  <div className="flex flex-col gap-3 shrink-0 relative z-10 w-full md:w-auto">
                    <Button variant="destructive" className="w-full">Emergency Pause</Button>
                    <Button variant="outline" className="w-full">View Live Trades</Button>
                  </div>
                </div>

                {/* Metrics Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: "Target Monthly ROI", value: "15-20%", color: "text-green-500" },
                    { label: "Max Drawdown Cap", value: "5.0%", color: "text-destructive" },
                    { label: "Win Rate (30d)", value: "68.4%", color: "text-primary" },
                    { label: "Active Positions", value: "2", color: "text-accent" },
                  ].map((stat, i) => (
                    <div key={i} className="bg-card/40 border border-border rounded-lg p-4 text-center">
                      <p className="text-xs text-muted-foreground mb-1 font-mono uppercase">{stat.label}</p>
                      <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
                    </div>
                  ))}
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  {/* Parameter Card 1 */}
                  <div className="bg-card/40 border border-border rounded-lg overflow-hidden">
                    <div className="bg-card/60 p-4 border-b border-border flex justify-between items-center">
                      <h3 className="font-bold">Risk Parameters</h3>
                      <button className="text-xs text-primary hover:underline">Edit</button>
                    </div>
                    <div className="p-0">
                      {[
                        { label: "Max Risk Per Trade", value: "2.0% of Balance" },
                        { label: "Reward-to-Risk Ratio", value: "1:2.5 Minimum" },
                        { label: "Max Open Positions", value: "3 Concurrently" },
                        { label: "Stop Loss Protocol", value: "Dynamic Trailing" },
                      ].map((row, i) => (
                        <div key={i} className="flex justify-between items-center p-4 border-b border-border/30 last:border-0 hover:bg-muted/20 transition-colors">
                          <span className="text-sm text-muted-foreground">{row.label}</span>
                          <span className="font-mono text-sm font-semibold">{row.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Parameter Card 2 */}
                  <div className="bg-card/40 border border-border rounded-lg overflow-hidden">
                    <div className="bg-card/60 p-4 border-b border-border flex justify-between items-center">
                      <h3 className="font-bold">Market Logic</h3>
                      <button className="text-xs text-primary hover:underline">Edit</button>
                    </div>
                    <div className="p-0">
                      {[
                        { label: "Primary Style", value: "Swing / Intraday" },
                        { label: "Asset Focus", value: "Forex Majors + Gold" },
                        { label: "News Avoidance", value: "30m Before/After High Impact" },
                        { label: "Indicator Weight", value: "Price Action (70%) > MACD (30%)" },
                      ].map((row, i) => (
                        <div key={i} className="flex justify-between items-center p-4 border-b border-border/30 last:border-0 hover:bg-muted/20 transition-colors">
                          <span className="text-sm text-muted-foreground">{row.label}</span>
                          <span className="font-mono text-sm font-semibold">{row.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

              </motion.div>
            )}

            {activeTab === 'builder' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                
                <div className="bg-primary/10 border border-primary/20 p-5 rounded-lg mb-6 flex gap-4">
                  <Search className="w-6 h-6 text-primary shrink-0" />
                  <div>
                    <h3 className="font-bold text-primary mb-1">AI Strategy Architect</h3>
                    <p className="text-sm text-muted-foreground">Adjust your AI's trading behavior here. The system will backtest these parameters against TradingView data to estimate your ROI.</p>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  
                  {/* Form Column */}
                  <div className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold">Strategy Name</label>
                      <input type="text" defaultValue="Aggressive Growth AI" className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:border-primary outline-none" />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-semibold">Primary Goal</label>
                      <select className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:border-primary outline-none">
                        <option value="aggressive">Aggressive Growth (High Risk/Reward)</option>
                        <option value="balanced">Balanced Growth (Medium Risk)</option>
                        <option value="conservative">Capital Preservation (Low Risk)</option>
                        <option value="income">Consistent Daily Income</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-semibold">Trading Style</label>
                      <select className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:border-primary outline-none">
                        <option value="swing">Swing Trading (Days to Weeks)</option>
                        <option value="day">Day Trading (Intraday)</option>
                        <option value="scalp">Scalping (Minutes)</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-semibold">Risk Per Trade (%)</label>
                      <div className="flex items-center gap-4">
                        <input type="range" min="0.5" max="5" step="0.5" defaultValue="2" className="flex-1 accent-primary" />
                        <span className="font-mono text-sm w-12 text-right">2.0%</span>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-sm font-semibold">AI Instructions (Prompt)</label>
                      <textarea 
                        className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:border-primary outline-none h-32 resize-none font-mono text-xs text-muted-foreground"
                        defaultValue="Focus on EURUSD. Look for breakout patterns and MACD crossovers. Assess economic impact on upswings/downswings. Avoid trading 30m before NFP data."
                      />
                    </div>
                  </div>

                  {/* Preview Column */}
                  <div className="bg-card/50 border border-border rounded-xl p-6 flex flex-col h-full">
                    <h3 className="font-bold mb-4 flex items-center gap-2">
                      <Bot className="w-5 h-5 text-accent" />
                      Live Backtest Projection
                    </h3>
                    
                    <div className="flex-1 flex flex-col justify-center space-y-6 relative">
                      {/* Fake Chart bg */}
                      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-5 pointer-events-none mix-blend-overlay"></div>
                      
                      <div className="text-center p-6 bg-background/50 rounded-lg border border-border relative z-10 backdrop-blur-sm">
                        <p className="text-sm text-muted-foreground mb-2 uppercase tracking-widest font-mono">Estimated Monthly ROI</p>
                        <p className="text-5xl font-bold text-green-500 mb-2">+15.2%</p>
                        <p className="text-xs text-muted-foreground">Based on last 5 years of TradingView data</p>
                      </div>

                      <div className="grid grid-cols-2 gap-4 relative z-10">
                         <div className="p-3 bg-background/50 rounded border border-border text-center">
                           <span className="block text-xs text-muted-foreground mb-1">Win Rate</span>
                           <span className="font-mono font-bold text-lg">64.2%</span>
                         </div>
                         <div className="p-3 bg-background/50 rounded border border-border text-center">
                           <span className="block text-xs text-muted-foreground mb-1">Max Drawdown</span>
                           <span className="font-mono font-bold text-lg text-destructive">4.8%</span>
                         </div>
                         <div className="p-3 bg-background/50 rounded border border-border text-center">
                           <span className="block text-xs text-muted-foreground mb-1">Profit Factor</span>
                           <span className="font-mono font-bold text-lg">2.1</span>
                         </div>
                         <div className="p-3 bg-background/50 rounded border border-border text-center">
                           <span className="block text-xs text-muted-foreground mb-1">Trades/Week</span>
                           <span className="font-mono font-bold text-lg">12-15</span>
                         </div>
                      </div>
                    </div>

                    <div className="mt-8 pt-4 border-t border-border flex gap-3">
                      <Button variant="outline" className="flex-1 gap-2" onClick={() => setActiveTab('active')}>
                        <RotateCcw className="w-4 h-4" /> Reset
                      </Button>
                      <Button className="flex-1 gap-2 bg-primary hover:bg-primary/90 text-primary-foreground" onClick={handleSave}>
                        <Save className="w-4 h-4" /> Save Profile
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
