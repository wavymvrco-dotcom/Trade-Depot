import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LineChart, Eye, EyeOff, Bot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { InstallPrompt } from "@/components/InstallPrompt";

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as any).standalone === true
  );
}

export default function Auth() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showInstall, setShowInstall] = useState(false);
  const { login, register } = useAuth();
  const { toast } = useToast();

  const shouldOfferInstall =
    !isStandalone() &&
    localStorage.getItem("tradeai_install_dismissed") !== "true";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      toast({ title: "Required", description: "Please enter your username and password.", variant: "destructive" });
      return;
    }
    if (password.length < 6) {
      toast({ title: "Weak password", description: "Password must be at least 6 characters.", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      if (mode === "login") {
        await login(username.trim(), password);
        // No install prompt on login — they've seen it
      } else {
        await register(username.trim(), password);
        // Show install prompt after creating an account (if not already installed)
        if (shouldOfferInstall) {
          setShowInstall(true);
        }
        // App.tsx router will handle redirect to /onboarding automatically
      }
    } catch (err: any) {
      const msg = err.message || "Something went wrong";
      toast({
        title: mode === "login" ? "Login failed" : "Registration failed",
        description: msg.includes("401") ? "Invalid username or password."
          : msg.includes("409") ? "Username already taken."
          : msg,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] w-screen bg-background flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div className="fixed top-1/4 left-1/4 w-96 h-96 bg-primary/15 rounded-full blur-[128px] pointer-events-none" />
      <div className="fixed bottom-1/4 right-1/4 w-96 h-96 bg-accent/15 rounded-full blur-[128px] pointer-events-none" />

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md z-10">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center mb-4 shadow-2xl shadow-primary/30">
            <LineChart className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">TradeAI Terminal</h1>
          <p className="text-muted-foreground text-sm mt-1">Autonomous AI-powered trading</p>
        </div>

        <div className="bg-card/70 backdrop-blur-xl border border-border rounded-2xl shadow-2xl overflow-hidden">
          {/* Tab switcher */}
          <div className="grid grid-cols-2 border-b border-border">
            {(["login", "register"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setMode(tab)}
                className={`py-4 text-sm font-semibold transition-all ${
                  mode === tab
                    ? "text-foreground border-b-2 border-primary -mb-px bg-card/50"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                data-testid={`tab-${tab}`}
              >
                {tab === "login" ? "Sign In" : "Create Account"}
              </button>
            ))}
          </div>

          <div className="p-8">
            <AnimatePresence mode="wait">
              <motion.form
                key={mode}
                initial={{ opacity: 0, x: mode === "login" ? -10 : 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                onSubmit={handleSubmit}
                className="space-y-5"
              >
                <div className="space-y-1.5">
                  <Label className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Username</Label>
                  <Input
                    data-testid="input-username"
                    placeholder="your_username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="h-11 bg-background/60 border-border/70 focus-visible:border-primary"
                    autoComplete="username"
                    autoFocus
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Password</Label>
                  <div className="relative">
                    <Input
                      data-testid="input-password"
                      type={showPass ? "text" : "password"}
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="h-11 bg-background/60 border-border/70 focus-visible:border-primary pr-10"
                      autoComplete={mode === "login" ? "current-password" : "new-password"}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass(!showPass)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {mode === "register" && (
                    <p className="text-[11px] text-muted-foreground">Must be at least 6 characters.</p>
                  )}
                </div>

                <Button
                  data-testid="button-submit"
                  type="submit"
                  className="w-full h-11 bg-primary hover:bg-primary/90 font-semibold mt-2"
                  disabled={loading}
                >
                  {loading
                    ? (mode === "login" ? "Signing in..." : "Creating account...")
                    : (mode === "login" ? "Sign In" : "Create Account & Continue")}
                </Button>
              </motion.form>
            </AnimatePresence>

            <div className="mt-6 pt-5 border-t border-border/50">
              <div className="flex items-start gap-3 p-3 rounded-lg bg-primary/5 border border-primary/15">
                <Bot className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  {mode === "login"
                    ? "Sign in to access your trading terminal, positions, AI signals, and strategy profiles."
                    : "New accounts include a full trading terminal, AI signals, analytics, economic calendar, and price alerts."}
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="text-center text-[11px] text-muted-foreground mt-6">
          All data is stored securely and never shared with third parties.
        </p>
      </motion.div>

      {/* Install prompt — shown after registration */}
      <AnimatePresence>
        {showInstall && (
          <InstallPrompt
            mode="modal"
            onDismiss={() => setShowInstall(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
