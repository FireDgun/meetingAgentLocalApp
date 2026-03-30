import { Crown } from "lucide-react";
import clsx from "clsx";

const planColors: Record<string, string> = {
  Free: "text-gray-400 bg-gray-400/10 border-gray-400/20",
  Starter: "text-blue-400 bg-blue-400/10 border-blue-400/20",
  Pro: "text-accent bg-accent/10 border-accent/20",
  Enterprise: "text-yellow-400 bg-yellow-400/10 border-yellow-400/20",
};

export default function PlanBadge({ planName }: { planName: string }) {
  const colors = planColors[planName] || planColors.Free;

  return (
    <span className={clsx("inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-full border", colors)}>
      <Crown className="w-3 h-3" />
      {planName}
    </span>
  );
}
