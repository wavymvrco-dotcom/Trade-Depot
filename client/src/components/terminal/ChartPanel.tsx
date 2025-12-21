import { memo, useMemo } from "react";
import { 
  Area, 
  AreaChart, 
  CartesianGrid, 
  ResponsiveContainer, 
  Tooltip, 
  XAxis, 
  YAxis 
} from "recharts";
import { MOCK_CANDLES } from "@/lib/mock-data";
import { Card } from "@/components/ui/card";
import { Maximize2, RefreshCw } from "lucide-react";

const ChartPanelContent = memo(function ChartPanelContent() {
  const chartData = useMemo(() => MOCK_CANDLES, []);
  return (
    <div className="h-full flex flex-col bg-card/30">
      {/* Chart Toolbar */}
      <div className="h-12 border-b border-border flex items-center justify-between px-6 bg-card/50">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="font-bold font-mono text-lg">EURUSD</span>
            <span className="text-xs bg-muted px-1.5 py-0.5 rounded text-muted-foreground">M15</span>
          </div>
          <div className="h-4 w-[1px] bg-border mx-2"></div>
          <div className="flex gap-1 text-xs font-mono">
            <span className="text-muted-foreground">O:</span> <span className="text-foreground">1.08450</span>
            <span className="text-muted-foreground ml-2">H:</span> <span className="text-green-500">1.08520</span>
            <span className="text-muted-foreground ml-2">L:</span> <span className="text-red-500">1.08410</span>
            <span className="text-muted-foreground ml-2">C:</span> <span className="text-foreground">1.08495</span>
          </div>
        </div>
        <div className="flex gap-2">
          <button className="p-1.5 hover:bg-muted rounded text-muted-foreground hover:text-foreground transition-colors">
            <RefreshCw className="w-4 h-4" />
          </button>
          <button className="p-1.5 hover:bg-muted rounded text-muted-foreground hover:text-foreground transition-colors">
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Chart Area */}
      <div className="flex-1 p-6 min-h-0 relative group">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} opacity={0.4} />
            <XAxis 
              dataKey="time" 
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10, fontFamily: 'var(--font-mono)' }}
              axisLine={false}
              tickLine={false}
              dy={10}
            />
            <YAxis 
              domain={['auto', 'auto']}
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10, fontFamily: 'var(--font-mono)' }}
              axisLine={false}
              tickLine={false}
              dx={-10}
              width={60}
              tickFormatter={(val) => val.toFixed(5)}
            />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: 'hsl(var(--popover))', 
                borderColor: 'hsl(var(--border))',
                borderRadius: 'var(--radius)',
                color: 'hsl(var(--popover-foreground))',
                fontSize: '12px',
                fontFamily: 'var(--font-mono)'
              }}
              itemStyle={{ color: 'hsl(var(--primary))' }}
            />
            <Area 
              type="monotone" 
              dataKey="close" 
              stroke="hsl(var(--primary))" 
              strokeWidth={2}
              fillOpacity={1} 
              fill="url(#colorPrice)" 
              animationDuration={1500}
            />
            
            {/* Mock Moving Average */}
            <Area 
              type="monotone" 
              dataKey="open" 
              stroke="hsl(var(--destructive))" 
              strokeWidth={1}
              strokeDasharray="4 4"
              fill="none" 
              animationDuration={1500}
            />
          </AreaChart>
        </ResponsiveContainer>
        
        {/* Mock Watermark */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.03]">
          <span className="text-9xl font-black">EURUSD</span>
        </div>
      </div>
    </div>
  );
});

export function ChartPanel() {
  return <ChartPanelContent />;
}