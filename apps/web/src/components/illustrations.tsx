/**
 * Drawn pictures for CareLink, in its own colours: pharmacy green, chalk,
 * terracotta and the blue of the doors of Sidi Bou Said. Only for the look,
 * so each one is hidden from screen readers.
 */
type Art = { className?: string };

const svg = (className = "") => ({
  "aria-hidden": true as const,
  focusable: false as const,
  className,
});

/** A blue studded door in a whitewashed arch, with bougainvillea. */
export function DoorArt({ className }: Art) {
  const studs: [number, number][] = [];
  for (let y = 112; y <= 214; y += 17)
    for (const x of [120, 138, 182, 200]) studs.push([x, y]);
  return (
    <svg viewBox="0 0 320 260" {...svg(className)}>
      <path d="M60 260V110a100 100 0 0 1 200 0v150Z" fill="#F6F5F1" />
      <path d="M92 260V118a68 68 0 0 1 136 0v142Z" fill="#E3E1D9" />
      <path d="M102 260V122a58 58 0 0 1 116 0v138Z" fill="#23599E" />
      <path d="M160 64v196" stroke="#1A4880" strokeWidth="3" />
      <path
        d="M102 122a58 58 0 0 1 116 0"
        fill="none"
        stroke="#F6F5F1"
        strokeWidth="5"
      />
      {studs.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="2.6" fill="#0F1E1B" />
      ))}
      <path
        d="M160 96l9 9-9 9-9-9Z"
        fill="none"
        stroke="#F6F5F1"
        strokeWidth="2.5"
      />
      <circle cx="148" cy="176" r="4" fill="#E7C36A" />
      <circle cx="172" cy="176" r="4" fill="#E7C36A" />
      <path d="M40 260h240" stroke="#C9D6CE" strokeWidth="6" />
      {/* bougainvillea over the arch */}
      <g>
        <path
          d="M52 128c18-40 52-70 96-80"
          fill="none"
          stroke="#2E6B3F"
          strokeWidth="3"
        />
        {[
          [58, 120, 13],
          [72, 96, 15],
          [92, 76, 12],
          [114, 62, 14],
          [64, 146, 10],
          [84, 108, 9],
        ].map(([cx, cy, r]) => (
          <g key={`${cx}-${cy}`}>
            <circle cx={cx} cy={cy} r={r} fill="#C2456B" />
            <circle
              cx={cx + r * 0.5}
              cy={cy - r * 0.4}
              r={r * 0.55}
              fill="#E0779A"
            />
          </g>
        ))}
        {[
          [100, 88],
          [66, 132],
          [124, 70],
        ].map(([x, y]) => (
          <path
            key={`${x}-${y}`}
            d={`M${x} ${y}q10-10 18-2-8 10-18 2Z`}
            fill="#3E8A55"
          />
        ))}
      </g>
      <path d="M232 250h36v10h-36Z" fill="#C4532E" />
      <path d="M236 250c0-22 28-22 28 0" fill="#3E8A55" />
    </svg>
  );
}

/** A Tunisian pharmacy front with its lit green cross. */
export function PharmacyArt({ className }: Art) {
  return (
    <svg viewBox="0 0 320 240" {...svg(className)}>
      <rect x="40" y="56" width="240" height="176" rx="6" fill="#FFFFFF" />
      <rect
        x="40"
        y="56"
        width="240"
        height="176"
        rx="6"
        fill="none"
        stroke="#E3E1D9"
        strokeWidth="2"
      />
      {/* awning */}
      <path d="M32 92h256l-12 26H44Z" fill="#0B6E4F" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <path
          key={i}
          d={`M${44 + i * 29} 118h14l-3-26h-9Z`}
          fill="#F6F5F1"
          opacity="0.9"
        />
      ))}
      <rect x="66" y="64" width="150" height="22" rx="4" fill="#0A3B2C" />
      <text
        x="141"
        y="80"
        textAnchor="middle"
        fontSize="13"
        fontWeight="700"
        letterSpacing="3"
        fill="#F6F5F1"
        fontFamily="system-ui, sans-serif"
      >
        PHARMACIE
      </text>
      {/* lit cross */}
      <circle cx="250" cy="44" r="30" fill="#8FD3B0" opacity="0.35" />
      <path d="M241 24h18v11h11v18h-11v11h-18V53h-11V35h11Z" fill="#12A26F" />
      <path d="M244 29h12v9h9v12h-9v9h-12v-9h-9V38h9Z" fill="#8FE3B9" />
      <path d="M250 64v14" stroke="#0F1E1B" strokeWidth="3" />
      {/* window with shelves */}
      <rect x="58" y="132" width="120" height="84" rx="4" fill="#DFE7F1" />
      <path d="M58 160h120M58 188h120" stroke="#FFFFFF" strokeWidth="3" />
      {[
        [66, 140, "#C4532E"],
        [84, 144, "#0B6E4F"],
        [100, 138, "#E7C36A"],
        [120, 142, "#23599E"],
        [140, 140, "#C2456B"],
        [158, 144, "#0B6E4F"],
        [68, 168, "#23599E"],
        [90, 170, "#E7C36A"],
        [110, 166, "#0B6E4F"],
        [132, 170, "#C4532E"],
        [152, 168, "#8FD3B0"],
      ].map(([x, y, color]) => (
        <rect
          key={`${x}-${y}`}
          x={x as number}
          y={y as number}
          width="13"
          height={12 + ((x as number) % 3) * 3}
          rx="2"
          fill={color as string}
        />
      ))}
      <rect x="70" y="196" width="22" height="12" rx="6" fill="#FFFFFF" />
      <rect x="100" y="198" width="30" height="10" rx="5" fill="#F7DCCB" />
      {/* door */}
      <rect x="196" y="132" width="66" height="100" rx="4" fill="#0A3B2C" />
      <rect x="204" y="140" width="50" height="56" rx="3" fill="#2B5D4B" />
      <path
        d="M223 162h12v-8h-12Zm-4 4h20v8h-20Z"
        fill="#8FD3B0"
        opacity="0.8"
      />
      <circle cx="250" cy="206" r="3" fill="#E7C36A" />
      <path
        d="M24 232h272"
        stroke="#C9D6CE"
        strokeWidth="6"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** A laboratory bench: a flask, a rack of tubes and a microscope. */
