import crypto from "crypto";
import type {
  ChargeMetadata,
  ChargeResult,
  PaymentProcessor,
  PaymentProviderName,
} from "./types";

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class MockPaymentAdapter implements PaymentProcessor {
  readonly providerName: PaymentProviderName = "MOCK";

  async charge(
    amount: number,
    currency: string,
    orderId: string,
    metadata?: ChargeMetadata
  ): Promise<ChargeResult> {
    // Realistic 1.5s payment gateway authorization latency
    await delay(1500);

    const outcome = metadata?.demoOutcome ?? "SUCCESS";

    if (outcome === "HOLD_EXPIRED") {
      return {
        success: false,
        provider: this.providerName,
        transactionId: null,
        errorCode: "HOLD_EXPIRED",
        errorMessage:
          "Your 10-minute seat hold expired before payment could be authorized. Your seats have been released.",
      };
    }

    if (outcome === "CARD_DECLINED") {
      return {
        success: false,
        provider: this.providerName,
        transactionId: null,
        errorCode: "CARD_DECLINED",
        errorMessage:
          "Card declined by issuing bank (insufficient funds or security check). Please try another card.",
      };
    }

    if (amount <= 0 || !currency || !orderId) {
      return {
        success: false,
        provider: this.providerName,
        transactionId: null,
        errorCode: "PROCESSOR_ERROR",
        errorMessage: "Invalid charge parameters provided to payment processor.",
      };
    }

    const suffix = crypto.randomBytes(6).toString("hex");
    return {
      success: true,
      provider: this.providerName,
      transactionId: `mock_ch_${suffix}`,
    };
  }
}
