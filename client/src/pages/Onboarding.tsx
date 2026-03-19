import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "wouter";
import { 
  Bot, 
  LineChart, 
  Shield, 
  ArrowRight, 
  CheckCircle2,
  Server,
  Zap,
  BookOpen,
  User,
  Database
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useToast } from "@/hooks/use-toast";

export default function Onboarding() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  
  const [setupData, setSetupData] = useState({
    name: "",
    email: "",
    password: "",
    tradingViewUser: "",
    tradingViewPass: "",
    broker: "mql5",
    mql5User: "",
    mql5Pass: "",
    apiKey: "",
    aiApiKey: "",
    strategyDesc: "",
    strategyGoal: "",
    tradingStyle: "",
    notifyFrequency: "all"
  });

  const completeSetup = () => {
    localStorage.setItem("tradeai_onboarded", "true");
    setLocation("/");
  };

  const nextStep = () => {
    if (step === 2 && (!setupData.name || !setupData.email)) {
      toast({ title: "Required", description: "Please enter your details to create an account.", variant: "destructive" });
      return;
    }
    if (step === 3 && (!setupData.tradingViewUser || !setupData.tradingViewPass)) {
      toast({ title: "Connection Required", description: "TradingView connection is mandatory for real-time market data to function.", variant: "destructive" });
      return;
    }
    
    if (step < 6) setStep(step + 1);
    else completeSetup();
  };

  return (
    <div className="min-h-[100dvh] w-screen bg-background flex flex-col items-center justify-center p-4 md:py-8 relative">
      {/* Background decorations */}
      <div className="fixed top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[128px] pointer-events-none" />
      <div className="fixed bottom-1/4 right-1/4 w-96 h-96 bg-accent/20 rounded-full blur-[128px] pointer-events-none" />

      <div className="w-full max-w-2xl bg-card/60 backdrop-blur-xl border border-border rounded-2xl shadow-2xl flex flex-col relative z-10 my-auto">
        
        {/* Progress Bar */}
        <div className="flex h-1 bg-muted shrink-0 rounded-t-2xl overflow-hidden">
          <motion.div 
            className="bg-primary h-full"
            initial={{ width: "16%" }}
            animate={{ width: `${(step / 6) * 100}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>

        <div className="p-6 md:p-10 flex flex-col flex-1">
          <AnimatePresence mode="wait">
            
            {step === 1 && (
              <motion.div 
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="flex-1 flex flex-col"
              >
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center mb-8 shadow-lg shadow-primary/20">
                  <LineChart className="w-8 h-8 text-white" />
                </div>
                <h1 className="text-3xl md:text-4xl font-bold mb-4 tracking-tight">Welcome to TradeAI</h1>
                <p className="text-lg text-muted-foreground mb-6">
                  Your fully autonomous AI trading terminal. Before we start analyzing the markets, we need to set up your environment.
                </p>
                
                <div className="bg-primary/10 border border-primary/20 rounded-lg p-5 mb-8 text-sm space-y-3">
                  <h3 className="font-bold flex items-center gap-2 text-primary">
                    <BookOpen className="w-5 h-5" />
                    How to use this app
                  </h3>
                  <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
                    <li><strong className="text-foreground">Step 1:</strong> Create your local account securely.</li>
                    <li><strong className="text-foreground">Step 2:</strong> Connect a data provider (like TradingView) so the AI has real-time prices and economic calendars.</li>
                    <li><strong className="text-foreground">Step 3:</strong> Link your brokerage (MQL5 or others) to allow autonomous trade execution.</li>
                    <li><strong className="text-foreground">Step 4:</strong> Define your strategy and AI limits. You can enhance analysis by plugging in a Perplexity Pro API key.</li>
                  </ul>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div 
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="flex-1 flex flex-col"
              >
                <div className="flex items-center gap-3 mb-2">
                  <User className="w-6 h-6 text-primary" />
                  <h2 className="text-2xl font-bold">Create Account</h2>
                </div>
                <p className="text-muted-foreground mb-8">Set up your local TradeAI profile. All data is encrypted.</p>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Full Name</Label>
                    <Input 
                      placeholder="Jane Doe" 
                      className="h-12 bg-background/50"
                      value={setupData.name}
                      onChange={(e) => setSetupData({...setupData, name: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Email Address</Label>
                    <Input 
                      type="email"
                      placeholder="jane@example.com" 
                      className="h-12 bg-background/50"
                      value={setupData.email}
                      onChange={(e) => setSetupData({...setupData, email: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Master Password</Label>
                    <Input 
                      type="password"
                      placeholder="Create a strong password" 
                      className="h-12 bg-background/50"
                      value={setupData.password}
                      onChange={(e) => setSetupData({...setupData, password: e.target.value})}
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div 
                key="step3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="flex-1 flex flex-col"
              >
                <div className="flex items-center gap-3 mb-2">
                  <Database className="w-6 h-6 text-accent" />
                  <h2 className="text-2xl font-bold">Essential Data Feeds</h2>
                </div>
                <p className="text-muted-foreground mb-6">
                  TradeAI requires external data feeds to function correctly. This ensures economic impacts, charts, and news are accurately based on real-time market data.
                </p>

                <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4 mb-6">
                  <h3 className="font-bold text-destructive mb-1 flex items-center gap-2">
                    <Zap className="w-4 h-4" /> Required Connection
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Please connect your TradingView account. Without live data, the AI cannot detect market upswings or downswings accurately.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>TradingView Username / Email</Label>
                    <Input 
                      placeholder="username" 
                      className="h-12 bg-background/50"
                      value={setupData.tradingViewUser}
                      onChange={(e) => setSetupData({...setupData, tradingViewUser: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2 mb-6">
                    <Label>TradingView Password</Label>
                    <Input 
                      type="password" 
                      placeholder="••••••••" 
                      className="h-12 bg-background/50"
                      value={setupData.tradingViewPass}
                      onChange={(e) => setSetupData({...setupData, tradingViewPass: e.target.value})}
                    />
                  </div>
                  
                  <div className="pt-4 border-t border-border">
                    <Label className="flex justify-between items-center mb-2">
                      <span className="flex items-center gap-2">
                        <Bot className="w-4 h-4 text-primary" />
                        Perplexity Pro API Key
                      </span>
                      <span className="text-xs text-muted-foreground font-normal">Highly Recommended</span>
                    </Label>
                    <Input 
                      type="password"
                      placeholder="pplx-..." 
                      className="h-12 bg-background/50 text-sm mb-2"
                      value={setupData.aiApiKey}
                      onChange={(e) => setSetupData({...setupData, aiApiKey: e.target.value})}
                    />
                    <p className="text-[10px] text-muted-foreground">Since you have a Pro subscription, provide your Perplexity API key to enhance the AI's deep market research and real-time news synthesis capabilities.</p>
                  </div>
                </div>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div 
                key="step4"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="flex-1 flex flex-col"
              >
                <div className="flex items-center gap-3 mb-2">
                  <Server className="w-6 h-6 text-primary" />
                  <h2 className="text-2xl font-bold">Connect Brokerage</h2>
                </div>
                <p className="text-muted-foreground mb-8">Select your trading platform for automated execution. We recommend the default MQL5 integration.</p>

                <div className="space-y-6">
                  {/* Broker Selection */}
                  <div className="space-y-3">
                    <Label>Brokerage Platform</Label>
                    <Select 
                      value={setupData.broker} 
                      onValueChange={(val) => setSetupData({...setupData, broker: val})}
                    >
                      <SelectTrigger className="h-12">
                        <SelectValue placeholder="Search or select platform..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="mql5">MetaTrader 5 (MQL5) - Recommended</SelectItem>
                        <SelectItem value="interactive">Interactive Brokers</SelectItem>
                        <SelectItem value="oanda">OANDA</SelectItem>
                        <SelectItem value="demo">Demo / Paper Trading</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Broker Credentials */}
                  <AnimatePresence mode="wait">
                    {setupData.broker === 'mql5' && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="space-y-4">
                        <div className="space-y-2">
                          <Label>MQL5 Login (Account Number)</Label>
                          <Input 
                            placeholder="Account Number" 
                            className="h-12 bg-background/50"
                            value={setupData.mql5User}
                            onChange={(e) => setSetupData({...setupData, mql5User: e.target.value})}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Investor or Master Password</Label>
                          <Input 
                            type="password" 
                            placeholder="Password" 
                            className="h-12 bg-background/50"
                            value={setupData.mql5Pass}
                            onChange={(e) => setSetupData({...setupData, mql5Pass: e.target.value})}
                          />
                        </div>
                      </motion.div>
                    )}
                    
                    {setupData.broker !== 'mql5' && setupData.broker !== 'demo' && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="space-y-2">
                        <Label>API Key</Label>
                        <Input placeholder={`Enter your ${setupData.broker} API key`} className="h-12 bg-background/50" />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            )}

            {step === 5 && (
              <motion.div 
                key="step5"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="flex-1 flex flex-col"
              >
                <div className="flex items-center gap-3 mb-2">
                  <Bot className="w-6 h-6 text-accent" />
                  <h2 className="text-2xl font-bold">Strategy Profiler</h2>
                </div>
                <p className="text-muted-foreground mb-6">Let's tailor the AI strategy to your exact needs. Answer these questions so the AI can build a profile backed by data and projected ROI.</p>

                <div className="space-y-6">
                  <div className="space-y-3">
                    <Label className="flex justify-between items-center">
                      <span>1. What is your primary trading goal?</span>
                    </Label>
                    <Select 
                      value={setupData.strategyGoal || ""} 
                      onValueChange={(val) => setSetupData({...setupData, strategyGoal: val})}
                    >
                      <SelectTrigger className="h-12 bg-background/50">
                        <SelectValue placeholder="Select primary goal" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="aggressive">Aggressive Growth (High Risk, High Reward)</SelectItem>
                        <SelectItem value="balanced">Balanced Growth (Medium Risk)</SelectItem>
                        <SelectItem value="conservative">Capital Preservation (Low Risk)</SelectItem>
                        <SelectItem value="income">Consistent Daily/Weekly Income</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-3">
                    <Label className="flex justify-between items-center">
                      <span>2. Which trading style do you prefer?</span>
                    </Label>
                    <Select 
                      value={setupData.tradingStyle || ""} 
                      onValueChange={(val) => setSetupData({...setupData, tradingStyle: val})}
                    >
                      <SelectTrigger className="h-12 bg-background/50">
                        <SelectValue placeholder="Select trading style" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="scalping">Scalping (Minutes to Hours)</SelectItem>
                        <SelectItem value="day">Day Trading (Intraday)</SelectItem>
                        <SelectItem value="swing">Swing Trading (Days to Weeks)</SelectItem>
                        <SelectItem value="position">Position Trading (Weeks to Months)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-3">
                    <Label className="flex justify-between items-center">
                      <span>3. Describe any specific indicators or patterns you want the AI to focus on:</span>
                      <span className="text-xs text-muted-foreground font-normal">Optional</span>
                    </Label>
                    <Textarea 
                      placeholder="e.g. Focus on EURUSD. Look for breakout patterns and MACD crossovers. Assess economic impact on upswings/downswings." 
                      className="h-20 resize-none bg-background/50 text-sm"
                      value={setupData.strategyDesc}
                      onChange={(e) => setSetupData({...setupData, strategyDesc: e.target.value})}
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {step === 6 && (
              <motion.div 
                key="step6"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="flex-1 flex flex-col items-center justify-center text-center space-y-6"
              >
                <motion.div 
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", bounce: 0.5, delay: 0.2 }}
                  className="w-24 h-24 rounded-full bg-green-500/20 text-green-500 flex items-center justify-center mb-4"
                >
                  <CheckCircle2 className="w-12 h-12" />
                </motion.div>
                <h2 className="text-3xl font-bold tracking-tight">You're All Set!</h2>
                <p className="text-muted-foreground max-w-md">
                  Your terminal is fully optimized. The real-time TradingView data feed is active, {setupData.broker.toUpperCase()} is linked for execution, and your AI Strategy is ready to evaluate market swings.
                </p>
                <div className="grid grid-cols-2 gap-4 w-full max-w-sm mt-8 text-sm">
                  <div className="bg-background/50 p-3 rounded-lg border border-border text-center">
                    <Server className="w-5 h-5 mx-auto mb-2 text-primary" />
                    <span className="font-mono">Execution Linked</span>
                  </div>
                  <div className="bg-background/50 p-3 rounded-lg border border-border text-center">
                    <Zap className="w-5 h-5 mx-auto mb-2 text-accent" />
                    <span>Live Market Data</span>
                  </div>
                </div>
              </motion.div>
            )}

          </AnimatePresence>

          {/* Navigation Buttons */}
          <div className="flex justify-between items-center mt-6 pt-6 border-t border-border/50 shrink-0">
            {step > 1 ? (
              <Button variant="ghost" onClick={() => setStep(step - 1)}>
                Back
              </Button>
            ) : (
              <div /> // Spacer
            )}
            <Button 
              className="gap-2 px-8" 
              onClick={nextStep}
              size="lg"
            >
              {step === 6 ? "Launch Terminal" : "Continue"}
              {step < 6 && <ArrowRight className="w-4 h-4" />}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
