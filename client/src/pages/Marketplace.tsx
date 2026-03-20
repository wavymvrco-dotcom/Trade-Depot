import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  Store, TrendingUp, Heart, Copy, Plus, X, Search, Filter,
  BarChart2, Shield, Zap, Star, Users, ChevronRight, Trash2,
} from "lucide-react";
import { format } from "date-fns";

const STYLE_COLORS: Record<string, string> = {
  scalping: "text-orange-400 bg-orange-400/10",
  swing: "text-blue-400 bg-blue-400/10",
  position: "text-purple-400 bg-purple-400/10",
  daytrading: "text-green-400 bg-green-400/10",
};

function StatBadge({ label, value, color = "text-foreground" }: { label: string; value: string; color?: string }) {
  return (
    <div className="text-center">
      <div className={cn("text-base font-bold font-mono", color)}>{value}</div>
      <div className="text-[10px] text-muted-foreground">{label}</div>
    </div>
  );
}

function ListingCard({ listing, onVote, onCopy, onDelete, currentUserId }: {
  listing: any; onVote: () => void; onCopy: () => void; onDelete?: () => void; currentUserId?: string;
}) {
  const isOwn = listing.authorId === currentUserId;
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      className="bg-card/50 border border-border rounded-xl p-5 hover:border-primary/40 transition-all duration-200 group"
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className={cn("text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase", STYLE_COLORS[listing.style] || "text-muted-foreground bg-muted")}>
              {listing.style}
            </span>
            <span className="text-[10px] text-muted-foreground">{listing.category}</span>
          </div>
          <h3 className="font-semibold text-sm leading-tight truncate">{listing.title}</h3>
          <p className="text-[11px] text-muted-foreground mt-0.5">by {listing.authorName}</p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0 ml-3">
          {isOwn && onDelete && (
            <button onClick={onDelete} className="w-7 h-7 rounded flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            onClick={onVote}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-muted/50 hover:bg-primary/10 hover:text-primary transition-colors text-xs"
            data-testid={`vote-${listing.id}`}
          >
            <Heart className="w-3.5 h-3.5" />
            <span className="font-mono font-semibold">{listing.upvotes}</span>
          </button>
        </div>
      </div>

      <p className="text-xs text-muted-foreground line-clamp-2 mb-4">{listing.description}</p>

      <div className="grid grid-cols-4 gap-2 py-3 border-y border-border mb-4">
        <StatBadge label="Risk" value={`${listing.riskPercent}%`} color="text-foreground" />
        <StatBadge label="Win Rate" value={listing.winRate ? `${listing.winRate}%` : "—"} color={listing.winRate > 55 ? "text-green-400" : "text-muted-foreground"} />
        <StatBadge label="Return" value={listing.totalReturn ? `${listing.totalReturn > 0 ? "+" : ""}${listing.totalReturn}%` : "—"} color={listing.totalReturn > 0 ? "text-green-400" : listing.totalReturn < 0 ? "text-red-400" : "text-muted-foreground"} />
        <StatBadge label="Copies" value={String(listing.copyCount)} color="text-muted-foreground" />
      </div>

      <Button
        size="sm" className="w-full h-8 text-xs" variant="outline"
        onClick={onCopy}
        data-testid={`copy-listing-${listing.id}`}
      >
        <Copy className="w-3 h-3 mr-1.5" /> Apply This Strategy
      </Button>
    </motion.div>
  );
}

function PublishModal({ onClose }: { onClose: () => void }) {
  const { toast } = useToast();
  const qc = useQueryClient();
  const { user } = useAuth();
  const [form, setForm] = useState({
    title: "", description: "", style: "swing", category: "forex",
    riskPercent: "2", winRate: "", totalReturn: "", maxDrawdown: "",
  });

  const publish = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/marketplace", data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/marketplace"] });
      toast({ title: "Strategy published to marketplace" });
      onClose();
    },
    onError: (e: any) => toast({ title: "Publish failed", description: e.message, variant: "destructive" }),
  });

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
        className="bg-card border border-border rounded-2xl p-6 w-full max-w-md shadow-2xl"
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-semibold text-lg">Publish Strategy</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground"><X className="w-5 h-5" /></button>
        </div>
        <div className="space-y-4">
          <div>
            <Label className="text-xs mb-1">Title</Label>
            <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. EMA Trend Follower" data-testid="marketplace-title" />
          </div>
          <div>
            <Label className="text-xs mb-1">Description</Label>
            <textarea
              value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              className="w-full h-20 rounded-md border border-input bg-background px-3 py-2 text-sm resize-none"
              placeholder="Describe your approach, signals, and entry criteria..."
              data-testid="marketplace-description"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs mb-1">Style</Label>
              <select value={form.style} onChange={e => setForm(f => ({ ...f, style: e.target.value }))} className="w-full h-9 rounded-md border border-input bg-background px-2 text-sm">
                {["scalping","daytrading","swing","position"].map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <Label className="text-xs mb-1">Category</Label>
              <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} className="w-full h-9 rounded-md border border-input bg-background px-2 text-sm">
                {["forex","gold","indices","multi"].map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label className="text-xs mb-1">Risk %</Label>
              <Input type="number" value={form.riskPercent} onChange={e => setForm(f => ({ ...f, riskPercent: e.target.value }))} />
            </div>
            <div>
              <Label className="text-xs mb-1">Win Rate %</Label>
              <Input type="number" value={form.winRate} onChange={e => setForm(f => ({ ...f, winRate: e.target.value }))} placeholder="optional" />
            </div>
            <div>
              <Label className="text-xs mb-1">Total Return %</Label>
              <Input type="number" value={form.totalReturn} onChange={e => setForm(f => ({ ...f, totalReturn: e.target.value }))} placeholder="optional" />
            </div>
          </div>
          <Button
            className="w-full"
            onClick={() => publish.mutate({
              title: form.title,
              description: form.description,
              style: form.style,
              category: form.category,
              riskPercent: parseFloat(form.riskPercent) || 2,
              winRate: form.winRate ? parseFloat(form.winRate) : null,
              totalReturn: form.totalReturn ? parseFloat(form.totalReturn) : null,
              maxDrawdown: form.maxDrawdown ? parseFloat(form.maxDrawdown) : null,
              isPublic: true,
            })}
            disabled={!form.title || !form.description || publish.isPending}
            data-testid="publish-strategy-btn"
          >
            {publish.isPending ? "Publishing..." : "Publish Strategy"}
          </Button>
        </div>
      </motion.div>
    </div>
  );
}

