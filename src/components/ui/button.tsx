"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 disabled:pointer-events-none disabled:opacity-45 cursor-pointer select-none",
  {
    variants: {
      variant: {
        primary:
          "bg-gradient-to-r from-violet-500 via-fuchsia-500 to-sky-500 text-white shadow-[0_0_24px_-4px_rgba(168,85,247,0.65)] hover:brightness-110 active:scale-[0.98]",
        electric:
          "bg-sky-400 text-zinc-950 font-semibold shadow-[0_0_24px_-4px_rgba(56,189,248,0.65)] hover:bg-sky-300 active:scale-[0.98]",
        glass:
          "bg-white/[0.06] text-zinc-100 border border-white/[0.12] hover:bg-white/[0.12] hover:border-white/[0.2] backdrop-blur-md",
        ghost: "text-zinc-300 hover:text-white hover:bg-white/[0.07]",
        danger:
          "bg-rose-500/15 text-rose-300 border border-rose-500/30 hover:bg-rose-500/25",
        outline:
          "border border-white/15 bg-transparent text-zinc-200 hover:bg-white/[0.06]",
      },
      size: {
        sm: "h-8 px-3 text-xs rounded-lg",
        md: "h-10 px-4 text-sm",
        lg: "h-11 px-5 text-sm font-semibold",
        icon: "h-9 w-9 p-0",
      },
    },
    defaultVariants: {
      variant: "glass",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
