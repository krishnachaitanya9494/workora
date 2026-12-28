"use client";

import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/Input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";

export default function AppSearchBar({
  query,
  onQueryChange,
  categories,
  selectedCategory,
  onCategoryChange,
  totalVisible,
}) {
  return (
    <div className="flex flex-col gap-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-3">
      <div className="relative w-full sm:max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
        <Input
          type="text"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Search applications..."
          aria-label="Search applications"
          className="pl-9 pr-8"
        />
        {query && (
          <button
            type="button"
            onClick={() => onQueryChange("")}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div className="flex items-center gap-3">
        <div className="w-full sm:w-56">
          <Select value={selectedCategory} onValueChange={onCategoryChange}>
            <SelectTrigger aria-label="Filter by category">
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All">All Categories</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category} value={category}>
                  {category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {typeof totalVisible === "number" && (
          <span className="hidden whitespace-nowrap text-[11.5px] font-bold uppercase tracking-wide text-[var(--text-muted)] md:inline">
            {totalVisible} apps
          </span>
        )}
      </div>
    </div>
  );
}
