import webpush from "web-push";
import { db } from "./db";
import { pushSubscriptions } from "@shared/schema";
import { eq, and } from "drizzle-orm";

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

export async function sendPushToUser(userId: string, payload: PushPayload) {
  const subs = await getUserSubscriptions(userId);
  if (subs.length === 0) return;

  const notification = JSON.stringify({
    title: payload.title,
    body: payload.body,
    icon: payload.icon || "/favicon.png",
    badge: payload.badge || "/favicon.png",
    tag: payload.tag || "tradeai",
    data: payload.data || {},
  });

  const results = await Promise.allSettled(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          notification,
          { TTL: 60 * 60 }
        );
      } catch (err: any) {
        if (err.statusCode === 410 || err.statusCode === 404) {
          await db.delete(pushSubscriptions).where(eq(pushSubscriptions.endpoint, sub.endpoint));
        }
        throw err;
      }
    })
  );

  const sent = results.filter(r => r.status === "fulfilled").length;
  console.log(`[Push] Sent to ${sent}/${subs.length} devices for user ${userId}`);
  return sent;
}

export async function sendPushToAll(payload: PushPayload) {
  const all = await db.select().from(pushSubscriptions);
  const userMap: Record<string, typeof all> = {};
  for (const s of all) {
    if (!userMap[s.userId]) userMap[s.userId] = [];
    userMap[s.userId].push(s);
  }
  for (const userId of Object.keys(userMap)) {
    await sendPushToUser(userId, payload);
  }
}
