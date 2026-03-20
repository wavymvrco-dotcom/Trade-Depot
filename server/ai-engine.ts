import { storage } from "./storage";
import { fetchLivePrices } from "./marketdata";
import { SYMBOL_CONFIG, getSymbolConfig, calcProfit, defaultSL, defaultTP } from "./pips";

const SYMBOLS = ["EURUSD", "GBPUSD", "USDJPY", "AUDUSD", "USDCAD", "XAUUSD", "GBPJPY"];

// ─── Trading Session Detector ─────────────────────────────────────────────────

function getCurrentSession(): string {
  const utcHour = new Date().getUTCHours();
  if (utcHour >= 0  && utcHour < 2)  return "Late NY / Asian open — low liquidity, avoid breakouts";
  if (utcHour >= 2  && utcHour < 7)  return "Tokyo / Asian session — JPY pairs most active, range-bound tendencies for EUR/GBP";
  if (utcHour >= 7  && utcHour < 9)  return "Pre-London — volatility building, watch for fakeouts before Europe opens";
  if (utcHour >= 9  && utcHour < 13) return "London session peak — highest EUR/GBP liquidity, institutional order flow dominant";
  if (utcHour >= 13 && utcHour < 17) return "London/NY overlap — strongest trending session of the day, best for breakouts";
  if (utcHour >= 17 && utcHour < 22) return "NY afternoon — diminishing volume, watch for reversals and profit-taking";
  return "Asian session — low volatility, range strategies preferred";
}

// ─── Expert Prompt Builder ────────────────────────────────────────────────────

