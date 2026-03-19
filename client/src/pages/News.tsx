import { AppLayout } from "@/components/layout/AppLayout";
import { motion } from "framer-motion";
import { TradingViewCalendar } from "@/components/news/TradingViewCalendar";
import { TradingViewNews } from "@/components/news/TradingViewNews";

export default function News() {
  return (
    <AppLayout>
      <div className="flex-1 overflow-hidden flex flex-col">
        <div className="h-16 border-b border-border px-6 py-4 bg-card/40 shrink-0">
          <motion.h1 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-2xl font-bold"
          >
            Live Market News & Calendar
          </motion.h1>
        </div>
        
        <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
          <div className="flex-1 h-1/2 md:h-full border-b md:border-b-0 md:border-r border-border flex flex-col">
            <div className="p-4 bg-card/50 border-b border-border">
              <h2 className="font-semibold">Top Financial News</h2>
            </div>
            <div className="flex-1 min-h-0 bg-[#131722] p-2">
              <TradingViewNews />
            </div>
          </div>
          
          <div className="flex-1 h-1/2 md:h-full flex flex-col">
            <div className="p-4 bg-card/50 border-b border-border">
              <h2 className="font-semibold">Economic Events</h2>
            </div>
            <div className="flex-1 min-h-0 bg-[#131722]">
              <TradingViewCalendar />
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
