import { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  LayoutDashboard, Newspaper, Settings, LineChart,
  Bot, Bell, HelpCircle, Menu, X, Target, Zap,
  TrendingUp, TrendingDown, CheckCircle2, Clock
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { TopBar } from "./TopBar";
import { KeyboardShortcuts } from "../terminal/KeyboardShortcuts";
import { useRecentSignals } from "@/hooks/useApi";
import type { AiSignal } from "@shared/schema";
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { formatDistanceToNow } from "date-fns";

function NotificationsPanel() {
  const { data: rawSignals } = useRecentSignals();
  const signals = (rawSignals as AiSignal[] | undefined) ?? [];
  const unread = signals.filter(s => s.status === "pending").length;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button className="w-10 h-10 rounded-md flex items-center justify-center text-muted-foreground hover:bg-muted cursor-pointer relative group transition-colors duration-150">
          <Bell className="w-5 h-5" />
          {unread > 0 && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="absolute top-1 right-1 w-4 h-4 bg-destructive rounded-full border-2 border-background flex items-center justify-center text-[9px] font-bold text-white"
            >
              {unread}
            </motion.span>
          )}
          <span className="absolute left-14 bg-popover text-popover-foreground px-2 py-1 rounded text-xs opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap border border-border pointer-events-none z-50 shadow-lg">
            Notifications
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="right"
        align="end"
        sideOffset={12}
        className="w-80 p-0 bg-card/95 backdrop-blur-xl border-border shadow-2xl"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-primary" />
            <span className="font-semibold text-sm">Notifications</span>
          </div>
          {unread > 0 && (
            <span className="text-[10px] bg-primary/20 text-primary px-2 py-0.5 rounded-full font-semibold">
              {unread} pending
            </span>
          )}
        </div>

        <ScrollArea className="max-h-80">
          {signals.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-muted-foreground text-xs gap-2">
              <Bell className="w-8 h-8 opacity-30" />
              <p className="font-medium">No notifications yet</p>
              <p className="text-[10px]">AI signals will appear here</p>
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {signals.map((signal) => {
                const isBuy = signal.action?.includes("BUY");
                const statusIcon =
                  signal.status === "executed" ? <CheckCircle2 className="w-3 h-3 text-green-500" /> :
                  signal.status === "dismissed" ? <X className="w-3 h-3 text-muted-foreground" /> :
                  <Clock className="w-3 h-3 text-amber-500 animate-pulse" />;

                return (
                  <div key={signal.id} className={cn(
                    "px-4 py-3 hover:bg-muted/30 transition-colors",
                    signal.status === "pending" && "bg-primary/5"
                  )}>
                    <div className="flex items-start gap-3">
                      <div className={cn(
                        "w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5",
                        isBuy ? "bg-green-500/15" : "bg-red-500/15"
                      )}>
                        {isBuy
                          ? <TrendingUp className="w-4 h-4 text-green-500" />
                          : <TrendingDown className="w-4 h-4 text-red-500" />
                        }
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <span className={cn("font-bold text-xs", isBuy ? "text-green-500" : "text-red-500")}>
                            {signal.action}
                          </span>
                          <span className="font-mono font-semibold text-xs">{signal.symbol}</span>
                          {statusIcon}
                        </div>
                        <p className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
                          {signal.reasoning}
                        </p>
                        <div className="flex items-center gap-3 mt-1.5">
                          <span className="text-[10px] text-muted-foreground">
                            {signal.createdAt ? formatDistanceToNow(new Date(signal.createdAt), { addSuffix: true }) : "just now"}
                          </span>
                          <span className="text-[10px] font-mono">
                            <span className="text-primary font-semibold">{signal.confidence}%</span> confidence
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>

        {signals.length > 0 && (
          <div className="px-4 py-2.5 border-t border-border">
            <p className="text-[11px] text-muted-foreground text-center">
              Showing last {signals.length} AI signal{signals.length !== 1 ? "s" : ""}
            </p>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const navItems = [
    { icon: LayoutDashboard, label: "Terminal", path: "/" },
    { icon: LineChart, label: "Analysis", path: "/analysis" },
    { icon: Target, label: "Strategy", path: "/strategy" },
    { icon: Newspaper, label: "News", path: "/news" },
    { icon: Bot, label: "AI Advisor", path: "/ai" },
    { icon: Settings, label: "Settings", path: "/settings" },
  ];

  return (
    <div className="flex h-screen bg-background text-foreground flex-col overflow-hidden">
      <TopBar onMenuClick={() => setSidebarOpen(!sidebarOpen)} />

      <div className="flex flex-1 min-h-0 overflow-x-auto relative">
        {/* Mobile Overlay */}
        <AnimatePresence>
          {sidebarOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 z-40 md:hidden"
              onClick={() => setSidebarOpen(false)}
            />
          )}
        </AnimatePresence>

        {/* Sidebar */}
        <motion.aside
          initial={false}
          animate={{ x: sidebarOpen ? 0 : -80 }}
          transition={{ duration: 0.2 }}
          className={cn(
            "w-16 border-r border-border flex flex-col items-center py-4 gap-1 bg-card/50 backdrop-blur-sm z-50 sticky top-0",
            "md:translate-x-0 absolute md:relative h-full md:h-auto"
          )}
        >
          {/* Logo icon */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-accent text-white flex items-center justify-center mb-3 shadow-lg shadow-primary/20"
          >
            <LineChart className="w-6 h-6" />
          </motion.div>

          {/* Nav items */}
          {navItems.map((item, idx) => (
            <motion.div
              key={item.path}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.05 }}
            >
              <Link href={item.path}>
                <div
                  data-testid={`nav-link-${item.label.toLowerCase()}`}
                  onClick={() => setSidebarOpen(false)}
                  className={cn(
                    "w-11 h-11 rounded-lg flex items-center justify-center cursor-pointer transition-all duration-150 hover:bg-muted group relative",
                    location === item.path
                      ? "bg-primary text-primary-foreground shadow-lg shadow-primary/30"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <item.icon className="w-5 h-5" />
                  <span className="absolute left-14 bg-popover text-popover-foreground px-2 py-1 rounded text-xs opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap border border-border pointer-events-none z-50 shadow-lg">
                    {item.label}
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}

          {/* Mobile close */}
          <div className="md:hidden mt-auto" onClick={() => setSidebarOpen(false)}>
            <div className="w-10 h-10 rounded-md flex items-center justify-center text-muted-foreground hover:bg-muted cursor-pointer transition-colors">
              <X className="w-5 h-5" />
            </div>
          </div>

          {/* Bottom actions */}
          <div className="mt-auto flex flex-col gap-1">
            {/* Notifications bell */}
            <NotificationsPanel />

            {/* Help / keyboard shortcuts */}
            <button
              onClick={() => setShortcutsOpen(true)}
              className="w-10 h-10 rounded-md flex items-center justify-center text-muted-foreground hover:bg-muted cursor-pointer relative group transition-colors duration-150"
            >
              <HelpCircle className="w-5 h-5" />
              <span className="absolute left-14 bg-popover text-popover-foreground px-2 py-1 rounded text-xs opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap border border-border pointer-events-none z-50 shadow-lg">
                Keyboard Shortcuts
              </span>
            </button>
          </div>
        </motion.aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
          {children}
        </main>
      </div>

      <KeyboardShortcuts open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
    </div>
  );
}
