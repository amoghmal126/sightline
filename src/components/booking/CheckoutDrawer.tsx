"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  CreditCard,
  FlaskConical,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { calculateOrderPricing } from "@/lib/booking/pricing";
import {
  formatCents,
  formatCountdown,
  formatEventDate,
  formatEventTime,
} from "@/lib/utils";
import type { ActiveHoldDTO, EventDetailDTO, SeatDTO } from "@/types/booking";
import type { MockDemoOutcome } from "@/lib/payments/types";

interface CheckoutDrawerProps {
  open: boolean;
  event: EventDetailDTO;
  selectedSeats: SeatDTO[];
  hold: ActiveHoldDTO | null;
  userEmail: string;
  userName: string;
  onClose: (releaseHold: boolean) => void;
  onHoldExpired: () => void;
  onCheckoutSuccess: (bookingRef: string) => void;
}

const DEMO_OUTCOMES: Array<{ value: MockDemoOutcome; label: string }> = [
  { value: "SUCCESS", label: "Success" },
  { value: "CARD_DECLINED", label: "Card Declined" },
  { value: "HOLD_EXPIRED", label: "Hold Expired" },
];

export function CheckoutDrawer({
  open,
  event,
  selectedSeats,
  hold,
  userEmail,
  userName,
  onClose,
  onHoldExpired,
  onCheckoutSuccess,
}: CheckoutDrawerProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [cardHolder, setCardHolder] = useState(userName || "");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvc, setCardCvc] = useState("");
  const [receiptEmail, setReceiptEmail] = useState(userEmail || "");
  const [demoOutcome, setDemoOutcome] = useState<MockDemoOutcome>("SUCCESS");
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [expiredState, setExpiredState] = useState(false);

  const pricing = useMemo(
    () => calculateOrderPricing(selectedSeats.map((s) => s.priceCents)),
    [selectedSeats]
  );

  // Sync user defaults whenever drawer opens
  useEffect(() => {
    if (open) {
      setPaymentError(null);
      setExpiredState(false);
      setNowMs(Date.now());
      if (userEmail) setReceiptEmail(userEmail);
      if (userName && !cardHolder) setCardHolder(userName);
    }
  }, [open, userEmail, userName, cardHolder]);

  // Live 1-second countdown synced to server hold expiresAt
  useEffect(() => {
    if (!open || !hold) return;
    const expiresMs = new Date(hold.expiresAt).getTime();

    const timer = setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (current >= expiresMs) {
        clearInterval(timer);
        setExpiredState(true);
        onHoldExpired();
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [open, hold, onHoldExpired]);

  const msRemaining = hold
    ? Math.max(0, new Date(hold.expiresAt).getTime() - nowMs)
    : 0;
  const isUrgent = msRemaining > 0 && msRemaining < 120_000;

  const formatCardInput = (raw: string) => {
    const digits = raw.replace(/\D/g, "").slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
  };

  const formatExpiryInput = (raw: string) => {
    const digits = raw.replace(/\D/g, "").slice(0, 4);
    if (digits.length >= 3) {
      return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    }
    return digits;
  };

  const handleFillTestCard = () => {
    setCardHolder(userName || "Alex Mercer");
    setCardNumber("4242 4242 4242 4242");
    setCardExpiry("08/29");
    setCardCvc("842");
    setPaymentError(null);
  };

  const handlePaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hold || expiredState || isProcessing) return;

    const cleanDigits = cardNumber.replace(/\s+/g, "");
    if (cleanDigits.length < 12) {
      setPaymentError("Enter a valid card number or click 'Fill Test Card'.");
      return;
    }

    setPaymentError(null);
    setIsProcessing(true);

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: event.id,
          holdToken: hold.holdToken,
          customerEmail: receiptEmail.trim(),
          customerName: cardHolder.trim() || userName || "Guest",
          cardLast4: cleanDigits.slice(-4),
          demoOutcome,
        }),
      });

      const data = (await res.json()) as {
        order?: { bookingRef: string };
        error?: string;
        code?: string;
      };

      if (!res.ok) {
        if (data.code === "HOLD_EXPIRED") {
          setExpiredState(true);
          onHoldExpired();
        }
        setPaymentError(data.error || "Payment failed. Please try again.");
        setIsProcessing(false);
        return;
      }

      if (data.order?.bookingRef) {
        onCheckoutSuccess(data.order.bookingRef);
      }
    } catch {
      setPaymentError("Network error while authorizing payment.");
      setIsProcessing(false);
    }
  };

  const isDining = event.venue.type === "FINE_DINING";
  const maskedDisplay =
    cardNumber.trim().length > 0 ? cardNumber : "•••• •••• •••• 4242";

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Frosted backdrop leaving the 3D venue dimly glowing behind */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isProcessing && onClose(true)}
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
          />

          {/* Slide-over Obsidian Glass Checkout Panel */}
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className="hud-glass-strong relative z-10 flex h-full w-full max-w-lg flex-col border-l border-white/12 text-zinc-100"
          >
            {/* Header + Live 10m Seat Hold Countdown */}
            <div className="flex items-center justify-between border-b border-white/[0.09] px-6 py-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-sky-400">
                  Sightline Express Checkout
                </p>
                <h2 className="font-display text-lg font-bold text-white">
                  Complete Your Reservation
                </h2>
              </div>

              <div className="flex items-center gap-2.5">
                {hold && (
                  <div
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs font-semibold ${
                      expiredState
                        ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
                        : isUrgent
                        ? "animate-pulse border-amber-400/45 bg-amber-500/15 text-amber-200"
                        : "border-sky-400/35 bg-sky-500/15 text-sky-200"
                    }`}
                  >
                    <Clock className="h-3.5 w-3.5" />
                    {expiredState ? "EXPIRED" : formatCountdown(msRemaining)}
                  </div>
                )}

                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => onClose(true)}
                  className="rounded-xl p-2 text-zinc-400 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-40 cursor-pointer"
                  title="Release hold & return to 3D venue"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              {/* Hold Expired Recovery Card */}
              {expiredState ? (
                <div className="rounded-2xl border border-rose-500/35 bg-rose-500/10 p-5 text-center">
                  <AlertCircle className="mx-auto h-8 w-8 text-rose-400" />
                  <h3 className="mt-3 font-display text-base font-bold text-white">
                    Seat Hold Expired
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
                    Your 10-minute lock timed out and these seats have been returned to the
                    live 3D floor. Return to the venue to re-lock available seats.
                  </p>
                  <Button
                    variant="electric"
                    className="mt-4"
                    onClick={() => onClose(false)}
                  >
                    Return to 3D Venue
                  </Button>
                </div>
              ) : (
                <>
                  {/* Itemized Order Summary */}
                  <div className="rounded-2xl border border-white/[0.09] bg-white/[0.03] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-display text-sm font-bold text-white">
                          {event.title}
                        </p>
                        <p className="mt-0.5 text-xs text-zinc-400">
                          {event.venue.name} · {event.venue.city}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-sky-300">
                          {formatEventDate(event.startsAt)} ·{" "}
                          {formatEventTime(event.startsAt)}
                        </p>
                      </div>
                      <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                        LOCKED
                      </span>
                    </div>

                    <div className="mt-3.5 space-y-1.5 border-t border-white/[0.08] pt-3">
                      {selectedSeats.map((seat) => (
                        <div
                          key={seat.id}
                          className="flex items-center justify-between text-xs"
                        >
                          <span className="text-zinc-300">
                            <span className="font-semibold text-white">{seat.section}</span>{" "}
                            ·{" "}
                            {isDining
                              ? `${seat.label} (${seat.capacity} guests)`
                              : `Row ${seat.row}, Seat ${seat.number}`}
                          </span>
                          <span className="font-mono text-zinc-200">
                            {formatCents(seat.priceCents)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="mt-3 space-y-1 border-t border-white/[0.08] pt-3 text-xs">
                      <div className="flex justify-between text-zinc-400">
                        <span>Subtotal ({selectedSeats.length})</span>
                        <span className="font-mono">
                          {formatCents(pricing.subtotalCents)}
                        </span>
                      </div>
                      <div className="flex justify-between text-zinc-400">
                        <span>Venue &amp; Preservation Fee</span>
                        <span className="font-mono">
                          {formatCents(pricing.serviceFeeCents)}
                        </span>
                      </div>
                      <div className="flex justify-between pt-1.5 font-display text-base font-bold text-white">
                        <span>Total Due</span>
                        <span>{formatCents(pricing.totalCents)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Interactive Metallic Credit Card Preview */}
                  <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-[#1b1929] via-[#12131f] to-[#0a1322] p-5 shadow-xl">
                    <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-violet-500/25 blur-2xl" />
                    <div className="pointer-events-none absolute -bottom-12 -left-10 h-32 w-32 rounded-full bg-sky-400/20 blur-2xl" />

                    <div className="relative z-10 flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
                        <CreditCard className="h-3.5 w-3.5 text-sky-400" />
                        Mock Payment Adapter
                      </span>
                      <Button
                        type="button"
                        variant="glass"
                        size="sm"
                        onClick={handleFillTestCard}
                        className="h-7 rounded-lg px-2.5 text-[11px] text-sky-300"
                      >
                        <Sparkles className="h-3 w-3" />
                        Fill Test Card
                      </Button>
                    </div>

                    <p className="relative z-10 mt-5 font-mono text-lg tracking-[0.2em] text-white">
                      {maskedDisplay}
                    </p>

                    <div className="relative z-10 mt-4 flex items-end justify-between text-xs">
                      <div>
                        <p className="font-mono text-[9px] uppercase tracking-wider text-zinc-500">
                          Cardholder
                        </p>
                        <p className="font-medium uppercase tracking-wide text-zinc-200">
                          {cardHolder || "YOUR NAME"}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-[9px] uppercase tracking-wider text-zinc-500">
                          Expires
                        </p>
                        <p className="font-mono text-zinc-200">{cardExpiry || "MM/YY"}</p>
                      </div>
                    </div>
                  </div>

                  {/* Payment Form */}
                  <form id="mock-checkout-form" onSubmit={handlePaySubmit} className="space-y-3.5">
                    <div>
                      <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                        Ticket Delivery Email (QR Code Confirmation)
                      </label>
                      <input
                        type="email"
                        required
                        value={receiptEmail}
                        onChange={(e) => setReceiptEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="h-10 w-full rounded-xl border border-white/12 bg-white/[0.04] px-3 text-sm text-white placeholder:text-zinc-500 focus:border-sky-400/60 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                        Name on Card
                      </label>
                      <input
                        type="text"
                        required
                        value={cardHolder}
                        onChange={(e) => setCardHolder(e.target.value)}
                        placeholder="Alex Mercer"
                        className="h-10 w-full rounded-xl border border-white/12 bg-white/[0.04] px-3 text-sm text-white placeholder:text-zinc-500 focus:border-sky-400/60 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                        Card Number
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        required
                        value={cardNumber}
                        onChange={(e) => setCardNumber(formatCardInput(e.target.value))}
                        placeholder="4242 4242 4242 4242"
                        className="h-10 w-full rounded-xl border border-white/12 bg-white/[0.04] px-3 font-mono text-sm text-white placeholder:text-zinc-500 focus:border-sky-400/60 focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                          Expiry
                        </label>
                        <input
                          type="text"
                          required
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(formatExpiryInput(e.target.value))}
                          placeholder="08/29"
                          className="h-10 w-full rounded-xl border border-white/12 bg-white/[0.04] px-3 font-mono text-sm text-white placeholder:text-zinc-500 focus:border-sky-400/60 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                          CVC
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          required
                          maxLength={4}
                          value={cardCvc}
                          onChange={(e) =>
                            setCardCvc(e.target.value.replace(/\D/g, "").slice(0, 4))
                          }
                          placeholder="842"
                          className="h-10 w-full rounded-xl border border-white/12 bg-white/[0.04] px-3 font-mono text-sm text-white placeholder:text-zinc-500 focus:border-sky-400/60 focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Subtle Demo Outcome Switcher */}
                    <div className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-3">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                          <FlaskConical className="h-3 w-3 text-violet-400" />
                          Demo Outcome
                        </span>
                        <span className="font-mono text-[10px] text-zinc-500">
                          MockPaymentAdapter
                        </span>
                      </div>
                      <div className="mt-2 grid grid-cols-3 gap-1.5">
                        {DEMO_OUTCOMES.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              setDemoOutcome(opt.value);
                              setPaymentError(null);
                            }}
                            className={`rounded-lg px-2 py-1.5 font-mono text-[11px] font-medium transition-all cursor-pointer ${
                              demoOutcome === opt.value
                                ? opt.value === "SUCCESS"
                                  ? "border border-emerald-400/40 bg-emerald-500/20 text-emerald-200"
                                  : opt.value === "CARD_DECLINED"
                                  ? "border border-rose-400/40 bg-rose-500/20 text-rose-200"
                                  : "border border-amber-400/40 bg-amber-500/20 text-amber-200"
                                : "border border-white/[0.06] bg-white/[0.03] text-zinc-400 hover:text-zinc-200"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {paymentError && (
                      <div className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/15 p-3 text-xs text-rose-200">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                        <span>{paymentError}</span>
                      </div>
                    )}
                  </form>
                </>
              )}
            </div>

            {/* Sticky Submit Footer */}
            {!expiredState && (
              <div className="border-t border-white/[0.09] bg-black/30 px-6 py-4">
                <Button
                  type="submit"
                  form="mock-checkout-form"
                  variant="primary"
                  size="lg"
                  className="h-12 w-full text-sm"
                  disabled={isProcessing}
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Authorizing via MockPaymentAdapter (1.5s)...
                    </>
                  ) : (
                    <>
                      <Lock className="h-4 w-4" />
                      Pay {formatCents(pricing.totalCents)} &amp; Issue QR Tickets
                    </>
                  )}
                </Button>
                <p className="mt-2.5 flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400/80" />
                  Atomic PostgreSQL lock · Real QR confirmation email on completion
                  <CheckCircle2 className="h-3 w-3 text-sky-400/80" />
                </p>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
