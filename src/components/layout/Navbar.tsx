"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Ticket, Sparkles, User, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface NavbarProps {
  user?: {
    id: string;
    name: string;
    email: string;
  } | null;
  onSignInClick?: () => void;
  onSignOutClick?: () => void;
}

export function Navbar({ user, onSignInClick, onSignOutClick }: NavbarProps) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/[0.08] bg-[#09090B]/75 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="group flex items-center gap-3">
          <div className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-gradient-to-br from-violet-500/25 via-sky-500/20 to-transparent shadow-[0_0_24px_-6px_rgba(56,189,248,0.6)] transition-transform duration-300 group-hover:scale-105">
            <Compass className="h-4.5 w-4.5 text-sky-300" />
            <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-violet-400 shadow-[0_0_8px_#A855F7]" />
          </div>
          <div className="flex flex-col">
            <span className="font-display text-base font-bold tracking-[0.14em] text-white">
              SIGHTLINE
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-500">
              Spatial 3D Venues
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          <Link
            href="/"
            className={cn(
              "rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors",
              pathname === "/"
                ? "bg-white/[0.08] text-white"
                : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200"
            )}
          >
            Discover
          </Link>
          <Link
            href="/tickets"
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors",
              pathname?.startsWith("/tickets")
                ? "bg-white/[0.08] text-white"
                : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200"
            )}
          >
            <Ticket className="h-3.5 w-3.5 text-sky-400" />
            My Tickets
          </Link>
        </nav>

        <div className="flex items-center gap-2.5">
          <Link href="/tickets" className="md:hidden">
            <Button variant="glass" size="sm">
              <Ticket className="h-3.5 w-3.5 text-sky-400" />
              Tickets
            </Button>
          </Link>

          {user ? (
            <div className="flex items-center gap-2">
              <div className="hidden items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 sm:flex">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-sky-400 text-[11px] font-bold text-white">
                  {user.name.slice(0, 1).toUpperCase()}
                </div>
                <div className="leading-tight">
                  <p className="text-xs font-medium text-zinc-100">{user.name}</p>
                  <p className="font-mono text-[10px] text-zinc-500">{user.email}</p>
                </div>
              </div>
              {onSignOutClick && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={onSignOutClick}
                  title="Sign out"
                >
                  <LogOut className="h-4 w-4 text-zinc-400" />
                </Button>
              )}
            </div>
          ) : onSignInClick ? (
            <Button variant="glass" size="sm" onClick={onSignInClick}>
              <User className="h-3.5 w-3.5 text-violet-300" />
              Sign In
            </Button>
          ) : (
            <Link href="/events/solaris-nocturne-world-tour">
              <Button variant="electric" size="sm">
                <Sparkles className="h-3.5 w-3.5" />
                Launch 3D Explorer
              </Button>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
