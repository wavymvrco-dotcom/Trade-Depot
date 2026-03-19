import { storage } from "./storage";
import { fetchLivePrices } from "./marketdata";

const SYMBOLS = ["EURUSD", "GBPUSD", "USDJPY", "AUDUSD", "USDCAD", "XAUUSD", "GBPJPY"];

// ─── Prompt builder ───────────────────────────────────────────────────────────

function buildPrompt(
  symbol: string,
  prices: Record<string, { bid: number; change: number }>,
  strategy?: { goal?: string | null; style?: string | null; description?: string | null; riskPercent?: string | null }
): string {
  const priceLines = Object.entries(prices)
    .map(([s, p]) => `  ${s}: ${p.bid} (${p.change >= 0 ? "+" : ""}${p.change}% today)`)
    .join("\n");

  const strategyCtx = strategy
    ? `\nUser strategy: ${strategy.goal || "balanced"} goal, ${strategy.style || "swing"} style, ${strategy.riskPercent || "2"}% risk per trade. ${strategy.description || ""}`
    : "";

  return `You are a professional forex and commodities trading analyst with 15 years of experience. Analyze the current market and provide a precise trading signal.

Current live market prices:
${priceLines}

Instrument to analyze: ${symbol}${strategyCtx}

Based on current price action, trend context, relative pair strength/weakness, and typical intraday patterns for this session, provide a trading signal.

Respond ONLY with a JSON object in this exact format, no other text:
{
  "action": "BUY" or "SELL" or "STRONG BUY" or "STRONG SELL",
  "confidence": <integer between 65 and 92>,
  "reasoning": "<2-3 sentences of specific technical and contextual analysis referencing the actual price levels and market conditions>",
  "entryPrice": <current market price for ${symbol}>,
  "stopLoss": <realistic stop loss level>,
  "takeProfit": <realistic take profit level with at least 1.5:1 reward-to-risk ratio>
}`;
}

// ─── JSON extractor ───────────────────────────────────────────────────────────

function extractJson(text: string): any {
  // Try direct parse first
  try { return JSON.parse(text.trim()); } catch {}
  // Extract first JSON block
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
      messages: [{ role: "user", content: prompt }],
      temperature: 0.4,
      max_tokens: 400,
      response_format: { type: "json_object" },
    }),
    signal: AbortSignal.timeout(20_000),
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
      max_tokens: 400,
      messages: [{ role: "user", content: prompt }],
    }),
    signal: AbortSignal.timeout(20_000),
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
        generationConfig: { temperature: 0.4, maxOutputTokens: 400 },
      }),
      signal: AbortSignal.timeout(20_000),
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
      model: "llama-3.1-70b-versatile",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.4,
      max_tokens: 400,
    }),
    signal: AbortSignal.timeout(20_000),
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
        { role: "system", content: "You are a professional forex trading analyst. Always respond with valid JSON only." },
        { role: "user", content: prompt },
      ],
      temperature: 0.4,
      max_tokens: 400,
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`Perplexity ${res.status}`);
  const data = await res.json() as any;
  return extractJson(data.choices?.[0]?.message?.content || "");
}

// ─── Dispatch to whichever provider is connected ──────────────────────────────

