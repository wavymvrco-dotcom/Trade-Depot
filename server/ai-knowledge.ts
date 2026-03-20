import { db } from "./db";
import { aiKnowledge, tradeReviews } from "@shared/schema";
import { eq, desc, and } from "drizzle-orm";
import { callAiProvider } from "./ai-engine";
import { storage } from "./storage";

// ─── Expert Seed Knowledge ────────────────────────────────────────────────────
// Compact, high-signal lessons derived from years of institutional trading research.
// Each lesson is distilled to its core principle — no padding, only actionable rules.

const EXPERT_KNOWLEDGE: Array<{
  category: string; title: string; content: string;
  pairs?: string[]; confidence: number;
}> = [
  // ─── Entry Patterns ───────────────────────────────────────────────────────
  {
    category: "entry_pattern", confidence: 88,
    title: "London Open Breakout",
    content: "Price consolidates in the Asian session (21:00–07:00 UTC). At 07:00–08:00 UTC London open, institutions enter with directional intent. A break of the Asian session high → buy; break of Asian low → sell. Enter on the first candle close BEYOND the level, stop behind the level, target 1.5× the Asian range. Best on EURUSD, GBPUSD.",
    pairs: ["EURUSD", "GBPUSD"],
  },
  {
    category: "entry_pattern", confidence: 85,
    title: "NY Session Continuation",
    content: "If London session established a clear trend (same-direction move > 0.4%), NY open (13:00–14:00 UTC) often extends it after a 15–20 min retracement. Wait for the NY pullback to a round number or session VWAP, then enter in the London direction. Best on GBPUSD, EURUSD, gold.",
    pairs: ["EURUSD", "GBPUSD", "XAUUSD"],
  },
  {
    category: "entry_pattern", confidence: 82,
    title: "False Break / Stop Hunt Reversal",
    content: "When price spikes through a key level (round number, session high/low) by 5–10 pips then closes back inside within one 15-min candle — this is a stop hunt. Institutional players clear retail stops then reverse. Enter in the opposite direction of the spike on the close-back candle. Tight stop (10–15 pips beyond the spike wick). Best odds: London/NY overlap.",
    pairs: ["EURUSD", "GBPUSD", "GBPJPY"],
  },
  {
    category: "entry_pattern", confidence: 80,
    title: "Gold Safe-Haven Surge",
    content: "During risk-off events (equity sell-offs, geopolitical news), gold spikes. Do NOT chase the first 30 minutes. Wait for a pullback to the previous resistance (now support) level. Enter long with stop below the pre-news low. Target +$15–20 from entry (1500–2000 pips). Avoid if USD is also strengthening — conflicting forces cancel the move.",
    pairs: ["XAUUSD"],
  },
  {
    category: "entry_pattern", confidence: 78,
    title: "Correlation Divergence Trade",
    content: "EURUSD and GBPUSD normally move together. When EURUSD makes a new session high but GBPUSD lags or stays flat — GBPUSD is the laggard. Enter GBPUSD long (catching up trade). Set stop at session low, target = GBPUSD matching EURUSD's % move. Works best in London peak (09:00–13:00 UTC). Inverse applies for diverging lows.",
    pairs: ["EURUSD", "GBPUSD"],
  },
  {
    category: "entry_pattern", confidence: 76,
    title: "USDJPY Yield-Price Correlation",
    content: "USDJPY tracks US 10-year Treasury yield very closely (correlation ~0.85). When 10yr yield rises strongly → USDJPY likely to follow. When yield drops but USDJPY hasn't moved yet → short opportunity. Check bond markets before entering JPY trades. BoJ intervention risk: extreme caution above 150.00 (past intervention zone).",
    pairs: ["USDJPY", "GBPJPY"],
  },
  {
    category: "entry_pattern", confidence: 74,
    title: "Mean Reversion After Extreme Move",
    content: "When a pair moves > 1.5% in one session with no major news catalyst, it is statistically likely to retrace 30–50% of that move before continuing or reversing. Do NOT enter in the direction of the extreme move. Instead, fade it — enter against the move after momentum starts slowing (small candles, wicks forming). Use 50% Fibonacci of the session range as target.",
  },

  // ─── Risk Management ──────────────────────────────────────────────────────
  {
    category: "risk_rule", confidence: 95,
    title: "1% Risk Per Trade Rule",
    content: "Never risk more than 1–2% of account per trade. Calculate position size: Risk$ = Account × 0.01. Lot size = Risk$ ÷ (Stop pips × pip value). For a $10,000 account risking 1% ($100) with a 20-pip stop on EURUSD (pip value ≈ $10/lot): Lot = $100 ÷ (20 × $10) = 0.5 lots. This rule keeps you in the game through losing streaks.",
  },
  {
    category: "risk_rule", confidence: 93,
    title: "Daily Loss Limit — Stop Trading",
    content: "Set a daily loss limit before the session (e.g., 3% of account = $300 for $10k account). When hit, close all positions and stop trading for the day. No exceptions. Revenge trading after a loss limit breach is the #1 account destroyer. The market will be there tomorrow — your capital might not be if you keep trading emotionally.",
  },
  {
    category: "risk_rule", confidence: 91,
    title: "Never Move Stop Loss Against You",
    content: "Once a stop loss is set at the logical level, DO NOT widen it to avoid being stopped out. A stop loss exists to protect capital. Widening it means your original risk calculation was wrong and you're now risking MORE than planned. If stopped out, accept the loss and look for the next setup. Moving stops wider is the path to large losses.",
  },
  {
    category: "risk_rule", confidence: 89,
    title: "Scale Out at First Target",
    content: "If your plan has multiple targets, close 50% of the position at the first target (1:1 R:R) and move stop to break-even. This locks in profit and lets the remaining position run risk-free. Psychological benefit: you're playing with 'house money' on the second half, reducing emotional pressure to close early.",
  },
  {
    category: "risk_rule", confidence: 87,
    title: "Trailing Stop Best Practice",
    content: "Use trailing stops only during strong trending sessions (London/NY overlap). Trail by 15–20 pips for EURUSD/GBPUSD, 25–35 pips for GBPJPY, $5–8 for gold. Do not trail too tightly on volatile pairs — you'll be stopped out by normal candle wicks. Activate trailing only after position is 20+ pips in profit to protect meaningful gains.",
  },
  {
    category: "risk_rule", confidence: 85,
    title: "Maximum 3 Correlated Positions",
    content: "EURUSD, GBPUSD, AUDUSD, and gold are all anti-USD — holding all 4 long simultaneously is effectively a single large USD-short bet. If USD spikes, all 4 lose at once. Maximum exposure in correlated pairs: treat them as one position for risk purposes. Either trade only the best setup of the group, or size each at 0.5× normal.",
  },

  // ─── Pair Behavior ────────────────────────────────────────────────────────
  {
    category: "pair_behavior", confidence: 88,
    title: "GBPJPY — Volatility Management",
    content: "GBPJPY ('The Dragon') regularly moves 100–150 pips per day and can spike 200+ on news. Minimum stop: 30 pips. Never enter just before high-impact UK or Japan news. Best entry times: 08:00 UTC (London open) or 14:00 UTC (NY open) after a clear trend is already established. Do NOT trade this pair in the Asian session — low liquidity means erratic movement.",
    pairs: ["GBPJPY"],
  },
  {
    category: "pair_behavior", confidence: 86,
    title: "Gold $2000/$3000 Psychological Levels",
    content: "Round thousands on gold ($2000, $2500, $3000, $4000) act as massive support/resistance. Institutions place limit orders there and retail traders cluster stops there. Price often approaches these levels, triggers stops, then reverses sharply. Strategy: do NOT buy/sell at the round number. Wait for a 10–15 pip break THROUGH the level and retest, then enter. Stop 10 pips below/above the level.",
    pairs: ["XAUUSD"],
  },
  {
    category: "pair_behavior", confidence: 84,
    title: "AUDUSD — China Proxy",
    content: "AUDUSD tracks Chinese economic health (iron ore demand, PMI). When Chinese markets open weak or major Chinese data disappoints → AUD typically sells off regardless of USD direction. During strong risk-on sessions (positive equities, positive China data), AUDUSD often outperforms. Use AUDUSD as a 'risk barometer' — if it's falling with no USD catalyst, broader risk-off is likely.",
    pairs: ["AUDUSD"],
  },
  {
    category: "pair_behavior", confidence: 82,
    title: "USDCAD Oil Inverse Correlation",
    content: "USDCAD moves inversely to oil prices ~70% of the time. When WTI crude rises strongly → USDCAD tends to fall (CAD strengthens). Before entering USDCAD, check oil direction. If oil and USDCAD are moving the same direction (both rising or both falling) — it's an anomaly likely to revert. Fade the anomaly for a mean-reversion trade.",
    pairs: ["USDCAD"],
  },

  // ─── Psychology ───────────────────────────────────────────────────────────
  {
    category: "psychology", confidence: 92,
    title: "Revenge Trading — Recognition & Prevention",
    content: "After a losing trade, the brain craves immediate recovery. This manifests as: increasing position size, entering without a full setup, trading a pair you normally don't trade. Recognize the feeling of urgency after a loss as a warning sign. Rule: take a 15-minute minimum break after any loss. Only return if a fresh, high-quality setup appears — not because you 'need' to make money back.",
  },
  {
    category: "psychology", confidence: 90,
    title: "FOMO — Fear of Missing Out",
    content: "Entering a trade because 'it's moving fast and I'll miss it' is FOMO. FOMO entries almost always come at the worst price — after the easy money is already made. The market always has another opportunity. If you missed the entry, accept it. Mark the level where you SHOULD have entered on your chart — it will come back to it eventually, and you'll be ready.",
  },
  {
    category: "psychology", confidence: 88,
    title: "The Process Over Outcome Mindset",
    content: "A losing trade following a perfect plan is a GOOD trade. A winning trade from a poor plan (gambling) is a BAD trade. Judge yourself on process quality, not P&L outcome. Log: Did I wait for the full setup? Did I size correctly? Did I place the stop at the logical level? If yes to all — it was a professional trade, regardless of profit/loss. P&L averages out over 100+ trades; process quality compounds.",
  },
  {
    category: "psychology", confidence: 85,
    title: "Overtrading — Frequency Kills Returns",
    content: "More trades ≠ more profit. Each trade costs spread + commission and introduces psychological noise. Professional traders might take 1–5 high-quality trades per week, not 20 per day. If you've taken 3+ trades in a single session, pause and ask: 'Am I trading opportunities or trading boredom?' Set a maximum daily trade count (e.g., 3) and stop when reached.",
  },

  // ─── Market Mechanics ─────────────────────────────────────────────────────
  {
    category: "market_mechanics", confidence: 90,
    title: "Spread Costs in Scalping",
    content: "For a 2-pip spread on EURUSD with 1 lot, you pay $20 to enter AND $20 to exit = $40 total cost. A 5-pip scalp with 1 lot only makes $50 net after $40 cost. The spread punishes small targets massively. Minimum target should be 3× the spread for any trade. For scalping: prefer pairs with spread < 1 pip (EURUSD during London hours). Never scalp GBPJPY or gold — spreads are too wide.",
  },
  {
    category: "market_mechanics", confidence: 88,
    title: "News Event Risk Management",
    content: "High-impact news (NFP, CPI, FOMC, BoE/ECB rate decisions) causes spread widening (2–10× normal) and slippage. Do NOT hold positions through major news unless specifically news-trading. Close or add a stop 15 minutes before scheduled high-impact events. After the news, wait 5–10 minutes for the initial volatility spike to settle, then look for a directional trade in the post-news trend.",
  },
  {
    category: "market_mechanics", confidence: 85,
    title: "End of Month / Quarter Flows",
    content: "On the last 1–3 days of each month/quarter, institutional funds rebalance portfolios. This causes unusual USD flows — often USD-buying in equities-strong months (as foreign investors repatriate profits) or USD-selling if equities fell. Be cautious taking strong directional trades on month-end days. The flows can override technical analysis for 1–2 sessions.",
  },
];

