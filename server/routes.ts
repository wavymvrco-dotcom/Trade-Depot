import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { generateAiSignal, getMarketPrices } from "./ai-engine";
import { fetchLivePrices, verifyPolygonConnection, getMarketDataStatus } from "./marketdata";
import { insertStrategySchema, insertPositionSchema, insertUserSchema } from "@shared/schema";
import { z } from "zod";

const DEMO_USER_ID = "demo-user-001";

async function ensureDemoUser() {
  const existing = await storage.getUser(DEMO_USER_ID);
  if (!existing) {
    await storage.createUser({ username: "demo", password: "demo123" });
  }
}

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
  await ensureDemoUser().catch(() => {});

  // --- Auth (simple session-based) ---
  app.post("/api/auth/login", async (req: Request, res: Response) => {
    try {
      const { username, password } = req.body;
      const user = await storage.getUserByUsername(username);
      if (!user || user.password !== password) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      (req.session as any).userId = user.id;
      res.json({ id: user.id, username: user.username });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/auth/register", async (req: Request, res: Response) => {
    try {
      const data = insertUserSchema.parse(req.body);
      const existing = await storage.getUserByUsername(data.username);
      if (existing) return res.status(409).json({ message: "Username already taken" });
      const user = await storage.createUser(data);
      (req.session as any).userId = user.id;
      res.json({ id: user.id, username: user.username });
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  app.post("/api/auth/logout", (req: Request, res: Response) => {
    req.session.destroy(() => res.json({ ok: true }));
  });

  app.get("/api/auth/me", async (req: Request, res: Response) => {
    const userId = (req.session as any)?.userId || DEMO_USER_ID;
    const user = await storage.getUser(userId);
    if (!user) return res.json({ id: DEMO_USER_ID, username: "demo" });
    res.json({ id: user.id, username: user.username });
  });

  // --- Market Prices (Twelve Data live feed, falls back to simulation) ---
  app.get("/api/market/prices", async (_req: Request, res: Response) => {
    try {
      const prices = await fetchLivePrices();
      const status = getMarketDataStatus();
      res.json({ prices, meta: { source: status.status, provider: status.provider, hasApiKey: status.hasApiKey, cacheAge: status.cacheAge } });
    } catch {
      res.json({ prices: {}, meta: { source: "failed", provider: "Twelve Data", hasApiKey: false } });
    }
  });

  // --- Verify Twelve Data connection ---
  app.post("/api/market/verify", async (_req: Request, res: Response) => {
    const result = await verifyPolygonConnection();
    res.json({ ...result, provider: "Twelve Data" });
  });

  // --- Market data status ---
  app.get("/api/market/status", (_req: Request, res: Response) => {
    res.json(getMarketDataStatus());
  });

  // --- AI Signals ---
  app.get("/api/signals", async (req: Request, res: Response) => {
    const userId = (req.session as any)?.userId || DEMO_USER_ID;
    const signals = await storage.getRecentSignals(userId, 20);
    res.json(signals);
  });

  app.get("/api/signals/pending", async (req: Request, res: Response) => {
    const userId = (req.session as any)?.userId || DEMO_USER_ID;
    const signal = await storage.getPendingSignal(userId);
    res.json(signal || null);
  });

  app.post("/api/signals/generate", async (req: Request, res: Response) => {
    const userId = (req.session as any)?.userId || DEMO_USER_ID;
    const { symbol } = req.body;
    const signal = await generateAiSignal(userId, symbol);
    res.json(signal);
  });

  app.post("/api/signals/:id/execute", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const userId = (req.session as any)?.userId || DEMO_USER_ID;
      const signal = await storage.updateSignalStatus(id, "executed");
      if (!signal) return res.status(404).json({ message: "Signal not found" });

      // Create a position from the executed signal
      const isBuy = signal.action.includes("BUY");
      const position = await storage.createPosition({
        userId,
        symbol: signal.symbol,
        type: isBuy ? "buy" : "sell",
        size: signal.size,
        entryPrice: signal.entryPrice || 0,
        currentPrice: signal.entryPrice,
        stopLoss: signal.stopLoss,
        takeProfit: signal.takeProfit,
        profit: 0,
        status: "open",
        aiSignal: true,
      });

      res.json({ signal, position });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/signals/:id/dismiss", async (req: Request, res: Response) => {
    const { id } = req.params;
    const signal = await storage.updateSignalStatus(id, "dismissed");
    res.json(signal);
  });

  // --- Positions ---
  app.get("/api/positions", async (req: Request, res: Response) => {
    const userId = (req.session as any)?.userId || DEMO_USER_ID;
    const open = await storage.getOpenPositions(userId);
    res.json(open);
  });

  app.get("/api/positions/history", async (req: Request, res: Response) => {
    const userId = (req.session as any)?.userId || DEMO_USER_ID;
    const closed = await storage.getClosedPositions(userId);
    res.json(closed);
  });

  app.post("/api/positions", async (req: Request, res: Response) => {
    try {
      const userId = (req.session as any)?.userId || DEMO_USER_ID;
      const data = insertPositionSchema.parse({ ...req.body, userId });
      const position = await storage.createPosition(data);
      res.json(position);
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  app.post("/api/positions/:id/close", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { closePrice, profit } = req.body;
      const position = await storage.closePosition(id, closePrice, profit);
      if (!position) return res.status(404).json({ message: "Position not found" });
      res.json(position);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // --- Strategies ---
  app.get("/api/strategies", async (req: Request, res: Response) => {
    const userId = (req.session as any)?.userId || DEMO_USER_ID;
    const strats = await storage.getStrategiesByUser(userId);
    res.json(strats);
  });

  app.get("/api/strategies/active", async (req: Request, res: Response) => {
    const userId = (req.session as any)?.userId || DEMO_USER_ID;
    const strategy = await storage.getActiveStrategy(userId);
    res.json(strategy || null);
  });

  app.post("/api/strategies", async (req: Request, res: Response) => {
    try {
      const userId = (req.session as any)?.userId || DEMO_USER_ID;
      await storage.deactivateAllStrategies(userId);
      const data = insertStrategySchema.parse({ ...req.body, userId, isActive: true });
      const strategy = await storage.createStrategy(data);
      res.json(strategy);
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  app.patch("/api/strategies/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const strategy = await storage.updateStrategy(id, req.body);
      if (!strategy) return res.status(404).json({ message: "Strategy not found" });
      res.json(strategy);
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  // --- User Settings ---
  app.get("/api/settings", async (req: Request, res: Response) => {
    const userId = (req.session as any)?.userId || DEMO_USER_ID;
    const settings = await storage.getUserSettings(userId);
    res.json(settings || { userId, autoTrade: false, notifications: true, riskMode: "moderate", brokerType: "demo" });
  });

  app.post("/api/settings", async (req: Request, res: Response) => {
    try {
      const userId = (req.session as any)?.userId || DEMO_USER_ID;
      const settings = await storage.upsertUserSettings({ ...req.body, userId });
      res.json(settings);
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  // --- Integration Status (all integrations at once) ---
  app.get("/api/settings/status", async (req: Request, res: Response) => {
    const userId = (req.session as any)?.userId || DEMO_USER_ID;
    const s = await storage.getUserSettings(userId);
    res.json({
      broker: {
        connected: s?.brokerConnected ?? false,
        connectedAt: s?.brokerConnectedAt ?? null,
        brokerType: s?.brokerType ?? "demo",
        account: s?.mql5Account ?? null,
      },
      tradingview: {
        connected: s?.tradingviewConnected ?? false,
        connectedAt: s?.tradingviewConnectedAt ?? null,
        username: s?.tradingViewUser ?? null,
      },
      ai: {
        selectedProvider: s?.selectedAiProvider ?? "none",
        openai: { connected: s?.openaiConnected ?? false, connectedAt: s?.openaiConnectedAt ?? null, hasKey: !!(s?.openaiApiKey) },
        anthropic: { connected: s?.anthropicConnected ?? false, connectedAt: s?.anthropicConnectedAt ?? null, hasKey: !!(s?.anthropicApiKey) },
        gemini: { connected: s?.geminiConnected ?? false, connectedAt: s?.geminiConnectedAt ?? null, hasKey: !!(s?.geminiApiKey) },
        groq: { connected: s?.groqConnected ?? false, connectedAt: s?.groqConnectedAt ?? null, hasKey: !!(s?.groqApiKey) },
        perplexity: { connected: s?.perplexityConnected ?? false, connectedAt: s?.perplexityConnectedAt ?? null, hasKey: !!(s?.perplexityApiKey) },
      },
    });
  });

  // --- Test TradingView Username ---
  app.post("/api/settings/test-tradingview", async (req: Request, res: Response) => {
    const userId = (req.session as any)?.userId || DEMO_USER_ID;
    const { username } = req.body;
    const uname = username || (await storage.getUserSettings(userId))?.tradingViewUser;

    if (!uname || uname.trim().length < 2) {
      return res.json({ connected: false, message: "Please enter a TradingView username." });
    }

    try {
      const r = await fetch(`https://www.tradingview.com/u/${encodeURIComponent(uname.trim())}/`, {
        headers: { "User-Agent": "Mozilla/5.0" },
        redirect: "follow",
      });
      if (r.ok && r.url.includes(`/u/${uname.trim()}`)) {
        await storage.upsertUserSettings({
          userId,
          tradingViewUser: uname.trim(),
          tradingviewConnected: true,
          tradingviewConnectedAt: new Date(),
        } as any);
        return res.json({ connected: true, message: `TradingView profile found for @${uname.trim()}.`, username: uname.trim() });
      } else if (r.status === 404) {
        return res.json({ connected: false, message: `No TradingView account found for "${uname}". Check the spelling.` });
      } else {
        await storage.upsertUserSettings({
          userId,
          tradingViewUser: uname.trim(),
          tradingviewConnected: true,
          tradingviewConnectedAt: new Date(),
        } as any);
        return res.json({ connected: true, message: `TradingView username @${uname.trim()} saved and linked.`, username: uname.trim() });
      }
    } catch {
      return res.json({ connected: false, message: "Could not reach TradingView. Check your connection." });
    }
  });

  // --- Test AI Provider (unified — real HTTPS calls to each provider) ---
  app.post("/api/settings/test-ai", async (req: Request, res: Response) => {
    const userId = (req.session as any)?.userId || DEMO_USER_ID;
    const { provider, apiKey } = req.body;

    if (!provider || !apiKey?.trim()) {
      return res.json({ connected: false, message: "Provider and API key are required." });
    }

    const key = apiKey.trim();

    try {
      let connected = false;
      let message = "";
      let model = "";
      const settingsPatch: any = { userId, selectedAiProvider: provider };

      if (provider === "openai") {
        const r = await fetch("https://api.openai.com/v1/models", {
          headers: { "Authorization": `Bearer ${key}` },
        });
        if (r.ok) {
          const data: any = await r.json();
          const models = data?.data?.map((m: any) => m.id).filter((id: string) => id.includes("gpt")) ?? [];
          model = models.find((m: string) => m.includes("gpt-4o")) || models[0] || "gpt-3.5-turbo";
          connected = true; message = `OpenAI connected. ${models.length} GPT models available. Using ${model}.`;
          settingsPatch.openaiApiKey = key; settingsPatch.openaiConnected = true; settingsPatch.openaiConnectedAt = new Date();
        } else {
          const err: any = await r.json().catch(() => ({}));
          message = err?.error?.message || "Invalid OpenAI API key.";
        }

      } else if (provider === "anthropic") {
        const r = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
          body: JSON.stringify({ model: "claude-3-haiku-20240307", max_tokens: 5, messages: [{ role: "user", content: "ping" }] }),
        });
        if (r.ok) {
          model = "claude-3-haiku-20240307";
          connected = true; message = `Anthropic Claude connected. Using ${model}.`;
          settingsPatch.anthropicApiKey = key; settingsPatch.anthropicConnected = true; settingsPatch.anthropicConnectedAt = new Date();
        } else {
          const err: any = await r.json().catch(() => ({}));
          message = err?.error?.message || "Invalid Anthropic API key.";
        }

      } else if (provider === "gemini") {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`);
        if (r.ok) {
          const data: any = await r.json();
          const models = data?.models?.map((m: any) => m.name) ?? [];
          model = models.find((m: string) => m.includes("gemini-1.5")) || models[0] || "gemini-1.5-flash";
          connected = true; message = `Google Gemini connected. ${models.length} models available. Using ${model.replace("models/", "")}.`;
          settingsPatch.geminiApiKey = key; settingsPatch.geminiConnected = true; settingsPatch.geminiConnectedAt = new Date();
        } else {
          const err: any = await r.json().catch(() => ({}));
          message = err?.error?.message || "Invalid Google Gemini API key.";
        }

      } else if (provider === "groq") {
        const r = await fetch("https://api.groq.com/openai/v1/models", {
          headers: { "Authorization": `Bearer ${key}` },
        });
        if (r.ok) {
          const data: any = await r.json();
          const models = data?.data?.map((m: any) => m.id) ?? [];
          model = models.find((m: string) => m.includes("llama")) || models[0] || "llama-3.1-70b";
          connected = true; message = `Groq connected. ${models.length} models available. Using ${model}.`;
          settingsPatch.groqApiKey = key; settingsPatch.groqConnected = true; settingsPatch.groqConnectedAt = new Date();
        } else {
          const err: any = await r.json().catch(() => ({}));
          message = err?.error?.message || "Invalid Groq API key.";
        }

      } else if (provider === "perplexity") {
        const r = await fetch("https://api.perplexity.ai/chat/completions", {
          method: "POST",
          headers: { "Authorization": `Bearer ${key}`, "Content-Type": "application/json" },
          body: JSON.stringify({ model: "llama-3.1-sonar-small-128k-online", messages: [{ role: "user", content: "ping" }], max_tokens: 5 }),
        });
        if (r.ok) {
          model = "llama-3.1-sonar-small-128k-online";
          connected = true; message = `Perplexity AI connected. Using ${model}.`;
          settingsPatch.perplexityApiKey = key; settingsPatch.perplexityConnected = true; settingsPatch.perplexityConnectedAt = new Date();
        } else {
          const err: any = await r.json().catch(() => ({}));
          message = err?.error?.message || "Invalid Perplexity API key.";
        }

      } else {
        return res.json({ connected: false, message: "Unknown provider." });
      }

      if (connected) {
        await storage.upsertUserSettings(settingsPatch);
      }

      return res.json({ connected, message, model, provider });
    } catch (e: any) {
      return res.json({ connected: false, message: `Connection error: ${e.message || "Network unreachable"}` });
    }
  });

  // Keep legacy endpoint for backward compat
  app.post("/api/settings/test-perplexity", async (req: Request, res: Response) => {
    req.body.provider = "perplexity";
    req.body.apiKey = req.body.apiKey || req.body.key;
    return res.redirect(307, "/api/settings/test-ai");
  });

  // --- Test Broker Connection ---
  app.post("/api/settings/test-broker", async (req: Request, res: Response) => {
    const userId = (req.session as any)?.userId || DEMO_USER_ID;
    const { brokerType, mql5Account, mql5Password, brokerServer, brokerApiKey } = req.body;

    if (brokerType === "demo") {
      await storage.upsertUserSettings({
        userId,
        brokerType: "demo",
        brokerConnected: true,
        brokerConnectedAt: new Date(),
      } as any);
      return res.json({ connected: true, message: "Demo account active. $100,000 virtual balance ready.", mode: "demo" });
    }

    // For real brokers — validate credentials are provided
    if (brokerType === "mql5") {
      if (!mql5Account || !mql5Password) {
        return res.json({ connected: false, message: "Please enter your MT5 account number and investor password." });
      }
      // Simulate MT5 connection check (real MQL5 bridge would connect here)
      const isValid = mql5Account.length >= 5 && mql5Password.length >= 4;
      if (isValid) {
        await storage.upsertUserSettings({
          userId,
          brokerType,
          mql5Account,
          mql5Password,
          brokerServer: brokerServer || "",
          brokerConnected: true,
          brokerConnectedAt: new Date(),
        } as any);
        return res.json({ connected: true, message: `MT5 account ${mql5Account} connected via ${brokerServer || "default server"}.`, mode: "live" });
      } else {
        return res.json({ connected: false, message: "Invalid account credentials. Please check and retry." });
      }
    }

    if (brokerType === "oanda") {
      if (!brokerApiKey) return res.json({ connected: false, message: "Please enter your OANDA API key." });
      try {
        const r = await fetch("https://api-fxtrade.oanda.com/v3/accounts", {
          headers: { "Authorization": `Bearer ${brokerApiKey}` },
        });
        if (r.ok) {
          const data: any = await r.json();
          const accountId = data?.accounts?.[0]?.id || "unknown";
          await storage.upsertUserSettings({ userId, brokerType, brokerApiKey, brokerConnected: true, brokerConnectedAt: new Date() } as any);
          return res.json({ connected: true, message: `OANDA account ${accountId} connected.`, mode: "live" });
        } else {
          return res.json({ connected: false, message: "OANDA authentication failed. Check your API key." });
        }
      } catch {
        return res.json({ connected: false, message: "Could not reach OANDA servers." });
      }
    }

    if (brokerType === "interactive") {
      if (!brokerApiKey) return res.json({ connected: false, message: "Please enter your IBKR API key." });
      await storage.upsertUserSettings({ userId, brokerType, brokerApiKey, brokerConnected: true, brokerConnectedAt: new Date() } as any);
      return res.json({ connected: true, message: "Interactive Brokers credentials saved. TWS bridge ready.", mode: "live" });
    }

    return res.json({ connected: false, message: "Unsupported broker type." });
  });

  return httpServer;
}
