import { 
  ResizableHandle, 
  ResizablePanel, 
  ResizablePanelGroup 
} from "@/components/ui/resizable";
import { AppLayout } from "@/components/layout/AppLayout";
import { ChartPanel } from "@/components/terminal/ChartPanel";
import { EconomicFeed } from "@/components/news/EconomicFeed";
import { OrderPanel } from "@/components/terminal/OrderPanel";
import { AINotification } from "@/components/ai/AINotification";
import { useToast } from "@/hooks/use-toast";
import { MOCK_TRADES } from "@/lib/mock-data";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export default function Dashboard() {
  const { toast } = useToast();

  const handleExecuteTrade = () => {
    toast({
      title: "Trade Executed",
      description: "SELL 0.5 EURUSD @ 1.08520 executed successfully.",
      variant: "default", 
      className: "border-green-500/50 text-foreground"
    });
  };

  const handleCancelTrade = () => {
    toast({
      title: "Trade Cancelled",
      description: "AI signal ignored.",
      variant: "destructive"
    });
  };

  return (
    <AppLayout>
      <ResizablePanelGroup direction="horizontal" className="h-full">
        {/* Main Chart Area */}
        <ResizablePanel defaultSize={75}>
          <ResizablePanelGroup direction="vertical">
            <ResizablePanel defaultSize={70}>
              <ChartPanel />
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
        <ResizablePanel defaultSize={25} maxSize={30} minSize={20} className="bg-card">
          <OrderPanel />
        </ResizablePanel>
      </ResizablePanelGroup>

      {/* AI Notification Overlay */}
      <AINotification onExecute={handleExecuteTrade} onCancel={handleCancelTrade} />
    </AppLayout>
  );
}