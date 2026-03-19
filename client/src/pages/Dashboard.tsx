import { useState, useCallback, useMemo } from "react";
import { 
  ResizableHandle, 
  ResizablePanel, 
  ResizablePanelGroup 
} from "@/components/ui/resizable";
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
      <ResizablePanelGroup direction="horizontal" className="h-full">
        {/* Main Chart Area */}
        <ResizablePanel defaultSize={65} minSize={35} className="md:min-w-0">
          <ResizablePanelGroup direction="vertical">
            {/* Chart Container */}
            <ResizablePanel defaultSize={70} className="flex flex-col">
              {/* Chart Tabs */}
              <ChartTabs
                tabs={tabs}
                activeTab={activeTabId}
                onSelectTab={setActiveTabId}
                onAddTab={() => setShowAddChart(true)}
                onCloseTab={handleCloseTab}
              />
              
              {/* Strategy Panel */}
              <StrategyPanel
                symbol={activeTab.symbol}
                currentStrategy={activeTab.strategy}
                onStrategySet={handleSetStrategy}
                onStrategyAdvice={handleStrategyAdvice}
                canCopyFrom={otherStrategy}
              />
              
              {/* Chart */}
              <div className="flex-1 min-h-0">
                <ChartPanel symbol={activeTab.symbol} />
              </div>
            </ResizablePanel>
            
            <ResizableHandle />
            
            {/* Bottom Panel: Trades & News */}
            <ResizablePanel defaultSize={30}>
              <ResizablePanelGroup direction="horizontal">
                {/* Active Trades */}
                <ResizablePanel defaultSize={70} className="bg-card/30">
                  <div className="h-full flex flex-col">
                    <div className="h-10 px-4 border-b border-border flex items-center bg-card/50">
                      <span className="font-semibold text-sm">Terminal: Trade Operations</span>
                    </div>
                    <div className="flex-1 overflow-auto">
                       <Table>
                        <TableHeader className="bg-muted/50 sticky top-0">
                          <TableRow className="hover:bg-transparent">
                            <TableHead className="w-[100px] text-xs h-8">Order ID</TableHead>
                            <TableHead className="text-xs h-8">Time</TableHead>
                            <TableHead className="text-xs h-8">Type</TableHead>
                            <TableHead className="text-xs h-8">Size</TableHead>
                            <TableHead className="text-xs h-8">Symbol</TableHead>
                            <TableHead className="text-xs h-8">Price</TableHead>
                            <TableHead className="text-xs h-8 text-right">Profit</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {MOCK_TRADES.map((trade) => (
                            <TableRow key={trade.id} className="font-mono text-xs border-border hover:bg-muted/30">
                              <TableCell>{trade.id}</TableCell>
                              <TableCell>10:45:22</TableCell>
                              <TableCell>
                                <span className={trade.type === 'buy' ? 'text-green-500' : 'text-red-500'}>
                                  {trade.type.toUpperCase()}
                                </span>
                              </TableCell>
                              <TableCell>0.10</TableCell>
                              <TableCell>{trade.symbol}</TableCell>
                              <TableCell>{trade.price}</TableCell>
                              <TableCell className={`text-right ${trade.profit > 0 ? 'text-green-500' : 'text-red-500'}`}>
                                {trade.profit > 0 ? '+' : ''}{trade.profit.toFixed(2)}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                </ResizablePanel>
                <ResizableHandle />
                {/* News Feed in Bottom Right */}
                <ResizablePanel defaultSize={30}>
                  <EconomicFeed />
                </ResizablePanel>
              </ResizablePanelGroup>
            </ResizablePanel>
          </ResizablePanelGroup>
        </ResizablePanel>
        
        <ResizableHandle />
        
        {/* Right Sidebar: Order Entry */}
        <ResizablePanel defaultSize={35} maxSize={45} minSize={20} className="bg-card overflow-hidden md:min-w-0">
          <EnhancedOrderPanel />
        </ResizablePanel>
      </ResizablePanelGroup>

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