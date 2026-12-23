import { getPublishedEvents } from "@/lib/booking/event-queries";
import { AuthNavbar } from "@/components/layout/AuthNavbar";
import { HeroSpotlight } from "@/components/discovery/HeroSpotlight";
import { EventCatalog } from "@/components/discovery/EventCatalog";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const events = await getPublishedEvents();

  const featuredEvent = events[0];

  // Pick one flagship event per distinct 3D venue architecture for the quick-launch strip
  const seenVenueTypes = new Set<string>();
  const quickVenueEvents = events.filter((e) => {
    if (seenVenueTypes.has(e.venue.type)) return false;
    seenVenueTypes.add(e.venue.type);
    return true;
  });

  return (
    <div className="hud-grid-bg min-h-screen bg-[#09090B]">
      <AuthNavbar />
      <main>
        {featuredEvent && (
          <HeroSpotlight
            featuredEvent={featuredEvent}
            quickVenueEvents={quickVenueEvents}
          />
        )}
        <EventCatalog events={events} />
      </main>
      <footer className="border-t border-white/[0.07] py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-zinc-500 sm:flex-row sm:px-6 lg:px-8">
          <p className="font-mono uppercase tracking-[0.18em]">
            SIGHTLINE · 3D Spatial Ticketing Engine
          </p>
          <p>
            Procedural WebGL Venues · First-Person Sightlines · Real-Time Seat Locking
          </p>
        </div>
      </footer>
    </div>
  );
}
