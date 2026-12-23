"use client";

import { useRef, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import {
  Calendar,
  Compass,
  Download,
  MapPin,
  RotateCw,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  formatCents,
  formatEventDate,
  formatEventTime,
  getCategoryLabel,
} from "@/lib/utils";
import type { OrderDetailDTO, TicketStubDTO } from "@/types/booking";

interface TicketStub3DProps {
  order: OrderDetailDTO;
  ticket: TicketStubDTO;
  index?: number;
  totalInOrder?: number;
}

export function TicketStub3D({
  order,
  ticket,
  index = 0,
  totalInOrder = 1,
}: TicketStub3DProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [flipped, setFlipped] = useState(false);
  const [glarePos, setGlarePos] = useState({ x: 50, y: 50 });
  const [hovered, setHovered] = useState(false);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const smoothX = useSpring(mouseX, { stiffness: 260, damping: 24 });
  const smoothY = useSpring(mouseY, { stiffness: 260, damping: 24 });

  const rotateX = useTransform(smoothY, [-0.5, 0.5], [13, -13]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-15, 15]);

  const isDining = order.event.venue.type === "FINE_DINING";

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const relX = (e.clientX - rect.left) / rect.width;
    const relY = (e.clientY - rect.top) / rect.height;
    mouseX.set(relX - 0.5);
    mouseY.set(relY - 0.5);
    setGlarePos({ x: Math.round(relX * 100), y: Math.round(relY * 100) });
  };

  const handleMouseLeave = () => {
    setHovered(false);
    mouseX.set(0);
    mouseY.set(0);
    setGlarePos({ x: 50, y: 50 });
  };

  // Generate a crisp downloadable high-res collectible PNG ticket stub
  const handleDownloadPng = async () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 600;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Background
    ctx.fillStyle = "#09090B";
    ctx.fillRect(0, 0, 1200, 600);

    // Card surface
    ctx.fillStyle = "#12121A";
    ctx.fillRect(30, 30, 1140, 540);

    // Accent strip
    ctx.fillStyle = order.event.accentColor;
    ctx.fillRect(30, 30, 12, 540);

    // Subtle radial glow
    const grad = ctx.createRadialGradient(260, 140, 20, 260, 140, 380);
    grad.addColorStop(0, `${order.event.accentColor}44`);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(30, 30, 800, 540);

    // Perforation dashed line
    ctx.strokeStyle = "#3F3F46";
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 10]);
    ctx.beginPath();
    ctx.moveTo(810, 46);
    ctx.lineTo(810, 554);
    ctx.stroke();
    ctx.setLineDash([]);

    // Typography
    ctx.fillStyle = "#38BDF8";
    ctx.font = "bold 18px monospace";
    ctx.fillText(`SIGHTLINE · ${getCategoryLabel(order.event.category).toUpperCase()} PASS`, 80, 96);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 40px sans-serif";
    ctx.fillText(order.event.title.slice(0, 34), 80, 158);

    ctx.fillStyle = "#A1A1AA";
    ctx.font = "22px sans-serif";
    ctx.fillText(order.event.venue.name + " · " + order.event.venue.city, 80, 202);

    ctx.fillStyle = "#E4E4E7";
    ctx.font = "bold 20px monospace";
    ctx.fillText(
      `${formatEventDate(order.event.startsAt)}  ·  ${formatEventTime(order.event.startsAt)}`,
      80,
      258
    );

    // Seat details box
    ctx.fillStyle = "#1B1B26";
    ctx.fillRect(80, 300, 680, 148);

    ctx.fillStyle = "#71717A";
    ctx.font = "bold 15px monospace";
    ctx.fillText("SECTION", 108, 342);
    ctx.fillText(isDining ? "TABLE / PARTY" : "ROW / SEAT", 390, 342);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 30px sans-serif";
    ctx.fillText(ticket.seat.section, 108, 386);
    ctx.fillText(
      isDining
        ? `${ticket.seat.label} (${ticket.seat.capacity} Guests)`
        : `Row ${ticket.seat.row} · Seat ${ticket.seat.number}`,
      390,
      386
    );

    ctx.fillStyle = "#C084FC";
    ctx.font = "bold 16px monospace";
    ctx.fillText(
      `${ticket.tierLabel.toUpperCase()}  ·  ${formatCents(ticket.priceCents, order.currency)}`,
      108,
      426
    );

    ctx.fillStyle = "#71717A";
    ctx.font = "16px monospace";
    ctx.fillText(`BOOKING REF: ${order.bookingRef}   ·   GUEST: ${order.customerName}`, 80, 512);

    // Draw QR image on right stub
    const qrImg = new Image();
    qrImg.onload = () => {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(872, 118, 256, 256);
      ctx.drawImage(qrImg, 886, 132, 228, 228);

      ctx.fillStyle = "#38BDF8";
      ctx.font = "bold 18px monospace";
      ctx.textAlign = "center";
      ctx.fillText(ticket.ticketCode, 1000, 424);

      ctx.fillStyle = "#A1A1AA";
      ctx.font = "15px monospace";
      ctx.fillText("SCAN AT VENUE ENTRY", 1000, 456);

      const link = document.createElement("a");
      link.download = `sightline-${order.bookingRef}-${ticket.seat.label}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    };
    qrImg.src = ticket.qrDataUrl;
  };

  return (
    <div className="flex flex-col items-center">
      {/* Interactive 3D Tilting Container */}
      <div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={handleMouseLeave}
        className="ticket-perspective relative w-full max-w-[400px] select-none"
      >
        <motion.div
          style={{
            rotateX: flipped ? 0 : rotateX,
            rotateY: flipped ? 180 : rotateY,
            transformStyle: "preserve-3d",
          }}
          transition={{ type: "spring", stiffness: 200, damping: 22 }}
          className="relative min-h-[548px] w-full"
        >
          {/* ─── FRONT OF COLLECTIBLE 3D TICKET STUB ──────────────────────── */}
          <div
            style={{
              backfaceVisibility: "hidden",
              ["--glare-x" as string]: `${glarePos.x}%`,
              ["--glare-y" as string]: `${glarePos.y}%`,
            }}
            className="relative flex min-h-[548px] w-full flex-col overflow-hidden rounded-[28px] border border-white/15 bg-gradient-to-b from-[#171722] via-[#111118] to-[#0B0B10] shadow-[0_32px_80px_-16px_rgba(0,0,0,0.92)]"
          >
            {/* Dynamic Holographic / Iridescent Metallic Sheen */}
            <div
              className="ticket-holo-foil pointer-events-none absolute inset-0 z-20 transition-opacity duration-300"
              style={{ opacity: hovered ? 0.55 : 0.22 }}
            />
            {/* Cursor Specular Glare */}
            <div
              className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-300"
              style={{
                opacity: hovered ? 0.35 : 0,
                background: `radial-gradient(circle 220px at ${glarePos.x}% ${glarePos.y}%, rgba(255,255,255,0.45), transparent 70%)`,
              }}
            />

            {/* Top Artwork Section */}
            <div className="relative overflow-hidden px-6 pb-5 pt-6">
              <div
                className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full opacity-40 blur-3xl"
                style={{ backgroundColor: order.event.accentColor }}
              />
              <div
                className="absolute inset-x-0 top-0 h-1.5"
                style={{
                  background: `linear-gradient(90deg, ${order.event.accentColor}, #38BDF8, #C084FC)`,
                }}
              />

              <div className="relative z-10 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-sky-300">
                  <Compass className="h-3.5 w-3.5" />
                  SIGHTLINE PASS
                </span>
                <span className="rounded-full border border-white/15 bg-black/45 px-2.5 py-0.5 font-mono text-[10px] text-zinc-300">
                  {index + 1} / {totalInOrder}
                </span>
              </div>

              <div className="relative z-10 mt-5">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-400">
                  {order.event.artistOrHost}
                </p>
                <h3 className="mt-1 font-display text-2xl font-bold leading-tight text-white">
                  {order.event.title}
                </h3>
                <p className="mt-1 text-xs text-zinc-400">{order.event.subtitle}</p>
              </div>

              <div className="relative z-10 mt-5 grid grid-cols-2 gap-3 rounded-2xl border border-white/10 bg-black/35 p-3 text-xs backdrop-blur-sm">
                <div>
                  <span className="flex items-center gap-1 font-mono text-[9px] uppercase tracking-wider text-zinc-500">
                    <Calendar className="h-3 w-3 text-sky-400" />
                    Date &amp; Time
                  </span>
                  <p className="mt-0.5 font-semibold text-zinc-100">
                    {formatEventDate(order.event.startsAt)}
                  </p>
                  <p className="font-mono text-[11px] text-zinc-400">
                    {formatEventTime(order.event.startsAt)}
                  </p>
                </div>
                <div>
                  <span className="flex items-center gap-1 font-mono text-[9px] uppercase tracking-wider text-zinc-500">
                    <MapPin className="h-3 w-3 text-violet-400" />
                    Venue
                  </span>
                  <p className="mt-0.5 truncate font-semibold text-zinc-100">
                    {order.event.venue.name}
                  </p>
                  <p className="truncate text-[11px] text-zinc-400">
                    {order.event.venue.city}
                  </p>
                </div>
              </div>
            </div>

            {/* Perforated Tear Line with Semicircular Side Notches */}
            <div className="relative flex items-center justify-between px-4 py-1">
              <span className="-ml-7 h-6 w-6 rounded-full border border-white/15 bg-[#09090B]" />
              <div className="mx-2 flex-1 border-t-2 border-dashed border-white/15" />
              <span className="-mr-7 h-6 w-6 rounded-full border border-white/15 bg-[#09090B]" />
            </div>

            {/* Bottom Seat & Scannable QR Stub */}
            <div className="relative z-10 flex flex-1 items-center justify-between gap-4 px-6 pb-6 pt-3">
              <div className="min-w-0 flex-1 space-y-2.5">
                <div>
                  <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-zinc-500">
                    {ticket.tierLabel}
                  </p>
                  <p className="font-display text-lg font-bold text-white">
                    {ticket.seat.section}
                  </p>
                  <p className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-sky-300">
                    {isDining ? (
                      <>
                        <span>{ticket.seat.label}</span>
                        <span className="inline-flex items-center gap-0.5 text-xs text-amber-300">
                          <Users className="h-3 w-3" />
                          {ticket.seat.capacity}
                        </span>
                      </>
                    ) : (
                      `Row ${ticket.seat.row} · Seat ${ticket.seat.number}`
                    )}
                  </p>
                </div>

                <div className="space-y-0.5 pt-1">
                  <p className="font-mono text-[9px] uppercase tracking-wider text-zinc-500">
                    Ticket Code
                  </p>
                  <p className="font-mono text-xs font-semibold text-zinc-200">
                    {ticket.ticketCode}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                    <Sparkles className="h-2.5 w-2.5" />
                    {ticket.status}
                  </span>
                  <span className="font-mono text-xs text-zinc-400">
                    {formatCents(ticket.priceCents, order.currency)}
                  </span>
                </div>
              </div>

              {/* Crisp Scannable QR Code */}
              <div className="shrink-0 rounded-2xl bg-white p-2.5 shadow-[0_0_28px_-6px_rgba(56,189,248,0.55)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={ticket.qrDataUrl}
                  alt={`QR code for ${ticket.seat.label}`}
                  className="h-28 w-28 rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* ─── BACK OF COLLECTIBLE 3D TICKET STUB ───────────────────────── */}
          <div
            style={{
              backfaceVisibility: "hidden",
              transform: "rotateY(180deg)",
            }}
            className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-[28px] border border-white/15 bg-gradient-to-br from-[#14141f] via-[#0d0d14] to-[#09090b] p-6 shadow-[0_32px_80px_-16px_rgba(0,0,0,0.92)]"
          >
            <div>
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-violet-300">
                    Verified Digital Pass
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-bold text-white">
                    {order.bookingRef}
                  </p>
                </div>
                <ShieldCheck className="h-6 w-6 text-emerald-400" />
              </div>

              <div className="mt-5 space-y-4 text-xs">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                    Guest Holder
                  </p>
                  <p className="mt-0.5 font-semibold text-zinc-100">{order.customerName}</p>
                  <p className="text-zinc-400">{order.customerEmail}</p>
                </div>

                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                    Venue Address
                  </p>
                  <p className="mt-0.5 font-semibold text-zinc-100">
                    {order.event.venue.name}
                  </p>
                  <p className="text-zinc-400">{order.event.venue.address}</p>
                </div>

                {order.event.doorsOpenAt && (
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                      Doors Open
                    </p>
                    <p className="mt-0.5 font-mono text-zinc-200">
                      {formatEventTime(order.event.doorsOpenAt)}
                    </p>
                  </div>
                )}

                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                    Payment Verification
                  </p>
                  <div className="mt-1.5 flex justify-between text-zinc-300">
                    <span>Provider</span>
                    <span className="font-mono text-sky-300">{order.paymentProvider}</span>
                  </div>
                  <div className="mt-1 flex justify-between text-zinc-300">
                    <span>Transaction</span>
                    <span className="font-mono text-[11px] text-zinc-400">
                      {order.transactionId ?? "N/A"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-white/10 pt-4 text-[11px] leading-relaxed text-zinc-500">
              Present the front QR code at the {order.event.venue.name} gate scanner.
              Protected by Sightline database-enforced unique seat ownership.
            </div>
          </div>
        </motion.div>
      </div>

      {/* Stub Interaction Controls */}
      <div className="no-print mt-4 flex items-center gap-2">
        <Button
          variant="glass"
          size="sm"
          onClick={() => setFlipped((v) => !v)}
          className="rounded-xl"
        >
          <RotateCw className="h-3.5 w-3.5 text-violet-300" />
          {flipped ? "Show QR Front" : "Flip Ticket Details"}
        </Button>
        <Button
          variant="glass"
          size="sm"
          onClick={handleDownloadPng}
          className="rounded-xl"
        >
          <Download className="h-3.5 w-3.5 text-sky-300" />
          Download PNG
        </Button>
      </div>
    </div>
  );
}
