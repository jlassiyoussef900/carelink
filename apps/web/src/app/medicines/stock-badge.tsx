import type { StockStatus } from "@/lib/types";

const looks: Record<
  StockStatus,
  { text: string; color: string; icon: React.ReactNode }
> = {
  available: {
    text: "Disponible",
    color: "bg-[#D9EBDF] text-[#08513A]",
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M8 12.5l2.7 2.5L16 9.5" />
      </>
    ),
  },
  low: {
    text: "Stock bas",
    color: "bg-[#FDEDC0] text-[#5C4300]",
    icon: (
      <>
        <path d="M12 4l9 15.5H3z" />
        <path d="M12 10v4.5M12 17v.1" />
      </>
    ),
  },
  out_of_stock: {
    text: "En rupture",
    color: "bg-[#FBE3DF] text-[#8A1C12]",
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M8.5 8.5l7 7M15.5 8.5l-7 7" />
      </>
    ),
  },
};

/** Text and icon as well as a colour, for people who don't tell colours apart. */
export function StockBadge({ stock }: { stock: StockStatus }) {
  const { text, color, icon } = looks[stock];
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full py-1.5 pr-3.5 pl-2.5 text-sm font-semibold whitespace-nowrap ${color}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-5 shrink-0"
      >
        {icon}
      </svg>
      {text}
    </span>
  );
}
