import { AppLayout } from "@/components/layout/AppLayout";
import { motion } from "framer-motion";

export default function Analysis() {
  return (
    <AppLayout>
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex-1 flex items-center justify-center p-8"
      >
        <div className="text-center max-w-md">
          <h1 className="text-4xl font-bold mb-4">Advanced Analysis</h1>
          <p className="text-muted-foreground mb-6">
            Deep technical analysis tools and backtesting coming soon. Analyze patterns, historical data, and strategy performance.
          </p>
          <div className="inline-block bg-accent/20 text-accent px-4 py-2 rounded-lg text-sm font-semibold">
            Feature in Development
          </div>
        </div>
      </motion.div>
    </AppLayout>
  );
}
