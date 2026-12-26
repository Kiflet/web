import type { Schema } from "@kiflet/api";

import type { SignUpChoices } from "@/components/account/sign-up";

export interface SignupOptions {
  towns: string[];
  trial_days: number;
  plans: Schema<"PlanOption">[];
}

const TRIAL = "trial";

export function choices({ towns, trial_days, plans }: SignupOptions): SignUpChoices {
  return {
    towns,
    trialDays: trial_days,
    trialDrivers: plans.find(({ code }) => code === TRIAL)?.max_drivers ?? 0,
    plans: plans
      .filter(({ code }) => code !== TRIAL)
      .map(({ code, name, monthly_santim, annual_santim }) => ({
        code,
        name,
        monthlySantim: monthly_santim,
        annualSantim: annual_santim,
      })),
  };
}

// What the form starts with.
export function filledIn(
  { plans }: SignupOptions,
  pending: Schema<"PendingSignup"> | undefined,
  plan: unknown,
): Record<string, string> {
  if (pending) {
    const { cycle, ...rest } = pending;
    return { ...rest, plan: `${rest.plan}:${cycle}` };
  }
  return plans.some(({ code }) => code === plan)
    ? { plan: `${String(plan)}:monthly` }
    : {};
}
