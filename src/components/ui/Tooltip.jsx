"use client";

import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { cn } from "@/lib/utils";

export const TooltipProvider = TooltipPrimitive.Provider;
export const Tooltip = TooltipPrimitive.Root;
export const TooltipTrigger = TooltipPrimitive.Trigger;

export function TooltipContent({ className, sideOffset = 6, ...props }) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        sideOffset={sideOffset}
        className={cn(
          "z-50 overflow-hidden rounded-md border border-[var(--border-subtle)] bg-[var(--bg-shell-header)] px-2.5 py-1 text-xs font-medium text-white shadow-[var(--shadow-sm)]",
          className
        )}
        {...props}
      />
    </TooltipPrimitive.Portal>
  );
}
