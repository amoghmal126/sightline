import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { TooltipProvider } from "@/components/ui/tooltip";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SIGHTLINE — Spatial 3D Event & Ticket Booking",
  description:
    "Explore venues in real-time 3D, preview the exact first-person view from your seat, and reserve concerts, IMAX screenings, live shows, and fine dining tables.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable} dark`}
    >
      <body className="min-h-screen bg-[#09090B] font-sans text-zinc-100 antialiased selection:bg-violet-500/30 selection:text-violet-100">
        <TooltipProvider delayDuration={180}>{children}</TooltipProvider>
      </body>
    </html>
  );
}
