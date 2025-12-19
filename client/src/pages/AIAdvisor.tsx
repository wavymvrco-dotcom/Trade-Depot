import { AppLayout } from "@/components/layout/AppLayout";
import { motion } from "framer-motion";
import { Bot, Zap, TrendingUp } from "lucide-react";

export default function AIAdvisor() {
  return (
    <AppLayout>
      <div className="flex-1 overflow-hidden flex flex-col">
        <div className="h-16 border-b border-border px-6 py-4 bg-card/40">
          <motion.h1 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-2xl font-bold flex items-center gap-3"
          >
            <Bot className="w-7 h-7 text-primary" />
            AI Trading Advisor
          </motion.h1>
        </div>
        
        <div className="flex-1 overflow-auto p-6">
          <div className="max-w-3xl space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-card/50 border border-primary/30 rounded-lg p-6 space-y-4"
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
                  <Zap className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h2 className="text-xl font-bold">Live AI Signals</h2>
                  <p className="text-sm text-muted-foreground">Real-time trading recommendations</p>
                </div>
              </div>
              
              <div className="space-y-3">
                {[
                  { pair: "EURUSD", signal: "STRONG BUY", confidence: 92 },
                  { pair: "GBPUSD", signal: "BUY", confidence: 78 },
                  { pair: "AUDJPY", signal: "SELL", confidence: 85 },
                ].map((item, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className="bg-background/50 p-3 rounded flex items-center justify-between"
                  >
                    <span className="font-mono font-bold">{item.pair}</span>
                    <div className="flex items-center gap-3">
                      <span className={`px-3 py-1 rounded text-sm font-bold ${
                        item.signal.includes("BUY") ? "bg-green-500/20 text-green-500" : "bg-destructive/20 text-destructive"
                      }`}>
                        {item.signal}
                      </span>
                      <span className="font-mono text-xs text-accent">{item.confidence}%</span>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-card/50 border border-border rounded-lg p-6 space-y-4"
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-accent/20 flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-accent" />
                </div>
                <div>
                  <h2 className="text-xl font-bold">Strategy Performance</h2>
                  <p className="text-sm text-muted-foreground">Your AI models in action</p>
                </div>
              </div>
              
              <div className="grid grid-cols-3 gap-4">
                {[
                  { label: "Win Rate", value: "68%", color: "text-green-500" },
                  { label: "Avg Win", value: "$245", color: "text-blue-500" },
                  { label: "Avg Loss", value: "-$120", color: "text-destructive" },
                ].map((stat, idx) => (
                  <div key={idx} className="bg-background/50 p-4 rounded text-center">
                    <p className="text-sm text-muted-foreground mb-1">{stat.label}</p>
                    <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
