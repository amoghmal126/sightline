# SIGHTLINE — Interactive 3D Event & Ticket Booking Platform

A spatial-first, dark-mode **3D Event & Ticket Reservation System** supporting **Concerts**, **IMAX Cinema**, **Live Shows**, and **Fine Dining** reservations—built with Next.js App Router, React Three Fiber (`InstancedMesh`), GSAP first-person sightline camera transitions, PostgreSQL + Prisma, Better Auth lazy login, a pluggable `PaymentProcessor` adapter, Resend + React Email QR confirmations, and interactive holographic 3D ticket stubs.

---

## Quick Start

### 1. Environment Variables
Copy `.env.example` to `.env` (already pre-configured for local Prisma Postgres development):
- `DATABASE_URL`: PostgreSQL connection string
- `BETTER_AUTH_SECRET`: 32+ character random secret for Better Auth sessions
- `PAYMENT_PROVIDER`: `"MOCK"` (v1 default via `MockPaymentAdapter`)
- `RESEND_API_KEY`: Optional — add your [Resend](https://resend.com) API key to send real confirmation emails with inline CID QR codes (without it, the app gracefully renders a full in-app React Email HTML preview)

### 2. Start Local PostgreSQL & Seed
```bash
# Option A: Start Prisma's built-in local Postgres server
npx prisma dev -n sightline

# Push schema & seed 3 spatial 3D venues + 6 events
npm run db:push
npm run db:seed
```

### 3. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

---

## Architecture Highlights

- **3 Procedural 3D Venues (60fps `THREE.InstancedMesh`):**
  1. **The Obsidian Dome** (`CONCERT_ARENA` · 320 seats) — curved tiered lower bowl, floor pit, VIP mezzanine, upper balcony, glowing kinetic stage & lighting truss.
  2. **Lumière Grand IMAX** (`CINEMA_HALL` · 116 seats) — sloped stadium seating, curved 20m IMAX screen, glowing **Acoustic Sweet Spot** indicator.
  3. **Aurelia Sky Terrace** (`FINE_DINING` · 26 tables) — panoramic midnight skyline glass wall, open copper hearth, 2-tops, 4-tops, window alcoves & raised velvet booths.
  - Ready for custom Draco-compressed `.glb` Blender models via `Venue.glbUrl` and `src/components/three/VenueModelSwitch.tsx`.
- **First-Person "View From My Seat":** Smooth GSAP camera fly-in to eye-level `(posX, posY + eyeHeight, posZ)` oriented toward `(lookAtX, lookAtY, lookAtZ)` with restricted look-around `OrbitControls`.
- **Database Double-Booking Protection:** Composite unique constraints `@@unique([eventId, seatId])` on both `SeatHold` and `Ticket`, plus server-side **No Stranded Singles** validation.
- **Pluggable Payment Adapter:** `PaymentProcessor` interface (`src/lib/payments/types.ts`) implemented by `MockPaymentAdapter` with realistic `1.5s` processing and `Success | Card Declined | Hold Expired` demo outcomes.
- **Real Fulfillment:** Atomic PostgreSQL `Order` + `Ticket` commit, scannable `qrcode` PNG generation, Resend + React Email movie-ticket template (`src/emails/TicketConfirmationEmail.tsx`), and interactive holographic 3D collectible ticket stubs with PNG download & print support.
