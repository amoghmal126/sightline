"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "./Navbar";
import { AuthModal } from "./AuthModal";
import { signOut, useSession } from "@/lib/auth-client";

export function AuthNavbar() {
  const { data: session } = useSession();
  const [authOpen, setAuthOpen] = useState(false);
  const router = useRouter();

  const handleSignOut = async () => {
    await signOut();
    router.refresh();
  };

  return (
    <>
      <Navbar
        user={
          session?.user
            ? {
                id: session.user.id,
                name: session.user.name,
                email: session.user.email,
              }
            : null
        }
        onSignInClick={() => setAuthOpen(true)}
        onSignOutClick={handleSignOut}
      />
      <AuthModal
        open={authOpen}
        onOpenChange={setAuthOpen}
        contextMessage="Sign in to access your collectible 3D tickets and order history."
        onAuthenticated={() => router.refresh()}
      />
    </>
  );
}
