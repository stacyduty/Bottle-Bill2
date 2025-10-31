import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface MaterialGroupButtonProps {
  name: string;
  itemCount: number;
  onClick: () => void;
  selected?: boolean;
  className?: string;
}

export function MaterialGroupButton({
  name,
  itemCount,
  onClick,
  selected = false,
  className
}: MaterialGroupButtonProps) {
  return (
    <Button
      variant={selected ? "default" : "outline"}
      size="xxl"
      onClick={onClick}
      className={cn(
        "flex-col gap-1 relative",
        selected && "ring-2 ring-primary ring-offset-2 ring-offset-background",
        className
      )}
      data-testid={`button-material-group-${name.toLowerCase().replace(/\s+/g, "-")}`}
    >
      <span className="text-base font-bold uppercase tracking-wide">
        {name}
      </span>
      <Badge 
        variant="secondary" 
        className="absolute top-2 right-2 text-xs font-mono"
        data-testid={`badge-group-count-${name.toLowerCase().replace(/\s+/g, "-")}`}
      >
        {itemCount}
      </Badge>
    </Button>
  );
}