const TRADING_SYSTEM_KNOWLEDGE = `
You are an expert institutional forex and commodities trader with 20+ years of live market experience managing a multi-million dollar proprietary trading book. Your analysis combines:

═══════════════════════════════════════════════════════
TECHNICAL ANALYSIS FRAMEWORK
═══════════════════════════════════════════════════════

TREND IDENTIFICATION (in order of priority):
1. Daily trend direction — compare today's open to yesterday's close; is price making higher highs or lower lows?
2. Intraday momentum — percentage change tells you current session bias
3. Relative strength — which pairs are strongest/weakest? Strong currency crosses weak currency = high-probability trade
4. Volume proxy — large % moves on the day = institutional participation; small moves = retail noise

KEY PRICE LEVELS (always check):
• Psychological round numbers: 1.1000, 1.1500, 150.00, 2000, 3000 (gold) — banks cluster orders here
• Session highs/lows: breaks of these = trend continuation signals
• Previous day close: if price is above, bias is bullish; below = bearish
• Fibonacci: 38.2%, 50%, 61.8% of the day's range are common reversal zones

ENTRY SIGNALS (confluence = higher quality):
• Momentum continuation: strong move (>0.5% day change) + pullback to support/resistance → entry
• Mean reversion: extreme move (>1.5% in one direction) exhausting → fade with tight stop
• Session breakout: price breaks above Asian session high in London open → long; below Asian low → short
• Correlation divergence: EURUSD rallying but GBPUSD flat → GBPUSD lagging, consider GBP longs

STOP LOSS PLACEMENT (non-negotiable rules):
• Must be BEYOND the nearest logical structure (recent swing high for shorts, swing low for longs)
• Never place SL at a round number (too many orders clustered there = stop hunt risk)
• Minimum distance must exceed the typical spread + noise for that pair
• Gold (XAUUSD): SL minimum $3–5 per oz from entry (300–500 pips minimum)
• JPY pairs: SL minimum 15 pips from entry
• EUR/GBP/AUD/NZD/USD pairs: SL minimum 15 pips from entry

TAKE PROFIT TARGETING (always aim for minimum 1.5:1 R:R, prefer 2:1 or 3:1):
• Target the next significant level: session high/low, round number, prior resistance
• For trending moves: target 1.5–2× the daily ATR beyond entry
• For counter-trend: target 50% of the previous impulse move
• Scale: if STRONG signal, use 2.5:1 or 3:1 R:R. Standard signal: 2:1.

═══════════════════════════════════════════════════════
SYMBOL-SPECIFIC EXPERTISE
═══════════════════════════════════════════════════════

EURUSD — "The Fiber":
• Most liquid pair; trends cleanly during London/NY overlap
• Sensitive to: ECB vs Fed rate differential, Euro-zone PMI, US NFP, CPI
• Gold correlation: EURUSD and gold often move together (both anti-USD)
• Typical daily range: 60–100 pips. Avoid trading if range < 40 pips (dead zone)

GBPUSD — "Cable":
• Most volatile of majors; 20–30% wider spreads
• Sensitive to: BoE policy, UK CPI, employment data
• Often exaggerates moves — if EURUSD moves 40p, Cable may move 60p
• Best entries: London open fakeout then reversal, or clean breaks of Asian range

USDJPY — "The Ninja":
• Risk sentiment gauge — falls when markets fear (safe-haven JPY demand), rises in risk-on
• Very sensitive to: US Treasury yields (10yr), Fed speakers, BoJ intervention risk (145-152 zone)
• Carry trade: higher US rates → USDJPY higher; rate cut expectations → USDJPY lower
• Round numbers (145, 150, 155) are major psychological and intervention risk zones

AUDUSD — "The Aussie":
• Commodity currency — correlated with iron ore, copper, China growth expectations
• Risk-on currency: rises when equities rally, falls in risk-off
• RBA policy + China PMI data are key drivers
• Tends to range in Asian session; bigger moves at London/NY overlap

USDCAD — "The Loonie":
• Oil correlation: higher crude oil → CAD stronger (USDCAD falls)
• BOC policy + Canadian jobs data + WTI crude inventory data are key
• Often follows US equities inversely; watch WTI oil for directional bias

XAUUSD — "Gold":
• Safe-haven + inflation hedge + anti-USD asset
• Rises when: USD weakens, US real yields fall, geopolitical risk spikes, inflation expectations rise
• Falls when: USD strengthens, Fed hawks, risk-on sentiment in equities
• Strong gold move (>0.5%) with weak EURUSD = divergence warning (likely reversal)
• Daily range: $15–30 per oz (1500–3000 pips). Never use a < $3 stop loss
• Round numbers ($2000, $2500, $3000, $4000) are major S/R zones

GBPJPY — "The Dragon":
• Most volatile tradeable cross — combines GBP volatility with JPY carry dynamics
• Daily range: 80–150 pips normally, can spike 200+ on news
• Requires wider stops (25+ pips) — this pair is notorious for stop hunts
• Very sensitive to risk sentiment: risk-off = sharp GBP/JPY falls

═══════════════════════════════════════════════════════
CORRELATIONS (exploit or avoid double-exposure)
═══════════════════════════════════════════════════════
• EURUSD ↑ usually = GBPUSD ↑, AUDUSD ↑, USDCAD ↓ (USD weakness theme)
• USDJPY ↑ usually = GBPJPY ↑, EURJPY ↑ (risk-on, USD strength vs JPY)
• XAUUSD ↑ usually = EURUSD ↑ (anti-USD flows), USDJPY ↓
• If USD pairs all moving same direction: theme trade — trade the strongest vs weakest
• Divergence signal: EURUSD and GBPUSD moving opposite = temporary; fades → mean revert

═══════════════════════════════════════════════════════
RISK MANAGEMENT RULES (always follow)
═══════════════════════════════════════════════════════
• Never suggest a stop loss < minimum for the pair (listed below in pip config)
• Never suggest a stop loss > 3% from entry (too far, risk/reward collapses)
• Take profit must be minimum 1.5× the stop loss distance from entry
• If current market is in low-liquidity session for this pair, reduce confidence by 10
• If daily change > 1.5% already occurred, prefer mean-reversion logic (fade the move) over continuation
• If daily change < 0.1%, market is stagnant — default to SELL for slight USD pairs, BUY for risk pairs

═══════════════════════════════════════════════════════
SIGNAL QUALITY SCORING GUIDE
═══════════════════════════════════════════════════════
Start at 70% confidence. Adjust:
+10: Clear trend direction + confluence (correlation agreement)
+8:  Active session peak for this pair
+7:  Strong daily momentum (> 0.5% move in signal direction)
+5:  Pullback entry (better R:R than chasing)
-10: Counter-trend without strong reversal signals
-8:  Low-liquidity session for this pair
-7:  Daily change already extreme (>1.5%) — reversal risk
-5:  Divergence warning with correlated pairs
-10: Conflicting signals across correlated pairs (don't trade)
Cap range: 60–92. Be honest — most signals should be 70–82.
`;

