"use client";

import * as TabsPrimitive from "@radix-ui/react-tabs";
import { cn } from "@/lib/utils";

export function TabsList({ className, ...props }) {
  return (
    <TabsPrimitive.List
      className={cn(
        "flex flex-wrap items-center gap-6 border-b border-[var(--border-subtle)]",
        className
      )}
      {...props}
    />
  );
}

export function TabsTrigger({ className, ...props }) {
  return (
    <TabsPrimitive.Trigger
      className={cn(
        "cursor-pointer border-b-2 border-transparent pb-2.5 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] data-[state=active]:border-[var(--primary)] data-[state=active]:font-semibold data-[state=active]:text-[var(--primary-text)]",
        className
      )}
      {...props}
    />
  );
}

export function TabsContent({ className, ...props }) {
  return (
    <TabsPrimitive.Content
      className={cn(
        "mt-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]",
        className
      )}
      {...props}
    />
  );
}

/**
 * Supports both composable Radix Tabs (<Tabs><TabsList>...</TabsList></Tabs>)
 * and the existing simple array prop API (<Tabs tabs={[...]} activeTab="..." onChange={...} />).
 */
export function Tabs({ tabs, activeTab, onChange, className, children, ...props }) {
  if (Array.isArray(tabs)) {
    return (
      <TabsPrimitive.Root
        value={activeTab}
        onValueChange={onChange}
        className={className}
        {...props}
      >
        <TabsList className="border-b-0">
          {tabs.map((tab) => (
            <TabsTrigger key={tab} value={tab}>
              {tab}
            </TabsTrigger>
          ))}
        </TabsList>
      </TabsPrimitive.Root>
    );
  }

  return (
    <TabsPrimitive.Root className={className} {...props}>
      {children}
    </TabsPrimitive.Root>
  );
}
