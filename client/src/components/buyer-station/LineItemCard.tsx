import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronUp, Pencil, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Material } from "@shared/schema";

interface LineItemData {
  id: string;
  material: Material;
  grossWeight: number | string;
  tareWeight: number | string;
  netWeight: number | string;
  smallContainers?: number | null;
  largeContainers?: number | null;
  scrapAmount: number | string;
  containerAmount: number | string;
  totalAmount: number | string;
}

export interface LineItemCardProps {
  line: LineItemData;
  onEdit?: (lineId: string) => void;
  onDelete?: (lineId: string) => void;
  onRemove?: (lineId: string) => void;
  className?: string;
}

export function LineItemCard({ 
  line, 
  onEdit, 
  onDelete,
  onRemove,
  className 
}: LineItemCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const formatWeight = (weight: string | number) => {
    return parseFloat(weight.toString()).toFixed(2);
  };

  const formatAmount = (amount: string | number) => {
    return parseFloat(amount.toString()).toFixed(2);
  };

  return (
    <Card 
      className={cn(
        "border-2 border-border hover-elevate",
        className
      )}
      data-testid={`card-line-item-${line.id}`}
    >
      <CardContent className="p-4">
        {/* Collapsed view */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-bold uppercase" data-testid={`text-material-code-${line.id}`}>
                {line.material.code}
              </span>
              <span className="text-sm opacity-70 truncate">
                {line.material.name}
              </span>
            </div>
            <div className="flex items-center gap-4 mt-1 text-xs font-mono">
              <span className="text-muted-foreground">
                NET: <span className="text-foreground font-bold" data-testid={`text-net-weight-${line.id}`}>
                  {formatWeight(line.netWeight)} lb
                </span>
              </span>
              <span className="text-primary text-lg font-bold" data-testid={`text-total-amount-${line.id}`}>
                ${formatAmount(line.totalAmount)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onEdit && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onEdit(line.id)}
                aria-label={`Edit line item ${line.material.code}`}
                data-testid={`button-edit-line-${line.id}`}
              >
                <Pencil className="h-4 w-4" />
              </Button>
            )}
            {(onDelete || onRemove) && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => (onDelete || onRemove)?.(line.id)}
                aria-label={`Delete line item ${line.material.code}`}
                data-testid={`button-delete-line-${line.id}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsExpanded(!isExpanded)}
              aria-label={isExpanded ? "Collapse details" : "Expand details"}
              data-testid={`button-expand-line-${line.id}`}
            >
              {isExpanded ? (
                <ChevronUp className="h-5 w-5" />
              ) : (
                <ChevronDown className="h-5 w-5" />
              )}
            </Button>
          </div>
        </div>

        {/* Expanded view */}
        {isExpanded && (
          <div className="mt-4 pt-4 border-t border-border grid grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-muted-foreground text-xs uppercase tracking-wide">Gross</span>
              <div className="font-mono font-bold" data-testid={`text-gross-weight-${line.id}`}>
                {formatWeight(line.grossWeight)} lb
              </div>
            </div>
            <div>
              <span className="text-muted-foreground text-xs uppercase tracking-wide">Tare</span>
              <div className="font-mono font-bold" data-testid={`text-tare-weight-${line.id}`}>
                {formatWeight(line.tareWeight)} lb
              </div>
            </div>
            <div>
              <span className="text-muted-foreground text-xs uppercase tracking-wide">Scrap Amount</span>
              <div className="font-mono font-bold text-primary" data-testid={`text-scrap-amount-${line.id}`}>
                ${formatAmount(line.scrapAmount)}
              </div>
            </div>
            <div>
              <span className="text-muted-foreground text-xs uppercase tracking-wide">Container Amount</span>
              <div className="font-mono font-bold text-primary" data-testid={`text-container-amount-${line.id}`}>
                ${formatAmount(line.containerAmount)}
              </div>
            </div>
            {(line.smallContainers || 0) > 0 && (
              <div>
                <span className="text-muted-foreground text-xs uppercase tracking-wide">Small Containers</span>
                <div className="font-mono font-bold" data-testid={`text-small-containers-${line.id}`}>
                  {line.smallContainers}
                </div>
              </div>
            )}
            {(line.largeContainers || 0) > 0 && (
              <div>
                <span className="text-muted-foreground text-xs uppercase tracking-wide">Large Containers</span>
                <div className="font-mono font-bold" data-testid={`text-large-containers-${line.id}`}>
                  {line.largeContainers}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
