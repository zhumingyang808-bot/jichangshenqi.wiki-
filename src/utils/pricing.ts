export type BillingCycle = 'monthly' | 'quarterly' | 'semiannual' | 'annual' | 'onetime' | 'custom';

export interface CostInput {
  price: number | null;
  billingCycle: BillingCycle;
  monthlyQuotaGb: number | null;
  totalQuotaGb: number | null;
  /** Whether a multi-month plan resets quota every month/30 days (true) or shares a total pool (false) */
  resetsMonthly?: boolean;
  /** Multiplier applied to traffic (e.g. 1, 1.5, 2) */
  multiplier?: number | null;
}

export interface CostResult {
  /** Cost per GB in CNY, null if quota or price is missing */
  costPerGb: number | null;
  /** Equivalent monthly cost in CNY for cyclic plans, null for onetime/custom or missing price */
  monthlyEquivalent: number | null;
  /** Effective usable GB after applying multiplier, null if quota missing */
  effectiveQuotaGb: number | null;
  /** Formula / assumption description */
  formulaNote: string;
}

/**
 * Round to fixed decimal places safely without NaN or Infinity.
 */
export function roundTo(value: number, decimals: number): number | null {
  if (!Number.isFinite(value)) return null;
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/**
 * Calculate unified plan cost per GB, monthly equivalent, and effective quota.
 */
export function calculatePlanCost(input: CostInput): CostResult {
  const { price, billingCycle, monthlyQuotaGb, totalQuotaGb, resetsMonthly = true, multiplier = 1 } = input;

  if (price === null || !Number.isFinite(price) || price < 0) {
    return {
      costPerGb: null,
      monthlyEquivalent: null,
      effectiveQuotaGb: null,
      formulaNote: '缺少有效价格数据，无法计算',
    };
  }

  const mult = multiplier !== null && Number.isFinite(multiplier) && multiplier > 0 ? multiplier : 1;

  if (billingCycle === 'monthly') {
    const monthlyEquiv = roundTo(price, 2);
    if (monthlyQuotaGb === null || !Number.isFinite(monthlyQuotaGb) || monthlyQuotaGb <= 0) {
      return {
        costPerGb: null,
        monthlyEquivalent: monthlyEquiv,
        effectiveQuotaGb: null,
        formulaNote: '未公布月流量，不计算每GB成本',
      };
    }
    const costPerGb = roundTo(price / monthlyQuotaGb, 3);
    const effectiveQuotaGb = roundTo(monthlyQuotaGb / mult, 2);
    return {
      costPerGb,
      monthlyEquivalent: monthlyEquiv,
      effectiveQuotaGb,
      formulaNote: `${price} ÷ ${monthlyQuotaGb} GB`,
    };
  }

  if (billingCycle === 'quarterly' || billingCycle === 'semiannual' || billingCycle === 'annual') {
    const months = billingCycle === 'quarterly' ? 3 : billingCycle === 'semiannual' ? 6 : 12;
    const monthlyEquiv = roundTo(price / months, 2);

    if (resetsMonthly) {
      if (monthlyQuotaGb === null || !Number.isFinite(monthlyQuotaGb) || monthlyQuotaGb <= 0) {
        return {
          costPerGb: null,
          monthlyEquivalent: monthlyEquiv,
          effectiveQuotaGb: null,
          formulaNote: '未公布月流量，不计算每GB成本',
        };
      }
      const totalCycleQuota = monthlyQuotaGb * months;
      const costPerGb = roundTo(price / totalCycleQuota, 3);
      const effectiveQuotaGb = roundTo(monthlyQuotaGb / mult, 2);
      return {
        costPerGb,
        monthlyEquivalent: monthlyEquiv,
        effectiveQuotaGb,
        formulaNote: `按${months}个完整额度周期估算：${price} ÷ (${monthlyQuotaGb} × ${months})`,
      };
    } else {
      if (totalQuotaGb === null || !Number.isFinite(totalQuotaGb) || totalQuotaGb <= 0) {
        return {
          costPerGb: null,
          monthlyEquivalent: monthlyEquiv,
          effectiveQuotaGb: null,
          formulaNote: '未公布周期总流量，不计算每GB成本',
        };
      }
      const costPerGb = roundTo(price / totalQuotaGb, 3);
      const effectiveQuotaGb = roundTo(totalQuotaGb / mult, 2);
      return {
        costPerGb,
        monthlyEquivalent: monthlyEquiv,
        effectiveQuotaGb,
        formulaNote: `周期共享总流量：${price} ÷ ${totalQuotaGb} GB`,
      };
    }
  }

  if (billingCycle === 'onetime') {
    if (totalQuotaGb === null || !Number.isFinite(totalQuotaGb) || totalQuotaGb <= 0) {
      return {
        costPerGb: null,
        monthlyEquivalent: null,
        effectiveQuotaGb: null,
        formulaNote: '未公布一次性总流量，不计算每GB成本',
      };
    }
    const costPerGb = roundTo(price / totalQuotaGb, 3);
    const effectiveQuotaGb = roundTo(totalQuotaGb / mult, 2);
    return {
      costPerGb,
      monthlyEquivalent: null,
      effectiveQuotaGb,
      formulaNote: `一次性流量包：${price} ÷ ${totalQuotaGb} GB`,
    };
  }

  return {
    costPerGb: null,
    monthlyEquivalent: null,
    effectiveQuotaGb: totalQuotaGb !== null && totalQuotaGb > 0 ? roundTo(totalQuotaGb / mult, 2) : null,
    formulaNote: '计费周期以实际结算页面为准',
  };
}

/**
 * Calculate effective usable traffic after multiplier.
 */
export function calculateEffectiveQuota(nominalGb: number, multiplier: number): number | null {
  if (!Number.isFinite(nominalGb) || nominalGb < 0 || !Number.isFinite(multiplier) || multiplier <= 0) {
    return null;
  }
  return roundTo(nominalGb / multiplier, 2);
}

/**
 * Convert decimal bandwidth Mbps to MB/s (1 Byte = 8 bits).
 */
export function mbpsToMBps(mbps: number): number | null {
  if (!Number.isFinite(mbps) || mbps < 0) return null;
  return roundTo(mbps / 8, 2);
}

/**
 * Calculate theoretical download time in seconds using decimal units:
 * 1 GB = 1000 MB = 8000 Mb.
 */
export function calculateDownloadSeconds(fileSizeGb: number, bandwidthMbps: number): number | null {
  if (!Number.isFinite(fileSizeGb) || fileSizeGb < 0 || !Number.isFinite(bandwidthMbps) || bandwidthMbps <= 0) {
    return null;
  }
  const totalMegabits = fileSizeGb * 8000;
  return roundTo(totalMegabits / bandwidthMbps, 1);
}

/**
 * Format currency in CNY without NaN/undefined.
 */
export function formatPrice(price: number | null): string {
  if (price === null || !Number.isFinite(price)) return '—';
  return Number.isInteger(price) ? `¥${price}` : `¥${price.toFixed(2).replace(/\.?0+$/, '')}`;
}

/**
 * Format cost per GB to 3 decimal places.
 */
export function formatCostPerGb(cost: number | null): string {
  if (cost === null || !Number.isFinite(cost)) return '—';
  return `¥${cost.toFixed(3)}/GB`;
}
