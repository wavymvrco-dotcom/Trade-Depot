import { useState } from "react";
import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  Newspaper, 
  Settings, 
  LineChart, 
  Bot, 
  Bell 
} from "lucide-react";
import { cn } from "@/lib/utils";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  const navItems = [
    { icon: LayoutDashboard, label: "Terminal", path: "/" },
    { icon: LineChart, label: "Analysis", path: "/analysis" },
    { icon: Newspaper, label: "News", path: "/news" },
    { icon: Bot, label: "AI Advisor", path: "/ai" },
    { icon: Settings, label: "Settings", path: "/settings" },
  ];

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      {/* Sidebar */}
      <aside className="w-16 border-r border-border flex flex-col items-center py-4 gap-4 bg-card/50 backdrop-blur-sm z-50">
        <div className="w-10 h-10 rounded-lg bg-primary/20 text-primary flex items-center justify-center mb-4">
          <LineChart className="w-6 h-6" />
        </div>
        
        {navItems.map((item) => (
          <Link key={item.path} href={item.path}>
            <div 
              className={cn(
                "w-10 h-10 rounded-md flex items-center justify-center cursor-pointer transition-all duration-200 hover:bg-muted group relative",
                location === item.path ? "bg-primary text-primary-foreground hover:bg-primary/90" : "text-muted-foreground"
              )}
            >
              <item.icon className="w-5 h-5" />
              {/* Tooltip */}
              <span className="absolute left-14 bg-popover text-popover-foreground px-2 py-1 rounded text-xs opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap border border-border pointer-events-none z-50">
                {item.label}
              </span>
            </div>
          </Link>
        ))}

        <div className="mt-auto">
          <div className="w-10 h-10 rounded-md flex items-center justify-center text-muted-foreground hover:bg-muted cursor-pointer relative">
            <Bell className="w-5 h-5" />
            <span className="absolute top-2 right-2 w-2 h-2 bg-destructive rounded-full border-2 border-background"></span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {children}
      </main>
    </div>
  );
}