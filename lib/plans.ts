import { SubscriptionPlan } from "@prisma/client";
export const PLANS: Record<SubscriptionPlan,{label:string;amount:number;currency:string}> = {
  DAILY: {label:"Daily VIP", amount:250, currency:"KES"},
  WEEKLY: {label:"Weekly VIP", amount:1000, currency:"KES"},
  MONTHLY: {label:"Monthly VIP", amount:3000, currency:"KES"}
};
// These are example launch prices. Update here before production.
