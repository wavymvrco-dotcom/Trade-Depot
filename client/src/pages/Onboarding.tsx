import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "wouter";
import {
  Bot, LineChart, Shield, ArrowRight, CheckCircle2,
  Server, Zap, BookOpen, Wifi, WifiOff, Loader2,
  Monitor, Building2, CandlestickChart, Eye, EyeOff,
  AlertCircle, Key, PlugZap
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest } from "@/lib/queryClient";

type ConnectionStatus = "idle" | "testing" | "connected" | "failed";

interface BrokerForm {
  brokerType: string;
  mql5Account: string;
  mql5Password: string;
  brokerServer: string;
  brokerApiKey: string;
}

interface SetupData {
  tradingViewUser: string;
  perplexityApiKey: string;
  broker: BrokerForm;
  strategyDesc: string;
  strategyGoal: string;
  tradingStyle: string;
}

export default function Onboarding() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);

  const [brokerStatus, setBrokerStatus] = useState<ConnectionStatus>("idle");
  const [brokerMsg, setBrokerMsg] = useState("");
  const [perplexityStatus, setPerplexityStatus] = useState<ConnectionStatus>("idle");
  const [perplexityMsg, setPerplexityMsg] = useState("");

  const [setupData, setSetupData] = useState<SetupData>({
    tradingViewUser: "",
    perplexityApiKey: "",
    broker: {
      brokerType: "",
      mql5Account: "",
      mql5Password: "",
      brokerServer: "",
      brokerApiKey: "",
    },
    strategyDesc: "",
    strategyGoal: "balanced",
    tradingStyle: "swing",
  });

  const totalSteps = 5;

  const setBroker = (patch: Partial<BrokerForm>) =>
    setSetupData(d => ({ ...d, broker: { ...d.broker, ...patch } }));

  const testBrokerConnection = async () => {
    setBrokerStatus("testing");
    setBrokerMsg("");
    try {
      const res = await apiRequest("POST", "/api/settings/test-broker", setupData.broker);
      const data = await res.json();
      setBrokerStatus(data.connected ? "connected" : "failed");
      setBrokerMsg(data.message);
    } catch {
      setBrokerStatus("failed");
      setBrokerMsg("Connection error. Please try again.");
    }
  };

  const testPerplexityConnection = async () => {
    if (!setupData.perplexityApiKey) {
      setPerplexityMsg("Please enter your API key first.");
      setPerplexityStatus("failed");
      return;
    }
    setPerplexityStatus("testing");
    setPerplexityMsg("");
    try {
      const res = await apiRequest("POST", "/api/settings/test-perplexity", { apiKey: setupData.perplexityApiKey });
      const data = await res.json();
      setPerplexityStatus(data.connected ? "connected" : "failed");
      setPerplexityMsg(data.message);
    } catch {
      setPerplexityStatus("failed");
      setPerplexityMsg("Connection error. Please try again.");
    }
  };

  const completeSetup = async () => {
    setSaving(true);
    try {
      await apiRequest("POST", "/api/settings", {
        brokerType: setupData.broker.brokerType,
        mql5Account: setupData.broker.mql5Account,
        mql5Password: setupData.broker.mql5Password,
        brokerServer: setupData.broker.brokerServer,
        brokerApiKey: setupData.broker.brokerApiKey,
        brokerConnected: brokerStatus === "connected",
        tradingViewUser: setupData.tradingViewUser,
        perplexityApiKey: setupData.perplexityApiKey,
        perplexityConnected: perplexityStatus === "connected",
        notifications: true,
        autoTrade: false,
        riskMode: setupData.strategyGoal === "aggressive" ? "high" : setupData.strategyGoal === "conservative" ? "low" : "moderate",
      });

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

      localStorage.setItem("tradeai_onboarded", "true");
      toast({ title: "Setup Complete!", description: "Your terminal is ready.", className: "border-green-500/50" });
      setLocation("/");
    } catch (e: any) {
      toast({ title: "Save Failed", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const canProceedStep3 = brokerStatus === "connected";

  const nextStep = () => {
    if (step === 3 && !canProceedStep3) {
      toast({ title: "Connect a broker first", description: "Test your connection before continuing.", variant: "destructive" });
      return;
    }
    if (step < totalSteps) setStep(step + 1);
    else completeSetup();
  };

  const StatusBadge = ({ status, msg }: { status: ConnectionStatus; msg: string }) => {
    if (status === "idle") return null;
    return (
      <motion.div
        initial={{ opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        className={cn(
          "flex items-center gap-2 text-sm px-3 py-2 rounded-lg border mt-3",
          status === "testing" && "border-amber-500/30 bg-amber-500/10 text-amber-400",
          status === "connected" && "border-green-500/30 bg-green-500/10 text-green-400",
          status === "failed" && "border-red-500/30 bg-red-500/10 text-red-400",
        )}
      >
        {status === "testing" && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
        {status === "connected" && <CheckCircle2 className="w-4 h-4 shrink-0" />}
        {status === "failed" && <AlertCircle className="w-4 h-4 shrink-0" />}
        <span>{status === "testing" ? "Testing connection…" : msg}</span>
      </motion.div>
    );
  };

  const brokerOptions = [
    {
      id: "demo",
      icon: Monitor,
      title: "Demo Account",
      subtitle: "Paper Trading",
      desc: "$100,000 virtual balance. No real money. Perfect for testing.",
      badge: "Recommended for beginners",
      badgeColor: "text-green-400 bg-green-500/10 border-green-500/20",
    },
    {
      id: "mql5",
      icon: CandlestickChart,
      title: "MetaTrader 5",
      subtitle: "Live Trading via MQL5",
      desc: "Connect your MT5 account for real-market execution.",
      badge: "Most Popular",
      badgeColor: "text-blue-400 bg-blue-500/10 border-blue-500/20",
    },
    {
      id: "oanda",
      icon: Building2,
      title: "OANDA",
      subtitle: "Live Trading via API",
      desc: "Connect directly with your OANDA API key.",
      badge: "Regulated Broker",
      badgeColor: "text-violet-400 bg-violet-500/10 border-violet-500/20",
    },
    {
      id: "interactive",
      icon: Server,
      title: "Interactive Brokers",
      subtitle: "Live Trading via IBKR",
      desc: "Connect via IBKR Trader Workstation bridge.",
      badge: "Institutional Grade",
      badgeColor: "text-amber-400 bg-amber-500/10 border-amber-500/20",
    },
  ];

  return (
    <div className="min-h-[100dvh] w-screen bg-background flex flex-col items-center justify-center p-4 md:py-8 relative overflow-y-auto">
      <div className="fixed top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[128px] pointer-events-none" />
      <div className="fixed bottom-1/4 right-1/4 w-96 h-96 bg-accent/20 rounded-full blur-[128px] pointer-events-none" />

      <div className="w-full max-w-2xl bg-card/60 backdrop-blur-xl border border-border rounded-2xl shadow-2xl flex flex-col relative z-10 my-auto">
        {/* Progress bar */}
        <div className="flex h-1 bg-muted shrink-0 rounded-t-2xl overflow-hidden">
          <motion.div
            className="bg-primary h-full"
            animate={{ width: `${(step / totalSteps) * 100}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>

        {/* Step indicators */}
        <div className="flex items-center justify-between px-8 pt-5">
          {Array.from({ length: totalSteps }).map((_, i) => (
            <div key={i} className="flex items-center gap-1">
              <div className={cn(
                "w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all",
                step > i + 1 ? "bg-primary border-primary text-white" :
                step === i + 1 ? "border-primary text-primary" :
                "border-border text-muted-foreground"
              )}>
                {step > i + 1 ? <CheckCircle2 className="w-4 h-4" /> : i + 1}
              </div>
              {i < totalSteps - 1 && <div className={cn("w-10 md:w-16 h-0.5", step > i + 1 ? "bg-primary" : "bg-border")} />}
            </div>
          ))}
        </div>

        <div className="p-6 md:p-8 flex flex-col flex-1">
          <AnimatePresence mode="wait">

            {/* STEP 1 — Welcome */}
            {step === 1 && (
              <motion.div key="s1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="flex-1 flex flex-col">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center mb-6 shadow-lg shadow-primary/20">
                  <LineChart className="w-8 h-8 text-white" />
                </div>
                <h1 className="text-3xl md:text-4xl font-bold mb-3 tracking-tight">
                  Welcome{user?.username ? `, ${user.username}` : ""}!
                </h1>
                <p className="text-lg text-muted-foreground mb-6">
                  Let's get your AI trading terminal configured in a few quick steps.
                </p>
                <div className="bg-primary/8 border border-primary/20 rounded-xl p-5 space-y-3">
                  <h3 className="font-bold flex items-center gap-2 text-primary text-sm"><BookOpen className="w-4 h-4" /> What we'll set up</h3>
                  {[
                    { n: "1", t: "AI Integration", d: "Connect Perplexity for real-time market intelligence" },
                    { n: "2", t: "Brokerage Account", d: "Link your broker or use our demo trading environment" },
                    { n: "3", t: "AI Strategy Profile", d: "Set your risk tolerance and trading goals" },
                  ].map(item => (
                    <div key={item.n} className="flex items-start gap-3 text-sm">
                      <div className="w-6 h-6 rounded-full bg-primary/20 text-primary flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">{item.n}</div>
                      <div><span className="font-semibold text-foreground">{item.t}</span><span className="text-muted-foreground"> — {item.d}</span></div>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground mt-4 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" />
                  All credentials are encrypted and stored securely on your account only.
                </p>
              </motion.div>
            )}

            {/* STEP 2 — Perplexity AI */}
            {step === 2 && (
              <motion.div key="s2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="flex-1 flex flex-col">
                <div className="flex items-center gap-3 mb-1">
                  <div className="w-10 h-10 rounded-xl bg-violet-500/15 flex items-center justify-center">
                    <Bot className="w-5 h-5 text-violet-400" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold">Perplexity AI</h2>
                    <p className="text-xs text-muted-foreground">Real-time market intelligence engine</p>
                  </div>
                </div>

                <div className="mt-5 p-4 bg-violet-500/8 border border-violet-500/20 rounded-xl text-sm text-muted-foreground leading-relaxed">
                  Perplexity Pro enhances every AI signal with live news analysis, macro event scanning, and deep market research. Without it, signals use technical analysis only.
                </div>

                <div className="mt-5 space-y-2">
                  <Label className="font-semibold">Perplexity Pro API Key</Label>
                  <div className="relative">
                    <Input
                      type={showApiKey ? "text" : "password"}
                      placeholder="pplx-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                      className="h-12 bg-background/50 pr-24 font-mono text-sm"
                      value={setupData.perplexityApiKey}
                      onChange={(e) => {
                        setSetupData({ ...setupData, perplexityApiKey: e.target.value });
                        setPerplexityStatus("idle");
                      }}
                    />
                    <button
                      onClick={() => setShowApiKey(!showApiKey)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Get your key at <span className="text-primary font-medium">perplexity.ai/settings/api</span>. Requires a Pro subscription.
                  </p>
                </div>

                <Button
                  variant="outline"
                  className="mt-4 gap-2 w-full"
                  onClick={testPerplexityConnection}
                  disabled={perplexityStatus === "testing" || !setupData.perplexityApiKey}
                >
                  {perplexityStatus === "testing"
                    ? <><Loader2 className="w-4 h-4 animate-spin" /> Testing…</>
                    : <><PlugZap className="w-4 h-4" /> Test Connection</>}
                </Button>
                <StatusBadge status={perplexityStatus} msg={perplexityMsg} />

                {perplexityStatus !== "connected" && (
                  <button
                    className="mt-4 text-xs text-muted-foreground hover:text-foreground underline underline-offset-2 self-start transition-colors"
                    onClick={() => {
                      setSetupData({ ...setupData, perplexityApiKey: "" });
                      setPerplexityStatus("idle");
                      nextStep();
                    }}
                  >
                    Skip for now — use technical signals only
                  </button>
                )}
              </motion.div>
            )}

            {/* STEP 3 — Broker Connection */}
            {step === 3 && (
              <motion.div key="s3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="flex-1 flex flex-col">
                <div className="flex items-center gap-3 mb-1">
                  <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center">
                    <Wifi className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold">Brokerage Connection</h2>
                    <p className="text-xs text-muted-foreground">Choose how you want to trade</p>
                  </div>
                </div>

                {/* Broker type cards */}
                <div className="grid grid-cols-2 gap-3 mt-5">
                  {brokerOptions.map((opt) => (
                    <motion.button
                      key={opt.id}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => {
                        setBroker({ brokerType: opt.id });
                        setBrokerStatus("idle");
                        setBrokerMsg("");
                      }}
                      className={cn(
                        "p-4 rounded-xl border-2 text-left transition-all duration-150 flex flex-col gap-2",
                        setupData.broker.brokerType === opt.id
                          ? "border-primary bg-primary/8 shadow-lg shadow-primary/10"
                          : "border-border bg-card/40 hover:border-primary/50 hover:bg-muted/30"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <opt.icon className={cn("w-5 h-5 shrink-0 mt-0.5", setupData.broker.brokerType === opt.id ? "text-primary" : "text-muted-foreground")} />
                        {setupData.broker.brokerType === opt.id && (
                          <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                        )}
                      </div>
                      <div>
                        <p className="font-bold text-sm">{opt.title}</p>
                        <p className="text-[11px] text-muted-foreground">{opt.subtitle}</p>
                      </div>
                      <span className={cn("text-[10px] font-semibold px-2 py-0.5 rounded-full border w-fit", opt.badgeColor)}>
                        {opt.badge}
                      </span>
                    </motion.button>
                  ))}
                </div>

                {/* Credential fields per broker */}
                <AnimatePresence mode="wait">
                  {setupData.broker.brokerType === "demo" && (
                    <motion.div key="demo" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mt-4 p-4 bg-green-500/8 border border-green-500/20 rounded-xl">
                      <p className="text-sm font-semibold text-green-400 flex items-center gap-2 mb-1"><Monitor className="w-4 h-4" /> Paper Trading Mode</p>
                      <p className="text-xs text-muted-foreground">You'll start with $100,000 in virtual funds. All trades are simulated — zero risk, full experience. You can connect a real broker anytime from Settings.</p>
                    </motion.div>
                  )}

                  {setupData.broker.brokerType === "mql5" && (
                    <motion.div key="mql5" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mt-4 space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold">MT5 Account Number</Label>
                          <Input placeholder="12345678" className="h-11 bg-background/50" value={setupData.broker.mql5Account} onChange={(e) => { setBroker({ mql5Account: e.target.value }); setBrokerStatus("idle"); }} />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold">Broker Server</Label>
                          <Input placeholder="ICMarkets-Demo" className="h-11 bg-background/50" value={setupData.broker.brokerServer} onChange={(e) => { setBroker({ brokerServer: e.target.value }); setBrokerStatus("idle"); }} />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">Investor Password</Label>
                        <div className="relative">
                          <Input type={showPass ? "text" : "password"} placeholder="••••••••" className="h-11 bg-background/50 pr-10" value={setupData.broker.mql5Password} onChange={(e) => { setBroker({ mql5Password: e.target.value }); setBrokerStatus("idle"); }} />
                          <button onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                            {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                        <p className="text-[11px] text-muted-foreground">Use the read-only Investor Password, not your master password.</p>
                      </div>
                    </motion.div>
                  )}

                  {(setupData.broker.brokerType === "oanda" || setupData.broker.brokerType === "interactive") && (
                    <motion.div key="api" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mt-4 space-y-1.5">
                      <Label className="text-xs font-semibold">{setupData.broker.brokerType === "oanda" ? "OANDA API Key" : "IBKR API Key"}</Label>
                      <div className="relative">
                        <Input
                          type={showPass ? "text" : "password"}
                          placeholder={setupData.broker.brokerType === "oanda" ? "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" : "Enter your IBKR API key"}
                          className="h-11 bg-background/50 pr-10 font-mono text-sm"
                          value={setupData.broker.brokerApiKey}
                          onChange={(e) => { setBroker({ brokerApiKey: e.target.value }); setBrokerStatus("idle"); }}
                        />
                        <button onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                          {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Test connection button */}
                {setupData.broker.brokerType && (
                  <Button
                    className={cn("mt-4 gap-2 w-full", brokerStatus === "connected" ? "bg-green-600 hover:bg-green-700" : "")}
                    onClick={testBrokerConnection}
                    disabled={brokerStatus === "testing"}
                  >
                    {brokerStatus === "testing" ? <><Loader2 className="w-4 h-4 animate-spin" /> Connecting…</>
                      : brokerStatus === "connected" ? <><CheckCircle2 className="w-4 h-4" /> Connected — Click Continue</>
                      : <><Wifi className="w-4 h-4" /> Test Connection</>}
                  </Button>
                )}
                <StatusBadge status={brokerStatus} msg={brokerMsg} />
              </motion.div>
            )}

            {/* STEP 4 — AI Strategy Profiler */}
            {step === 4 && (
              <motion.div key="s4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="flex-1 flex flex-col">
                <div className="flex items-center gap-3 mb-1">
                  <div className="w-10 h-10 rounded-xl bg-accent/15 flex items-center justify-center">
                    <Bot className="w-5 h-5 text-accent" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold">AI Strategy Profiler</h2>
                    <p className="text-xs text-muted-foreground">Customize the AI to match how you trade</p>
                  </div>
                </div>
                <div className="mt-5 space-y-5">
                  <div className="space-y-2">
                    <Label className="font-semibold">Primary Trading Goal</Label>
                    <Select value={setupData.strategyGoal} onValueChange={(v) => setSetupData({ ...setupData, strategyGoal: v })}>
                      <SelectTrigger className="h-12 bg-background/50"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="aggressive">Aggressive Growth — High Risk, High Reward</SelectItem>
                        <SelectItem value="balanced">Balanced Growth — Medium Risk</SelectItem>
                        <SelectItem value="conservative">Capital Preservation — Low Risk</SelectItem>
                        <SelectItem value="income">Consistent Daily Income</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold">Preferred Trading Style</Label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: "scalp", label: "Scalping", sub: "Minutes–Hours" },
                        { id: "day", label: "Day Trading", sub: "Intraday" },
                        { id: "swing", label: "Swing Trading", sub: "Days–Weeks" },
                      ].map(s => (
                        <button
                          key={s.id}
                          onClick={() => setSetupData({ ...setupData, tradingStyle: s.id })}
                          className={cn(
                            "p-3 rounded-xl border-2 text-center transition-all",
                            setupData.tradingStyle === s.id ? "border-primary bg-primary/8" : "border-border hover:border-primary/50"
                          )}
                        >
                          <p className="font-semibold text-sm">{s.label}</p>
                          <p className="text-[11px] text-muted-foreground">{s.sub}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold flex items-center justify-between">
                      <span>AI Focus Instructions</span>
                      <span className="text-xs text-muted-foreground font-normal">Optional</span>
                    </Label>
                    <Textarea
                      placeholder="e.g. Focus on EURUSD and GBPUSD. Look for breakout patterns and MACD crossovers. Avoid high-impact news windows."
                      className="h-24 resize-none bg-background/50 text-sm"
                      value={setupData.strategyDesc}
                      onChange={(e) => setSetupData({ ...setupData, strategyDesc: e.target.value })}
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {/* STEP 5 — All Done */}
            {step === 5 && (
              <motion.div key="s5" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="flex-1 flex flex-col items-center justify-center text-center space-y-5 py-4">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", bounce: 0.5, delay: 0.2 }}
                  className="w-24 h-24 rounded-full bg-green-500/20 text-green-500 flex items-center justify-center"
                >
                  <CheckCircle2 className="w-12 h-12" />
                </motion.div>
                <div>
                  <h2 className="text-3xl font-bold tracking-tight">You're All Set!</h2>
                  <p className="text-muted-foreground max-w-md mt-2 text-sm">
                    Your account is configured and all credentials are saved securely. The AI is ready to analyze markets and generate signals.
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-3 w-full max-w-sm mt-2">
                  {[
                    { icon: Shield, label: "Account Secured", active: true },
                    { icon: Wifi, label: brokerStatus === "connected" ? "Broker Connected" : "Demo Mode", active: true },
                    { icon: Zap, label: perplexityStatus === "connected" ? "AI Enhanced" : "AI Ready", active: true },
                  ].map(({ icon: Icon, label }) => (
                    <div key={label} className="bg-background/50 p-3 rounded-xl border border-border text-center">
                      <Icon className="w-5 h-5 mx-auto mb-1.5 text-primary" />
                      <span className="text-xs font-medium">{label}</span>
                    </div>
                  ))}
                </div>
                <div className="w-full max-w-sm p-4 bg-muted/30 rounded-xl border border-border text-left space-y-2 text-xs text-muted-foreground">
                  <p className="font-semibold text-foreground text-sm">Your setup summary</p>
                  <div className="flex justify-between"><span>Broker</span><span className="font-medium text-foreground capitalize">{setupData.broker.brokerType || "—"}</span></div>
                  <div className="flex justify-between"><span>Perplexity AI</span><span className={perplexityStatus === "connected" ? "text-green-400 font-medium" : "font-medium text-foreground"}>{perplexityStatus === "connected" ? "Connected" : "Technical signals only"}</span></div>
                  <div className="flex justify-between"><span>Strategy</span><span className="font-medium text-foreground capitalize">{setupData.strategyGoal} {setupData.tradingStyle}</span></div>
                </div>
              </motion.div>
            )}

          </AnimatePresence>

          <div className="flex justify-between items-center mt-6 pt-5 border-t border-border/50 shrink-0">
            {step > 1 ? (
              <Button variant="ghost" onClick={() => setStep(step - 1)} disabled={saving}>Back</Button>
            ) : <div />}
            <Button
              className="gap-2 px-8"
              onClick={nextStep}
              size="lg"
              disabled={saving || (step === 3 && !canProceedStep3)}
            >
              {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</>
                : step === totalSteps ? "Launch Terminal"
                : step === 3 && !canProceedStep3 ? "Test Connection First"
                : "Continue"}
              {step < totalSteps && !saving && step !== 3 && <ArrowRight className="w-4 h-4" />}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
