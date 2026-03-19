import { db } from "./db";
import { users, strategies, positions, aiSignals, userSettings, priceAlerts, notifications } from "@shared/schema";
import type {
  User, InsertUser,
  Strategy, InsertStrategy,
  Position, InsertPosition,
  AiSignal, InsertAiSignal,
  UserSettings, InsertUserSettings,
  PriceAlert, InsertPriceAlert,
  Notification, InsertNotification,
} from "@shared/schema";
import { eq, desc, and, asc, sql, lt, gt } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;
  createUser(user: InsertUser): Promise<User>;

  getStrategiesByUser(userId: string): Promise<Strategy[]>;
  getActiveStrategy(userId: string): Promise<Strategy | undefined>;
  createStrategy(strategy: InsertStrategy): Promise<Strategy>;
  updateStrategy(id: string, updates: Partial<InsertStrategy>): Promise<Strategy | undefined>;
  deactivateAllStrategies(userId: string): Promise<void>;

  getOpenPositions(userId: string): Promise<Position[]>;
  getClosedPositions(userId: string): Promise<Position[]>;
  createPosition(position: InsertPosition): Promise<Position>;
  updatePosition(id: string, updates: Partial<InsertPosition>): Promise<Position | undefined>;
  closePosition(id: string, closePrice: number, profit: number): Promise<Position | undefined>;
  closeAllPositions(userId: string): Promise<void>;

  getRecentSignals(userId: string, limit?: number): Promise<AiSignal[]>;
  getPendingSignal(userId: string): Promise<AiSignal | undefined>;
  createSignal(signal: InsertAiSignal): Promise<AiSignal>;
  updateSignalStatus(id: string, status: string): Promise<AiSignal | undefined>;

  getUserSettings(userId: string): Promise<UserSettings | undefined>;
  upsertUserSettings(settings: InsertUserSettings): Promise<UserSettings>;

  getAlerts(userId: string): Promise<PriceAlert[]>;
  createAlert(alert: InsertPriceAlert): Promise<PriceAlert>;
  deleteAlert(id: string, userId: string): Promise<void>;
  triggerAlert(id: string): Promise<void>;
  getUntriggeredAlerts(): Promise<PriceAlert[]>;

  getNotifications(userId: string, limit?: number): Promise<Notification[]>;
  createNotification(n: InsertNotification): Promise<Notification>;
  markNotificationRead(id: string, userId: string): Promise<void>;
  markAllNotificationsRead(userId: string): Promise<void>;
  getUnreadCount(userId: string): Promise<number>;

  getLeaderboard(): Promise<Array<{ userId: string; username: string; totalPL: number; trades: number; winRate: number }>>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string) {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }
  async getUserByUsername(username: string) {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }
  async getAllUsers() {
    return db.select().from(users);
  }
  async createUser(insertUser: InsertUser) {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getStrategiesByUser(userId: string) {
    return db.select().from(strategies).where(eq(strategies.userId, userId)).orderBy(desc(strategies.createdAt));
  }
  async getActiveStrategy(userId: string) {
    const [s] = await db.select().from(strategies).where(and(eq(strategies.userId, userId), eq(strategies.isActive, true)));
    return s;
  }
  async createStrategy(strategy: InsertStrategy) {
    const [s] = await db.insert(strategies).values(strategy).returning();
    return s;
  }
  async updateStrategy(id: string, updates: Partial<InsertStrategy>) {
    const [s] = await db.update(strategies).set({ ...updates, updatedAt: new Date() }).where(eq(strategies.id, id)).returning();
    return s;
  }
  async deactivateAllStrategies(userId: string) {
    await db.update(strategies).set({ isActive: false }).where(eq(strategies.userId, userId));
  }

  async getOpenPositions(userId: string) {
    return db.select().from(positions).where(and(eq(positions.userId, userId), eq(positions.status, "open"))).orderBy(desc(positions.openedAt));
  }
  async getClosedPositions(userId: string) {
    return db.select().from(positions).where(and(eq(positions.userId, userId), eq(positions.status, "closed"))).orderBy(desc(positions.closedAt));
  }
  async createPosition(position: InsertPosition) {
    const [p] = await db.insert(positions).values(position).returning();
    return p;
  }
  async updatePosition(id: string, updates: Partial<InsertPosition>) {
    const [p] = await db.update(positions).set(updates).where(eq(positions.id, id)).returning();
    return p;
  }
  async closePosition(id: string, closePrice: number, profit: number) {
    const [p] = await db.update(positions).set({ status: "closed", currentPrice: closePrice, profit, closedAt: new Date() }).where(eq(positions.id, id)).returning();
    return p;
  }
  async closeAllPositions(userId: string) {
    await db.update(positions).set({ status: "closed", closedAt: new Date() }).where(and(eq(positions.userId, userId), eq(positions.status, "open")));
  }

  async getRecentSignals(userId: string, limit = 20) {
    return db.select().from(aiSignals).where(eq(aiSignals.userId, userId)).orderBy(desc(aiSignals.createdAt)).limit(limit);
  }
  async getPendingSignal(userId: string) {
    const [s] = await db.select().from(aiSignals).where(and(eq(aiSignals.userId, userId), eq(aiSignals.status, "pending"))).orderBy(desc(aiSignals.createdAt));
    return s;
  }
  async createSignal(signal: InsertAiSignal) {
    const [s] = await db.insert(aiSignals).values(signal).returning();
    return s;
  }
  async updateSignalStatus(id: string, status: string) {
    const updates: any = { status };
    if (status === "executed") updates.executedAt = new Date();
    const [s] = await db.update(aiSignals).set(updates).where(eq(aiSignals.id, id)).returning();
    return s;
  }

  async getUserSettings(userId: string) {
    const [s] = await db.select().from(userSettings).where(eq(userSettings.userId, userId));
    return s;
  }
  async upsertUserSettings(settings: InsertUserSettings) {
    const existing = await this.getUserSettings(settings.userId);
    if (existing) {
      const [s] = await db.update(userSettings).set({ ...settings, updatedAt: new Date() }).where(eq(userSettings.userId, settings.userId)).returning();
      return s;
    }
    const [s] = await db.insert(userSettings).values(settings).returning();
    return s;
  }

  async getAlerts(userId: string) {
    return db.select().from(priceAlerts).where(eq(priceAlerts.userId, userId)).orderBy(desc(priceAlerts.createdAt));
  }
  async createAlert(alert: InsertPriceAlert) {
    const [a] = await db.insert(priceAlerts).values(alert).returning();
    return a;
  }
  async deleteAlert(id: string, userId: string) {
    await db.delete(priceAlerts).where(and(eq(priceAlerts.id, id), eq(priceAlerts.userId, userId)));
  }
  async triggerAlert(id: string) {
    await db.update(priceAlerts).set({ triggered: true, triggeredAt: new Date() }).where(eq(priceAlerts.id, id));
  }
  async getUntriggeredAlerts() {
    return db.select().from(priceAlerts).where(eq(priceAlerts.triggered, false));
  }

  async getNotifications(userId: string, limit = 30) {
    return db.select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt)).limit(limit);
  }
  async createNotification(n: InsertNotification) {
    const [notif] = await db.insert(notifications).values(n).returning();
    return notif;
  }
  async markNotificationRead(id: string, userId: string) {
    await db.update(notifications).set({ read: true }).where(and(eq(notifications.id, id), eq(notifications.userId, userId)));
  }
  async markAllNotificationsRead(userId: string) {
    await db.update(notifications).set({ read: true }).where(eq(notifications.userId, userId));
  }
  async getUnreadCount(userId: string) {
    const [r] = await db.select({ count: sql<number>`count(*)` }).from(notifications).where(and(eq(notifications.userId, userId), eq(notifications.read, false)));
    return Number(r?.count ?? 0);
  }

  async getLeaderboard() {
    const allUsers = await this.getAllUsers();
    const results = await Promise.all(allUsers.map(async (u) => {
      const closed = await this.getClosedPositions(u.id);
      const totalPL = closed.reduce((s, p) => s + (p.profit || 0), 0);
      const wins = closed.filter(p => p.profit > 0).length;
      const winRate = closed.length > 0 ? Math.round((wins / closed.length) * 100) : 0;
      return { userId: u.id, username: u.username, totalPL: parseFloat(totalPL.toFixed(2)), trades: closed.length, winRate };
    }));
    return results.sort((a, b) => b.totalPL - a.totalPL);
  }
}

export const storage = new DatabaseStorage();
