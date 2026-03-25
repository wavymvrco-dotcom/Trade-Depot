import webpush from "web-push";
import { db } from "./db";
import { pushSubscriptions, positions } from "@shared/schema";
import { eq, and, gte, ne } from "drizzle-orm";

webpush.setVapidDetails(
  process.env.VAPID_EMAIL || "mailto:admin@tradeai.app",
  process.env.VAPID_PUBLIC_KEY!,
  process.env.VAPID_PRIVATE_KEY!
);

export interface PushPayload {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  tag?: string;
  data?: Record<string, any>;
}

export async function saveSubscription(userId: string, sub: {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}) {
  await db.insert(pushSubscriptions)
    .values({ userId, endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth })
    .onConflictDoUpdate({
      target: pushSubscriptions.endpoint,
      set: { userId, p256dh: sub.keys.p256dh, auth: sub.keys.auth },
    });
}

export async function removeSubscription(userId: string, endpoint: string) {
  await db.delete(pushSubscriptions)
    .where(and(eq(pushSubscriptions.userId, userId), eq(pushSubscriptions.endpoint, endpoint)));
}

export async function getUserSubscriptions(userId: string) {
  return db.select().from(pushSubscriptions).where(eq(pushSubscriptions.userId, userId));
}

async function deliverToEndpoint(sub: { endpoint: string; p256dh: string; auth: string }, notification: string) {
  try {
    await webpush.sendNotification(
      { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
      notification,
      { TTL: 60 * 60 }
    );
    return true;
  } catch (err: any) {
    if (err.statusCode === 410 || err.statusCode === 404) {
      await db.delete(pushSubscriptions).where(eq(pushSubscriptions.endpoint, sub.endpoint));
    }
    return false;
  }
}

export async function sendPushToUser(userId: string, payload: PushPayload) {
  const subs = await getUserSubscriptions(userId);
  if (subs.length === 0) return 0;

  const notification = JSON.stringify({
    title: payload.title,
    body: payload.body,
    icon: payload.icon || "/favicon.png",
    badge: payload.badge || "/favicon.png",
    tag: payload.tag || "tradeai",
    data: payload.data || {},
  });

  const results = await Promise.allSettled(subs.map(sub => deliverToEndpoint(sub, notification)));
  const sent = results.filter(r => r.status === "fulfilled" && (r as any).value === true).length;
  if (sent > 0) console.log(`[Push] Sent "${payload.title}" → ${sent}/${subs.length} device(s) for user ${userId}`);
  return sent;
}

// ─── 10-minute digest scheduler ───────────────────────────────────────────────

async function runDigest() {
  try {
    const allSubs = await db.select().from(pushSubscriptions);
    if (allSubs.length === 0) return;

    const uniqueUsers = Array.from(new Set(allSubs.map(s => s.userId)));
    const windowStart = new Date(Date.now() - 10 * 60 * 1000);

    for (const userId of uniqueUsers) {
      const recent = await db.select({
        profit: positions.profit,
        symbol: positions.symbol,
        type: positions.type,
      })
        .from(positions)
        .where(and(
          eq(positions.userId, userId),
          eq(positions.status, "closed"),
          gte(positions.closedAt, windowStart)
        ));

      if (recent.length === 0) continue;

      const wins = recent.filter(p => (p.profit ?? 0) > 0);
      const losses = recent.filter(p => (p.profit ?? 0) <= 0);
      const netPL = recent.reduce((s, p) => s + (p.profit ?? 0), 0);
      const plSign = netPL >= 0 ? "+" : "";
      const emoji = netPL >= 0 ? "📈" : "📉";

      const symbolList = Array.from(new Set(recent.map(p => p.symbol))).slice(0, 3).join(", ");

      await sendPushToUser(userId, {
        title: `${emoji} 10-min Trade Digest`,
        body: `${recent.length} trade${recent.length > 1 ? "s" : ""} closed · ${wins.length}W / ${losses.length}L · Net P&L: ${plSign}$${Math.abs(netPL).toFixed(2)} · ${symbolList}`,
        tag: "digest",
        data: { url: "/analytics" },
      });
    }
  } catch (e: any) {
    console.error("[Push] Digest error:", e.message);
  }
}

export function startPushDigest() {
  const INTERVAL_MS = 10 * 60 * 1000;
  console.log("[Push] 10-minute trade digest scheduler started");
  setInterval(runDigest, INTERVAL_MS);
}
