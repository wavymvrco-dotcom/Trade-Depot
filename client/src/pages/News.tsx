import { AppLayout } from "@/components/layout/AppLayout";
import { motion } from "framer-motion";
import { MOCK_NEWS } from "@/lib/mock-data";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export default function News() {
  return (
    <AppLayout>
      <div className="flex-1 overflow-hidden flex flex-col">
        <div className="h-16 border-b border-border px-6 py-4 bg-card/40">
          <motion.h1 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-2xl font-bold"
          >
            Economic News & Calendar
          </motion.h1>
        </div>
        
        <div className="flex-1 overflow-auto p-6 space-y-4">
          {MOCK_NEWS.map((item, idx) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              className="bg-card/50 border border-border rounded-lg p-4 hover:bg-card/70 transition-colors cursor-pointer"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm text-muted-foreground">{item.time}</span>
                  <Badge 
                    className={cn(
                      "text-xs font-mono",
                      item.impact === 'High' ? "bg-destructive/20 text-destructive" : 
                      item.impact === 'Medium' ? "bg-orange-500/20 text-orange-500" : 
                      "bg-blue-500/20 text-blue-500"
                    )}
                  >
                    {item.currency}
                  </Badge>
                  <Badge 
                    variant="outline" 
                    className={cn(
                      "text-xs",
                      item.impact === 'High' ? "border-destructive text-destructive" : 
                      item.impact === 'Medium' ? "border-orange-500 text-orange-500" : 
                      "border-blue-500 text-blue-500"
                    )}
                  >
                    {item.impact} Impact
                  </Badge>
                </div>
              </div>
              
              <h3 className="text-lg font-semibold mb-2">{item.title}</h3>
              
              {item.forecast && (
                <div className="flex gap-6 text-sm text-muted-foreground font-mono">
                  <span>Forecast: <span className="text-foreground font-bold">{item.forecast}</span></span>
                  <span>Previous: <span className="text-foreground font-bold">{item.previous}</span></span>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </AppLayout>
  );
}