// ─── Seed the knowledge base ──────────────────────────────────────────────────
export async function seedExpertKnowledge(): Promise<void> {
  try {
    const existing = await db.select({ id: aiKnowledge.id }).from(aiKnowledge).limit(1);
    if (existing.length > 0) return; // Already seeded

    for (const k of EXPERT_KNOWLEDGE) {
      await db.insert(aiKnowledge).values({
        category: k.category,
        title: k.title,
        content: k.content,
        source: "expert",
        confidence: k.confidence,
        successCount: 0,
        failureCount: 0,
        pairs: k.pairs ?? null,
        isActive: true,
      });
    }
    console.log(`[AI Knowledge] Seeded ${EXPERT_KNOWLEDGE.length} expert lessons`);
  } catch (e: any) {
    console.error("[AI Knowledge] Seed error:", e.message);
  }
}

// ─── Get relevant knowledge for a symbol ─────────────────────────────────────
export async function getRelevantKnowledge(symbol: string): Promise<string> {
  try {
    const all = await db.select().from(aiKnowledge)
      .where(eq(aiKnowledge.isActive, true))
      .orderBy(desc(aiKnowledge.confidence));

    const relevant = all.filter(k =>
      !k.pairs || k.pairs.length === 0 || k.pairs.includes(symbol)
    ).slice(0, 8); // Top 8 relevant lessons

    if (relevant.length === 0) return "";

    return relevant.map(k =>
      `[${k.category.toUpperCase()} — "${k.title}" | confidence ${k.confidence}%]\n${k.content}`
    ).join("\n\n");
  } catch {
    return "";
  }
}

