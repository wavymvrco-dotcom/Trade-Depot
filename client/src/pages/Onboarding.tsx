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
  Zap
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

export default function Onboarding() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState(1);
  
  const [setupData, setSetupData] = useState({
    broker: "mql5",
    mql5User: "",
    mql5Pass: "",
    apiKey: "",
    strategyDesc: "",
    notifyFrequency: "all"
  });

  const completeSetup = () => {
    localStorage.setItem("tradeai_onboarded", "true");
    setLocation("/");
  };

  const nextStep = () => {
    if (step < 4) setStep(step + 1);
    else completeSetup();
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[128px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent/20 rounded-full blur-[128px] pointer-events-none" />

      <div className="w-full max-w-2xl bg-card/60 backdrop-blur-xl border border-border rounded-2xl shadow-2xl overflow-hidden relative z-10">
        
        {/* Progress Bar */}
        <div className="flex h-1 bg-muted">
          <motion.div 
            className="bg-primary h-full"
            initial={{ width: "25%" }}
            animate={{ width: `${(step / 4) * 100}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>

        <div className="p-8 md:p-12 min-h-[500px] flex flex-col">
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
                <p className="text-lg text-muted-foreground mb-8">
                  Your fully autonomous AI trading terminal. Before we start analyzing the markets, let's configure your broker and AI preferences.
                </p>
                
                <div className="grid md:grid-cols-2 gap-4 mb-8 mt-auto">
                  <div className="bg-background/50 p-4 rounded-xl border border-border flex gap-3">
                    <Shield className="w-6 h-6 text-primary shrink-0" />
                    <div>
                      <h3 className="font-semibold text-sm">Secure Connection</h3>
                      <p className="text-xs text-muted-foreground">Credentials are encrypted and stored locally</p>
                    </div>
                  </div>
                  <div className="bg-background/50 p-4 rounded-xl border border-border flex gap-3">
                    <Bot className="w-6 h-6 text-accent shrink-0" />
                    <div>
                      <h3 className="font-semibold text-sm">AI Powered</h3>
                      <p className="text-xs text-muted-foreground">Driven by advanced LLMs & real-time data</p>
                    </div>
                  </div>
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
                <h2 className="text-2xl font-bold mb-2">Connect Brokerage</h2>
                <p className="text-muted-foreground mb-8">Select your trading platform. We support MQL5 natively.</p>

                <div className="space-y-6">
                  <div className="space-y-3">
                    <Label>Platform</Label>
                    <Select 
                      value={setupData.broker} 
                      onValueChange={(val) => setSetupData({...setupData, broker: val})}
                    >
                      <SelectTrigger className="h-12">
                        <SelectValue placeholder="Select platform" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="mql5">MetaTrader 5 (MQL5)</SelectItem>
                        <SelectItem value="interactive">Interactive Brokers</SelectItem>
                        <SelectItem value="oanda">OANDA</SelectItem>
                        <SelectItem value="demo">Demo / Paper Trading</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {setupData.broker === 'mql5' && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="space-y-4">
                      <div className="space-y-2">
                        <Label>MQL5 Login</Label>
                        <Input 
                          placeholder="Account Number" 
                          className="h-12 bg-background/50"
                          value={setupData.mql5User}
                          onChange={(e) => setSetupData({...setupData, mql5User: e.target.value})}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Password</Label>
                        <Input 
                          type="password" 
                          placeholder="Investor or Master Password" 
                          className="h-12 bg-background/50"
                          value={setupData.mql5Pass}
                          onChange={(e) => setSetupData({...setupData, mql5Pass: e.target.value})}
                        />
                      </div>
                    </motion.div>
                  )}
                  
                  {setupData.broker !== 'mql5' && setupData.broker !== 'demo' && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="space-y-2">
                      <Label>API Key</Label>
                      <Input placeholder="Enter your broker API key" className="h-12 bg-background/50" />
                    </motion.div>
                  )}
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
                <h2 className="text-2xl font-bold mb-2">Strategy & AI Setup</h2>
                <p className="text-muted-foreground mb-6">Configure how the AI analyzes the market for you.</p>

                <div className="space-y-6">
                  <div className="space-y-3">
                    <Label className="flex justify-between items-center">
                      <span>Strategy Description</span>
                      <span className="text-xs text-muted-foreground font-normal">Optional</span>
                    </Label>
                    <Textarea 
                      placeholder="e.g. Focus on EURUSD and GBPUSD. Look for breakout patterns and MACD crossovers. Max risk 2% per trade." 
                      className="h-24 resize-none bg-background/50 text-sm"
                      value={setupData.strategyDesc}
                      onChange={(e) => setSetupData({...setupData, strategyDesc: e.target.value})}
                    />
                  </div>

                  <div className="space-y-3">
                    <Label className="flex justify-between items-center">
                      <span>AI Model API Key (Perplexity / OpenAI)</span>
                      <span className="text-xs text-muted-foreground font-normal">Optional</span>
                    </Label>
                    <Input 
                      type="password"
                      placeholder="pplx-..." 
                      className="h-10 bg-background/50 text-sm"
                    />
                    <p className="text-[10px] text-muted-foreground">If you have a Pro subscription, you can provide an API key here for deeper market research. Otherwise, we use default models.</p>
                  </div>

                  <div className="space-y-3">
                    <Label>Notification Frequency</Label>
                    <RadioGroup 
                      value={setupData.notifyFrequency} 
                      onValueChange={(val) => setSetupData({...setupData, notifyFrequency: val})}
                      className="grid grid-cols-1 md:grid-cols-3 gap-3"
                    >
                      <Label className="border border-border rounded-lg p-4 flex flex-col items-center gap-2 cursor-pointer hover:bg-muted/50 [&:has(:checked)]:border-primary [&:has(:checked)]:bg-primary/5">
                        <RadioGroupItem value="all" className="sr-only" />
                        <span className="font-semibold">All</span>
                        <span className="text-[10px] text-muted-foreground text-center">Every signal</span>
                      </Label>
                      <Label className="border border-border rounded-lg p-4 flex flex-col items-center gap-2 cursor-pointer hover:bg-muted/50 [&:has(:checked)]:border-primary [&:has(:checked)]:bg-primary/5">
                        <RadioGroupItem value="high" className="sr-only" />
                        <span className="font-semibold">High Conviction</span>
                        <span className="text-[10px] text-muted-foreground text-center">>80% certainty</span>
                      </Label>
                      <Label className="border border-border rounded-lg p-4 flex flex-col items-center gap-2 cursor-pointer hover:bg-muted/50 [&:has(:checked)]:border-primary [&:has(:checked)]:bg-primary/5">
                        <RadioGroupItem value="daily" className="sr-only" />
                        <span className="font-semibold">Daily Summary</span>
                        <span className="text-[10px] text-muted-foreground text-center">Once a day</span>
                      </Label>
                    </RadioGroup>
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
                  Your terminal is configured and connected to real-time market data. The AI advisor is analyzing your strategy parameters.
                </p>
                <div className="grid grid-cols-2 gap-4 w-full max-w-sm mt-8 text-sm">
                  <div className="bg-background/50 p-3 rounded-lg border border-border text-center">
                    <Server className="w-5 h-5 mx-auto mb-2 text-primary" />
                    <span className="font-mono">{setupData.broker.toUpperCase()}</span>
                  </div>
                  <div className="bg-background/50 p-3 rounded-lg border border-border text-center">
                    <Zap className="w-5 h-5 mx-auto mb-2 text-accent" />
                    <span>Real-time Data</span>
                  </div>
                </div>
              </motion.div>
            )}

          </AnimatePresence>

          {/* Navigation Buttons */}
          <div className="flex justify-between items-center mt-auto pt-8 border-t border-border/50">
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
              {step === 4 ? "Launch Terminal" : "Continue"}
              {step < 4 && <ArrowRight className="w-4 h-4" />}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
