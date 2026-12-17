import type { BillingCycle } from './pricing';
import { calculatePlanCost } from './pricing';
import type { BrandRecord } from '../data/brands';
import type { PlanRecord } from '../data/plans';

export type BudgetRange = 'all' | 'under10' | '10-20' | '20-30' | '30-50' | 'over50';
export type QuotaRange = 'all' | 'under50' | '50-100' | '100-200' | '200-500' | 'over500';

export interface FilterCriteria {
  cycle: 'monthly' | 'annual' | 'onetime';
  budgetMax: number | null;
  budgetRange: BudgetRange;
  quotaRange: QuotaRange;
  lineType: string;
  multiplierOnly1x: boolean;
  unlimitedDevicesOnly: boolean;
  hasCouponOnly: boolean;
  query: string;
}

export interface BrandWorkbenchRow {
  brand: BrandRecord;
  plan: PlanRecord;
  quotaGb: number | null;
  costPerGb: number | null;
  monthlyEquivalent: number | null;
}

export function buildWorkbenchRows(
  brands: BrandRecord[],
  plans: PlanRecord[],
  cycle: BillingCycle
): BrandWorkbenchRow[] {
  const rows: BrandWorkbenchRow[] = [];
  for (const brand of brands) {
    const cyclePlan =
      plans.find((p) => p.brandId === brand.id && p.billingCycle === cycle && p.isEntry) ??
      plans.find((p) => p.brandId === brand.id && p.billingCycle === cycle);
    if (!cyclePlan) continue;

    const quotaGb =
      cycle === 'onetime' ? cyclePlan.totalQuotaGb : cyclePlan.monthlyQuotaGb;
    const cost = calculatePlanCost({
      price: cyclePlan.price,
      billingCycle: cyclePlan.billingCycle,
      monthlyQuotaGb: cyclePlan.monthlyQuotaGb,
      totalQuotaGb: cyclePlan.totalQuotaGb,
      resetsMonthly: cyclePlan.resetsMonthly,
      multiplier: cyclePlan.multiplier,
    });

    rows.push({
      brand,
      plan: cyclePlan,
      quotaGb,
      costPerGb: cost.costPerGb,
      monthlyEquivalent: cost.monthlyEquivalent,
    });
  }
  return rows;
}

export function filterWorkbenchRows(
  rows: BrandWorkbenchRow[],
  criteria: FilterCriteria
): BrandWorkbenchRow[] {
  const q = criteria.query.trim().toLowerCase();

  return rows.filter((row) => {
    const { brand, plan, quotaGb } = row;

    if (q) {
      const hay = `${brand.name} ${brand.slug} ${plan.name} ${brand.couponCode ?? ''} ${brand.lineType}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }

    if (criteria.budgetMax !== null && Number.isFinite(criteria.budgetMax)) {
      if (plan.price > criteria.budgetMax) return false;
    }

    if (criteria.budgetRange !== 'all') {
      const p = plan.price;
      if (criteria.budgetRange === 'under10' && !(p <= 10)) return false;
      if (criteria.budgetRange === '10-20' && !(p > 10 && p <= 20)) return false;
      if (criteria.budgetRange === '20-30' && !(p > 20 && p <= 30)) return false;
      if (criteria.budgetRange === '30-50' && !(p > 30 && p <= 50)) return false;
      if (criteria.budgetRange === 'over50' && !(p > 50)) return false;
    }

    if (criteria.quotaRange !== 'all') {
      if (quotaGb === null) return false;
      if (criteria.quotaRange === 'under50' && !(quotaGb <= 50)) return false;
      if (criteria.quotaRange === '50-100' && !(quotaGb >= 50 && quotaGb <= 100)) return false;
      if (criteria.quotaRange === '100-200' && !(quotaGb > 100 && quotaGb <= 200)) return false;
      if (criteria.quotaRange === '200-500' && !(quotaGb > 200 && quotaGb <= 500)) return false;
      if (criteria.quotaRange === 'over500' && !(quotaGb > 500)) return false;
    }

    if (criteria.lineType !== 'all' && brand.lineType !== criteria.lineType) {
      return false;
    }

    if (criteria.multiplierOnly1x && plan.multiplier !== 1) {
      return false;
    }

    if (criteria.unlimitedDevicesOnly && brand.deviceLimit !== '不限设备') {
      return false;
    }

    if (criteria.hasCouponOnly && !brand.couponCode) {
      return false;
    }

    return true;
  });
}