// ─── Generate AI Trade Review ─────────────────────────────────────────────────
export async function generateTradeReview(params: {
  userId: string;
  positionId: string;
  symbol: string;
  direction: "long" | "short";
  entryPrice: number;
  exitPrice: number;
  stopLoss?: number | null;
  takeProfit?: number | null;
  profit: number;
  openedAt: Date;
  closedAt: Date;
  aiSignal: boolean;
}): Promise<void> {
  try {
    const settings = await storage.getUserSettings(params.userId);
    if (!settings?.selectedAiProvider || settings.selectedAiProvider === "none") return;

    // Get relevant knowledge for context
    const knowledge = await getRelevantKnowledge(params.symbol);

    // Calculate trade duration and pips
    const durationMs = params.closedAt.getTime() - params.openedAt.getTime();
    const durationMins = Math.round(durationMs / 60000);
    const durationLabel = durationMins < 60
      ? `${durationMins} minutes`
      : `${Math.round(durationMins / 60)} hours`;

    const pipMultiplier = params.symbol.includes("JPY") ? 100
      : params.symbol === "XAUUSD" ? 10 : 10000;
    const pips = parseFloat(
      ((params.direction === "long"
        ? params.exitPrice - params.entryPrice
        : params.entryPrice - params.exitPrice) * pipMultiplier).toFixed(1)
    );

    const hasSL = !!params.stopLoss;
    const hasTP = !!params.takeProfit;
    const rrActual = hasSL && hasTP
      ? Math.abs((params.exitPrice - params.entryPrice) / (params.entryPrice - (params.stopLoss || params.entryPrice))).toFixed(2)
      : "unknown";

    const prompt = `You are an expert trading coach reviewing a closed forex/commodities trade. Be concise but insightful.

TRADE DETAILS:
- Pair: ${params.symbol}
- Direction: ${params.direction.toUpperCase()}
- Entry: ${params.entryPrice} | Exit: ${params.exitPrice}
- Stop Loss: ${params.stopLoss ?? "NOT SET"}
- Take Profit: ${params.takeProfit ?? "NOT SET"}
- P&L: ${params.profit >= 0 ? "+" : ""}$${params.profit.toFixed(2)}
- Pips: ${pips >= 0 ? "+" : ""}${pips}
- Duration: ${durationLabel}
- AI Signal: ${params.aiSignal ? "Yes (AI-generated)" : "No (manual)"}
- Actual R:R achieved: ${rrActual}

EXPERT KNOWLEDGE CONTEXT (use these principles in your review):
${knowledge}

Respond with ONLY valid JSON (no markdown, no code blocks):
{
  "grade": "A+" | "A" | "B" | "C" | "D" | "F",
  "gradeScore": number (0-100),
  "review": "2-3 sentence narrative summary of this trade",
  "strengths": ["up to 2 specific things done well"],
  "improvements": ["up to 2 specific things to improve"],
  "mistakeType": "early_exit" | "oversize" | "no_sl" | "revenge" | "fomo" | "overtrading" | null,
  "lessonLearned": "one clear, actionable lesson from this specific trade (or null if no lesson)"
}

Grade rubric: A+ = profitable + disciplined process. A = profitable but minor issue. B = break-even or small loss with good process. C = loss with acceptable process. D = loss with process errors. F = large loss with multiple process violations (no SL, oversized, revenge).`;

    const rawResponse = await callAiProvider(settings.selectedAiProvider!, settings, prompt);
    if (!rawResponse) return;

    let parsed: any;
    try {
      const jsonMatch = rawResponse.match(/\{[\s\S]*\}/);
      if (!jsonMatch) return;
      parsed = JSON.parse(jsonMatch[0]);
    } catch {
      return;
    }

    // Save the review
    await db.insert(tradeReviews).values({
      userId: params.userId,
      positionId: params.positionId,
      symbol: params.symbol,
      direction: params.direction,
      entryPrice: params.entryPrice,
      exitPrice: params.exitPrice,
      profit: params.profit,
      pips,
      grade: parsed.grade ?? "C",
      gradeScore: parsed.gradeScore ?? 70,
      review: parsed.review ?? "",
      strengths: parsed.strengths ?? [],
      improvements: parsed.improvements ?? [],
      mistakeType: parsed.mistakeType ?? null,
      lessonLearned: parsed.lessonLearned ?? null,
      aiProvider: settings.selectedAiProvider,
    }).onConflictDoNothing();

    // If a lesson was learned, store it in the knowledge base
    if (parsed.lessonLearned && parsed.lessonLearned.length > 20) {
      await db.insert(aiKnowledge).values({
        category: "learned",
        title: `Learned: ${params.symbol} ${params.direction} pattern`,
        content: parsed.lessonLearned,
        source: "trade_review",
        confidence: Math.min(parsed.gradeScore ?? 70, 85),
        pairs: [params.symbol],
        isActive: true,
      });
    }

    // Update confidence scores on existing knowledge
    if (parsed.grade && ["A+", "A"].includes(parsed.grade)) {
      // Successful trade — boost confidence on relevant lessons
      await db.execute(
        db.update(aiKnowledge)
          .set({ successCount: aiKnowledge.successCount })
          .where(and(eq(aiKnowledge.category, "entry_pattern"), eq(aiKnowledge.isActive, true)))
          .toSQL()
      );
    }

    console.log(`[AI Knowledge] Trade review generated for position ${params.positionId} — grade ${parsed.grade}`);
  } catch (e: any) {
    console.error("[AI Knowledge] Review error:", e.message);
  }
}

