import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MOCK_NEWS } from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import { AlertCircle, TrendingDown, TrendingUp } from "lucide-react";

export function EconomicFeed() {
  return (
    <div className="flex flex-col h-full bg-card/30 border-t border-border">
      <div className="h-10 flex items-center px-4 border-b border-border bg-card/50 gap-2">
        <span className="font-semibold text-sm">Economic Calendar</span>
        <Badge variant="outline" className="text-[10px] h-5 border-destructive text-destructive gap-1 px-1">
          <AlertCircle className="w-3 h-3" />
          High Impact
        </Badge>
      </div>
      
      <ScrollArea className="flex-1">
        <div className="divide-y divide-border">
          {MOCK_NEWS.map((item) => (
            <div key={item.id} className="p-3 hover:bg-muted/50 transition-colors group cursor-pointer relative overflow-hidden">
              <div className="flex items-start justify-between mb-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-muted-foreground">{item.time}</span>
                  <Badge 
                    variant="secondary" 
                    className={cn(
                      "text-[10px] px-1 h-5 font-mono",
                      item.impact === 'High' ? "bg-destructive/20 text-destructive hover:bg-destructive/30" : 
                      item.impact === 'Medium' ? "bg-orange-500/20 text-orange-500 hover:bg-orange-500/30" : 
                      "bg-blue-500/20 text-blue-500"
                    )}
                  >
                    {item.currency}
                  </Badge>
                </div>
                {/* Impact Indicator Dots */}
                <div className="flex gap-0.5">
                  <div className={cn("w-1.5 h-1.5 rounded-full", item.impact === 'Low' ? "bg-muted-foreground" : "bg-destructive")}></div>
                  <div className={cn("w-1.5 h-1.5 rounded-full", item.impact === 'High' || item.impact === 'Medium' ? "bg-destructive" : "bg-muted/30")}></div>
                  <div className={cn("w-1.5 h-1.5 rounded-full", item.impact === 'High' ? "bg-destructive" : "bg-muted/30")}></div>
                </div>
              </div>
              
              <h4 className="text-sm font-medium leading-snug group-hover:text-primary transition-colors mb-2">
                {item.title}
              </h4>
              
              {item.forecast && (
                <div className="flex gap-4 text-xs font-mono text-muted-foreground">
                  <span>Fcst: <span className="text-foreground">{item.forecast}</span></span>
                  <span>Prev: <span className="text-foreground">{item.previous}</span></span>
                </div>
              )}

              {/* Hover highlight effect */}
              <div className="absolute left-0 top-0 bottom-0 w-[2px] bg-primary opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}