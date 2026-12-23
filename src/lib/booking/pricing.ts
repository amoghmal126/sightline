const SERVICE_FEE_RATE = 0.085; // 8.5% service & venue preservation fee
const MIN_SERVICE_FEE_CENTS = 350; // $3.50 minimum per order

export interface OrderPricingBreakdown {
  subtotalCents: number;
  serviceFeeCents: number;
  totalCents: number;
  seatCount: number;
}

export function calculateOrderPricing(seatPricesCents: number[]): OrderPricingBreakdown {
  const subtotalCents = seatPricesCents.reduce((sum, price) => sum + price, 0);
  if (subtotalCents === 0) {
    return {
      subtotalCents: 0,
      serviceFeeCents: 0,
      totalCents: 0,
      seatCount: 0,
    };
  }
  const computedFee = Math.round(subtotalCents * SERVICE_FEE_RATE);
  const serviceFeeCents = Math.max(MIN_SERVICE_FEE_CENTS, computedFee);
  return {
    subtotalCents,
    serviceFeeCents,
    totalCents: subtotalCents + serviceFeeCents,
    seatCount: seatPricesCents.length,
  };
}
