import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Material } from "@shared/schema";

export interface MaterialProductButtonProps {
  material: Material;
  onClick: () => void;
  selected?: boolean;
  className?: string;
}

export function MaterialProductButton({
  material,
  onClick,
  selected = false,
  className
}: MaterialProductButtonProps) {
  // Format rate display based on basis type
  const rateDisplay = material.basis === "SW" 
    ? `$${parseFloat(material.rate).toFixed(3)}/lb`
    : material.basis === "SC"
    ? `S:$${parseFloat(material.smallContainerCrv || "0.05").toFixed(2)} L:$${parseFloat(material.largeContainerCrv || "0.10").toFixed(2)}`
    : "Special";

  return (
    <Button
      variant={selected ? "default" : "outline"}
      size="xl"
      onClick={onClick}
      className={cn(
        "flex-col items-start justify-center gap-0.5 px-4",
        selected && "ring-2 ring-primary ring-offset-2 ring-offset-background",
        className
      )}
      data-testid={`button-material-${material.code.toLowerCase()}`}
    >
      <div className="flex w-full items-center justify-between">
        <span className="text-sm font-bold uppercase tracking-wide">
          {material.code}
        </span>
        <span className="text-xs font-mono opacity-80">
          {rateDisplay}
        </span>
      </div>
      <span className="text-xs opacity-70 text-left line-clamp-1">
        {material.name}
      </span>
    </Button>
  );
}