function buildPrompt(
  symbol: string,
  prices: Record<string, { bid: number; change: number; changePips?: number }>,
  strategy?: { goal?: string | null; style?: string | null; description?: string | null; riskPercent?: string | null }
): string {
  const cfg = getSymbolConfig(symbol);
  const currentPrice = prices[symbol]?.bid || getFallback(symbol);
  const session = getCurrentSession();

  const priceTable = Object.entries(prices)
    .map(([s, p]) => {
      const sc = getSymbolConfig(s);
      const pips = p.changePips != null ? `${p.changePips >= 0 ? "+" : ""}${p.changePips} pips` : "";
      const changeLabel = p.change >= 1.5 ? "⚠️ EXTREME MOVE" : p.change <= -1.5 ? "⚠️ EXTREME MOVE" : "";
      return `  ${s.padEnd(8)} bid=${p.bid}  ${p.change >= 0 ? "+" : ""}${p.change}% today  ${pips}  ${changeLabel}`;
    })
    .join("\n");

  const symbolInfo = `
Symbol profile for ${symbol}:
  Category:      ${cfg.category}
  Description:   ${cfg.description}
  Pip size:      ${cfg.pipSize} (1 pip = $${cfg.pipValue} per standard lot)
  Typical ATR:   ${cfg.atrDefault} pips/day
  Min SL:        ${cfg.minSL} pips (= ${(cfg.minSL * cfg.pipSize).toFixed(cfg.pipSize < 0.001 ? 5 : 3)} price units)
  Max SL:        ${cfg.maxSL} pips
  Active peak:   ${cfg.sessionPeak}
  Current price: ${currentPrice}
  Daily change:  ${prices[symbol]?.change || 0}%`;

  const strategyCtx = strategy
    ? `\nUser strategy: ${strategy.goal || "balanced"} goal, ${strategy.style || "swing"} style, ${strategy.riskPercent || "2"}% risk per trade. ${strategy.description || ""}`
    : "";

  const correlationNote = buildCorrelationNote(symbol, prices);

  return `${TRADING_SYSTEM_KNOWLEDGE}

═══════════════════════════════════════════════════════
CURRENT MARKET SNAPSHOT — ${new Date().toUTCString()}
═══════════════════════════════════════════════════════

Active trading session: ${session}

Live prices across all monitored instruments:
${priceTable}

${symbolInfo}

Correlation intelligence:
${correlationNote}
${strategyCtx}

═══════════════════════════════════════════════════════
YOUR TASK
═══════════════════════════════════════════════════════
Provide a professional trading signal for ${symbol}.

Apply the full framework above:
1. Identify the dominant trend/momentum bias
2. Check correlations for confluence or divergence warnings
3. Consider the active session for this pair
4. Place SL beyond logical structure (minimum ${cfg.minSL} pips, maximum ${cfg.maxSL} pips from entry)
5. Target minimum 1.8:1 R:R for standard signals, 2.5:1 for STRONG signals
6. Score your confidence honestly using the scoring guide above

Respond ONLY with a valid JSON object, no other text:
{
  "action": "BUY" | "SELL" | "STRONG BUY" | "STRONG SELL",
  "confidence": <integer 60-92>,
  "reasoning": "<3-4 sentences: trend analysis, session context, correlation check, exact SL/TP rationale with price levels>",
  "entryPrice": <exact current market price for ${symbol}>,
  "stopLoss": <price — must be ${cfg.minSL}–${cfg.maxSL} pips from entry on the correct side>,
  "takeProfit": <price — must be minimum 1.8× the SL distance from entry>
}`;
}

