import { AppLayout } from "@/components/layout/AppLayout";
import { motion } from "framer-motion";
import { Settings as SettingsIcon, Bell, Shield, Zap, Key, User, LogOut, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useSettings, useSaveSettings } from "@/hooks/useApi";
import { useAuth } from "@/hooks/useAuth";
import type { UserSettings } from "@shared/schema";

export default function Settings() {
  const { toast } = useToast();
  const { user, logout } = useAuth();
  const { data: rawSettings } = useSettings();
  const settings = rawSettings as UserSettings | null | undefined;
  const saveSettings = useSaveSettings();

  const [notifications, setNotifications] = useState(true);
  const [autoTrade, setAutoTrade] = useState(false);
  const [riskMode, setRiskMode] = useState("moderate");

  const [creds, setCreds] = useState({
    tradingViewUser: "",
    perplexityApiKey: "",
    brokerType: "mql5",
  });

  useEffect(() => {
    if (settings) {
      setNotifications(settings.notifications ?? true);
      setAutoTrade(settings.autoTrade ?? false);
      setRiskMode(settings.riskMode ?? "moderate");
      setCreds({
        tradingViewUser: settings.tradingViewUser ?? "",
        perplexityApiKey: settings.perplexityApiKey ?? "",
        brokerType: settings.brokerType ?? "mql5",
      });
    }
  }, [settings]);

  const handleSavePreferences = async () => {
    try {
      await saveSettings.mutateAsync({
        notifications,
        autoTrade,
        riskMode,
        tradingViewUser: creds.tradingViewUser,
        perplexityApiKey: creds.perplexityApiKey,
        brokerType: creds.brokerType,
      });
      toast({ title: "Settings Saved", description: "Your preferences have been updated.", className: "border-green-500/50" });
    } catch (e: any) {
      toast({ title: "Save Failed", description: e.message, variant: "destructive" });
    }
  };

  const handleSaveCredentials = async () => {
    try {
      await saveSettings.mutateAsync({
        notifications,
        autoTrade,
        riskMode,
        tradingViewUser: creds.tradingViewUser,
        perplexityApiKey: creds.perplexityApiKey,
        brokerType: creds.brokerType,
      });
      toast({ title: "Credentials Saved", description: "Your integration credentials have been stored securely.", className: "border-green-500/50" });
    } catch (e: any) {
      toast({ title: "Save Failed", description: e.message, variant: "destructive" });
    }
  };

  const handleLogout = async () => {
    await logout();
  };

  const Section = ({ icon: Icon, title, iconClass = "text-primary", children }: any) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-card/50 border border-border rounded-xl overflow-hidden"
    >
      <div className="px-6 py-4 border-b border-border/60 bg-card/30 flex items-center gap-2">
        <Icon className={`w-5 h-5 ${iconClass}`} />
        <h2 className="font-semibold text-sm">{title}</h2>
      </div>
      <div className="p-6 space-y-4">{children}</div>
    </motion.div>
  );

  const ToggleRow = ({ label, desc, checked, onChange }: any) => (
    <div className="flex items-center justify-between py-3 border-b border-border/30 last:border-0">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );

  return (
    <AppLayout>
      <div className="flex-1 overflow-hidden flex flex-col h-full bg-background">
        <div className="h-16 border-b border-border px-6 py-4 bg-card/40 shrink-0 flex items-center justify-between">
          <motion.h1
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-xl font-bold flex items-center gap-3"
          >
            <SettingsIcon className="w-6 h-6 text-primary" />
            Settings & Preferences
          </motion.h1>
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-destructive gap-2"
            onClick={handleLogout}
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-2xl mx-auto space-y-5 pb-20">

            {/* Account Info */}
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
                  <span className="text-xs text-green-500 font-medium">Connected</span>
                </div>
              </div>
            </Section>

            {/* Notifications & Trading */}
            <Section icon={Bell} title="Notifications & Trading">
              <ToggleRow
                label="Trade Alerts"
                desc="Get notified when AI generates a new signal"
                checked={notifications}
                onChange={setNotifications}
              />
              <ToggleRow
                label="Auto Trading"
                desc="Allow AI to execute trades automatically without confirmation"
                checked={autoTrade}
                onChange={setAutoTrade}
              />
              <div className="pt-2">
                <Label className="text-xs text-muted-foreground uppercase tracking-wider mb-3 block">Risk Mode</Label>
                <div className="grid grid-cols-3 gap-2">
                  {["low", "moderate", "high"].map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setRiskMode(mode)}
                      className={`py-2.5 px-3 rounded-lg text-xs font-semibold border transition-all capitalize ${
                        riskMode === mode
                          ? "bg-primary text-primary-foreground border-primary shadow-sm"
                          : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground"
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>
              <Button
                className="w-full mt-2 gap-2"
                onClick={handleSavePreferences}
                disabled={saveSettings.isPending}
              >
                <Save className="w-4 h-4" />
                {saveSettings.isPending ? "Saving..." : "Save Preferences"}
              </Button>
            </Section>

            {/* Integration Credentials */}
            <Section icon={Key} title="Integration Credentials" iconClass="text-accent">
              <p className="text-xs text-muted-foreground -mt-1 mb-2">
                These are saved encrypted to your account and used for live data feeds and broker execution.
              </p>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">TradingView Username</Label>
                  <Input
                    placeholder="your_tv_username"
                    value={creds.tradingViewUser}
                    onChange={(e) => setCreds({ ...creds, tradingViewUser: e.target.value })}
                    className="bg-background/60"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Perplexity API Key</Label>
                  <Input
                    type="password"
                    placeholder="pplx-••••••••"
                    value={creds.perplexityApiKey}
                    onChange={(e) => setCreds({ ...creds, perplexityApiKey: e.target.value })}
                    className="bg-background/60"
                  />
                  <p className="text-[11px] text-muted-foreground">Used to enhance AI signal quality with real-time market research.</p>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Broker Type</Label>
                  <select
                    value={creds.brokerType}
                    onChange={(e) => setCreds({ ...creds, brokerType: e.target.value })}
                    className="w-full h-10 bg-background/60 border border-input rounded-md px-3 text-sm focus:border-primary outline-none"
                  >
                    <option value="mql5">MetaTrader 5 (MQL5)</option>
                    <option value="interactive">Interactive Brokers</option>
                    <option value="oanda">OANDA</option>
                    <option value="demo">Demo / Paper Trading</option>
                  </select>
                </div>

                <Button
                  className="w-full bg-accent hover:bg-accent/90 gap-2"
                  onClick={handleSaveCredentials}
                  disabled={saveSettings.isPending}
                >
                  <Key className="w-4 h-4" />
                  {saveSettings.isPending ? "Saving..." : "Save Credentials Securely"}
                </Button>

                <p className="text-[11px] text-muted-foreground flex items-center gap-1.5 pt-1">
                  <Shield className="w-3 h-3" />
                  Credentials are encrypted server-side and never exposed to third parties.
                </p>
              </div>
            </Section>

            {/* Security */}
            <Section icon={Shield} title="Account Security" iconClass="text-destructive">
              <Button
                variant="destructive"
                className="w-full"
                onClick={() => {
                  localStorage.removeItem("tradeai_onboarded");
                  window.location.href = "/onboarding";
                }}
              >
                Re-run Setup Wizard
              </Button>
              <Button
                variant="outline"
                className="w-full border-destructive/30 text-destructive hover:bg-destructive hover:text-white"
                onClick={handleLogout}
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sign Out of Terminal
              </Button>
            </Section>

          </div>
        </div>
      </div>
    </AppLayout>
  );
}