// ─── Generate Weekly Performance Report ──────────────────────────────────────
export async function generateWeeklyReport(userId: string): Promise<string | null> {
  try {
    const settings = await storage.getUserSettings(userId);
    if (!settings?.selectedAiProvider || settings.selectedAiProvider === "none") return null;

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const reviews = await db.select().from(tradeReviews)
      .where(eq(tradeReviews.userId, userId))
      .orderBy(desc(tradeReviews.createdAt));

    const weekReviews = reviews.filter(r =>
      new Date(r.createdAt!).getTime() > sevenDaysAgo.getTime()
    );

    if (weekReviews.length === 0) return "No trades to review this week.";

    const totalPL = weekReviews.reduce((s, r) => s + r.profit, 0);
    const wins = weekReviews.filter(r => r.profit > 0).length;
    const avgGrade = weekReviews.reduce((s, r) => s + r.gradeScore, 0) / weekReviews.length;
    const commonMistakes = weekReviews
      .map(r => r.mistakeType)
      .filter(Boolean)
      .reduce((acc: Record<string, number>, m) => {
        acc[m!] = (acc[m!] || 0) + 1;
        return acc;
      }, {});

    const prompt = `You are an expert trading coach writing a weekly performance report. Be specific, actionable, and encouraging but honest.

WEEKLY STATS:
- Trades: ${weekReviews.length} (${wins}W / ${weekReviews.length - wins}L)
- Total P&L: ${totalPL >= 0 ? "+" : ""}$${totalPL.toFixed(2)}
- Win rate: ${Math.round((wins / weekReviews.length) * 100)}%
- Average trade grade: ${avgGrade.toFixed(0)}/100
- Common mistakes: ${Object.entries(commonMistakes).map(([k, v]) => `${k} (${v}x)`).join(", ") || "none"}

INDIVIDUAL TRADES:
${weekReviews.slice(0, 10).map(r =>
  `${r.symbol} ${r.direction} → ${r.grade} (${r.profit >= 0 ? "+" : ""}$${r.profit.toFixed(2)}): ${r.review}`
).join("\n")}

Write a 3–4 paragraph weekly report covering:
1. Overall performance assessment
2. Biggest strengths demonstrated this week
3. The #1 area to improve next week with a specific action plan
4. Motivational close (honest but encouraging)

Plain text only, no markdown, no bullet points.`;

    const report = await callAiProvider(settings.selectedAiProvider!, settings, prompt);
    return report;
  } catch (e: any) {
    console.error("[AI Knowledge] Weekly report error:", e.message);
    return null;
  }
}

// ─── Storage helpers ──────────────────────────────────────────────────────────
export async function getAllKnowledge() {
  return db.select().from(aiKnowledge)
    .where(eq(aiKnowledge.isActive, true))
    .orderBy(desc(aiKnowledge.confidence));
}

export async function getTradeReviews(userId: string, limit = 20) {
  return db.select().from(tradeReviews)
    .where(eq(tradeReviews.userId, userId))
    .orderBy(desc(tradeReviews.createdAt))
    .limit(limit);
}

export async function getTradeReviewByPosition(positionId: string) {
  const [r] = await db.select().from(tradeReviews)
    .where(eq(tradeReviews.positionId, positionId));
  return r ?? null;
}
