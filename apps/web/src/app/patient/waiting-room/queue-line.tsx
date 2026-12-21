import { Icon } from "@/components/icons";
import { muted } from "@/lib/doctor-theme";

/** The line must fit a 320 px phone: with more people, the first become "+9". */
const MAX_DOTS = 3;
const circle = "relative grid shrink-0 place-items-center rounded-full";
const dot = `${circle} size-7 sm:size-9`;

/**
 * The queue as a line, the doctor first. Only a drawing: the page says the same
 * in words, so screen readers skip it. Other patients are never named.
 */
export function QueueLine({
  ahead,
  behind,
  running,
}: {
  ahead: number;
  behind: number;
  /** A consultation is going on. */
  running: boolean;
}) {
  const shown = ahead > MAX_DOTS ? MAX_DOTS - 1 : ahead;
  return (
    <div aria-hidden="true" className="mt-7">
      <div className="relative flex items-center justify-between gap-1">
        <span className="absolute inset-x-4 top-1/2 h-0.5 -translate-y-1/2 bg-[#C9D6CE]" />
        <span
          className={`${circle} size-12 ${running ? "bg-[#08513A] text-white" : "border-2 border-[#08513A] bg-white text-[#08513A]"}`}
        >
          {running && (
            <span className="absolute -inset-1.5 rounded-full border-2 border-[#08513A] motion-safe:animate-pulse" />
          )}
          <Icon name="record" />
        </span>
        {ahead > shown && (
          <span className={`${dot} bg-[#D9EBDF] text-sm font-semibold`}>
            +{ahead - shown}
          </span>
        )}
        {Array.from({ length: shown }, (_, index) => (
          <span
            key={index}
            className={`${dot} border-2 border-[#7D8A84] bg-white`}
          />
        ))}
        <span
          className={`${circle} size-14 bg-[#F7DCCB] text-sm font-bold text-[#5E2412] ring-4 ring-white`}
        >
          Vous
        </span>
        {behind > 0 && (
          <span
            className={`${dot} border-2 border-dashed border-[#7D8A84] bg-white text-sm ${muted}`}
          >
            {behind}
          </span>
        )}
      </div>
      <p className={`mt-3 flex justify-between text-sm ${muted}`}>
        <span>Le médecin</span>
        {behind > 0 && <span>Après vous</span>}
      </p>
    </div>
  );
}
