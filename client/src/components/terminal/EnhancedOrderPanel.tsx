import { useState, useMemo, useCallback, memo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Slider } from "@/components/ui/slider";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ChevronDown, ChevronUp, Calculator } from "lucide-react";
import { motion } from "framer-motion";

const EnhancedOrderPanelContent = memo(function EnhancedOrderPanel() {
  const [lotSize, setLotSize] = useState([0.1]);
  const [riskPercent, setRiskPercent] = useState([2]);
  const [showRiskCalc, setShowRiskCalc] = useState(false);
  const [slPrice, setSlPrice] = useState("1.08410");
  const [tpPrice, setTpPrice] = useState("1.08700");

  const entryPrice = 1.08520;
  
  const riskCalcs = useMemo(() => {
    const slPips = Math.abs((parseFloat(slPrice) - entryPrice) * 10000);
    const tpPips = Math.abs((parseFloat(tpPrice) - entryPrice) * 10000);
    const riskReward = (tpPips / slPips).toFixed(2);
    const riskAmount = (10450.20 * (riskPercent[0] / 100)).toFixed(2);
    const rewardAmount = (parseFloat(riskAmount) * parseFloat(riskReward)).toFixed(2);
    return { slPips, tpPips, riskReward, riskAmount, rewardAmount };
  }, [slPrice, tpPrice, riskPercent]);

  const handleLotDecrease = useCallback(() => {
    setLotSize([Math.max(0.01, lotSize[0] - 0.01)]);
  }, [lotSize]);
  
  const handleLotIncrease = useCallback(() => {
    setLotSize([lotSize[0] + 0.01]);
  }, [lotSize]);
  
  const handleSlPriceChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSlPrice(e.target.value);
  }, []);
  
  const handleTpPriceChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setTpPrice(e.target.value);
  }, []);

  return (
    <>
      <div className="h-full overflow-y-auto flex flex-col p-4 md:p-6 space-y-4 md:space-y-6">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-1">
          <h2 className="font-bold text-lg">Order Execution</h2>
          <div className="flex justify-between items-center text-xs text-muted-foreground">
            <span>Balance: <span className="text-foreground font-mono">$10,450.20</span></span>
            <span>Equity: <span className="text-foreground font-mono">$10,432.50</span></span>
          </div>
        </motion.div>

        <Tabs defaultValue="market" className="w-full">
          <TabsList className="w-full grid grid-cols-3 bg-muted/50">
            <TabsTrigger value="market">Market</TabsTrigger>
            <TabsTrigger value="pending">Pending</TabsTrigger>
            <TabsTrigger value="risk">Risk</TabsTrigger>
          </TabsList>
          
          <TabsContent value="market" className="space-y-6 mt-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
              <Label className="text-xs uppercase text-muted-foreground">Volume (Lots)</Label>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="icon" className="h-8 w-8 hover:bg-primary/20" onClick={handleLotDecrease}>
                  <ChevronDown className="h-4 w-4" />
                </Button>
                <Input 
                  type="number" 
                  value={lotSize[0].toFixed(2)} 
                  className="h-8 font-mono text-center bg-background border-primary/30" 
                  onChange={() => {}} 
                />
                <Button variant="outline" size="icon" className="h-8 w-8 hover:bg-primary/20" onClick={handleLotIncrease}>
                  <ChevronUp className="h-4 w-4" />
                </Button>
              </div>
              <Slider 
                value={lotSize} 
                min={0.01} 
                max={5.0} 
                step={0.01} 
                onValueChange={setLotSize}
                className="py-2" 
              />
            </motion.div>

            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Stop Loss</Label>
                <Input className="h-8 font-mono bg-background border-destructive/30 text-destructive" placeholder="0.00000" value={slPrice} onChange={handleSlPriceChange} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Take Profit</Label>
                <Input className="h-8 font-mono bg-background border-green-500/30 text-green-500" placeholder="0.00000" value={tpPrice} onChange={handleTpPriceChange} />
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="bg-muted/40 p-2 rounded text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Risk/Reward:</span>
                <span className="font-mono font-bold text-accent">1:{riskCalcs.riskReward}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">S/L Pips:</span>
                <span className="font-mono text-destructive">{riskCalcs.slPips.toFixed(1)}</span>
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="grid grid-cols-2 gap-4 pt-3">
              <Button className="bg-destructive hover:bg-destructive/90 text-destructive-foreground h-12 flex flex-col items-center justify-center gap-0 transition-all hover:shadow-lg hover:shadow-destructive/20">
                <span className="font-bold text-sm">SELL</span>
                <span className="text-xs font-mono opacity-80">1.08410</span>
              </Button>
              <Button className="bg-green-600 hover:bg-green-700 text-white h-12 flex flex-col items-center justify-center gap-0 transition-all hover:shadow-lg hover:shadow-green-500/20">
                <span className="font-bold text-sm">BUY</span>
                <span className="text-xs font-mono opacity-80">1.08520</span>
              </Button>
            </motion.div>
          </TabsContent>

          <TabsContent value="risk" className="space-y-6 mt-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
              <Label className="text-xs uppercase text-muted-foreground">Risk % of Balance</Label>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-primary">{riskPercent[0]}%</span>
                <Slider 
                  value={riskPercent} 
                  min={0.5} 
                  max={5} 
                  step={0.1} 
                  onValueChange={setRiskPercent}
                  className="flex-1" 
                />
              </div>
              
              <div className="space-y-2 mt-4 p-3 bg-accent/10 rounded border border-accent/20">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Risk Amount:</span>
                  <span className="font-mono font-bold text-accent">${riskCalcs.riskAmount}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Potential Reward:</span>
                  <span className="font-mono font-bold text-green-500">${riskCalcs.rewardAmount}</span>
                </div>
                <div className="flex justify-between text-xs pt-2 border-t border-accent/20">
                  <span className="text-muted-foreground">Risk/Reward Ratio:</span>
                  <span className="font-mono font-bold">1:{riskCalcs.riskReward}</span>
                </div>
              </div>
            </motion.div>
          </TabsContent>
        </Tabs>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} className="mt-auto border-t border-border pt-6 space-y-3">
          <Button 
            variant="outline" 
            className="w-full h-9 text-xs gap-2 border-accent/50 hover:bg-accent/10"
            onClick={() => setShowRiskCalc(true)}
          >
            <Calculator className="w-4 h-4" />
            Risk Calculator
          </Button>
          <div className="h-px bg-border"></div>
          <h3 className="text-xs font-semibold text-muted-foreground">Quick Execution</h3>
          <div className="flex items-center gap-2">
            <div className="flex-1 bg-muted/30 p-2 rounded border border-border border-dashed text-center">
               <span className="text-xs text-muted-foreground">AI Auto-Trading</span>
               <div className="text-green-500 font-bold text-sm animate-pulse-soft">● ACTIVE</div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Risk Calculator Dialog */}
      <Dialog open={showRiskCalc} onOpenChange={setShowRiskCalc}>
        <DialogContent className="bg-card/95 backdrop-blur-xl border-border">
          <DialogHeader>
            <DialogTitle>Risk/Reward Calculator</DialogTitle>
            <DialogDescription>Calculate optimal position sizing</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-muted-foreground mb-1">Entry Price</p>
                <p className="font-mono font-bold text-lg">1.08520</p>
              </div>
              <div>
                <p className="text-muted-foreground mb-1">Current Risk %</p>
                <p className="font-mono font-bold text-lg text-accent">{riskPercent[0]}%</p>
              </div>
            </div>
            <div className="space-y-2 p-3 bg-accent/10 rounded border border-accent/20 text-xs">
              <div className="flex justify-between">
                <span>Position Size:</span>
                <span className="font-mono font-bold">{lotSize[0].toFixed(2)} lots</span>
              </div>
              <div className="flex justify-between">
                <span>Risk Amount:</span>
                <span className="font-mono font-bold text-destructive">${riskCalcs.riskAmount}</span>
              </div>
              <div className="flex justify-between text-green-500">
                <span>Potential Profit:</span>
                <span className="font-mono font-bold">${riskCalcs.rewardAmount}</span>
              </div>
            </div>
            <Button className="w-full bg-primary hover:bg-primary/90" onClick={() => setShowRiskCalc(false)}>
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
});

export function EnhancedOrderPanel() {
  return <EnhancedOrderPanelContent />;
}