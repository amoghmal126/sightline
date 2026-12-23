import { MockPaymentAdapter } from "./mock-adapter";
import type { PaymentProcessor, PaymentProviderName } from "./types";

export function getPaymentProcessor(): PaymentProcessor {
  const configured = (
    process.env.PAYMENT_PROVIDER || "MOCK"
  ).toUpperCase() as PaymentProviderName;

  switch (configured) {
    case "MOCK":
    default:
      return new MockPaymentAdapter();
  }
}

export type {
  ChargeMetadata,
  ChargeResult,
  MockDemoOutcome,
  PaymentProcessor,
  PaymentProviderName,
} from "./types";
