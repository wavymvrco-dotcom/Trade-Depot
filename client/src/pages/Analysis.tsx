import { AppLayout } from "@/components/layout/AppLayout";
import { motion } from "framer-motion";
import { useEffect, useRef, memo } from "react";
import { LineChart as ChartIcon } from "lucide-react";

const TechnicalAnalysisWidget = memo(function TechnicalAnalysisWidget() {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!container.current) return;
    container.current.innerHTML = '';
    
    const script = document.createElement("script");
    script.src = "https://s3.tradingview.com/external-embedding/tv-widget-technical-analysis.js";
    script.type = "text/javascript";
    script.async = true;
    script.innerHTML = `
      {
        "interval": "15m",
        "width": "100%",
        "isTransparent": true,
        "height": "100%",
        "symbol": "FX:EURUSD",
        "showIntervalTabs": true,
        "displayMode": "multiple",
        "locale": "en",
        "colorTheme": "dark"
      }
    `;
    container.current.appendChild(script);
  }, []);

  return (
    <div className="tradingview-widget-container h-full w-full" ref={container}>
      <div className="tradingview-widget-container__widget h-full w-full"></div>
    </div>
  );
});

const ScreenerWidget = memo(function ScreenerWidget() {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!container.current) return;
    container.current.innerHTML = '';
    
    const script = document.createElement("script");
    script.src = "https://s3.tradingview.com/external-embedding/tv-widget-screener.js";
    script.type = "text/javascript";
    script.async = true;
    script.innerHTML = `
      {
        "width": "100%",
        "height": "100%",
        "defaultColumn": "overview",
        "defaultScreen": "general",
        "market": "forex",
        "showToolbar": true,
        "colorTheme": "dark",
        "locale": "en",
        "isTransparent": true
      }
    `;
    container.current.appendChild(script);
  }, []);

  return (
    <div className="tradingview-widget-container h-full w-full" ref={container}>
      <div className="tradingview-widget-container__widget h-full w-full"></div>
    </div>
  );
});

export default function Analysis() {
  return (
    <AppLayout>
      <div className="flex-1 overflow-hidden flex flex-col h-full">
        <div className="h-16 border-b border-border px-6 py-4 bg-card/40 shrink-0">
          <motion.h1 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-2xl font-bold flex items-center gap-3"
          >
            <ChartIcon className="w-6 h-6 text-primary" />
            Advanced Market Analysis
          </motion.h1>
        </div>
        
        <div className="flex-1 overflow-hidden flex flex-col md:flex-row bg-[#131722]">
          <div className="flex-1 h-1/2 md:h-full border-b md:border-b-0 md:border-r border-border p-2 min-h-[400px]">
             <ScreenerWidget />
          </div>
          <div className="flex-1 h-1/2 md:h-full p-2 min-h-[400px]">
             <TechnicalAnalysisWidget />
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
