import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";

const shortcuts = [
  { keys: ["B"], desc: "Quick BUY order at market", category: "Trading" },
  { keys: ["S"], desc: "Quick SELL order at market", category: "Trading" },
  { keys: ["Ctrl", "C"], desc: "Close all open positions", category: "Trading" },
  { keys: ["Ctrl", "A"], desc: "Analyse current symbol with AI", category: "Trading" },
  { keys: ["Esc"], desc: "Cancel / close modals", category: "Trading" },
  { keys: ["Alt", "+"], desc: "Add new chart tab", category: "Charts" },
  { keys: ["Alt", "-"], desc: "Close chart tab", category: "Charts" },
  { keys: ["Alt", "1"], desc: "1-minute chart", category: "Charts" },
  { keys: ["Alt", "5"], desc: "5-minute chart", category: "Charts" },
  { keys: ["Alt", "H"], desc: "1-hour chart", category: "Charts" },
  { keys: ["Alt", "D"], desc: "Daily chart", category: "Charts" },
  { keys: ["G"], desc: "Go to Dashboard", category: "Navigation" },
  { keys: ["A"], desc: "Go to AI Advisor", category: "Navigation" },
  { keys: ["J"], desc: "Go to Journal", category: "Navigation" },
  { keys: ["M"], desc: "Go to Marketplace", category: "Navigation" },
  { keys: ["N"], desc: "Go to Analytics", category: "Navigation" },
  { keys: ["T"], desc: "Toggle strategy / preferences panel", category: "UI" },
  { keys: ["D"], desc: "Toggle dark / light theme", category: "UI" },
  { keys: ["?"], desc: "Show this keyboard shortcut guide", category: "Help" },
];

interface Props {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function KeyboardShortcuts({ open: controlledOpen, onOpenChange }: Props) {
  const [internalOpen, setInternalOpen] = useState(false);

  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setOpen = (v: boolean) => {
    setInternalOpen(v);
    onOpenChange?.(v);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "?") {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const categories = Array.from(new Set(shortcuts.map(s => s.category)));

  return (
    <Dialog open={isOpen} onOpenChange={setOpen}>
      <DialogContent className="max-w-md bg-card/95 backdrop-blur-xl border-border">
        <DialogHeader>
          <DialogTitle>Keyboard Shortcuts</DialogTitle>
          <DialogDescription>Pro trading keyboard commands</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 max-h-96 overflow-y-auto">
          {categories.map((category) => (
            <motion.div key={category} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2">{category}</h4>
              <div className="space-y-2">
                {shortcuts.filter(s => s.category === category).map((shortcut, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2 rounded bg-muted/50 hover:bg-muted transition-colors">
                    <span className="text-sm">{shortcut.desc}</span>
                    <div className="flex items-center gap-1">
                      {shortcut.keys.map((key, i) => (
                        <span key={i} className="flex items-center gap-1">
                          {i > 0 && <span className="text-[10px] text-muted-foreground">+</span>}
                          <Badge variant="outline" className="font-mono text-xs h-6 px-1.5">{key}</Badge>
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
