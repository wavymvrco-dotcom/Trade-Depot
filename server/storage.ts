import { db } from "./db";
import { users, strategies, positions, aiSignals, userSettings } from "@shared/schema";
import type {
  User, InsertUser,
  Strategy, InsertStrategy,
  Position, InsertPosition,
  AiSignal, InsertAiSignal,
  UserSettings, InsertUserSettings
} from "@shared/schema";
import { eq, desc, and, sql } from "drizzle-orm";
import { randomUUID } from "crypto";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Strategies
  getStrategiesByUser(userId: string): Promise<Strategy[]>;
  getActiveStrategy(userId: string): Promise<Strategy | undefined>;
  createStrategy(strategy: InsertStrategy): Promise<Strategy>;
  updateStrategy(id: string, updates: Partial<InsertStrategy>): Promise<Strategy | undefined>;
  deactivateAllStrategies(userId: string): Promise<void>;

  // Positions
  getOpenPositions(userId: string): Promise<Position[]>;
  getClosedPositions(userId: string): Promise<Position[]>;
  createPosition(position: InsertPosition): Promise<Position>;
  updatePosition(id: string, updates: Partial<InsertPosition>): Promise<Position | undefined>;
  closePosition(id: string, closePrice: number, profit: number): Promise<Position | undefined>;

  // AI Signals
  getRecentSignals(userId: string, limit?: number): Promise<AiSignal[]>;
  getPendingSignal(userId: string): Promise<AiSignal | undefined>;
  createSignal(signal: InsertAiSignal): Promise<AiSignal>;
  updateSignalStatus(id: string, status: string): Promise<AiSignal | undefined>;

  // User Settings
  getUserSettings(userId: string): Promise<UserSettings | undefined>;
  upsertUserSettings(settings: InsertUserSettings): Promise<UserSettings>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getStrategiesByUser(userId: string): Promise<Strategy[]> {
    return db.select().from(strategies).where(eq(strategies.userId, userId)).orderBy(desc(strategies.createdAt));
  }

  async getActiveStrategy(userId: string): Promise<Strategy | undefined> {
    const [strategy] = await db.select().from(strategies).where(
      and(eq(strategies.userId, userId), eq(strategies.isActive, true))
    );
    return strategy;
  }

  async createStrategy(strategy: InsertStrategy): Promise<Strategy> {
    const [s] = await db.insert(strategies).values(strategy).returning();
    return s;
  }

  async updateStrategy(id: string, updates: Partial<InsertStrategy>): Promise<Strategy | undefined> {
    const [s] = await db.update(strategies)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(strategies.id, id))
      .returning();
    return s;
  }

  async deactivateAllStrategies(userId: string): Promise<void> {
    await db.update(strategies).set({ isActive: false }).where(eq(strategies.userId, userId));
  }

  async getOpenPositions(userId: string): Promise<Position[]> {
    return db.select().from(positions).where(
      and(eq(positions.userId, userId), eq(positions.status, "open"))
    ).orderBy(desc(positions.openedAt));
  }

  async getClosedPositions(userId: string): Promise<Position[]> {
    return db.select().from(positions).where(
      and(eq(positions.userId, userId), eq(positions.status, "closed"))
    ).orderBy(desc(positions.closedAt));
  }

  async createPosition(position: InsertPosition): Promise<Position> {
    const [p] = await db.insert(positions).values(position).returning();
    return p;
  }

  async updatePosition(id: string, updates: Partial<InsertPosition>): Promise<Position | undefined> {
    const [p] = await db.update(positions).set(updates).where(eq(positions.id, id)).returning();
    return p;
  }

  async closePosition(id: string, closePrice: number, profit: number): Promise<Position | undefined> {
    const [p] = await db.update(positions)
      .set({ status: "closed", currentPrice: closePrice, profit, closedAt: new Date() })
      .where(eq(positions.id, id))
      .returning();
    return p;
  }

  async getRecentSignals(userId: string, limit = 20): Promise<AiSignal[]> {
    return db.select().from(aiSignals)
      .where(eq(aiSignals.userId, userId))
      .orderBy(desc(aiSignals.createdAt))
      .limit(limit);
  }

  async getPendingSignal(userId: string): Promise<AiSignal | undefined> {
    const [signal] = await db.select().from(aiSignals).where(
      and(eq(aiSignals.userId, userId), eq(aiSignals.status, "pending"))
    ).orderBy(desc(aiSignals.createdAt));
    return signal;
  }

  async createSignal(signal: InsertAiSignal): Promise<AiSignal> {
    const [s] = await db.insert(aiSignals).values(signal).returning();
    return s;
  }

  async updateSignalStatus(id: string, status: string): Promise<AiSignal | undefined> {
    const updates: any = { status };
    if (status === "executed") updates.executedAt = new Date();
    const [s] = await db.update(aiSignals).set(updates).where(eq(aiSignals.id, id)).returning();
    return s;
  }

  async getUserSettings(userId: string): Promise<UserSettings | undefined> {
    const [settings] = await db.select().from(userSettings).where(eq(userSettings.userId, userId));
    return settings;
  }

  async upsertUserSettings(settings: InsertUserSettings): Promise<UserSettings> {
    const existing = await this.getUserSettings(settings.userId);
    if (existing) {
      const [s] = await db.update(userSettings)
        .set({ ...settings, updatedAt: new Date() })
        .where(eq(userSettings.userId, settings.userId))
        .returning();
      return s;
    } else {
      const [s] = await db.insert(userSettings).values(settings).returning();
      return s;
    }
  }
}

export const storage = new DatabaseStorage();
