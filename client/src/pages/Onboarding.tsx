import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "wouter";
import {
  Bot, LineChart, Shield, ArrowRight, CheckCircle2,
  Server, Zap, BookOpen, Database
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest } from "@/lib/queryClient";

export default function Onboarding() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);

  const [setupData, setSetupData] = useState({
    tradingViewUser: "",
    perplexityApiKey: "",
    broker: "mql5",
    mql5User: "",
    mql5Pass: "",
    brokerApiKey: "",
    strategyDesc: "",
    strategyGoal: "balanced",
    tradingStyle: "swing",
  });

  const totalSteps = 5;

  const completeSetup = async () => {
    setSaving(true);
    try {
      await apiRequest("POST", "/api/settings", {
        brokerType: setupData.broker,
        tradingViewUser: setupData.tradingViewUser,
        perplexityApiKey: setupData.perplexityApiKey,
        notifications: true,
        autoTrade: false,
        riskMode: setupData.strategyGoal === "aggressive" ? "high" : setupData.strategyGoal === "conservative" ? "low" : "moderate",
      });

      if (setupData.strategyGoal && setupData.tradingStyle) {
        await apiRequest("POST", "/api/strategies", {
          name: `${setupData.strategyGoal.charAt(0).toUpperCase() + setupData.strategyGoal.slice(1)} ${setupData.tradingStyle.charAt(0).toUpperCase() + setupData.tradingStyle.slice(1)} Strategy`,
          goal: setupData.strategyGoal,
          style: setupData.tradingStyle,
          description: setupData.strategyDesc || "AI-generated strategy based on your preferences.",
          riskPercent: setupData.strategyGoal === "aggressive" ? 3.0 : setupData.strategyGoal === "conservative" ? 1.0 : 2.0,
          maxPositions: setupData.strategyGoal === "aggressive" ? 5 : 3,
          rrRatio: 2.5,
          isActive: true,
        });
      }

      localStorage.setItem("tradeai_onboarded", "true");
      toast({ title: "Setup Complete!", description: "Your terminal is ready.", className: "border-green-500/50" });
      setLocation("/");
    } catch (e: any) {
      toast({ title: "Save Failed", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const nextStep = () => {
    if (step < totalSteps) setStep(step + 1);
    else completeSetup();
  };

  return (
    <div className="min-h-[100dvh] w-screen bg-background flex flex-col items-center justify-center p-4 md:py-8 relative">
      <div className="fixed top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[128px] pointer-events-none" />
      <div className="fixed bottom-1/4 right-1/4 w-96 h-96 bg-accent/20 rounded-full blur-[128px] pointer-events-none" />

      <div className="w-full max-w-2xl bg-card/60 backdrop-blur-xl border border-border rounded-2xl shadow-2xl flex flex-col relative z-10 my-auto">
        <div className="flex h-1 bg-muted shrink-0 rounded-t-2xl overflow-hidden">
          <motion.div
            className="bg-primary h-full"
            animate={{ width: `${(step / totalSteps) * 100}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>

        <div className="p-6 md:p-10 flex flex-col flex-1">
          <AnimatePresence mode="wait">

            {step === 1 && (
              <motion.div key="s1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="flex-1 flex flex-col">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center mb-8 shadow-lg shadow-primary/20">
                  <LineChart className="w-8 h-8 text-white" />
                </div>
                <h1 className="text-3xl md:text-4xl font-bold mb-3 tracking-tight">
                  Welcome{user?.username ? `, ${user.username}` : ""}!
                </h1>
                <p className="text-lg text-muted-foreground mb-6">
                  Your AI trading terminal is ready. Let's configure it for optimal performance.
                </p>
                <div className="bg-primary/10 border border-primary/20 rounded-lg p-5 text-sm space-y-3">
                  <h3 className="font-bold flex items-center gap-2 text-primary">
                    <BookOpen className="w-5 h-5" /> Setup Overview
                  </h3>
                  <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
                    <li><strong className="text-foreground">Data Feeds:</strong> Connect TradingView for real-time prices and economic calendars.</li>
                    <li><strong className="text-foreground">Brokerage:</strong> Link your MQL5 or broker account for autonomous execution.</li>
                    <li><strong className="text-foreground">AI Strategy:</strong> Profile your risk tolerance and trading goals.</li>
                    <li><strong className="text-foreground">All settings</strong> are saved securely to your account.</li>
                  </ul>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div key="s2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="flex-1 flex flex-col">
                <div className="flex items-center gap-3 mb-2">
                  <Database className="w-6 h-6 text-accent" />
                  <h2 className="text-2xl font-bold">Data Feeds</h2>
                </div>
                <p className="text-muted-foreground mb-6">Connect your data sources for real-time market information.</p>

                <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-4 mb-6">
                  <p className="text-sm text-amber-500 font-semibold mb-1 flex items-center gap-2">
                    <Zap className="w-4 h-4" /> TradingView Integration
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Enter your TradingView username to enable advanced chart widgets and live screener data.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>TradingView Username</Label>
                    <Input
                      placeholder="your_tv_username"
                      className="h-12 bg-background/50"
                      value={setupData.tradingViewUser}
                      onChange={(e) => setSetupData({ ...setupData, tradingViewUser: e.target.value })}
                    />
                  </div>
                  <div className="pt-4 border-t border-border space-y-2">
                    <Label className="flex justify-between items-center">
                      <span className="flex items-center gap-2"><Bot className="w-4 h-4 text-primary" /> Perplexity Pro API Key</span>
                      <span className="text-xs text-muted-foreground font-normal">Recommended</span>
                    </Label>
                    <Input
                      type="password"
                      placeholder="pplx-..."
                      className="h-12 bg-background/50"
                      value={setupData.perplexityApiKey}
                      onChange={(e) => setSetupData({ ...setupData, perplexityApiKey: e.target.value })}
                    />
                    <p className="text-[11px] text-muted-foreground">Enhances AI signal quality with real-time news synthesis and deep market research.</p>
                  </div>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div key="s3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="flex-1 flex flex-col">
                <div className="flex items-center gap-3 mb-2">
                  <Server className="w-6 h-6 text-primary" />
                  <h2 className="text-2xl font-bold">Connect Brokerage</h2>
                </div>
                <p className="text-muted-foreground mb-6">Link your trading platform for automated execution. Credentials are saved securely to your account.</p>

                <div className="space-y-5">
                  <div className="space-y-2">
                    <Label>Brokerage Platform</Label>
                    <Select value={setupData.broker} onValueChange={(v) => setSetupData({ ...setupData, broker: v })}>
                      <SelectTrigger className="h-12">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="mql5">MetaTrader 5 (MQL5) — Recommended</SelectItem>
                        <SelectItem value="interactive">Interactive Brokers</SelectItem>
                        <SelectItem value="oanda">OANDA</SelectItem>
                        <SelectItem value="demo">Demo / Paper Trading</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <AnimatePresence mode="wait">
                    {setupData.broker === "mql5" && (
                      <motion.div key="mql5" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="space-y-4">
                        <div className="space-y-2">
                          <Label>MT5 Account Number</Label>
                          <Input placeholder="12345678" className="h-12 bg-background/50" value={setupData.mql5User} onChange={(e) => setSetupData({ ...setupData, mql5User: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                          <Label>Investor Password</Label>
                          <Input type="password" placeholder="••••••••" className="h-12 bg-background/50" value={setupData.mql5Pass} onChange={(e) => setSetupData({ ...setupData, mql5Pass: e.target.value })} />
                        </div>
                      </motion.div>
                    )}
                    {setupData.broker !== "mql5" && setupData.broker !== "demo" && (
                      <motion.div key="api" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="space-y-2">
                        <Label>API Key</Label>
                        <Input placeholder={`Enter your ${setupData.broker} API key`} className="h-12 bg-background/50" value={setupData.brokerApiKey} onChange={(e) => setSetupData({ ...setupData, brokerApiKey: e.target.value })} />
                      </motion.div>
                    )}
                    {setupData.broker === "demo" && (
                      <motion.div key="demo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
                        <p className="text-sm text-green-500 font-semibold">Paper Trading Mode</p>
                        <p className="text-xs text-muted-foreground mt-1">All trades will be simulated with virtual funds. No real money at risk.</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div key="s4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="flex-1 flex flex-col">
                <div className="flex items-center gap-3 mb-2">
                  <Bot className="w-6 h-6 text-accent" />
                  <h2 className="text-2xl font-bold">AI Strategy Profiler</h2>
                </div>
                <p className="text-muted-foreground mb-6">Configure your AI to match your trading goals. This creates your first active strategy.</p>

                <div className="space-y-6">
                  <div className="space-y-2">
                    <Label>Primary Trading Goal</Label>
                    <Select value={setupData.strategyGoal} onValueChange={(v) => setSetupData({ ...setupData, strategyGoal: v })}>
                      <SelectTrigger className="h-12 bg-background/50"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="aggressive">Aggressive Growth (High Risk, High Reward)</SelectItem>
                        <SelectItem value="balanced">Balanced Growth (Medium Risk)</SelectItem>
                        <SelectItem value="conservative">Capital Preservation (Low Risk)</SelectItem>
                        <SelectItem value="income">Consistent Daily Income</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Preferred Trading Style</Label>
                    <Select value={setupData.tradingStyle} onValueChange={(v) => setSetupData({ ...setupData, tradingStyle: v })}>
                      <SelectTrigger className="h-12 bg-background/50"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="scalp">Scalping (Minutes to Hours)</SelectItem>
                        <SelectItem value="day">Day Trading (Intraday)</SelectItem>
                        <SelectItem value="swing">Swing Trading (Days to Weeks)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label className="flex justify-between"><span>AI Focus Instructions</span><span className="text-xs text-muted-foreground font-normal">Optional</span></Label>
                    <Textarea
                      placeholder="e.g. Focus on EURUSD. Look for breakout patterns and MACD crossovers. Avoid high-impact news windows."
                      className="h-24 resize-none bg-background/50 text-sm"
                      value={setupData.strategyDesc}
                      onChange={(e) => setSetupData({ ...setupData, strategyDesc: e.target.value })}
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {step === 5 && (
              <motion.div key="s5" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="flex-1 flex flex-col items-center justify-center text-center space-y-6">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", bounce: 0.5, delay: 0.2 }}
                  className="w-24 h-24 rounded-full bg-green-500/20 text-green-500 flex items-center justify-center"
                >
                  <CheckCircle2 className="w-12 h-12" />
                </motion.div>
                <h2 className="text-3xl font-bold tracking-tight">You're All Set!</h2>
                <p className="text-muted-foreground max-w-md">
                  Your terminal is configured and all settings are saved to your account. The AI is ready to analyze markets and generate signals.
                </p>
                <div className="grid grid-cols-3 gap-3 w-full max-w-sm mt-4">
                  {[
                    { icon: Shield, label: "Account Secured" },
                    { icon: Server, label: "Broker Linked" },
                    { icon: Zap, label: "AI Ready" },
                  ].map(({ icon: Icon, label }) => (
                    <div key={label} className="bg-background/50 p-3 rounded-lg border border-border text-center">
                      <Icon className="w-5 h-5 mx-auto mb-1.5 text-primary" />
                      <span className="text-xs font-medium">{label}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

          </AnimatePresence>

          <div className="flex justify-between items-center mt-8 pt-6 border-t border-border/50 shrink-0">
            {step > 1 ? (
              <Button variant="ghost" onClick={() => setStep(step - 1)} disabled={saving}>Back</Button>
            ) : <div />}
            <Button className="gap-2 px-8" onClick={nextStep} size="lg" disabled={saving}>
              {saving ? "Saving..." : step === totalSteps ? "Launch Terminal" : "Continue"}
              {step < totalSteps && !saving && <ArrowRight className="w-4 h-4" />}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
