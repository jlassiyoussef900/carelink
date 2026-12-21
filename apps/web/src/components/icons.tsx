/** One simple set of line icons. Always next to a text, so hidden from screen readers. */
const paths = {
  alert: "M12 4 2.8 19.5h18.4L12 4Zm0 6v4.5m0 2.5v.1",
  bell: "M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 1.5h-15L6 16.5Zm4 4.5h4",
  calendar: "M4 6.5h16V20H4V6.5Zm0 4.5h16M8 3.5v4m8-4v4",
  check: "m5.5 12.5 4.2 4.2 8.8-9.4",
  chevron: "m6.5 9.5 5.5 5.5 5.5-5.5",
  clock: "M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17Zm0 4V12l3 2",
  close: "m6 6 12 12M18 6 6 18",
  document: "M6 3.5h8l4 4v13H6v-17Zm8 0v4h4M9 12.5h6M9 16h6",
  family:
    "M8.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6 9c0-3.5 2.5-6 6-6s6 2.5 6 6m2-6.5a2.5 2.5 0 1 0 0-5m2 11.5h3c0-2.8-1.6-4.7-4-5.2",
  home: "M4 11.5 12 4l8 7.5V20h-5.5v-5.5h-5V20H4v-8.5Z",
  menu: "M4 7h16M4 12h16M4 17h16",
  minus: "M7 12h10",
  phone:
    "M7.5 3.5h3l1.5 4.5-2.2 1.4a11 11 0 0 0 4.8 4.8l1.4-2.2 4.5 1.5v3a2 2 0 0 1-2 2A16.5 16.5 0 0 1 3.5 5.5a2 2 0 0 1 2-2h2Z",
  pharmacy: "M9 3.5h6V9h5.5v6H15v5.5H9V15H3.5V9H9V3.5Z",
  pill: "M5.3 18.7a4.6 4.6 0 0 1 0-6.5l6.9-6.9a4.6 4.6 0 0 1 6.5 6.5l-6.9 6.9a4.6 4.6 0 0 1-6.5 0Zm3.4-10 6.6 6.6",
  record:
    "M12 20S3.5 15 3.5 9.2A4.6 4.6 0 0 1 12 6.8a4.6 4.6 0 0 1 8.5 2.4C20.5 15 12 20 12 20Z",
  vaccine:
    "m16.5 3.5 4 4m-2-2L15.5 8.5M12 5l7 7-8.5 8.5H6v-4.5L14 7M6 18l-2.5 2.5M9 11l2.5 2.5",
};

export type IconName = keyof typeof paths;

export function Icon({
  name,
  className = "size-6",
}: {
  name: IconName;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      <path d={paths[name]} />
    </svg>
  );
}
