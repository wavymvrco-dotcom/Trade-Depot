import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "wouter";
import {
  Bot, LineChart, Shield, ArrowRight, CheckCircle2, Server,
  BookOpen, Wifi, Loader2, Monitor, Building2, CandlestickChart,
  Eye, EyeOff, AlertCircle, PlugZap, Lock, Zap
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

type CS = "idle" | "testing" | "connected" | "failed";

const AI_PROVIDERS = [
  {
    id: "openai",
    name: "OpenAI",
    model: "GPT-4o",
    color: "text-emerald-400",
    bg: "bg-emerald-500/10 border-emerald-500/25",
    selectedBg: "border-emerald-500 bg-emerald-500/10",
    placeholder: "sk-proj-...",
    hint: "platform.openai.com → API Keys",
    logo: "🤖",
  },
  {
    id: "anthropic",
    name: "Anthropic",
    model: "Claude 3.5",
    color: "text-amber-400",
    bg: "bg-amber-500/10 border-amber-500/25",
    selectedBg: "border-amber-500 bg-amber-500/10",
    placeholder: "sk-ant-...",
    hint: "console.anthropic.com → API Keys",
    logo: "🧠",
  },
  {
    id: "gemini",
    name: "Google Gemini",
    model: "Gemini 1.5 Pro",
    color: "text-blue-400",
    bg: "bg-blue-500/10 border-blue-500/25",
    selectedBg: "border-blue-500 bg-blue-500/10",
    placeholder: "AIzaSy...",
    hint: "aistudio.google.com → Get API key",
    logo: "✨",
  },
  {
    id: "groq",
    name: "Groq",
    model: "Llama 3.1 70B",
    color: "text-orange-400",
    bg: "bg-orange-500/10 border-orange-500/25",
    selectedBg: "border-orange-500 bg-orange-500/10",
    placeholder: "gsk_...",
    hint: "console.groq.com → API Keys",
    logo: "⚡",
  },
  {
    id: "perplexity",
    name: "Perplexity",
    model: "Sonar Online",
    color: "text-violet-400",
    bg: "bg-violet-500/10 border-violet-500/25",
    selectedBg: "border-violet-500 bg-violet-500/10",
    placeholder: "pplx-...",
    hint: "perplexity.ai/settings/api",
    logo: "🔍",
  },
];

const BROKER_OPTIONS = [
  { id: "demo", Icon: Monitor, title: "Demo Account", sub: "Paper Trading", desc: "$100,000 virtual balance. Zero risk.", badge: "Start Here", badgeCls: "text-green-400 bg-green-500/10 border-green-500/25" },
  { id: "mql5", Icon: CandlestickChart, title: "MetaTrader 5", sub: "Live via MQL5", desc: "Connect your MT5 account.", badge: "Most Popular", badgeCls: "text-blue-400 bg-blue-500/10 border-blue-500/25" },
  { id: "oanda", Icon: Building2, title: "OANDA", sub: "Live via API", desc: "Connect with your OANDA API key.", badge: "Regulated", badgeCls: "text-violet-400 bg-violet-500/10 border-violet-500/25" },
  { id: "interactive", Icon: Server, title: "IBKR", sub: "Interactive Brokers", desc: "Connect via IBKR Client Portal.", badge: "Institutional", badgeCls: "text-amber-400 bg-amber-500/10 border-amber-500/25" },
];

export default function Onboarding() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [showPass, setShowPass] = useState(false);

  // AI provider state
  const [selectedProvider, setSelectedProvider] = useState("");
  const [aiApiKey, setAiApiKey] = useState("");
  const [showAiKey, setShowAiKey] = useState(false);
  const [aiStatus, setAiStatus] = useState<CS>("idle");
  const [aiMsg, setAiMsg] = useState("");
  const [aiModel, setAiModel] = useState("");

  // Broker state
  const [brokerType, setBrokerType] = useState("demo");
  const [mql5Account, setMql5Account] = useState("");
  const [mql5Password, setMql5Password] = useState("");
  const [brokerServer, setBrokerServer] = useState("");
  const [brokerApiKey, setBrokerApiKey] = useState("");
  const [brokerStatus, setBrokerStatus] = useState<CS>("idle");
  const [brokerMsg, setBrokerMsg] = useState("");

  // Strategy state
  const [strategyGoal, setStrategyGoal] = useState("balanced");
  const [tradingStyle, setTradingStyle] = useState("swing");
  const [strategyDesc, setStrategyDesc] = useState("");

  const totalSteps = 5;

  // Step 2: must pick a provider AND connect it
  const aiStepDone = aiStatus === "connected";
  // Step 3: must connect broker
  const brokerStepDone = brokerStatus === "connected";

  const canProceed = () => {
    if (step === 2) return aiStepDone;
    if (step === 3) return brokerStepDone;
    return true;
  };

  const testAi = async () => {
    if (!selectedProvider) { setAiMsg("Select an AI provider first."); setAiStatus("failed"); return; }
    if (!aiApiKey.trim()) { setAiMsg("Enter your API key."); setAiStatus("failed"); return; }
    setAiStatus("testing"); setAiMsg(""); setAiModel("");
    try {
      const res = await apiRequest("POST", "/api/settings/test-ai", { provider: selectedProvider, apiKey: aiApiKey.trim() });
      const data = await res.json();
      setAiStatus(data.connected ? "connected" : "failed");
      setAiMsg(data.message);
      if (data.model) setAiModel(data.model);
    } catch { setAiStatus("failed"); setAiMsg("Network error. Check your connection."); }
  };

  const testBroker = async () => {
    setBrokerStatus("testing"); setBrokerMsg("");
    try {
      const res = await apiRequest("POST", "/api/settings/test-broker", { brokerType, mql5Account, mql5Password, brokerServer, brokerApiKey });
      const data = await res.json();
      setBrokerStatus(data.connected ? "connected" : "failed");
      setBrokerMsg(data.message);
    } catch { setBrokerStatus("failed"); setBrokerMsg("Network error."); }
  };

  const handleNext = () => {
    if (!canProceed()) {
      if (step === 2) toast({ title: "Connection required", description: "Test your AI provider connection before continuing.", variant: "destructive" });
      if (step === 3) toast({ title: "Connection required", description: "Test your brokerage connection before continuing.", variant: "destructive" });
      return;
    }
    if (step < totalSteps) setStep(s => s + 1);
    else finishSetup();
  };

  const finishSetup = async () => {
    setSaving(true);
    try {
      // Build the AI key patch based on selected provider
      const aiPatch: any = { selectedAiProvider: selectedProvider };
      if (selectedProvider === "openai") aiPatch.openaiApiKey = aiApiKey;
      else if (selectedProvider === "anthropic") aiPatch.anthropicApiKey = aiApiKey;
      else if (selectedProvider === "gemini") aiPatch.geminiApiKey = aiApiKey;
      else if (selectedProvider === "groq") aiPatch.groqApiKey = aiApiKey;
      else if (selectedProvider === "perplexity") aiPatch.perplexityApiKey = aiApiKey;

      await apiRequest("POST", "/api/settings", {
        ...aiPatch,
        brokerType,
        mql5Account,
        mql5Password,
        brokerServer,
        brokerApiKey,
        brokerConnected: brokerStatus === "connected",
        notifications: true,
        autoTrade: false,
        riskMode: strategyGoal === "aggressive" ? "high" : strategyGoal === "conservative" ? "low" : "moderate",
      });

      await apiRequest("POST", "/api/strategies", {
        name: `${strategyGoal.charAt(0).toUpperCase() + strategyGoal.slice(1)} ${tradingStyle.charAt(0).toUpperCase() + tradingStyle.slice(1)} Strategy`,
        goal: strategyGoal, style: tradingStyle,
        description: strategyDesc || "AI-generated strategy based on your preferences.",
        riskPercent: strategyGoal === "aggressive" ? 3.0 : strategyGoal === "conservative" ? 1.0 : 2.0,
        maxPositions: strategyGoal === "aggressive" ? 5 : 3,
        rrRatio: 2.5, isActive: true,
      });

      localStorage.setItem("tradeai_onboarded", "true");
      toast({ title: "Setup complete!", className: "border-green-500/50" });
      setLocation("/");
    } catch (e: any) {
      toast({ title: "Save failed", description: e.message, variant: "destructive" });
    } finally { setSaving(false); }
  };

  // Shared components
  const FeedbackBar = ({ status, msg }: { status: CS; msg: string }) => {
    if (status === "idle" || !msg) return null;
    return (
      <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
        className={cn("flex items-start gap-2 text-xs px-3 py-2.5 rounded-lg border mt-2",
          status === "connected" && "bg-green-500/8 border-green-500/25 text-green-400",
          status === "failed" && "bg-red-500/8 border-red-500/25 text-red-400",
          status === "testing" && "bg-amber-500/8 border-amber-500/25 text-amber-400",
        )}>
        {status === "connected" && <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />}
        {status === "failed" && <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />}
        {msg}
      </motion.div>
    );
  };

  const providerInfo = AI_PROVIDERS.find(p => p.id === selectedProvider);

  return (
    <div className="min-h-[100dvh] w-screen bg-background flex flex-col items-center justify-center p-4 relative overflow-y-auto">
      <div className="fixed top-1/3 left-1/4 w-96 h-96 bg-primary/15 rounded-full blur-[120px] pointer-events-none" />
      <div className="fixed bottom-1/3 right-1/4 w-96 h-96 bg-accent/15 rounded-full blur-[120px] pointer-events-none" />

      <div className="w-full max-w-2xl bg-card/60 backdrop-blur-xl border border-border rounded-2xl shadow-2xl relative z-10 my-auto overflow-hidden">
        {/* Progress bar */}
        <div className="h-1 bg-muted">
          <motion.div className="h-full bg-primary" animate={{ width: `${(step / totalSteps) * 100}%` }} transition={{ duration: 0.3 }} />
        </div>

        {/* Step dots */}
        <div className="flex items-center justify-between px-8 pt-5 pb-1">
          {Array.from({ length: totalSteps }).map((_, i) => (
            <div key={i} className="flex items-center gap-1">
              <div className={cn(
                "w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all duration-200",
                step > i + 1 ? "bg-primary border-primary text-white" :
                step === i + 1 ? "border-primary text-primary bg-primary/10" :
                "border-border text-muted-foreground",
              )}>
                {step > i + 1 ? <CheckCircle2 className="w-4 h-4" /> : i + 1}
              </div>
              {i < totalSteps - 1 && <div className={cn("h-0.5 w-10 md:w-16 transition-colors", step > i + 1 ? "bg-primary" : "bg-border")} />}
            </div>
          ))}
        </div>

        <div className="p-6 md:p-8">
          <AnimatePresence mode="wait">

            {/* ─── STEP 1: Welcome ─── */}
            {step === 1 && (
              <motion.div key="s1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-5">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/25">
                  <LineChart className="w-7 h-7 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold tracking-tight">Welcome{user?.username ? `, ${user.username}` : ""}!</h1>
                  <p className="text-muted-foreground mt-1.5">Configure your AI trading terminal in 3 quick steps.</p>
                </div>
                <div className="bg-primary/8 border border-primary/20 rounded-xl p-5 space-y-3">
                  <p className="text-sm font-semibold flex items-center gap-2 text-primary"><BookOpen className="w-4 h-4" />What we'll set up</p>
                  {[
                    { n: "1", t: "AI Provider", d: "Connect your AI service for market intelligence" },
                    { n: "2", t: "Brokerage", d: "Link your broker or use demo paper trading" },
                    { n: "3", t: "Strategy Profile", d: "Set your risk level and trading preferences" },
                  ].map(x => (
                    <div key={x.n} className="flex items-start gap-3 text-sm">
                      <div className="w-6 h-6 rounded-full bg-primary/20 text-primary flex items-center justify-center text-xs font-bold shrink-0">{x.n}</div>
                      <div><span className="font-semibold">{x.t}</span><span className="text-muted-foreground"> — {x.d}</span></div>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" /> All credentials encrypted and stored only on your account.
                </p>
              </motion.div>
            )}

            {/* ─── STEP 2: AI Provider ─── */}
            {step === 2 && (
              <motion.div key="s2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                <div>
                  <h2 className="text-2xl font-bold">Connect Your AI Provider</h2>
                  <p className="text-muted-foreground text-sm mt-1">Choose one to power your AI trade signals. You can add more later in Settings.</p>
                </div>

                {/* Provider grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {AI_PROVIDERS.map(p => (
                    <motion.button
                      key={p.id}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => { setSelectedProvider(p.id); setAiStatus("idle"); setAiMsg(""); setAiApiKey(""); }}
                      className={cn(
                        "p-3.5 rounded-xl border-2 text-left transition-all duration-150",
                        selectedProvider === p.id ? p.selectedBg : "border-border bg-card/40 hover:border-primary/40 hover:bg-muted/20"
                      )}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xl">{p.logo}</span>
                        {selectedProvider === p.id && <CheckCircle2 className={cn("w-4 h-4", p.color)} />}
                      </div>
                      <p className="font-semibold text-sm">{p.name}</p>
                      <p className={cn("text-xs font-medium", p.color)}>{p.model}</p>
                    </motion.button>
                  ))}
                </div>

                {/* Key input — only shows once provider selected */}
                <AnimatePresence>
                  {selectedProvider && (
                    <motion.div key="keyinput" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="space-y-3 overflow-hidden">
                      <div className="space-y-1.5">
                        <Label className="font-semibold text-sm">{providerInfo?.name} API Key</Label>
                        <div className="relative">
                          <Input
                            type={showAiKey ? "text" : "password"}
                            placeholder={providerInfo?.placeholder}
                            value={aiApiKey}
                            onChange={e => { setAiApiKey(e.target.value); setAiStatus("idle"); setAiMsg(""); }}
                            className="h-11 bg-background/60 font-mono text-sm pr-10"
                            data-testid="input-ai-key"
                          />
                          <button onClick={() => setShowAiKey(!showAiKey)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                            {showAiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                        <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                          <span>Get your key at</span>
                          <span className="text-primary font-medium">{providerInfo?.hint}</span>
                        </p>
                      </div>

                      <Button
                        onClick={testAi}
                        disabled={aiStatus === "testing" || !aiApiKey.trim()}
                        className={cn("w-full gap-2", aiStatus === "connected" && "bg-green-600 hover:bg-green-700")}
                        data-testid="button-test-ai"
                      >
                        {aiStatus === "testing" ? <><Loader2 className="w-4 h-4 animate-spin" /> Connecting to {providerInfo?.name}…</>
                          : aiStatus === "connected" ? <><CheckCircle2 className="w-4 h-4" /> Connected — Continue</>
                          : <><PlugZap className="w-4 h-4" /> Test Connection</>}
                      </Button>
                      <FeedbackBar status={aiStatus} msg={aiMsg} />

                      {aiStatus === "connected" && aiModel && (
                        <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/30 px-3 py-2 rounded-lg border border-border">
                          <Zap className="w-3.5 h-3.5 text-primary" />
                          Active model: <span className="font-mono font-semibold text-foreground">{aiModel}</span>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

                {!selectedProvider && (
                  <p className="text-xs text-amber-500 flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    Select a provider above, enter your API key, then click Test Connection to continue.
                  </p>
                )}
              </motion.div>
            )}

            {/* ─── STEP 3: Broker ─── */}
            {step === 3 && (
              <motion.div key="s3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                <div>
                  <h2 className="text-2xl font-bold">Connect Brokerage</h2>
                  <p className="text-muted-foreground text-sm mt-1">Choose your trading platform. You must test the connection before continuing.</p>
                </div>

                {/* Broker cards */}
                <div className="grid grid-cols-2 gap-2">
                  {BROKER_OPTIONS.map(opt => (
                    <motion.button key={opt.id} whileTap={{ scale: 0.97 }}
                      onClick={() => { setBrokerType(opt.id); setBrokerStatus("idle"); setBrokerMsg(""); }}
                      className={cn("p-3.5 rounded-xl border-2 text-left transition-all",
                        brokerType === opt.id ? "border-primary bg-primary/8" : "border-border bg-card/40 hover:border-primary/40"
                      )}>
                      <div className="flex items-start justify-between mb-2">
                        <opt.Icon className={cn("w-5 h-5", brokerType === opt.id ? "text-primary" : "text-muted-foreground")} />
                        {brokerType === opt.id && <CheckCircle2 className="w-4 h-4 text-primary" />}
                      </div>
                      <p className="font-bold text-sm">{opt.title}</p>
                      <p className="text-[11px] text-muted-foreground mb-1.5">{opt.sub}</p>
                      <span className={cn("text-[10px] font-semibold px-2 py-0.5 rounded-full border", opt.badgeCls)}>{opt.badge}</span>
                    </motion.button>
                  ))}
                </div>

                {/* Credential fields */}
                <AnimatePresence mode="wait">
                  {brokerType === "demo" && (
                    <motion.div key="demo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      className="p-4 bg-green-500/8 border border-green-500/20 rounded-xl text-sm">
                      <p className="font-semibold text-green-400 mb-1 flex items-center gap-1.5"><Monitor className="w-4 h-4" />Paper Trading Mode</p>
                      <p className="text-muted-foreground text-xs">Start with $100,000 virtual balance. All trades are simulated — no real money at risk. You can connect a real broker anytime from Settings.</p>
                    </motion.div>
                  )}
                  {brokerType === "mql5" && (
                    <motion.div key="mql5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1"><Label className="text-xs text-muted-foreground font-semibold">Account Number</Label>
                          <Input placeholder="12345678" value={mql5Account} onChange={e => { setMql5Account(e.target.value); setBrokerStatus("idle"); }} className="h-10 bg-background/60 text-sm" /></div>
                        <div className="space-y-1"><Label className="text-xs text-muted-foreground font-semibold">Server</Label>
                          <Input placeholder="ICMarkets-Demo" value={brokerServer} onChange={e => { setBrokerServer(e.target.value); setBrokerStatus("idle"); }} className="h-10 bg-background/60 text-sm" /></div>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground font-semibold">Investor Password (read-only)</Label>
                        <div className="relative">
                          <Input type={showPass ? "text" : "password"} placeholder="••••••••" value={mql5Password}
                            onChange={e => { setMql5Password(e.target.value); setBrokerStatus("idle"); }}
                            className="h-10 bg-background/60 text-sm pr-9" />
                          <button onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                            {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                  {(brokerType === "oanda" || brokerType === "interactive") && (
                    <motion.div key="api" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-1">
                      <Label className="text-xs text-muted-foreground font-semibold">{brokerType === "oanda" ? "OANDA API Key" : "IBKR API Key"}</Label>
                      <div className="relative">
                        <Input type={showPass ? "text" : "password"} placeholder="Enter API key" value={brokerApiKey}
                          onChange={e => { setBrokerApiKey(e.target.value); setBrokerStatus("idle"); }}
                          className="h-10 bg-background/60 font-mono text-sm pr-9" />
                        <button onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                          {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <Button onClick={testBroker} disabled={brokerStatus === "testing"}
                  className={cn("w-full gap-2", brokerStatus === "connected" && "bg-green-600 hover:bg-green-700")}>
                  {brokerStatus === "testing" ? <><Loader2 className="w-4 h-4 animate-spin" />Connecting…</>
                    : brokerStatus === "connected" ? <><CheckCircle2 className="w-4 h-4" />Connected — Continue</>
                    : <><Wifi className="w-4 h-4" />Test Connection</>}
                </Button>
                <FeedbackBar status={brokerStatus} msg={brokerMsg} />

                {brokerStatus !== "connected" && (
                  <p className="text-xs text-amber-500 flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    You must test and verify the connection before continuing.
                  </p>
                )}
              </motion.div>
            )}

            {/* ─── STEP 4: Strategy ─── */}
            {step === 4 && (
              <motion.div key="s4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-5">
                <div>
                  <h2 className="text-2xl font-bold">AI Strategy Profile</h2>
                  <p className="text-muted-foreground text-sm mt-1">Configure the AI to match how you want to trade.</p>
                </div>
                <div className="space-y-2">
                  <Label className="font-semibold">Primary Goal</Label>
                  <Select value={strategyGoal} onValueChange={setStrategyGoal}>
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
                  <Label className="font-semibold">Trading Style</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {[{ id: "scalp", l: "Scalping", s: "Minutes–Hours" }, { id: "day", l: "Day Trading", s: "Intraday" }, { id: "swing", l: "Swing", s: "Days–Weeks" }].map(x => (
                      <button key={x.id} onClick={() => setTradingStyle(x.id)}
                        className={cn("p-3 rounded-xl border-2 text-center transition-all",
                          tradingStyle === x.id ? "border-primary bg-primary/8" : "border-border hover:border-primary/40"
                        )}>
                        <p className="font-semibold text-sm">{x.l}</p>
                        <p className="text-[11px] text-muted-foreground">{x.s}</p>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="font-semibold flex justify-between"><span>AI Focus Instructions</span><span className="text-xs text-muted-foreground font-normal">Optional</span></Label>
                  <Textarea placeholder="e.g. Focus on EURUSD. Look for breakout patterns. Avoid high-impact news windows." className="h-24 resize-none bg-background/50 text-sm" value={strategyDesc} onChange={e => setStrategyDesc(e.target.value)} />
                </div>
              </motion.div>
            )}

            {/* ─── STEP 5: Done ─── */}
            {step === 5 && (
              <motion.div key="s5" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="flex flex-col items-center text-center space-y-5 py-4">
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", bounce: 0.5, delay: 0.2 }}
                  className="w-20 h-20 rounded-full bg-green-500/20 flex items-center justify-center">
                  <CheckCircle2 className="w-10 h-10 text-green-500" />
                </motion.div>
                <div>
                  <h2 className="text-3xl font-bold">All Set!</h2>
                  <p className="text-muted-foreground text-sm mt-2 max-w-sm">Your terminal is configured. The AI is ready to analyze markets and generate signals.</p>
                </div>
                <div className="grid grid-cols-3 gap-3 w-full max-w-sm">
                  {[
                    { icon: Shield, label: "Account Secured" },
                    { icon: Wifi, label: brokerStatus === "connected" ? "Broker Connected" : "Demo Active" },
                    { icon: Bot, label: aiStatus === "connected" ? `${providerInfo?.name || "AI"} Connected` : "AI Ready" },
                  ].map(({ icon: Icon, label }) => (
                    <div key={label} className="bg-background/50 p-3 rounded-xl border border-border text-center">
                      <Icon className="w-5 h-5 mx-auto mb-1.5 text-primary" />
                      <span className="text-xs font-medium">{label}</span>
                    </div>
                  ))}
                </div>
                <div className="w-full max-w-sm bg-muted/30 rounded-xl border border-border p-4 text-left space-y-2 text-xs">
                  <p className="font-semibold text-sm text-foreground">Your setup</p>
                  {[
                    { k: "AI Provider", v: providerInfo ? `${providerInfo.name} (${providerInfo.model})` : "—" },
                    { k: "Broker", v: BROKER_OPTIONS.find(b => b.id === brokerType)?.title || brokerType },
                    { k: "Strategy", v: `${strategyGoal} · ${tradingStyle}` },
                  ].map(row => (
                    <div key={row.k} className="flex justify-between">
                      <span className="text-muted-foreground">{row.k}</span>
                      <span className="font-medium text-foreground capitalize">{row.v}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

          </AnimatePresence>

          {/* Navigation */}
          <div className="flex justify-between items-center mt-6 pt-5 border-t border-border/50">
            {step > 1
              ? <Button variant="ghost" onClick={() => setStep(s => s - 1)} disabled={saving}>Back</Button>
              : <div />}
            <Button
              size="lg"
              onClick={handleNext}
              disabled={saving || !canProceed()}
              className={cn("gap-2 px-8 transition-all",
                !canProceed() && step > 1 && "opacity-60 cursor-not-allowed"
              )}
            >
              {saving ? <><Loader2 className="w-4 h-4 animate-spin" />Saving…</>
                : step === totalSteps ? "Launch Terminal"
                : !canProceed() && step === 2 ? "Test AI Connection First"
                : !canProceed() && step === 3 ? "Test Broker First"
                : <><span>Continue</span><ArrowRight className="w-4 h-4" /></>}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
