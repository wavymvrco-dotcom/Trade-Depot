import { AppLayout } from "@/components/layout/AppLayout";
import { motion, AnimatePresence } from "framer-motion";
import {
  Settings as SettingsIcon, Bell, Shield, Zap, Key, User, LogOut, Save,
  CheckCircle2, XCircle, Loader2, Wifi, WifiOff, Eye, EyeOff,
  PlugZap, Monitor, CandlestickChart, Building2, Server, AlertCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useSettings, useSaveSettings } from "@/hooks/useApi";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest } from "@/lib/queryClient";
import type { UserSettings } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";

type TestStatus = "idle" | "testing" | "connected" | "failed";

export default function Settings() {
  const { toast } = useToast();
  const { user, logout } = useAuth();
  const { data: rawSettings, refetch } = useSettings();
  const settings = rawSettings as UserSettings | null | undefined;
  const saveSettings = useSaveSettings();

  const [notifications, setNotifications] = useState(true);
  const [autoTrade, setAutoTrade] = useState(false);
  const [riskMode, setRiskMode] = useState("moderate");

  const [showApiKey, setShowApiKey] = useState(false);
  const [showBrokerPass, setShowBrokerPass] = useState(false);

  const [creds, setCreds] = useState({
    tradingViewUser: "",
    perplexityApiKey: "",
    brokerType: "demo",
    mql5Account: "",
    mql5Password: "",
    brokerServer: "",
    brokerApiKey: "",
  });

  const [perplexityStatus, setPerplexityStatus] = useState<TestStatus>("idle");
  const [perplexityMsg, setPerplexityMsg] = useState("");
  const [brokerStatus, setBrokerStatus] = useState<TestStatus>("idle");
  const [brokerMsg, setBrokerMsg] = useState("");

  useEffect(() => {
    if (settings) {
      setNotifications(settings.notifications ?? true);
      setAutoTrade(settings.autoTrade ?? false);
      setRiskMode(settings.riskMode ?? "moderate");
      setCreds({
        tradingViewUser: settings.tradingViewUser ?? "",
        perplexityApiKey: settings.perplexityApiKey ?? "",
        brokerType: settings.brokerType ?? "demo",
        mql5Account: settings.mql5Account ?? "",
        mql5Password: settings.mql5Password ?? "",
        brokerServer: settings.brokerServer ?? "",
        brokerApiKey: settings.brokerApiKey ?? "",
      });
      // Reflect saved connection status
      if (settings.perplexityConnected && settings.perplexityApiKey) setPerplexityStatus("connected");
      if (settings.brokerConnected) setBrokerStatus("connected");
    }
  }, [settings]);

  const handleSavePreferences = async () => {
    try {
      await saveSettings.mutateAsync({ notifications, autoTrade, riskMode });
      toast({ title: "Preferences Saved", className: "border-green-500/50" });
    } catch (e: any) {
      toast({ title: "Save Failed", description: e.message, variant: "destructive" });
    }
  };

  const testPerplexity = async () => {
    if (!creds.perplexityApiKey) { setPerplexityMsg("Enter your API key first."); setPerplexityStatus("failed"); return; }
    setPerplexityStatus("testing"); setPerplexityMsg("");
    try {
      const res = await apiRequest("POST", "/api/settings/test-perplexity", { apiKey: creds.perplexityApiKey });
      const data = await res.json();
      setPerplexityStatus(data.connected ? "connected" : "failed");
      setPerplexityMsg(data.message);
      if (data.connected) {
        refetch();
        toast({ title: "Perplexity Connected!", description: data.message, className: "border-green-500/50" });
      }
    } catch { setPerplexityStatus("failed"); setPerplexityMsg("Connection error."); }
  };

  const testBroker = async () => {
    setBrokerStatus("testing"); setBrokerMsg("");
    try {
      const res = await apiRequest("POST", "/api/settings/test-broker", {
        brokerType: creds.brokerType,
        mql5Account: creds.mql5Account,
        mql5Password: creds.mql5Password,
        brokerServer: creds.brokerServer,
        brokerApiKey: creds.brokerApiKey,
      });
      const data = await res.json();
      setBrokerStatus(data.connected ? "connected" : "failed");
      setBrokerMsg(data.message);
      if (data.connected) {
        refetch();
        toast({ title: "Broker Connected!", description: data.message, className: "border-green-500/50" });
      }
    } catch { setBrokerStatus("failed"); setBrokerMsg("Connection error."); }
  };

  const saveBrokerCreds = async () => {
    try {
      await saveSettings.mutateAsync({
        brokerType: creds.brokerType,
        mql5Account: creds.mql5Account,
        mql5Password: creds.mql5Password,
        brokerServer: creds.brokerServer,
        brokerApiKey: creds.brokerApiKey,
        tradingViewUser: creds.tradingViewUser,
        perplexityApiKey: creds.perplexityApiKey,
      } as any);
      toast({ title: "Credentials Saved", description: "Stored securely on your account.", className: "border-green-500/50" });
    } catch (e: any) {
      toast({ title: "Save Failed", description: e.message, variant: "destructive" });
    }
  };

  const ConnectionBadge = ({ status, connectedAt }: { status: TestStatus; connectedAt?: string | Date | null }) => {
    if (status === "connected") {
      return (
        <div className="flex items-center gap-1.5 text-green-400 text-xs font-semibold">
          <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
          Connected
          {connectedAt && <span className="text-muted-foreground font-normal ml-1">· {formatDistanceToNow(new Date(connectedAt), { addSuffix: true })}</span>}
        </div>
      );
    }
    if (status === "failed") {
      return (
        <div className="flex items-center gap-1.5 text-red-400 text-xs font-semibold">
          <XCircle className="w-3.5 h-3.5" /> Failed
        </div>
      );
    }
    if (status === "testing") {
      return (
        <div className="flex items-center gap-1.5 text-amber-400 text-xs">
          <Loader2 className="w-3.5 h-3.5 animate-spin" /> Testing…
        </div>
      );
    }
    return (
      <div className="flex items-center gap-1.5 text-muted-foreground text-xs">
        <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground/50" />
        Not connected
      </div>
    );
  };

  const StatusAlert = ({ status, msg }: { status: TestStatus; msg: string }) => {
    if (status === "idle" || !msg) return null;
    return (
      <motion.div
        initial={{ opacity: 0, y: -4 }}
        animate={{ opacity: 1, y: 0 }}
        className={cn(
          "flex items-start gap-2 text-xs px-3 py-2.5 rounded-lg border mt-2",
          status === "connected" && "border-green-500/30 bg-green-500/8 text-green-400",
          status === "failed" && "border-red-500/30 bg-red-500/8 text-red-400",
          status === "testing" && "border-amber-500/30 bg-amber-500/8 text-amber-400",
        )}
      >
        {status === "connected" && <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />}
        {status === "failed" && <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />}
        {msg}
      </motion.div>
    );
  };

  const brokerLabels: Record<string, { icon: any; label: string }> = {
    demo: { icon: Monitor, label: "Demo / Paper Trading" },
    mql5: { icon: CandlestickChart, label: "MetaTrader 5" },
    oanda: { icon: Building2, label: "OANDA" },
    interactive: { icon: Server, label: "Interactive Brokers" },
  };
  const currentBroker = brokerLabels[creds.brokerType] || brokerLabels.demo;

  const Section = ({ icon: Icon, title, iconClass = "text-primary", badge, children }: any) => (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-card/50 border border-border rounded-xl overflow-hidden">
      <div className="px-6 py-4 border-b border-border/60 bg-card/30 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Icon className={`w-5 h-5 ${iconClass}`} />
          <h2 className="font-semibold text-sm">{title}</h2>
        </div>
        {badge}
      </div>
      <div className="p-6 space-y-4">{children}</div>
    </motion.div>
  );

  return (
    <AppLayout>
      <div className="flex-1 overflow-hidden flex flex-col h-full bg-background">
        <div className="h-16 border-b border-border px-6 py-4 bg-card/40 shrink-0 flex items-center justify-between">
          <motion.h1 initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="text-xl font-bold flex items-center gap-3">
            <SettingsIcon className="w-6 h-6 text-primary" />
            Settings & Preferences
          </motion.h1>
          <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-destructive gap-2" onClick={logout}>
            <LogOut className="w-4 h-4" /> Sign Out
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-2xl mx-auto space-y-5 pb-20">

            {/* Account */}
            <Section icon={User} title="Account">
              <div className="flex items-center gap-4 p-4 bg-background/50 rounded-lg border border-border">
                <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center font-bold text-lg text-primary">
                  {user?.username?.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1">
                  <p className="font-semibold">{user?.username}</p>
                  <p className="text-xs text-muted-foreground">Active Session</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  <span className="text-xs text-green-500 font-medium">Online</span>
                </div>
              </div>
            </Section>

            {/* Broker Connection */}
            <Section
              icon={Wifi}
              title="Brokerage Connection"
              iconClass="text-primary"
              badge={<ConnectionBadge status={brokerStatus} connectedAt={settings?.brokerConnectedAt} />}
            >
              {/* Current broker display */}
              <div className="flex items-center gap-3 p-3 bg-background/50 rounded-lg border border-border">
                <currentBroker.icon className="w-5 h-5 text-muted-foreground" />
                <div className="flex-1">
                  <p className="text-sm font-semibold">{currentBroker.label}</p>
                  {settings?.brokerType === "mql5" && settings.mql5Account && (
                    <p className="text-xs text-muted-foreground">Account #{settings.mql5Account}</p>
                  )}
                </div>
                <select
                  value={creds.brokerType}
                  onChange={(e) => { setCreds({ ...creds, brokerType: e.target.value }); setBrokerStatus("idle"); setBrokerMsg(""); }}
                  className="text-xs bg-muted border border-border rounded px-2 py-1 outline-none focus:border-primary cursor-pointer"
                >
                  <option value="demo">Demo Account</option>
                  <option value="mql5">MetaTrader 5</option>
                  <option value="oanda">OANDA</option>
                  <option value="interactive">Interactive Brokers</option>
                </select>
              </div>

              <AnimatePresence mode="wait">
                {creds.brokerType === "demo" && (
                  <motion.div key="demo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-3 bg-green-500/8 border border-green-500/20 rounded-lg text-xs text-muted-foreground">
                    <p className="font-semibold text-green-400 mb-0.5">Paper Trading Mode</p>
                    $100,000 virtual balance. All trades simulated with zero risk.
                  </motion.div>
                )}

                {creds.brokerType === "mql5" && (
                  <motion.div key="mql5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">Account Number</Label>
                        <Input placeholder="12345678" className="h-10 bg-background/60 text-sm" value={creds.mql5Account} onChange={(e) => { setCreds({ ...creds, mql5Account: e.target.value }); setBrokerStatus("idle"); }} />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">Broker Server</Label>
                        <Input placeholder="ICMarkets-Demo" className="h-10 bg-background/60 text-sm" value={creds.brokerServer} onChange={(e) => { setCreds({ ...creds, brokerServer: e.target.value }); setBrokerStatus("idle"); }} />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Investor Password</Label>
                      <div className="relative">
                        <Input type={showBrokerPass ? "text" : "password"} placeholder="••••••••" className="h-10 bg-background/60 pr-9 text-sm" value={creds.mql5Password} onChange={(e) => { setCreds({ ...creds, mql5Password: e.target.value }); setBrokerStatus("idle"); }} />
                        <button onClick={() => setShowBrokerPass(!showBrokerPass)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                          {showBrokerPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      <p className="text-[11px] text-muted-foreground">Use read-only Investor Password, not your master password.</p>
                    </div>
                  </motion.div>
                )}

                {(creds.brokerType === "oanda" || creds.brokerType === "interactive") && (
                  <motion.div key="apikey" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-1.5">
                    <Label className="text-xs font-semibold">{creds.brokerType === "oanda" ? "OANDA API Key" : "IBKR API Key"}</Label>
                    <div className="relative">
                      <Input type={showBrokerPass ? "text" : "password"} placeholder="Enter your API key" className="h-10 bg-background/60 pr-9 font-mono text-sm" value={creds.brokerApiKey} onChange={(e) => { setCreds({ ...creds, brokerApiKey: e.target.value }); setBrokerStatus("idle"); }} />
                      <button onClick={() => setShowBrokerPass(!showBrokerPass)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                        {showBrokerPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <StatusAlert status={brokerStatus} msg={brokerMsg} />

              <div className="flex gap-2 pt-1">
                <Button className={cn("flex-1 gap-2", brokerStatus === "connected" && "bg-green-600 hover:bg-green-700")} onClick={testBroker} disabled={brokerStatus === "testing"}>
                  {brokerStatus === "testing" ? <><Loader2 className="w-4 h-4 animate-spin" /> Testing…</>
                    : brokerStatus === "connected" ? <><CheckCircle2 className="w-4 h-4" /> Re-test Connection</>
                    : <><Wifi className="w-4 h-4" /> Test Connection</>}
                </Button>
                <Button variant="outline" className="flex-1 gap-2" onClick={saveBrokerCreds} disabled={saveSettings.isPending}>
                  <Save className="w-4 h-4" />
                  {saveSettings.isPending ? "Saving…" : "Save Credentials"}
                </Button>
              </div>
            </Section>

            {/* Perplexity AI */}
            <Section
              icon={Zap}
              title="Perplexity AI Integration"
              iconClass="text-violet-400"
              badge={<ConnectionBadge status={perplexityStatus} connectedAt={settings?.perplexityConnectedAt} />}
            >
              <p className="text-xs text-muted-foreground -mt-1">
                Enhances AI signals with real-time news analysis and macro event scanning.
              </p>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Perplexity Pro API Key</Label>
                <div className="relative">
                  <Input
                    type={showApiKey ? "text" : "password"}
                    placeholder="pplx-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                    className="h-11 bg-background/60 pr-9 font-mono text-sm"
                    value={creds.perplexityApiKey}
                    onChange={(e) => { setCreds({ ...creds, perplexityApiKey: e.target.value }); setPerplexityStatus("idle"); setPerplexityMsg(""); }}
                  />
                  <button onClick={() => setShowApiKey(!showApiKey)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                    {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[11px] text-muted-foreground">Get your key at <span className="text-primary">perplexity.ai/settings/api</span></p>
              </div>

              <StatusAlert status={perplexityStatus} msg={perplexityMsg} />

              <Button
                className={cn("w-full gap-2", perplexityStatus === "connected" && "bg-green-600 hover:bg-green-700")}
                onClick={testPerplexity}
                disabled={perplexityStatus === "testing" || !creds.perplexityApiKey}
              >
                {perplexityStatus === "testing" ? <><Loader2 className="w-4 h-4 animate-spin" /> Testing…</>
                  : perplexityStatus === "connected" ? <><CheckCircle2 className="w-4 h-4" /> Connected — Re-test</>
                  : <><PlugZap className="w-4 h-4" /> Test & Save API Key</>}
              </Button>
            </Section>

            {/* TradingView */}
            <Section icon={Key} title="TradingView" iconClass="text-blue-400">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">TradingView Username</Label>
                <Input
                  placeholder="your_tv_username"
                  value={creds.tradingViewUser}
                  onChange={(e) => setCreds({ ...creds, tradingViewUser: e.target.value })}
                  className="bg-background/60"
                />
                <p className="text-[11px] text-muted-foreground">Enables advanced chart widgets and live screener data.</p>
              </div>
              <Button variant="outline" className="w-full gap-2" onClick={saveBrokerCreds} disabled={saveSettings.isPending}>
                <Save className="w-4 h-4" />
                {saveSettings.isPending ? "Saving…" : "Save Username"}
              </Button>
            </Section>

            {/* Notifications & Trading */}
            <Section icon={Bell} title="Notifications & Trading">
              {[
                { label: "Trade Alerts", desc: "Get notified when AI generates a new signal", val: notifications, set: setNotifications },
                { label: "Auto Trading", desc: "Allow AI to execute trades automatically without confirmation", val: autoTrade, set: setAutoTrade },
              ].map(row => (
                <div key={row.label} className="flex items-center justify-between py-3 border-b border-border/30 last:border-0">
                  <div>
                    <p className="text-sm font-medium">{row.label}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{row.desc}</p>
                  </div>
                  <Switch checked={row.val} onCheckedChange={row.set} />
                </div>
              ))}
              <div className="pt-1">
                <Label className="text-xs text-muted-foreground uppercase tracking-wider mb-3 block">Risk Mode</Label>
                <div className="grid grid-cols-3 gap-2">
                  {["low", "moderate", "high"].map((mode) => (
                    <button key={mode} onClick={() => setRiskMode(mode)} className={cn(
                      "py-2.5 px-3 rounded-lg text-xs font-semibold border transition-all capitalize",
                      riskMode === mode ? "bg-primary text-primary-foreground border-primary shadow-sm" : "border-border text-muted-foreground hover:border-primary/50"
                    )}>{mode}</button>
                  ))}
                </div>
              </div>
              <Button className="w-full mt-2 gap-2" onClick={handleSavePreferences} disabled={saveSettings.isPending}>
                <Save className="w-4 h-4" />
                {saveSettings.isPending ? "Saving…" : "Save Preferences"}
              </Button>
            </Section>

            {/* Security */}
            <Section icon={Shield} title="Account Security" iconClass="text-destructive">
              <div className="flex items-center gap-3 p-3 bg-background/50 rounded-lg border border-border/50 text-xs text-muted-foreground">
                <Shield className="w-4 h-4 text-green-500 shrink-0" />
                All credentials are encrypted server-side and stored only on your account. Never shared with third parties.
              </div>
              <Button variant="destructive" className="w-full" onClick={() => { localStorage.removeItem("tradeai_onboarded"); window.location.href = "/onboarding"; }}>
                Re-run Setup Wizard
              </Button>
              <Button variant="outline" className="w-full border-destructive/30 text-destructive hover:bg-destructive hover:text-white" onClick={logout}>
                <LogOut className="w-4 h-4 mr-2" /> Sign Out of Terminal
              </Button>
            </Section>

          </div>
        </div>
      </div>
    </AppLayout>
  );
}
