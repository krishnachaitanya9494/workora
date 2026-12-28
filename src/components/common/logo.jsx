import { Sparkles } from "lucide-react";

export default function Logo() {
  return (
    <div className="flex items-center gap-2 text-[#f8fafc]">
      <div className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] bg-[#2563eb] text-white">
        <Sparkles className="h-3.5 w-3.5" strokeWidth={2.5} />
      </div>
      <span className="text-[15px] font-bold tracking-tight">workora</span>
    </div>
  );
}