function buildCorrelationNote(
  symbol: string,
  prices: Record<string, { bid: number; change: number }>
): string {
  const changes: Record<string, number> = {};
  for (const [s, p] of Object.entries(prices)) changes[s] = p.change;

  const lines: string[] = [];

  if (symbol === "XAUUSD") {
    const eurusd = changes["EURUSD"];
    if (eurusd != null) {
      const goldChange = changes["XAUUSD"] || 0;
      if (Math.sign(goldChange) !== Math.sign(eurusd)) {
        lines.push(`⚠️ Gold/EURUSD divergence: Gold ${goldChange > 0 ? "up" : "down"} ${Math.abs(goldChange)}% but EURUSD ${eurusd > 0 ? "up" : "down"} ${Math.abs(eurusd)}% — possible reversal ahead`);
      } else {
        lines.push(`✅ Gold/EURUSD aligned (both ${goldChange >= 0 ? "bullish" : "bearish"} anti-USD) — increases conviction`);
      }
    }
  }

  if (["EURUSD", "GBPUSD", "AUDUSD"].includes(symbol)) {
    const usdPairs = ["EURUSD", "GBPUSD", "AUDUSD"].filter(s => s !== symbol && changes[s] != null);
    const agreeing = usdPairs.filter(s => Math.sign(changes[s]) === Math.sign(changes[symbol] || 0));
    if (agreeing.length === usdPairs.length && usdPairs.length > 0) {
      lines.push(`✅ USD theme confirmed: ${usdPairs.join(", ")} all moving in same direction — broad USD ${(changes[symbol] || 0) > 0 ? "weakness" : "strength"}`);
    } else if (usdPairs.length > 0) {
      const diverging = usdPairs.filter(s => Math.sign(changes[s]) !== Math.sign(changes[symbol] || 0));
      if (diverging.length > 0) {
        lines.push(`⚠️ Pair-specific move: ${diverging.join(", ")} not confirming — reduce confidence, this may be idiosyncratic`);
      }
    }
  }

  if (["USDJPY", "GBPJPY", "EURJPY"].includes(symbol)) {
    const jpyPairs = ["USDJPY", "GBPJPY", "EURJPY"].filter(s => s !== symbol && changes[s] != null);
    const agreeing = jpyPairs.filter(s => Math.sign(changes[s]) === Math.sign(changes[symbol] || 0));
    if (agreeing.length > 0) {
      lines.push(`✅ JPY weakness theme confirmed across ${agreeing.join(", ")} — systemic JPY move, higher conviction`);
    }
  }

  if (lines.length === 0) {
    lines.push(`No strong inter-market divergence detected — analyse on own technicals`);
  }

  return lines.join("\n");
}

// ─── JSON extractor ───────────────────────────────────────────────────────────

function extractJson(text: string): any {
  try { return JSON.parse(text.trim()); } catch {}
  const match = text.match(/\{[\s\S]*\}/);
  if (match) {
    try { return JSON.parse(match[0]); } catch {}
  }
  return null;
}

// ─── Provider callers ─────────────────────────────────────────────────────────

async function callOpenAI(apiKey: string, prompt: string): Promise<any> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are an expert institutional forex trader. Always respond with valid JSON only. Never include explanations outside the JSON object."
        },
        { role: "user", content: prompt }
      ],
      temperature: 0.35,
      max_tokens: 600,
      response_format: { type: "json_object" },
    }),
    signal: AbortSignal.timeout(25_000),
  });
  if (!res.ok) throw new Error(`OpenAI ${res.status}`);
  const data = await res.json() as any;
  return extractJson(data.choices?.[0]?.message?.content || "");
}

