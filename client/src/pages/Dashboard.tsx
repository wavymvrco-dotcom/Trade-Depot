import { useState, useCallback, useMemo } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { ChartPanel } from "@/components/terminal/ChartPanel";
import { ChartTabs } from "@/components/terminal/ChartTabs";
import { EconomicFeed } from "@/components/news/EconomicFeed";
import { EnhancedOrderPanel } from "@/components/terminal/EnhancedOrderPanel";
import { StrategyPanel, type Strategy } from "@/components/terminal/StrategyPanel";
import { AINotification } from "@/components/ai/AINotification";
import { StrategyAdvisor } from "@/components/ai/StrategyAdvisor";
import { useToast } from "@/hooks/use-toast";
import { MOCK_TRADES } from "@/lib/mock-data";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface ChartTab {
  id: string;
  symbol: string;
  label: string;
  strategy: Strategy | null;
}

interface StrategyAdvice {
  approved: boolean;
  confidence: number;
  reasoning: string[];
  suggestion?: string;
}

export default function Dashboard() {
  const { toast } = useToast();
  const [tabs, setTabs] = useState<ChartTab[]>([
    { id: "tab1", symbol: "EURUSD", label: "EURUSD", strategy: null },
  ]);
  const [activeTabId, setActiveTabId] = useState("tab1");
  const [strategyAdvice, setStrategyAdvice] = useState<StrategyAdvice | null>(null);
  const [showAddChart, setShowAddChart] = useState(false);
  const [newSymbol, setNewSymbol] = useState("");


  const activeTab = useMemo(() => tabs.find((t) => t.id === activeTabId) || tabs[0], [tabs, activeTabId]);
  const otherStrategy = useMemo(() => tabs.find((t) => t.id !== activeTabId)?.strategy || null, [tabs, activeTabId]);

  const handleSetStrategy = useCallback((strategy: Strategy) => {
    setTabs((prev) =>
      prev.map((t) => (t.id === activeTabId ? { ...t, strategy } : t))
    );
  }, [activeTabId]);

  const handleStrategyAdvice = useCallback((advice: StrategyAdvice) => {
    setStrategyAdvice(advice);
  }, []);

  const handleAddChart = useCallback(() => {
    if (!newSymbol.trim()) return;
    const sym = newSymbol.toUpperCase();
    const newTab: ChartTab = {
      id: `tab-${Date.now()}`,
      symbol: sym,
      label: sym,
      strategy: null,
    };
    setTabs((prev) => [...prev, newTab]);
    setActiveTabId(newTab.id);
    setNewSymbol("");
    setShowAddChart(false);
  }, [newSymbol]);

  const handleCloseTab = useCallback((id: string) => {
    if (tabs.length === 1) {
      toast({
        title: "Cannot close",
        description: "You need at least one chart open.",
        variant: "destructive",
      });
      return;
    }
    const newTabs = tabs.filter((t) => t.id !== id);
    setTabs(newTabs);
    if (activeTabId === id) {
      setActiveTabId(newTabs[0].id);
    }
  }, [tabs.length, activeTabId, toast]);

  const handleExecuteTrade = useCallback(() => {
    toast({
      title: "Trade Executed",
      description: "SELL 0.5 EURUSD @ 1.08520 executed successfully.",
      variant: "default", 
      className: "border-green-500/50 text-foreground"
    });
  }, [toast]);

  const handleCancelTrade = useCallback(() => {
    toast({
      title: "Trade Cancelled",
      description: "AI signal ignored.",
      variant: "destructive"
    });
  }, [toast]);

  return (
    <AppLayout>
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-background">
        
        {/* Top Header / Chart Tabs */}
        <div className="shrink-0 bg-card/40 border-b border-border/50">
          <ChartTabs
            tabs={tabs}
            activeTab={activeTabId}
            onSelectTab={setActiveTabId}
            onAddTab={() => setShowAddChart(true)}
            onCloseTab={handleCloseTab}
          />
        </div>

        {/* Main Interface Layout */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          
          {/* Left Column: Chart & Bottom Panel */}
          <div className="flex-1 flex flex-col min-w-0 border-r border-border/50">
            
            {/* Main Chart Area */}
            <div className="flex-1 relative bg-[#131722] min-h-[300px]">
               <ChartPanel symbol={activeTab.symbol} />
            </div>

            {/* Bottom Panel: Trades & News Tabbed Interface */}
            <div className="h-64 shrink-0 bg-card/30 border-t border-border/50 flex flex-col">
              <Tabs defaultValue="positions" className="w-full h-full flex flex-col">
                <div className="px-4 border-b border-border/50 bg-muted/20">
                  <TabsList className="bg-transparent h-10 p-0 gap-6">
                    <TabsTrigger value="positions" className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:shadow-none rounded-none px-0 h-10 text-[11px] uppercase tracking-wider font-semibold text-muted-foreground data-[state=active]:text-foreground transition-none">
                      <span className="flex items-center gap-2">
                        Open Positions
                        <span className="bg-primary/20 text-primary px-1.5 py-0.5 rounded text-[10px]">2</span>
                      </span>
                    </TabsTrigger>
                    <TabsTrigger value="history" className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:shadow-none rounded-none px-0 h-10 text-[11px] uppercase tracking-wider font-semibold text-muted-foreground data-[state=active]:text-foreground transition-none">
                      Trade History
                    </TabsTrigger>
                    <TabsTrigger value="news" className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:shadow-none rounded-none px-0 h-10 text-[11px] uppercase tracking-wider font-semibold text-muted-foreground data-[state=active]:text-foreground transition-none">
                      <span className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse"></div>
                        Live News Feed
                      </span>
                    </TabsTrigger>
                  </TabsList>
                </div>
                
                <TabsContent value="positions" className="flex-1 m-0 overflow-auto bg-background/20 data-[state=active]:flex flex-col">
                  <Table>
                    <TableHeader className="bg-muted/30 sticky top-0 z-10 backdrop-blur-sm">
                      <TableRow className="hover:bg-transparent border-b-border/30">
                        <TableHead className="w-[100px] text-[10px] uppercase tracking-wider font-semibold h-8 text-muted-foreground">Order ID</TableHead>
                        <TableHead className="text-[10px] uppercase tracking-wider font-semibold h-8 text-muted-foreground">Time</TableHead>
                        <TableHead className="text-[10px] uppercase tracking-wider font-semibold h-8 text-muted-foreground">Type</TableHead>
                        <TableHead className="text-[10px] uppercase tracking-wider font-semibold h-8 text-muted-foreground">Size</TableHead>
                        <TableHead className="text-[10px] uppercase tracking-wider font-semibold h-8 text-muted-foreground">Symbol</TableHead>
                        <TableHead className="text-[10px] uppercase tracking-wider font-semibold h-8 text-muted-foreground">Price</TableHead>
                        <TableHead className="text-[10px] uppercase tracking-wider font-semibold h-8 text-right text-muted-foreground">Profit</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {MOCK_TRADES.map((trade) => (
                        <TableRow key={trade.id} className="font-mono text-[11px] border-border/20 hover:bg-muted/30 transition-colors">
                          <TableCell className="text-muted-foreground">{trade.id}</TableCell>
                          <TableCell className="text-muted-foreground">10:45:22</TableCell>
                          <TableCell>
                            <span className={trade.type === 'buy' ? 'text-green-500 font-bold bg-green-500/10 px-1.5 py-0.5 rounded' : 'text-red-500 font-bold bg-red-500/10 px-1.5 py-0.5 rounded'}>
                              {trade.type.toUpperCase()}
                            </span>
                          </TableCell>
                          <TableCell>{trade.size?.toFixed(2) || '0.10'}</TableCell>
                          <TableCell className="font-bold">{trade.symbol}</TableCell>
                          <TableCell>{trade.price}</TableCell>
                          <TableCell className={`text-right font-bold ${trade.profit > 0 ? 'text-green-500' : 'text-red-500'}`}>
                            {trade.profit > 0 ? '+' : ''}{trade.profit.toFixed(2)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TabsContent>
                
                <TabsContent value="history" className="flex-1 m-0 overflow-auto bg-background/20 flex items-center justify-center text-muted-foreground text-xs p-4 text-center">
                  <div className="flex flex-col items-center gap-2">
                     <p>No recent trade history available.</p>
                     <p className="text-[10px]">Your closed trades and P/L performance will appear here.</p>
                  </div>
                </TabsContent>

                <TabsContent value="news" className="flex-1 m-0 overflow-hidden data-[state=active]:flex flex-col relative">
                  <div className="absolute inset-0">
                    <EconomicFeed />
                  </div>
                </TabsContent>
              </Tabs>
            </div>
          </div>

          {/* Right Column: Unified Order & Strategy Sidebar */}
          <div className="w-full md:w-[320px] lg:w-[360px] shrink-0 bg-card flex flex-col h-[50vh] md:h-auto overflow-hidden">
             
             {/* Strategy Section */}
             <div className="shrink-0 bg-background/30">
               <div className="px-5 py-3 border-b border-border/50 flex items-center justify-between bg-muted/20">
                 <span className="font-semibold text-xs uppercase tracking-wider text-muted-foreground">AI Strategy Settings</span>
               </div>
               <StrategyPanel
                  symbol={activeTab.symbol}
                  currentStrategy={activeTab.strategy}
                  onStrategySet={handleSetStrategy}
                  onStrategyAdvice={handleStrategyAdvice}
                  canCopyFrom={otherStrategy}
                />
             </div>

             {/* Order Entry Section */}
             <div className="flex-1 overflow-hidden flex flex-col relative bg-card/50">
               <EnhancedOrderPanel />
             </div>
             
          </div>

        </div>
      </div>

      {/* AI Notification Overlay */}
      <AINotification onExecute={handleExecuteTrade} onCancel={handleCancelTrade} />

      {/* Strategy Advisor Dialog */}
      <StrategyAdvisor
        advice={strategyAdvice}
        onDismiss={() => setStrategyAdvice(null)}
      />

      {/* Add Chart Dialog */}
      <Dialog open={showAddChart} onOpenChange={setShowAddChart}>
        <DialogContent className="bg-card/95 backdrop-blur-xl border-border">
          <DialogHeader>
            <DialogTitle>Add Chart</DialogTitle>
            <DialogDescription>Enter a symbol to add a new chart.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              placeholder="e.g., GBPUSD, AUDJPY"
              value={newSymbol}
              onChange={(e) => setNewSymbol(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleAddChart();
              }}
              className="bg-background text-foreground border-border"
              autoFocus
            />
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setShowAddChart(false);
                  setNewSymbol("");
                }}
              >
                Cancel
              </Button>
              <Button
                className="flex-1 bg-primary hover:bg-primary/90"
                onClick={handleAddChart}
              >
                Add Chart
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
