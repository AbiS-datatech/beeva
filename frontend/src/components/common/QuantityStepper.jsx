import { Minus, Plus } from 'lucide-react';
import './QuantityStepper.css';

/** − / + control. Bounds are enforced here and again by the reducer. */
export default function QuantityStepper({ value, min = 1, max, onChange, label = 'Quantity', disabled = false }) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button type="button" aria-label="Decrease quantity" disabled={disabled || value <= min} onClick={() => onChange(value - 1)}>
        <Minus size={16} strokeWidth={1.75} aria-hidden="true" />
      </button>
      <span className="stepper__value" aria-live="polite">
        {value}
      </span>
      <button type="button" aria-label="Increase quantity" disabled={disabled || value >= max} onClick={() => onChange(value + 1)}>
        <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
      </button>
    </div>
  );
}