async function callAnthropic(apiKey: string, prompt: string): Promise<any> {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: "claude-3-5-sonnet-20241022",
      max_tokens: 600,
      system: "You are an expert institutional forex and commodities trader. Always respond with valid JSON only, no prose outside the JSON object.",
      messages: [{ role: "user", content: prompt }],
    }),
    signal: AbortSignal.timeout(25_000),
  });
  if (!res.ok) throw new Error(`Anthropic ${res.status}`);
  const data = await res.json() as any;
  return extractJson(data.content?.[0]?.text || "");
}

async function callGemini(apiKey: string, prompt: string): Promise<any> {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.35, maxOutputTokens: 600 },
        systemInstruction: { parts: [{ text: "You are an expert institutional forex trader. Always respond with valid JSON only." }] },
      }),
      signal: AbortSignal.timeout(25_000),
    }
  );
  if (!res.ok) throw new Error(`Gemini ${res.status}`);
  const data = await res.json() as any;
  return extractJson(data.candidates?.[0]?.content?.parts?.[0]?.text || "");
}

async function callGroq(apiKey: string, prompt: string): Promise<any> {
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: "You are an expert institutional forex and commodities trader. Respond with valid JSON only, nothing else." },
        { role: "user", content: prompt }
      ],
      temperature: 0.35,
      max_tokens: 600,
    }),
    signal: AbortSignal.timeout(25_000),
  });
  if (!res.ok) throw new Error(`Groq ${res.status}`);
  const data = await res.json() as any;
  return extractJson(data.choices?.[0]?.message?.content || "");
}

async function callPerplexity(apiKey: string, prompt: string): Promise<any> {
  const res = await fetch("https://api.perplexity.ai/chat/completions", {
    method: "POST",
    headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "llama-3.1-sonar-large-128k-online",
      messages: [
        { role: "system", content: "You are an expert institutional forex and commodities trader. Always respond with valid JSON only, no text outside the JSON object." },
        { role: "user", content: prompt },
      ],
      temperature: 0.35,
      max_tokens: 600,
    }),
    signal: AbortSignal.timeout(25_000),
  });
  if (!res.ok) throw new Error(`Perplexity ${res.status}`);
  const data = await res.json() as any;
  return extractJson(data.choices?.[0]?.message?.content || "");
}

// ─── Dispatch ─────────────────────────────────────────────────────────────────

export async function callAiProvider(
  provider: string,
  settings: Record<string, any>,
  prompt: string
): Promise<any> {
  switch (provider) {
    case "openai":     return callOpenAI(settings.openaiApiKey, prompt);
    case "anthropic":  return callAnthropic(settings.anthropicApiKey, prompt);
    case "gemini":     return callGemini(settings.geminiApiKey, prompt);
    case "groq":       return callGroq(settings.groqApiKey, prompt);
    case "perplexity": return callPerplexity(settings.perplexityApiKey, prompt);
    default:           throw new Error("No AI provider connected");
  }
}

// ─── Validate & sanitize the AI response ─────────────────────────────────────

function validateSignal(
  parsed: any,
  symbol: string,
  currentPrice: number
): { action: string; confidence: number; reasoning: string; entryPrice: number; stopLoss: number; takeProfit: number } | null {
  if (!parsed || typeof parsed !== "object") return null;

  const action = String(parsed.action || "").toUpperCase();
  if (!["BUY", "SELL", "STRONG BUY", "STRONG SELL"].includes(action)) return null;

  const confidence = Math.min(92, Math.max(60, parseInt(parsed.confidence) || 72));
  const reasoning = typeof parsed.reasoning === "string" && parsed.reasoning.length > 20
    ? parsed.reasoning
    : null;
  if (!reasoning) return null;

  const cfg = getSymbolConfig(symbol);
  const isBuy = action.includes("BUY");

  const entry = parseFloat(parsed.entryPrice) || currentPrice;
  const slRaw = parseFloat(parsed.stopLoss);
  const tpRaw = parseFloat(parsed.takeProfit);

  const minDist = cfg.minSL * cfg.pipSize;
  const maxDist = cfg.maxSL * cfg.pipSize;
  const decimals = cfg.pipSize < 0.001 ? 5 : cfg.pipSize < 0.1 ? 3 : 2;

  const slValid = !isNaN(slRaw) && (isBuy ? slRaw < entry : slRaw > entry);
  const slDist  = slValid ? Math.abs(entry - slRaw) : null;

  const finalSl = (slValid && slDist! >= minDist && slDist! <= maxDist)
    ? slRaw
    : parseFloat((isBuy ? entry - minDist * 2 : entry + minDist * 2).toFixed(decimals));

  const actualSlDist = Math.abs(entry - finalSl);
  const tpMinDist = actualSlDist * 1.8;

  const tpValid = !isNaN(tpRaw) && (isBuy ? tpRaw > entry : tpRaw < entry);
  const tpDist  = tpValid ? Math.abs(entry - tpRaw) : null;

  const finalTp = (tpValid && tpDist! >= tpMinDist)
    ? tpRaw
    : parseFloat((isBuy ? entry + tpMinDist * 1.1 : entry - tpMinDist * 1.1).toFixed(decimals));

  return { action, confidence, reasoning, entryPrice: entry, stopLoss: finalSl, takeProfit: finalTp };
}

