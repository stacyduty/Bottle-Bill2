import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Delete, ArrowRight } from "lucide-react";

export interface NumberPadProps {
  value: string;
  onValueChange: (value: string) => void;
  onEnter?: () => void;
  className?: string;
  disabled?: boolean;
}

export function NumberPad({ 
  value, 
  onValueChange, 
  onEnter,
  className,
  disabled = false 
}: NumberPadProps) {
  const handleNumberClick = (num: string) => {
    if (disabled) return;
    onValueChange(value + num);
  };

  const handleDecimalClick = () => {
    if (disabled || value.includes(".")) return;
    onValueChange(value + ".");
  };

  const handleBackspace = () => {
    if (disabled) return;
    onValueChange(value.slice(0, -1));
  };

  const handleClear = () => {
    if (disabled) return;
    onValueChange("");
  };

  const handleEnter = () => {
    if (disabled || !value) return;
    onEnter?.();
  };

  return (
    <div className={cn("grid grid-cols-3 gap-3", className)}>
      {/* Number buttons 1-9 */}
      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
        <Button
          key={num}
          variant="outline"
          size="xl"
          onClick={() => handleNumberClick(num.toString())}
          disabled={disabled}
          className="text-3xl font-bold"
          data-testid={`button-numpad-${num}`}
        >
          {num}
        </Button>
      ))}
      
      {/* Bottom row: Clear, 0, Decimal */}
      <Button
        variant="destructive"
        size="xl"
        onClick={handleClear}
        disabled={disabled}
        className="text-lg font-semibold"
        data-testid="button-numpad-clear"
      >
        CLR
      </Button>
      <Button
        variant="outline"
        size="xl"
        onClick={() => handleNumberClick("0")}
        disabled={disabled}
        className="text-3xl font-bold"
        data-testid="button-numpad-0"
      >
        0
      </Button>
      <Button
        variant="outline"
        size="xl"
        onClick={handleDecimalClick}
        disabled={disabled || value.includes(".")}
        className="text-3xl font-bold"
        data-testid="button-numpad-decimal"
      >
        .
      </Button>

      {/* Action row: Backspace and Enter */}
      <Button
        variant="secondary"
        size="xl"
        onClick={handleBackspace}
        disabled={disabled || !value}
        aria-label="Backspace"
        data-testid="button-numpad-backspace"
      >
        <Delete className="h-6 w-6" />
      </Button>
      <Button
        variant="default"
        size="xl"
        onClick={handleEnter}
        disabled={disabled || !value}
        className="col-span-2 text-lg font-semibold"
        data-testid="button-numpad-enter"
      >
        ENTER <ArrowRight className="ml-2 h-5 w-5" />
      </Button>
    </div>
  );
}
