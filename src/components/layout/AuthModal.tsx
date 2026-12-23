"use client";

import { useState } from "react";
import { Loader2, Lock, Mail, Sparkles, User } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { signIn, signUp } from "@/lib/auth-client";

interface AuthModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contextMessage?: string;
  onAuthenticated?: () => void;
}

export function AuthModal({
  open,
  onOpenChange,
  contextMessage = "Sign in or create an instant pass account to lock your seats and receive QR tickets by email.",
  onAuthenticated,
}: AuthModalProps) {
  const [mode, setMode] = useState<"signin" | "signup">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === "signup") {
        const res = await signUp.email({
          email: email.trim(),
          password,
          name: name.trim() || email.split("@")[0],
        });
        if (res.error) {
          setError(res.error.message || "Could not create account.");
          setLoading(false);
          return;
        }
      } else {
        const res = await signIn.email({
          email: email.trim(),
          password,
        });
        if (res.error) {
          setError(res.error.message || "Invalid email or password.");
          setLoading(false);
          return;
        }
      }

      setLoading(false);
      onOpenChange(false);
      onAuthenticated?.();
    } catch {
      setError("Authentication service unavailable. Please try again.");
      setLoading(false);
    }
  };

  const handleQuickDemoFill = () => {
    const rand = Math.floor(100 + Math.random() * 900);
    setMode("signup");
    setName("Alex Mercer");
    setEmail(`alex.guest${rand}@sightline.demo`);
    setPassword("Sightline2026!");
    setError(null);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="mb-1 inline-flex w-fit items-center gap-1.5 rounded-full border border-violet-400/30 bg-violet-500/15 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-violet-300">
            <Sparkles className="h-3 w-3" />
            Sightline Pass
          </div>
          <DialogTitle>
            {mode === "signup" ? "Create Your Ticket Pass" : "Welcome Back"}
          </DialogTitle>
          <DialogDescription>{contextMessage}</DialogDescription>
        </DialogHeader>

        <Tabs
          value={mode}
          onValueChange={(v) => {
            setMode(v as "signin" | "signup");
            setError(null);
          }}
          className="mt-4"
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="signup">Create Account</TabsTrigger>
            <TabsTrigger value="signin">Sign In</TabsTrigger>
          </TabsList>
        </Tabs>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {mode === "signup" && (
            <div>
              <label className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                Full Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Mercer"
                  className="h-10 w-full rounded-xl border border-white/12 bg-white/[0.04] pl-9 pr-3 text-sm text-white placeholder:text-zinc-500 focus:border-sky-400/60 focus:outline-none focus:ring-2 focus:ring-sky-400/20"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              Email (For QR Ticket Delivery)
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-10 w-full rounded-xl border border-white/12 bg-white/[0.04] pl-9 pr-3 text-sm text-white placeholder:text-zinc-500 focus:border-sky-400/60 focus:outline-none focus:ring-2 focus:ring-sky-400/20"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="h-10 w-full rounded-xl border border-white/12 bg-white/[0.04] pl-9 pr-3 text-sm text-white placeholder:text-zinc-500 focus:border-sky-400/60 focus:outline-none focus:ring-2 focus:ring-sky-400/20"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/35 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
              {error}
            </div>
          )}

          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Authenticating...
              </>
            ) : mode === "signup" ? (
              "Continue & Lock Selected Seats"
            ) : (
              "Sign In & Continue"
            )}
          </Button>

          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] text-zinc-500">
              Your 3D seat selection stays preserved.
            </span>
            <button
              type="button"
              onClick={handleQuickDemoFill}
              className="font-mono text-[11px] text-sky-400 transition-colors hover:text-sky-300 cursor-pointer"
            >
              Fill Demo Guest
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
