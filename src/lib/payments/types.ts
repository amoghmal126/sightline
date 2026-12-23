export type PaymentProviderName = "MOCK" | "STRIPE" | "RAZORPAY";

export type MockDemoOutcome = "SUCCESS" | "CARD_DECLINED" | "HOLD_EXPIRED";

export interface ChargeMetadata {
  eventTitle?: string;
  customerEmail?: string;
  cardLast4?: string;
  demoOutcome?: MockDemoOutcome;
}

export interface ChargeResult {
  success: boolean;
  provider: PaymentProviderName;
  transactionId: string | null;
  errorCode?: "CARD_DECLINED" | "HOLD_EXPIRED" | "PROCESSOR_ERROR";
  errorMessage?: string;
}

/**
 * Payment Adapter Interface:
 * Isolates booking/order logic from the underlying payment gateway so Stripe or Razorpay
 * can be dropped in without modifying seat holds, checkout, or ticket fulfillment.
 */
export interface PaymentProcessor {
  readonly providerName: PaymentProviderName;
  charge(
    amount: number,
    currency: string,
    orderId: string,
    metadata?: ChargeMetadata
  ): Promise<ChargeResult>;
}
