import assert from 'node:assert/strict';
import {
  calculatePlanCost,
  calculateEffectiveQuota,
  mbpsToMBps,
  calculateDownloadSeconds,
} from '../src/utils/pricing.ts';

// 1. 快狸 小狸 22 ÷ 150 ≈ 0.147
const kuailiMonthly = calculatePlanCost({
  price: 22,
  billingCycle: 'monthly',
  monthlyQuotaGb: 150,
  totalQuotaGb: null,
});
assert.equal(kuailiMonthly.costPerGb, 0.147);

// 2. 快狸 小狸8折 17.6 ÷ 150 ≈ 0.117
const kuailiDiscount = calculatePlanCost({
  price: 17.6,
  billingCycle: 'monthly',
  monthlyQuotaGb: 150,
  totalQuotaGb: null,
});
assert.equal(kuailiDiscount.costPerGb, 0.117);

// 3. 快狸 森狸年付 120 ÷ (66 × 12) ≈ 0.152
const senliAnnual = calculatePlanCost({
  price: 120,
  billingCycle: 'annual',
  monthlyQuotaGb: 66,
  totalQuotaGb: null,
  resetsMonthly: true,
});
assert.equal(senliAnnual.costPerGb, 0.152);
assert.equal(senliAnnual.monthlyEquivalent, 10);

// 4. 快狸 森狸8折 96 ÷ (66 × 12) ≈ 0.121
const senliDiscount = calculatePlanCost({
  price: 96,
  billingCycle: 'annual',
  monthlyQuotaGb: 66,
  totalQuotaGb: null,
  resetsMonthly: true,
});
assert.equal(senliDiscount.costPerGb, 0.121);
assert.equal(senliDiscount.monthlyEquivalent, 8);

// 5. 快狸 狸王 99 ÷ 100 = 0.990
const liwang100 = calculatePlanCost({
  price: 99,
  billingCycle: 'onetime',
  monthlyQuotaGb: null,
  totalQuotaGb: 100,
});
assert.equal(liwang100.costPerGb, 0.99);

// 6. 暮光加速年付 109 ÷ (70 × 12) ≈ 0.130
const muguangAnnual = calculatePlanCost({
  price: 109,
  billingCycle: 'annual',
  monthlyQuotaGb: 70,
  totalQuotaGb: null,
  resetsMonthly: true,
});
assert.equal(muguangAnnual.costPerGb, 0.13);

// 7. 光年梯年付 89 ÷ (50 × 12) ≈ 0.148
const guangniantiAnnual = calculatePlanCost({
  price: 89,
  billingCycle: 'annual',
  monthlyQuotaGb: 50,
  totalQuotaGb: null,
  resetsMonthly: true,
});
assert.equal(guangniantiAnnual.costPerGb, 0.148);

// 8. 暮光加速月付 20 ÷ 120 ≈ 0.167
const muguangMonthly = calculatePlanCost({
  price: 20,
  billingCycle: 'monthly',
  monthlyQuotaGb: 120,
  totalQuotaGb: null,
});
assert.equal(muguangMonthly.costPerGb, 0.167);

// 9. 倍率计算 120GB ÷ 2 = 60GB
assert.equal(calculateEffectiveQuota(120, 2), 60);

// 10. 带宽换算 100Mbps ÷ 8 = 12.50MB/s
assert.equal(mbpsToMBps(100), 12.5);

// 11. 下载耗时 100Mbps 下载 5GB 理论耗时 400 秒
assert.equal(calculateDownloadSeconds(5, 100), 400);

// 12. 未知流量不得计算每GB成本
const unknownQuota = calculatePlanCost({
  price: 19.9,
  billingCycle: 'monthly',
  monthlyQuotaGb: null,
  totalQuotaGb: null,
});
assert.equal(unknownQuota.costPerGb, null);

console.log('All 12 pricing unit tests passed.');
