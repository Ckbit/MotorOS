import { CalendarDays } from "lucide-react";
import { br } from "./model";
export function DateField({
  value,
  change,
  required = false,
}: {
  value: string;
  change: (s: string) => void;
  required?: boolean;
}) {
  return (
    <span className="date">
      <span aria-hidden="true">
        {br(value) || "DD/MM/AAAA"}
        <CalendarDays />
      </span>
      <input
        type="date"
        required={required}
        value={value}
        onClick={(e) => {
          try {
            e.currentTarget.showPicker?.();
          } catch {
            /* Seleção nativa no iOS */
          }
        }}
        onChange={(e) => change(e.target.value)}
      />
    </span>
  );
}