export function LabArt({ className }: Art) {
  return (
    <svg viewBox="0 0 320 240" {...svg(className)}>
      <circle cx="200" cy="110" r="96" fill="#E8F1EA" />
      <path
        d="M24 204h272"
        stroke="#0A3B2C"
        strokeWidth="6"
        strokeLinecap="round"
      />
      {/* flask */}
      <path
        d="M78 60h28v40l30 68a14 14 0 0 1-13 20H61a14 14 0 0 1-13-20l30-68Z"
        fill="#FFFFFF"
        stroke="#0F1E1B"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M58 140h68l11 26a10 10 0 0 1-9 14H56a10 10 0 0 1-9-14Z"
        fill="#12A26F"
      />
      <circle cx="80" cy="160" r="5" fill="#8FE3B9" />
      <circle cx="100" cy="150" r="3.5" fill="#8FE3B9" />
      <rect x="72" y="52" width="40" height="10" rx="4" fill="#0F1E1B" />
      {/* tubes */}
      <rect x="150" y="150" width="88" height="14" rx="3" fill="#C4532E" />
      {[
        ["#23599E", 118],
        ["#C2456B", 104],
        ["#E7C36A", 124],
        ["#12A26F", 110],
      ].map(([color, top], i) => (
        <g key={i}>
          <rect
            x={158 + i * 20}
            y={(top as number) - 10}
            width="12"
            height={204 - (top as number) - 4}
            rx="6"
            fill="#FFFFFF"
            stroke="#0F1E1B"
            strokeWidth="2.5"
          />
          <rect
            x={160 + i * 20}
            y={(top as number) + 30}
            width="8"
            height={204 - (top as number) - 46}
            rx="4"
            fill={color as string}
          />
        </g>
      ))}
      {/* microscope */}
      <path
        d="M252 196h44"
        stroke="#0F1E1B"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M262 196c0-26 10-40 26-46"
        fill="none"
        stroke="#0F1E1B"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <rect
        x="262"
        y="96"
        width="14"
        height="50"
        rx="4"
        transform="rotate(-25 269 121)"
        fill="#0B6E4F"
      />
      <rect
        x="256"
        y="86"
        width="20"
        height="10"
        rx="3"
        transform="rotate(-25 266 91)"
        fill="#0F1E1B"
      />
      <path
        d="M266 160h26"
        stroke="#0F1E1B"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** A doctor's desk: a stethoscope, an appointment card and a plant. */
export function DeskArt({ className }: Art) {
  return (
    <svg viewBox="0 0 320 240" {...svg(className)}>
      <circle cx="170" cy="112" r="98" fill="#E8F1EA" />
      <path
        d="M20 206h280"
        stroke="#0A3B2C"
        strokeWidth="6"
        strokeLinecap="round"
      />
      {/* appointment card */}
      <g transform="rotate(-6 150 130)">
        <rect
          x="104"
          y="64"
          width="112"
          height="132"
          rx="10"
          fill="#FFFFFF"
          stroke="#0F1E1B"
          strokeWidth="3"
        />
        <rect x="104" y="64" width="112" height="30" rx="10" fill="#0B6E4F" />
        <path d="M104 84h112" stroke="#0B6E4F" strokeWidth="10" />
        <circle cx="130" cy="64" r="5" fill="#0F1E1B" />
        <circle cx="190" cy="64" r="5" fill="#0F1E1B" />
        {[0, 1, 2].map((row) =>
          [0, 1, 2, 3].map((col) => (
            <rect
              key={`${row}-${col}`}
              x={116 + col * 24}
              y={106 + row * 26}
              width="16"
              height="16"
              rx="4"
              fill={row === 1 && col === 2 ? "#0B6E4F" : "#E3E1D9"}
            />
          )),
        )}
        <path
          d="M168 128l4 4 7-8"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </g>
      {/* stethoscope */}
      <path
        d="M232 70c0 40 4 60 22 60s22-20 22-60"
        fill="none"
        stroke="#0F1E1B"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <circle cx="232" cy="66" r="5" fill="#0F1E1B" />
      <circle cx="276" cy="66" r="5" fill="#0F1E1B" />
      <path
        d="M254 130c0 36-6 50-30 54"
        fill="none"
        stroke="#0F1E1B"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <circle
        cx="216"
        cy="186"
        r="15"
        fill="#C4532E"
        stroke="#0F1E1B"
        strokeWidth="4"
      />
      <circle cx="216" cy="186" r="6" fill="#F7DCCB" />
      {/* plant */}
      <path d="M44 206l6-40h40l6 40Z" fill="#C4532E" />
      <path
        d="M70 166c-2-30-22-44-34-46 4 20 14 36 34 46Zm0 0c4-34 24-50 38-52-4 22-18 42-38 52Zm0 0c0-26 2-44 0-62-8 16-8 40 0 62Z"
        fill="#3E8A55"
      />
    </svg>
  );
}
