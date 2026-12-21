import type { Can } from "@/lib/types";
import { areas } from "./labels";

export function AccessSwitches({
  legend,
  value,
  onChange,
}: {
  legend: string;
  value: Can;
  onChange: (can: Can) => void;
}) {
  return (
    <fieldset className="mt-4">
      <legend className="font-semibold">{legend}</legend>
      {areas.map(({ key, label }) => (
        <label key={key} className="mt-2 flex items-start gap-3">
          <input
            type="checkbox"
            checked={value[key]}
            onChange={({ target }) =>
              onChange({ ...value, [key]: target.checked })
            }
            className="mt-1 size-5 shrink-0"
          />
          {label}
        </label>
      ))}
    </fieldset>
  );
}
