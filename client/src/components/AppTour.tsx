import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard, LineChart, Target, BarChart2, Bot,
  BookMarked, Store, Activity, Settings, Bell, Newspaper,
  GraduationCap, X, ChevronRight, ChevronLeft, Sparkles,
  Map, BookOpen, ArrowRight, Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useLocation } from "wouter";

const TOUR_KEY = "tradeai_tour_seen";

interface TourStep {
  id: string;
  target?: string;
  title: string;
  shortDesc: string;
  detailDesc: string;
  icon: React.ElementType;
  iconColor: string;
  badge?: string;
  navPath?: string;
}

const STEPS: TourStep[] = [
  {
    id: "welcome",
    title: "Welcome to TradeAI Terminal",
    shortDesc: "You're set up! Let's take a quick look at where everything lives so you can start trading smarter right away.",
    detailDesc: "TradeAI Terminal is your all-in-one AI-powered forex trading environment. It combines live market data, intelligent signal generation, risk management, a trade journal, analytics, and a strategy marketplace — all in one place. This tour will walk you through every section.",
    icon: Sparkles,
    iconColor: "text-primary",
    badge: "Welcome",
  },
  {
    id: "terminal",
    target: '[data-testid="nav-link-terminal"]',
    navPath: "/",
    title: "Trading Terminal",
    shortDesc: "Your main hub — live prices, TradingView charts, your open positions, and one-click AI signal generation.",
    detailDesc: "The Trading Terminal is where you execute trades. You'll see live forex prices from Yahoo Finance, an embedded TradingView chart for technical analysis, your active positions, and a panel to generate AI-powered BUY/SELL signals based on ICT/SMC methodology. You can also enable Auto-Trade mode to let the AI execute high-confidence signals automatically.",
    icon: LayoutDashboard,
    iconColor: "text-primary",
  },
  {
    id: "analysis",
    target: '[data-testid="nav-link-analysis"]',
    navPath: "/analysis",
    title: "Market Analysis",
    shortDesc: "Deep technical analysis, candlestick patterns, support/resistance levels, and AI chart reading.",
    detailDesc: "The Analysis page gives you a full-screen TradingView chart plus an AI layer that reads the chart, identifies patterns, and gives you a written analysis of what it sees. Use this before making trade decisions to get a second opinion from the AI.",
    icon: LineChart,
    iconColor: "text-blue-400",
  },
  {
    id: "strategy",
    target: '[data-testid="nav-link-strategy"]',
    navPath: "/strategy",
    title: "Strategy Builder",
    shortDesc: "Set up your trading profile, run the AI scorecard, and get a momentum forecast before you trade.",
    detailDesc: "The Strategy Builder is where you define who you are as a trader — your pairs, session, risk per trade, style, and AI instructions. The AI then grades your setup across 6 dimensions (Capital, Risk, R:R, Exposure, Style, AI Instructions) and gives you a Momentum Forecast so you know whether market conditions match your strategy today.",
    icon: Target,
    iconColor: "text-orange-400",
  },
  {
    id: "analytics",
    target: '[data-testid="nav-link-analytics"]',
    navPath: "/analytics",
    title: "Analytics Dashboard",
    shortDesc: "6-tab performance breakdown — P&L, win rates, patterns, psychology, and AI weekly coaching reports.",
    detailDesc: "The Analytics Dashboard tracks everything. See your cumulative P&L over time, win/loss ratios by pair and session, your best and worst trading days, emotional patterns from your journal, and a full AI Weekly Report that reads your last 7 days and gives you a personalised coaching summary.",
    icon: BarChart2,
    iconColor: "text-green-400",
  },
  {
    id: "ai",
    target: '[data-testid="nav-link-ai-advisor"]',
    navPath: "/ai",
    title: "AI Advisor",
    shortDesc: "Your personal trading coach — ask anything about your trades, strategy, or the market.",
    detailDesc: "The AI Advisor is a dedicated chat interface backed by whichever AI provider you've configured (OpenAI, Claude, Gemini, Groq, or Perplexity). It has full context of your trading history, your strategy, and your open positions — so it can give you deeply personalised answers, not generic responses.",
    icon: Bot,
    iconColor: "text-purple-400",
    badge: "AI",
  },
  {
    id: "alerts",
    target: '[data-testid="nav-link-alerts"]',
    navPath: "/alerts",
    title: "Price Alerts",
    shortDesc: "Set alerts on any pair — get push notifications or emails the moment your level is hit.",
    detailDesc: "Create unlimited price alerts for any forex pair or asset. Set a target price and direction (Above / Below), choose whether to get a push notification, email, or both. Alerts fire in real time and appear in your notification panel on the sidebar.",
    icon: Bell,
    iconColor: "text-amber-400",
  },
  {
    id: "journal",
    target: '[data-testid="nav-link-journal"]',
    navPath: "/journal",
    title: "Trade Journal",
    shortDesc: "Log every trade with your emotions and notes — the AI reviews each one and gives it a grade.",
    detailDesc: "Every trade you execute is automatically added to your journal. You can annotate it with your emotional state, your reasoning, and notes. The AI then performs a post-trade review — grading it from A+ to F and highlighting what you did well, what went wrong, and what to do differently next time.",
    icon: BookMarked,
    iconColor: "text-pink-400",
  },
  {
    id: "marketplace",
    target: '[data-testid="nav-link-marketplace"]',
    navPath: "/marketplace",
    title: "Strategy Marketplace",
    shortDesc: "Discover and copy proven strategies from other traders, or publish your own.",
    detailDesc: "The Marketplace lets you browse community-published trading strategies. You can filter by style, pair, win rate, and rating. One click copies any strategy into your profile. If you have a strategy you're proud of, publish it — other traders can rate it and copy it into their setup.",
    icon: Store,
    iconColor: "text-cyan-400",
  },
  {
    id: "health",
    target: '[data-testid="nav-link-health-score"]',
    navPath: "/health",
    title: "Platform Health Score",
    shortDesc: "See how well your entire setup is configured — scored across 8 categories with improvement tips.",
    detailDesc: "The Health Score rates your platform configuration across 8 categories: Trading Performance, Strategy Config, Risk Management, AI Integration, Market Monitoring, Journal Activity, Account Health, and Platform Mastery. Each category gets an A–F grade with specific improvement actions so you always know exactly what to fix next.",
    icon: Activity,
    iconColor: "text-emerald-400",
    badge: "New",
  },
  {
    id: "settings",
    target: '[data-testid="nav-link-settings"]',
    navPath: "/settings",
    title: "Settings & Integrations",
    shortDesc: "Connect your AI provider, broker, email, and notifications — plus see the full update log.",
    detailDesc: "Settings is where you wire everything up. Connect an AI provider (OpenAI, Claude, Gemini, Groq, or Perplexity), set up your live market data feed, link your broker (OANDA, Interactive Brokers, or MT5), configure email and push notifications, and see the full Update Log of every feature that's been added to the platform.",
    icon: Settings,
    iconColor: "text-slate-400",
  },
  {
    id: "done",
    title: "You're all set!",
    shortDesc: "That's the full tour. Head to the terminal and generate your first AI signal whenever you're ready.",
    detailDesc: "You now know where everything lives. The best way to get started is to go to Strategy Builder, fill in your trading profile, then head to the Terminal and click Generate AI Signal. Your AI will analyse the current market conditions and give you a trade recommendation tailored to your setup. Good luck!",
    icon: Zap,
    iconColor: "text-yellow-400",
    badge: "Done!",
  },
];