export default function Marketplace() {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [styleFilter, setStyleFilter] = useState("all");
  const [showPublish, setShowPublish] = useState(false);

  const { data: listings = [] } = useQuery<any[]>({ queryKey: ["/api/marketplace"] });

  const vote = useMutation({
    mutationFn: (id: string) => apiRequest("POST", `/api/marketplace/${id}/vote`, {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["/api/marketplace"] }),
  });

  const copy = useMutation({
    mutationFn: (id: string) => apiRequest("POST", `/api/marketplace/${id}/copy`, {}),
    onSuccess: () => {
      toast({ title: "Strategy applied", description: "Now active in your strategy settings" });
      qc.invalidateQueries({ queryKey: ["/api/marketplace"] });
    },
    onError: (e: any) => toast({ title: "Copy failed", description: e.message, variant: "destructive" }),
  });

  const del = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/marketplace/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["/api/marketplace"] }),
  });

  const filtered = (listings as any[]).filter(l =>
    (styleFilter === "all" || l.style === styleFilter) &&
    (search === "" || l.title.toLowerCase().includes(search.toLowerCase()) || l.authorName.toLowerCase().includes(search.toLowerCase()))
  );

  const styles = ["all", "scalping", "daytrading", "swing", "position"];

  return (
    <AppLayout>
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2"><Store className="w-5 h-5 text-primary" /> Strategy Marketplace</h1>
            <p className="text-xs text-muted-foreground mt-0.5">Browse, vote, and adopt community trading strategies</p>
          </div>
          <Button size="sm" onClick={() => setShowPublish(true)} data-testid="open-publish-btn">
            <Plus className="w-4 h-4 mr-1.5" /> Publish
          </Button>
        </div>

        <div className="flex gap-3 flex-wrap">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input className="pl-9 h-9" placeholder="Search strategies..." value={search} onChange={e => setSearch(e.target.value)} data-testid="search-marketplace" />
          </div>
          <div className="flex gap-1">
            {styles.map(s => (
              <button
                key={s}
                onClick={() => setStyleFilter(s)}
                className={cn("px-3 py-1.5 rounded-lg text-xs font-medium transition-colors capitalize", styleFilter === s ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground")}
              >{s}</button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <Store className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="text-sm">{search || styleFilter !== "all" ? "No strategies match your filters" : "No strategies published yet — be the first!"}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map(listing => (
              <ListingCard
                key={listing.id}
                listing={listing}
                currentUserId={(user as any)?.id}
                onVote={() => vote.mutate(listing.id)}
                onCopy={() => copy.mutate(listing.id)}
                onDelete={() => del.mutate(listing.id)}
              />
            ))}
          </div>
        )}
      </div>
      {showPublish && <PublishModal onClose={() => setShowPublish(false)} />}
    </AppLayout>
  );
}
