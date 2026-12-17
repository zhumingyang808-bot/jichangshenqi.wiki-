import { BRANDS } from './brands';

export interface CouponRecord {
  brandId: string;
  brandName: string;
  brandSlug: string;
  code: string;
  discountRate: number | null;
  discountLabel: string;
  applicableScope: string;
  registerUrl: string;
  lastChecked: string;
}

const KNOWN_DISCOUNTS: Record<string, { rate: number | null; label: string; scope: string }> = {
  kuaili: {
    rate: 0.8,
    label: '8折（立减20%）',
    scope: '符合活动条件的周期套餐适用（如小狸22元→17.60元、森狸120元→96元）；狸王及定制套餐以结算页为准',
  },
  xingdaomeng: {
    rate: 0.9,
    label: '新人注册9折',
    scope: '新人注册首购适用，具体以结算页面为准',
  },
};

export const COUPONS: CouponRecord[] = BRANDS.filter((b) => b.couponCode !== null).map((b) => {
  const known = KNOWN_DISCOUNTS[b.id];
  return {
    brandId: b.id,
    brandName: b.name,
    brandSlug: b.slug,
    code: b.couponCode as string,
    discountRate: known ? known.rate : null,
    discountLabel: known ? known.label : '具体折扣以结算页为准',
    applicableScope: known ? known.scope : (b.couponScope ?? '以购买页面实际优惠配置为准'),
    registerUrl: b.registerUrl,
    lastChecked: b.lastChecked,
  };
});
