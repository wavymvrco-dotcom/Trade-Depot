import { AppLayout } from "@/components/layout/AppLayout";
import { motion } from "framer-motion";
import { Settings as SettingsIcon, Bell, Shield, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useState } from "react";

export default function Settings() {
  const [settings, setSettings] = useState({
    notifications: true,
    autoTrade: true,
    darkMode: true,
    soundAlerts: true,
  });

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
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Shield className="w-5 h-5 text-destructive" />
                Security
              </h2>
              
              <div className="space-y-3">
                <Button variant="outline" className="w-full">Change Password</Button>
                <Button variant="outline" className="w-full">Two-Factor Authentication</Button>
                <Button variant="outline" className="w-full">API Keys & Secrets</Button>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
