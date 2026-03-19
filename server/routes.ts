import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { generateAiSignal, getMarketPrices } from "./ai-engine";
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

  // --- Market Prices (live simulation) ---
  app.get("/api/market/prices", (_req: Request, res: Response) => {
    res.json(getMarketPrices());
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
    res.json(settings || { userId, autoTrade: false, notifications: true, riskMode: "moderate" });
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

  return httpServer;
}
