import { useState } from "react";
import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  Newspaper, 
  Settings, 
  LineChart, 
  Bot, 
  Bell,
  HelpCircle,
  Menu,
  X,
  Target
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { TopBar } from "./TopBar";
import { KeyboardShortcuts } from "../terminal/KeyboardShortcuts";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [notificationCount, setNotificationCount] = useState(3);
  const [sidebarOpen, setSidebarOpen] = useState(false);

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
            "w-16 border-r border-border flex flex-col items-center py-4 gap-4 bg-card/50 backdrop-blur-sm z-50 sticky top-0",
            "md:translate-x-0 absolute md:relative h-full md:h-auto"
          )}
        >
          <motion.div 
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-accent text-white flex items-center justify-center mb-4 shadow-lg shadow-primary/20"
          >
            <LineChart className="w-6 h-6" />
          </motion.div>
          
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
                  className={cn(
                    "w-11 h-11 rounded-lg flex items-center justify-center cursor-pointer transition-all duration-150 hover:bg-muted group relative will-change-colors",
                    location === item.path ? "bg-primary text-primary-foreground shadow-lg shadow-primary/30" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <item.icon className="w-5 h-5" />
                  {/* Tooltip */}
                  <span className="absolute left-14 bg-popover text-popover-foreground px-2 py-1 rounded text-xs opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap border border-border pointer-events-none z-50 shadow-lg">
                    {item.label}
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}

          {/* Close button on mobile */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="md:hidden mt-auto"
            onClick={() => setSidebarOpen(false)}
          >
            <div className="w-10 h-10 rounded-md flex items-center justify-center text-muted-foreground hover:bg-muted cursor-pointer transition-colors duration-150">
              <X className="w-5 h-5" />
            </div>
          </motion.div>

          <div className="mt-auto space-y-2">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="w-10 h-10 rounded-md flex items-center justify-center text-muted-foreground hover:bg-muted cursor-pointer relative group transition-colors duration-150"
              onClick={() => document.dispatchEvent(new KeyboardEvent('keydown', { key: '?' }))}
            >
              <HelpCircle className="w-5 h-5" />
              <span className="absolute left-14 bg-popover text-popover-foreground px-2 py-1 rounded text-xs opacity-0 group-hover:opacity-100 transition-opacity duration-150 whitespace-nowrap border border-border pointer-events-none z-50 shadow-lg">
                Help
              </span>
            </motion.div>
            
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.35 }}
              className="w-10 h-10 rounded-md flex items-center justify-center text-muted-foreground hover:bg-muted cursor-pointer relative group transition-colors duration-150"
            >
              <Bell className="w-5 h-5" />
              {notificationCount > 0 && (
                <motion.span 
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute top-1 right-1 w-4 h-4 bg-destructive rounded-full border-2 border-background flex items-center justify-center text-[10px] font-bold text-white"
                >
                  {notificationCount}
                </motion.span>
              )}
              <span className="absolute left-14 bg-popover text-popover-foreground px-2 py-1 rounded text-xs opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap border border-border pointer-events-none z-50 shadow-lg">
                Notifications
              </span>
            </motion.div>
          </div>
        </motion.aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
          {children}
        </main>
      </div>

      <KeyboardShortcuts />
    </div>
  );
}