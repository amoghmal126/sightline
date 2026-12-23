# SIGHTLINE — Interactive 3D Event & Ticket Booking Platform

A spatial-first, dark-mode **3D Event & Ticket Reservation System** supporting **Concerts**, **IMAX Cinema**, **Live Shows**, and **Fine Dining** reservations—built with Next.js App Router, React Three Fiber (`InstancedMesh`), GSAP first-person sightline camera transitions, cookie-backed prototype state (zero database required), a pluggable `PaymentProcessor` adapter, Resend + React Email QR confirmations, and interactive holographic 3D ticket stubs.

---

## Quick Start (Zero Database Required)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## One-Click Deploy on Vercel

1. Import this GitHub repository into [Vercel](https://vercel.com).
2. Click **Deploy** — no database or required environment variables needed!
3. *(Optional)* Add `RESEND_API_KEY` in Vercel Environment Variables if you want live confirmation emails sent to real inboxes (otherwise the app renders the full interactive React Email preview right in the browser).

---

## Features

- **3 Procedural 3D Venues (60fps `THREE.InstancedMesh`):**
  1. **The Obsidian Dome** (`CONCERT_ARENA` · 320 seats) — curved tiered lower bowl, floor pit, VIP mezzanine, upper balcony, glowing kinetic stage & lighting truss.
  2. **Lumière Grand IMAX** (`CINEMA_HALL` · 116 seats) — sloped stadium seating, curved 20m IMAX screen, glowing **Acoustic Sweet Spot** indicator.
  3. **Aurelia Sky Terrace** (`FINE_DINING` · 26 tables) — panoramic midnight skyline glass wall, open copper hearth, 2-tops, 4-tops, window alcoves & raised velvet booths.
- **First-Person "View From My Seat":** Smooth GSAP camera fly-in to eye-level with restricted look-around `OrbitControls`.
- **No Stranded Singles Rule + Synced 2D Mini-Map + Atmosphere & Price Heatmap Toggles.**
- **Lazy Login + 10-Minute Seat Holds + Pluggable `PaymentProcessor` (`MockPaymentAdapter`):** Supports `Success`, `Card Declined`, and `Hold Expired` demo outcomes with realistic `1.5s` processing.
- **Real QR Codes, Resend + React Email Template & Interactive 3D Collectible Ticket Stubs:** Holographic tiltable passes with flip details, PNG pass download, and print-ready ticket sheet.