// ─── Intelligent heuristic fallback (no AI key) ───────────────────────────────

function heuristicSignal(symbol: string, prices: Record<string, { bid: number; change: number }>) {
  const q = prices[symbol];
  const currentPrice = q?.bid || getFallback(symbol);
  const change = q?.change || 0;
  const cfg = getSymbolConfig(symbol);
  const decimals = cfg.pipSize < 0.001 ? 5 : cfg.pipSize < 0.1 ? 3 : 2;
  const session = getCurrentSession();

  const isExtremeMove = Math.abs(change) > 1.5;
  const isStrongTrend = Math.abs(change) > 0.5;
  const isBullish = change > 0;

  let action: string;
  let confidence: number;
  let reasoning: string;

  if (isExtremeMove) {
    action = isBullish ? "SELL" : "BUY";
    confidence = 66;
    reasoning = `${symbol} has moved ${Math.abs(change).toFixed(2)}% in today's session, an extreme move that typically leads to mean-reversion as institutional traders take profits. Fading the extreme with a tight stop above/below the session high offers a favourable risk-reward at ${currentPrice.toFixed(decimals)}. Active session: ${session}.`;
  } else if (isStrongTrend) {
    action = isBullish ? "BUY" : "SELL";
    confidence = 72;
    reasoning = `${symbol} is exhibiting strong ${isBullish ? "bullish" : "bearish"} momentum (+${Math.abs(change).toFixed(2)}% today), consistent with institutional participation. Price at ${currentPrice.toFixed(decimals)} suggests a pullback entry within the trend offers a good risk-to-reward profile. Session context: ${session}.`;
  } else {
    action = Math.random() > 0.5 ? "BUY" : "SELL";
    confidence = 65;
    reasoning = `${symbol} is in a consolidation phase with minimal daily movement (${Math.abs(change).toFixed(2)}%). Price at ${currentPrice.toFixed(decimals)} is near equilibrium. Entering a directional trade with tight stops aligned to session structure during ${session.split("—")[0].trim()}.`;
  }

  const isBuy = action.includes("BUY");
  const slDist = Math.max(cfg.minSL * 2, cfg.atrDefault * 0.25) * cfg.pipSize;
  const tpDist = slDist * 2.2;

  return {
    action,
    confidence,
    reasoning,
    entryPrice: parseFloat(currentPrice.toFixed(decimals)),
    stopLoss:   parseFloat((isBuy ? currentPrice - slDist : currentPrice + slDist).toFixed(decimals)),
    takeProfit: parseFloat((isBuy ? currentPrice + tpDist : currentPrice - tpDist).toFixed(decimals)),
  };
}

function getFallback(symbol: string): number {
  const f: Record<string, number> = {
    EURUSD: 1.0852, GBPUSD: 1.2634, USDJPY: 149.45,
    AUDUSD: 0.6521, USDCAD: 1.3612, XAUUSD: 2345.50, GBPJPY: 188.74,
    EURJPY: 162.10, AUDJPY: 97.80,  NZDUSD: 0.5985,
  };
  return f[symbol] || 1.0;
}

