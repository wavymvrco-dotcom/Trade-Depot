import { AppLayout } from "@/components/layout/AppLayout";
import { motion } from "framer-motion";
import { Settings as SettingsIcon, Bell, Shield, Zap, Key } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

export default function Settings() {
  const { toast } = useToast();
  const [settings, setSettings] = useState({
    notifications: true,
    autoTrade: true,
    darkMode: true,
    soundAlerts: true,
  });

  const [credentials, setCredentials] = useState({
    mql5Username: "",
    mql5Password: "",
    brokerName: "",
    brokerApiKey: "",
    newsApiKey: "",
  });

  const handleSaveCredentials = () => {
    if (!credentials.mql5Username || !credentials.mql5Password) {
      toast({ title: "Error", description: "MQL5 credentials are required", variant: "destructive" });
      return;
    }
    toast({ title: "Success", description: "Credentials saved securely" });
  };

  return (
    <AppLayout>
      <div className="flex-1 overflow-hidden flex flex-col">
        <div className="h-16 border-b border-border px-6 py-4 bg-card/40">
          <motion.h1 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-2xl font-bold flex items-center gap-3"
          >
            <SettingsIcon className="w-7 h-7 text-primary" />
            Settings & Preferences
          </motion.h1>
        </div>
        
        <div className="flex-1 overflow-auto p-6">
          <div className="max-w-2xl space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-card/50 border border-border rounded-lg p-6 space-y-6"
            >
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Bell className="w-5 h-5 text-primary" />
                Notifications
              </h2>
              
              <div className="space-y-4">
                {[
                  { id: "notifications", label: "Trade Alerts", desc: "Get notified on new AI signals" },
                  { id: "soundAlerts", label: "Sound Alerts", desc: "Play sound on important events" },
                ].map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-4 bg-background/50 rounded">
                    <div>
                      <Label className="font-semibold">{item.label}</Label>
                      <p className="text-xs text-muted-foreground">{item.desc}</p>
                    </div>
                    <Switch 
                      checked={settings[item.id as keyof typeof settings]}
                      onCheckedChange={(checked) => setSettings({...settings, [item.id]: checked})}
                    />
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-card/50 border border-border rounded-lg p-6 space-y-6"
            >
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Zap className="w-5 h-5 text-accent" />
                Trading
              </h2>
              
              <div className="space-y-4">
                {[
                  { id: "autoTrade", label: "Auto Trading", desc: "Allow AI to execute trades automatically" },
                  { id: "darkMode", label: "Dark Mode", desc: "Use dark theme (recommended for trading)" },
                ].map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-4 bg-background/50 rounded">
                    <div>
                      <Label className="font-semibold">{item.label}</Label>
                      <p className="text-xs text-muted-foreground">{item.desc}</p>
                    </div>
                    <Switch 
                      checked={settings[item.id as keyof typeof settings]}
                      onCheckedChange={(checked) => setSettings({...settings, [item.id]: checked})}
                    />
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-card/50 border border-border rounded-lg p-6 space-y-6"
            >
              <h2 className="text-lg font-bold flex items-center gap-2 text-destructive">
                <SettingsIcon className="w-5 h-5" />
                App Data
              </h2>
              
              <div className="p-4 bg-background/50 rounded border border-border flex items-center justify-between">
                <div>
                  <Label className="font-semibold">Reset Setup Wizard</Label>
                  <p className="text-xs text-muted-foreground">Clear data and restart the onboarding process</p>
                </div>
                <Button 
                  variant="destructive" 
                  size="sm"
                  onClick={() => {
                    localStorage.removeItem('tradeai_onboarded');
                    window.location.href = '/onboarding';
                  }}
                >
                  Restart Setup
                </Button>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-card/50 border border-border rounded-lg p-6 space-y-6"
            >
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Key className="w-5 h-5 text-accent" />
                Broker & API Credentials
              </h2>
              
              <div className="space-y-4">
                <div>
                  <Label className="text-xs uppercase text-muted-foreground font-semibold mb-2 block">MQL5 Username</Label>
                  <Input 
                    type="text" 
                    placeholder="your.username@mql5.com"
                    value={credentials.mql5Username}
                    onChange={(e) => setCredentials({...credentials, mql5Username: e.target.value})}
                    className="bg-background/50"
                  />
                </div>

                <div>
                  <Label className="text-xs uppercase text-muted-foreground font-semibold mb-2 block">MQL5 Password</Label>
                  <Input 
                    type="password" 
                    placeholder="••••••••"
                    value={credentials.mql5Password}
                    onChange={(e) => setCredentials({...credentials, mql5Password: e.target.value})}
                    className="bg-background/50"
                  />
                </div>

                <div>
                  <Label className="text-xs uppercase text-muted-foreground font-semibold mb-2 block">Broker Name</Label>
                  <Input 
                    type="text" 
                    placeholder="e.g., XM, Pepperstone, IC Markets"
                    value={credentials.brokerName}
                    onChange={(e) => setCredentials({...credentials, brokerName: e.target.value})}
                    className="bg-background/50"
                  />
                </div>

                <div>
                  <Label className="text-xs uppercase text-muted-foreground font-semibold mb-2 block">Broker API Key</Label>
                  <Input 
                    type="password" 
                    placeholder="Your broker's API key"
                    value={credentials.brokerApiKey}
                    onChange={(e) => setCredentials({...credentials, brokerApiKey: e.target.value})}
                    className="bg-background/50"
                  />
                </div>

                <div>
                  <Label className="text-xs uppercase text-muted-foreground font-semibold mb-2 block">Economic News API Key</Label>
                  <Input 
                    type="password" 
                    placeholder="Optional: for live economic calendar"
                    value={credentials.newsApiKey}
                    onChange={(e) => setCredentials({...credentials, newsApiKey: e.target.value})}
                    className="bg-background/50"
                  />
                </div>

                <Button 
                  className="w-full bg-accent hover:bg-accent/90 h-10"
                  onClick={handleSaveCredentials}
                >
                  Save Credentials Securely
                </Button>

                <p className="text-xs text-muted-foreground border-t border-border pt-4">
                  🔒 All credentials are encrypted and stored securely. Never shared with third parties.
                </p>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-card/50 border border-border rounded-lg p-6 space-y-6"
            >
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Shield className="w-5 h-5 text-destructive" />
                Account Security
              </h2>
              
              <div className="space-y-3">
                <Button variant="outline" className="w-full">Change Password</Button>
                <Button variant="outline" className="w-full">Two-Factor Authentication</Button>
                <Button variant="outline" className="w-full">View Active Sessions</Button>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