interface SpotlightBox {
  top: number; left: number; width: number; height: number;
}

function getSpotlight(selector: string): SpotlightBox | null {
  const el = document.querySelector(selector);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  const PAD = 6;
  return { top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 };
}

export function AppTour() {
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState(0);
  const [detailed, setDetailed] = useState(false);
  const [spotlight, setSpotlight] = useState<SpotlightBox | null>(null);
  const [, setLocation] = useLocation();
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (localStorage.getItem(TOUR_KEY) !== "true") {
      const t = setTimeout(() => setVisible(true), 800);
      return () => clearTimeout(t);
    }
  }, []);

  const updateSpotlight = useCallback((s: TourStep) => {
    if (!s.target) { setSpotlight(null); return; }
    const attempt = (tries: number) => {
      const box = getSpotlight(s.target!);
      if (box) { setSpotlight(box); return; }
      if (tries > 0) rafRef.current = requestAnimationFrame(() => attempt(tries - 1));
    };
    attempt(8);
  }, []);

  useEffect(() => {
    if (!visible) return;
    const current = STEPS[step];
    updateSpotlight(current);
  }, [step, visible, updateSpotlight]);

  useEffect(() => () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); }, []);

  const dismiss = () => {
    localStorage.setItem(TOUR_KEY, "true");
    setVisible(false);
  };

  const next = () => {
    if (step < STEPS.length - 1) setStep(s => s + 1);
    else dismiss();
  };

  const prev = () => { if (step > 0) setStep(s => s - 1); };

  const current = STEPS[step];
  const isFirst = step === 0;
  const isLast = step === STEPS.length - 1;

  const isMobile = typeof window !== "undefined" && window.innerWidth < 768;

  const cardSide: "center" | "right" = (!isMobile && current.target && spotlight) ? "right" : "center";

  const rawLeft = cardSide === "right" && spotlight
    ? spotlight.left + spotlight.width + 16
    : null;
  const rawTop = cardSide === "right" && spotlight
    ? Math.max(16, spotlight.top + spotlight.height / 2 - 160)
    : null;

  const cardWidth = isMobile ? Math.min(window.innerWidth - 32, 340) : 340;
  const clampedLeft = rawLeft !== null
    ? Math.min(rawLeft, window.innerWidth - cardWidth - 8)
    : null;

  const cardStyle: React.CSSProperties = cardSide === "center"
    ? { left: "50%", top: "50%", transform: "translate(-50%, -50%)", width: cardWidth, maxHeight: "calc(100dvh - 32px)" }
    : { left: clampedLeft!, top: rawTop!, transform: "none", width: cardWidth, maxHeight: "calc(100dvh - 32px)" };

  return (
    <AnimatePresence>
      {visible && (
        <>
          {/* Dimmed overlay */}
          <motion.div
            key="tour-overlay"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9998] pointer-events-none"
            style={{ background: "rgba(0,0,0,0.72)" }}
          />

          {/* Spotlight cutout — only on desktop */}
          <AnimatePresence mode="wait">
            {!isMobile && spotlight && (
              <motion.div
                key={`spotlight-${step}`}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="fixed z-[9999] pointer-events-none rounded-xl"
                style={{
                  top: spotlight.top,
                  left: spotlight.left,
                  width: spotlight.width,
                  height: spotlight.height,
                  boxShadow: "0 0 0 9999px rgba(0,0,0,0.72)",
                  border: "2px solid hsl(var(--primary) / 0.8)",
                  background: "transparent",
                }}
              >
                {/* Pulsing ring */}
                <motion.div
                  animate={{ scale: [1, 1.08, 1], opacity: [0.6, 0.2, 0.6] }}
                  transition={{ repeat: Infinity, duration: 2 }}
                  className="absolute inset-0 rounded-xl border-2 border-primary"
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Tour card */}
          <motion.div
            key={`card-${step}`}
            initial={{ opacity: 0, y: cardSide === "center" ? 20 : 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="fixed z-[10000] bg-card border border-border rounded-2xl shadow-2xl overflow-hidden"
            style={cardStyle}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-border/60 bg-card/80">
              <div className="flex items-center gap-2">
                <div className="flex gap-1">
                  {STEPS.map((_, i) => (
                    <motion.div
                      key={i}
                      animate={{ width: i === step ? 16 : 6, background: i <= step ? "hsl(var(--primary))" : "hsl(var(--muted))" }}
                      transition={{ duration: 0.25 }}
                      className="h-1.5 rounded-full"
                      style={{ width: i === step ? 16 : 6 }}
                    />
                  ))}
                </div>
                <span className="text-[11px] text-muted-foreground">{step + 1}/{STEPS.length}</span>
              </div>
              <button onClick={dismiss} className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded" data-testid="tour-close">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4">
              {/* Icon + badge */}
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                  <current.icon className={cn("w-5 h-5", current.iconColor)} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-sm leading-tight">{current.title}</h3>
                    {current.badge && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-primary/20 text-primary border border-primary/30">
                        {current.badge}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Description */}
              <p className="text-sm text-muted-foreground leading-relaxed">
                {detailed ? current.detailDesc : current.shortDesc}
              </p>

              {/* Detailed toggle */}
              {!isFirst && !isLast && (
                <button
                  onClick={() => setDetailed(d => !d)}
                  data-testid="tour-toggle-detail"
                  className="flex items-center gap-1.5 text-[11px] text-primary/70 hover:text-primary transition-colors font-medium"
                >
                  <BookOpen className="w-3 h-3" />
                  {detailed ? "Show less" : "Tell me more"}
                </button>
              )}

              {/* Last step CTA */}
              {isLast && (
                <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 space-y-2">
                  <p className="text-xs font-semibold text-primary flex items-center gap-1.5">
                    <Map className="w-3.5 h-3.5" /> Want a more detailed walkthrough?
                  </p>
                  <p className="text-[11px] text-muted-foreground">The Learn section has step-by-step guides for every feature, including video walkthroughs and strategy tutorials.</p>
                  <button
                    onClick={() => { dismiss(); setLocation("/learn"); }}
                    data-testid="tour-goto-learn"
                    className="flex items-center gap-1.5 text-[11px] font-semibold text-primary hover:underline"
                  >
                    Open detailed guide <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>

            {/* Footer nav */}
            <div className="flex items-center gap-2 px-4 pb-4">
              {!isFirst && (
                <button
                  onClick={prev}
                  data-testid="tour-prev"
                  className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors px-3 py-2 rounded-lg hover:bg-muted/40 font-medium"
                >
                  <ChevronLeft className="w-4 h-4" /> Back
                </button>
              )}
              <div className="flex-1" />
              <button
                onClick={isFirst ? next : dismiss}
                data-testid="tour-skip"
                className="text-xs text-muted-foreground hover:text-foreground transition-colors px-3 py-2 rounded-lg font-medium"
              >
                {isFirst ? "Skip tour" : "Skip"}
              </button>
              <button
                onClick={next}
                data-testid="tour-next"
                className="flex items-center gap-1.5 bg-primary text-primary-foreground text-xs font-semibold px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors"
              >
                {isLast ? "Get started" : "Next"}
                {!isLast && <ChevronRight className="w-4 h-4" />}
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

export function useTourReset() {
  return () => {
    localStorage.removeItem(TOUR_KEY);
    window.location.reload();
  };
}