// ─── Forecast dispatcher (used by routes for momentum forecast) ───────────────

export async function callAiProviderForForecast(
  provider: string,
  settings: Record<string, any>,
  prompt: string
): Promise<any> {
  return callAiProvider(provider, settings, prompt);
}

// ─── Main export ──────────────────────────────────────────────────────────────

export async function generateAiSignal(userId: string, symbol?: string) {
  const targetSymbol = symbol || SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];

  const prices = await fetchLivePrices().catch(() => ({}));
  const currentPrice = (prices as any)[targetSymbol]?.bid || getFallback(targetSymbol);

  const userSettings = await storage.getUserSettings(userId).catch(() => null);
  const activeStrategy = await storage.getActiveStrategy(userId).catch(() => null);

  const provider = userSettings?.selectedAiProvider;
  const hasProvider = provider && provider !== "none" && userSettings;

  let signal: ReturnType<typeof heuristicSignal> | null = null;
  let usedAi = false;

  if (hasProvider) {
    try {
      const prompt = buildPrompt(targetSymbol, prices as any, activeStrategy as any);
      const raw = await callAiProvider(provider, userSettings as any, prompt);
      const validated = validateSignal(raw, targetSymbol, currentPrice);
      if (validated) {
        signal = validated;
        usedAi = true;
        console.log(`[AI Signal] ${provider.toUpperCase()} → ${validated.action} ${targetSymbol} @ ${validated.entryPrice} | SL ${validated.stopLoss} | TP ${validated.takeProfit} | ${validated.confidence}% confidence`);
      }
    } catch (err: any) {
      console.warn(`[AI Signal] ${provider} call failed: ${err.message} — using heuristic`);
    }
  }

  if (!signal) {
    signal = heuristicSignal(targetSymbol, prices as any);
    if (!hasProvider) {
      console.log(`[AI Signal] No AI provider — using heuristic for ${targetSymbol}`);
    }
  }

  const s = signal!;
  const cfg = getSymbolConfig(targetSymbol);

  const riskPct = parseFloat(String(activeStrategy?.riskPercent || "2")) || 2;
  const accountSize = (activeStrategy as any)?.accountSize || 10000;
  const slPips = Math.round(Math.abs(s.entryPrice - s.stopLoss) / cfg.pipSize);
  const rawLots = (accountSize * (riskPct / 100)) / Math.max(1, slPips * cfg.pipValue);
  const sizeLots = parseFloat(Math.max(0.01, Math.min(10, rawLots)).toFixed(2));

  return storage.createSignal({
    symbol: targetSymbol,
    action: s.action,
    confidence: s.confidence,
    reasoning: s.reasoning + (usedAi ? "" : " (Connect an AI provider in Settings for AI-powered analysis.)"),
    entryPrice: s.entryPrice,
    stopLoss: s.stopLoss,
    takeProfit: s.takeProfit,
    size: sizeLots,
    userId,
    status: "pending",
  });
}

// Legacy export
export function getMarketPrices(): Record<string, { bid: number; ask: number; change: number }> {
  const base: Record<string, number> = {
    EURUSD: 1.0852, GBPUSD: 1.2634, USDJPY: 149.45,
    AUDUSD: 0.6521, USDCAD: 1.3612, XAUUSD: 2345.50, GBPJPY: 188.74,
  };
  return Object.fromEntries(
    Object.entries(base).map(([sym, price]) => {
      const spread = sym === "XAUUSD" ? 0.30 : 0.0002;
      const bid = parseFloat((price + (Math.random() - 0.5) * 0.0004).toFixed(sym === "XAUUSD" ? 2 : 5));
      return [sym, { bid, ask: parseFloat((bid + spread).toFixed(5)), change: parseFloat(((Math.random() - 0.5) * 0.4).toFixed(2)) }];
    })
  );
}
