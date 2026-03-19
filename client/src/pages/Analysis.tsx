import { AppLayout } from "@/components/layout/AppLayout";
import { motion } from "framer-motion";
import { useEffect, useRef, memo } from "react";
import { LineChart as ChartIcon } from "lucide-react";

function injectTradingViewWidget(container: HTMLDivElement, config: object, scriptSrc: string) {
  container.innerHTML = "";
  const html = `
    <div class="tradingview-widget-container" style="height:100%;width:100%">
      <div class="tradingview-widget-container__widget" style="height:calc(100% - 32px);width:100%"></div>
      <script type="text/javascript" src="${scriptSrc}" async>
        ${JSON.stringify(config)}
      <\/script>
    </div>
  `;
  const fragment = document.createRange().createContextualFragment(html);
  container.appendChild(fragment);
}

const ScreenerWidget = memo(function ScreenerWidget() {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!container.current) return;
    injectTradingViewWidget(container.current, {
      width: "100%",
      height: "100%",
      defaultColumn: "overview",
      defaultScreen: "general",
      market: "forex",
      showToolbar: true,
      colorTheme: "dark",
      locale: "en",
      isTransparent: true,
    }, "https://s3.tradingview.com/external-embedding/embed-widget-screener.js");

    return () => { if (container.current) container.current.innerHTML = ""; };
  }, []);

  return <div ref={container} className="h-full w-full" />;
});

const TechnicalAnalysisWidget = memo(function TechnicalAnalysisWidget() {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!container.current) return;
    injectTradingViewWidget(container.current, {
      interval: "15m",
      width: "100%",
      height: "100%",
      isTransparent: true,
      symbol: "FX:EURUSD",
      showIntervalTabs: true,
      displayMode: "multiple",
      locale: "en",
      colorTheme: "dark",
    }, "https://s3.tradingview.com/external-embedding/embed-widget-technical-analysis.js");

    return () => { if (container.current) container.current.innerHTML = ""; };
  }, []);

  return <div ref={container} className="h-full w-full" />;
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
          <div className="flex-1 h-1/2 md:h-full border-b md:border-b-0 md:border-r border-border/30 min-h-[400px]">
            <ScreenerWidget />
          </div>
          <div className="flex-1 h-1/2 md:h-full min-h-[400px]">
            <TechnicalAnalysisWidget />
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