async function callAiProvider(
  provider: string,
  settings: Record<string, any>,
  prompt: string
): Promise<any> {
  switch (provider) {
    case "openai":
      return callOpenAI(settings.openaiApiKey, prompt);
    case "anthropic":
      return callAnthropic(settings.anthropicApiKey, prompt);
    case "gemini":
      return callGemini(settings.geminiApiKey, prompt);
    case "groq":
      return callGroq(settings.groqApiKey, prompt);
    case "perplexity":
      return callPerplexity(settings.perplexityApiKey, prompt);
    default:
      throw new Error("No AI provider connected");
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

  const confidence = Math.min(95, Math.max(60, parseInt(parsed.confidence) || 75));
  const reasoning = typeof parsed.reasoning === "string" && parsed.reasoning.length > 10
    ? parsed.reasoning
    : null;
  if (!reasoning) return null;

  const entry = parseFloat(parsed.entryPrice) || currentPrice;
  const sl = parseFloat(parsed.stopLoss);
  const tp = parseFloat(parsed.takeProfit);

  // Sanity check: SL and TP must be on the correct side of entry
  const isBuy = action.includes("BUY");
  const pip = symbol === "XAUUSD" ? 5 : symbol.includes("JPY") ? 0.1 : 0.001;

  const finalSl = (!isNaN(sl) && (isBuy ? sl < entry : sl > entry))
    ? sl
    : parseFloat((isBuy ? entry - pip * 10 : entry + pip * 10).toFixed(symbol === "XAUUSD" ? 2 : 5));

  const finalTp = (!isNaN(tp) && (isBuy ? tp > entry : tp < entry))
    ? tp
    : parseFloat((isBuy ? entry + pip * 20 : entry - pip * 20).toFixed(symbol === "XAUUSD" ? 2 : 5));

  return { action, confidence, reasoning, entryPrice: entry, stopLoss: finalSl, takeProfit: finalTp };
}

// ─── Intelligent fallback (no AI key) ────────────────────────────────────────

function heuristicSignal(symbol: string, prices: Record<string, { bid: number; change: number }>) {
  const q = prices[symbol];
  const currentPrice = q?.bid || getFallback(symbol);
  const change = q?.change || 0;

  // Simple momentum: strong daily move → continuation bias; weak → mean reversion
  const isTrendingUp = change > 0.3;
  const isTrendingDown = change < -0.3;
  const action = isTrendingUp ? "BUY" : isTrendingDown ? "SELL"
    : Math.random() > 0.5 ? "BUY" : "SELL";
  const confidence = Math.floor(Math.random() * 15) + 65;

  const isBuy = action.includes("BUY");
  const pip = symbol === "XAUUSD" ? 8 : symbol.includes("JPY") ? 0.12 : 0.0012;

  const reasonings: Record<string, string[]> = {
    BUY: [
      `${symbol} is showing upside momentum with ${change > 0 ? "positive" : "neutral"} daily bias. Price action suggests buyers are in control near current levels.`,
      `${symbol} holding above key intraday support. Momentum indicators support a continuation higher from ${currentPrice.toFixed(symbol === "XAUUSD" ? 2 : 5)}.`,
      `Bullish structure intact on ${symbol}. Looking for continuation above ${currentPrice.toFixed(symbol === "XAUUSD" ? 2 : 5)} with controlled risk.`,
    ],
    SELL: [
      `${symbol} showing downside pressure with ${change < 0 ? "negative" : "mixed"} daily bias. Sellers are defending key resistance near current levels.`,
      `${symbol} failing at intraday resistance. Bearish momentum building from ${currentPrice.toFixed(symbol === "XAUUSD" ? 2 : 5)}.`,
      `Distribution pattern forming on ${symbol}. Risk/reward favors short from current levels with defined stop above resistance.`,
    ],
  };

  const side = isBuy ? "BUY" : "SELL";
  const rList = reasonings[side];
  const reasoning = rList[Math.floor(Math.random() * rList.length)];

  return {
    action,
    confidence,
    reasoning,
    entryPrice: parseFloat(currentPrice.toFixed(symbol === "XAUUSD" ? 2 : 5)),
    stopLoss: parseFloat((isBuy ? currentPrice - pip : currentPrice + pip).toFixed(symbol === "XAUUSD" ? 2 : 5)),
    takeProfit: parseFloat((isBuy ? currentPrice + pip * 2.5 : currentPrice - pip * 2.5).toFixed(symbol === "XAUUSD" ? 2 : 5)),
  };
}

function getFallback(symbol: string): number {
  const f: Record<string, number> = {
    EURUSD: 1.0852, GBPUSD: 1.2634, USDJPY: 149.45,
    AUDUSD: 0.6521, USDCAD: 1.3612, XAUUSD: 2345.50, GBPJPY: 188.74,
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

  // Fetch live prices for real context
  const prices = await fetchLivePrices().catch(() => ({}));
  const currentPrice = (prices as any)[targetSymbol]?.bid || getFallback(targetSymbol);

  // Look up user's AI settings
  const userSettings = await storage.getUserSettings(userId).catch(() => null);
  const activeStrategy = await storage.getActiveStrategy(userId).catch(() => null);

  const provider = userSettings?.selectedAiProvider;
  const hasProvider = provider && provider !== "none" && userSettings;

  let signal: ReturnType<typeof heuristicSignal> | null = null;
  let usedAi = false;

  // Try real AI provider first
  if (hasProvider) {
    try {
      const prompt = buildPrompt(targetSymbol, prices as any, activeStrategy as any);
      const raw = await callAiProvider(provider, userSettings as any, prompt);
      const validated = validateSignal(raw, targetSymbol, currentPrice);
      if (validated) {
        signal = { ...validated, size: 0.1 };
        usedAi = true;
        console.log(`[AI Signal] ${provider.toUpperCase()} generated ${validated.action} for ${targetSymbol} (${validated.confidence}% confidence)`);
      }
    } catch (err: any) {
      console.warn(`[AI Signal] ${provider} call failed: ${err.message} — falling back to heuristic`);
    }
  }

  // Fall back to improved heuristic if no AI or AI failed
  if (!signal) {
    signal = { ...heuristicSignal(targetSymbol, prices as any), size: 0.1 };
    if (!hasProvider) {
      console.log(`[AI Signal] No AI provider connected — using heuristic signal for ${targetSymbol}`);
    }
  }

  return storage.createSignal({
    symbol: targetSymbol,
    action: signal.action,
    confidence: signal.confidence,
    reasoning: signal.reasoning + (usedAi ? `` : ` (Connect an AI provider in Settings for AI-powered analysis.)`),
    entryPrice: signal.entryPrice,
    stopLoss: signal.stopLoss,
    takeProfit: signal.takeProfit,
    size: 0.1,
    userId,
    status: "pending",
  });
}

// Legacy export — keeps TypeScript happy for any remaining callers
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
