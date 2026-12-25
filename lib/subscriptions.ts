import { SubscriptionPlan } from "@prisma/client";
// Subscription windows use East Africa Time (UTC+3). Daily expires at the next local midnight;
// weekly expires seven calendar days later at local midnight; monthly expires one calendar month later.
const EAT_OFFSET_MS = 3 * 60 * 60 * 1000;
function nextMidnightEAT(from: Date, addDays = 0) {
  const local = new Date(from.getTime() + EAT_OFFSET_MS);
  const midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + addDays + 1, 0, 0, 0);
  return new Date(midnight - EAT_OFFSET_MS);
}
export function subscriptionExpiry(plan: SubscriptionPlan, start: Date) {
  if (plan === "DAILY") return nextMidnightEAT(start);
  if (plan === "WEEKLY") return nextMidnightEAT(start, 7);
  const local = new Date(start.getTime() + EAT_OFFSET_MS);
  const target = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth() + 1, local.getUTCDate(), 0, 0, 0));
  return new Date(target.getTime() - EAT_OFFSET_MS);
}
export async function expireSubscriptions(db: any) {
  await db.subscription.updateMany({ where: { status: "ACTIVE", expiresAt: { lte: new Date() } }, data: { status: "EXPIRED" } });
}
