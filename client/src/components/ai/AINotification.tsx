import { useState, useEffect, useCallback, memo } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Bot, Play, XCircle, ChevronRight, BrainCircuit } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface TradeReasoning {
  pair: string;
  action: "BUY" | "SELL";
  price: number;
  reason: string[];
  confidence: number;
}

const AINotificationContent = memo(function AINotificationContent({ 
  onExecute,
  onCancel 
}: { 
  onExecute: () => void;
  onCancel: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [countdown, setCountdown] = useState(10);
  const [data, setData] = useState<TradeReasoning | null>(null);

  // Simulate receiving a signal
  useEffect(() => {
    const timer = setTimeout(() => {
      setData({
        pair: "EURUSD",
        action: "SELL",
        price: 1.08520,
        reason: [
          "Price rejected from daily resistance level at 1.08600",
          "RSI divergence detected on M15 timeframe",
          "High impact USD news incoming (Hawkish Fed expectation)"
        ],
        confidence: 87
      });
      setOpen(true);
    }, 5000); // Trigger after 5 seconds of load

    return () => clearTimeout(timer);
  }, []);

  // Countdown timer logic
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (open && countdown > 0) {
      interval = setInterval(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    } else if (open && countdown === 0) {
      handleExecute();
    }
    return () => clearInterval(interval);
  }, [open, countdown]);

  const handleExecute = useCallback(() => {
    setOpen(false);
    onExecute();
  }, [onExecute]);

  const handleCancel = useCallback(() => {
    setOpen(false);
    onCancel();
  }, [onCancel]);

  if (!data) return null;

  return (
    <AnimatePresence mode="wait">
      {open && (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="bg-card/95 backdrop-blur-xl border-primary/20 p-0 overflow-hidden shadow-2xl shadow-primary/10 max-w-md gap-0">
            {/* Header with Countdown */}
            <div className="relative h-1 bg-muted">
              <motion.div 
                className="absolute top-0 left-0 h-full bg-primary"
                initial={{ width: "100%" }}
                animate={{ width: "0%" }}
                transition={{ duration: 10, ease: "linear" }}
              />
            </div>

            <div className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center animate-pulse">
                  <Bot className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-bold text-lg flex items-center gap-2">
                    AI Trade Signal
                    <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded-full font-mono">
                      {data.confidence}% CONFIDENCE
                    </span>
                  </h3>
                  <p className="text-sm text-muted-foreground font-mono">
                    Auto-executing in <span className="text-primary font-bold">{countdown}s</span>
                  </p>
                </div>
              </div>

              {/* Trade Details Card */}
              <div className="bg-background/50 rounded-lg p-4 border border-border mb-4 flex items-center justify-between">
                <div>
                  <span className="text-2xl font-black tracking-tight">{data.pair}</span>
                </div>
                <div className="text-right">
                  <div className={`text-xl font-bold ${data.action === 'BUY' ? 'text-green-500' : 'text-red-500'}`}>
                    {data.action} @ {data.price.toFixed(5)}
                  </div>
                </div>
              </div>

              {/* Reasoning List */}
              <div className="space-y-3 mb-6">
                <div className="flex items-center gap-2 text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                  <BrainCircuit className="w-3 h-3" />
                  Analysis Reasoning
                </div>
                <ul className="space-y-2">
                  {data.reason.map((r, i) => (
                    <motion.li 
                      key={i}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                      className="text-sm flex items-start gap-2"
                    >
                      <ChevronRight className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <span className="text-muted-foreground">{r}</span>
                    </motion.li>
                  ))}
                </ul>
              </div>

              {/* Actions */}
              <div className="flex gap-3">
                <Button 
                  variant="outline" 
                  className="flex-1 border-destructive/50 text-destructive hover:bg-destructive/10"
                  onClick={handleCancel}
                >
                  <XCircle className="w-4 h-4 mr-2" />
                  Cancel
                </Button>
                <Button 
                  className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90"
                  onClick={handleExecute}
                >
                  <Play className="w-4 h-4 mr-2" />
                  Execute Now
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </AnimatePresence>
  );
});

export function AINotification(props: { onExecute: () => void; onCancel: () => void }) {
  return <AINotificationContent {...props} />;
}