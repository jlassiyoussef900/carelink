import { field } from "@/lib/doctor-theme";
import type { FamilyLink } from "@/lib/types";

/** "Pour qui ?": the user, or someone they can act for. */
export function PersonSelect({
  people,
  value,
  onChange,
}: {
  people: FamilyLink[];
  /** A patient id; empty for the user. */
  value: string;
  onChange: (patientId: string) => void;
}) {
  return (
    <label className="grid max-w-sm gap-1">
      <span className="font-semibold">Pour qui ?</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={field}
      >
        <option value="">Moi</option>
        {people.map(({ patientId, firstName, lastName }) => (
          <option key={patientId} value={patientId}>
            {firstName} {lastName}
          </option>
        ))}
      </select>
    </label>
  );
}
