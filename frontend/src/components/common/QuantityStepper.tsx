import { Stepper } from "glisse";
import { strings } from "../../strings";

export interface QuantityStepperProps {
  value: number;
  onValueChange: (value: number) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
}

export function QuantityStepper({
  value,
  onValueChange,
  min = 1,
  max = 10,
  disabled = false,
}: QuantityStepperProps) {
  return (
    <Stepper
      aria-label={strings.quantity}
      value={value}
      onValueChange={onValueChange}
      min={min}
      max={max}
      disabled={disabled}
    />
  );
}
