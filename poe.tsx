// Silicognition PoE-FeatherWing. The jack and transformer align with the Shim openings.
const pads = [
  ...Array.from({ length: 12 }, (_, i) => [165 + i * 25.4, 13]),
  ...Array.from({ length: 16 }, (_, i) => [63.5 + i * 25.4, 216]),
]
const mounts = [
  [25, 25],
  [25, 204],
  [483, 19],
  [483, 210],
]
const cutouts = [...mounts.map(([x, y]) => [x, y, 13]), ...pads.map(([x, y]) => [x, y, 5.6])]
const board =
  'M25 0H550Q559 0 559 9V220Q559 229 550 229H25Q0 229 0 204V25Q0 0 25 0Z' +
  cutouts
    .map(([x, y, r]) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`)
    .join('')
const passives = [
  [60, 18],
  [82, 18],
  [104, 18],
  [126, 18],
  [16, 60, 90],
  [30, 60, 90],
  [50, 48],
  [76, 48],
  [14, 92, 90],
  [15, 119, 90],
  [16, 149, 90],
  [50, 174],
  [73, 174],
  [52, 191],
  [74, 191],
  [118, 38],
  [140, 38],
  [162, 38],
  [184, 38],
  [122, 190],
  [144, 190],
  [166, 190],
  [188, 190],
  [222, 46, 90],
  [222, 69, 90],
  [222, 93, 90],
  [222, 115, 90],
  [222, 137, 90],
  [251, 45],
  [251, 58],
  [274, 45],
  [274, 58],
  [347, 41, 90],
  [347, 64, 90],
  [347, 88, 90],
  [347, 112, 90],
  [347, 136, 90],
  [347, 160, 90],
  [347, 184, 90],
  [319, 173],
  [319, 187],
]

export function PoeFeatherWing() {
  return (
    <svg
      className="art"
      role="img"
      aria-label="PoE FeatherWing illustration"
      viewBox="-367 -224 734 448"
    >
      <g transform="rotate(-16) translate(-286 -114.5)">
        <path d={board} fill="#24252a" fillRule="evenodd" stroke="#65656b" strokeWidth="1.7" />
        {mounts.map(([x, y]) => (
          <circle
            key={x + '-' + y}
            cx={x}
            cy={y}
            r="16"
            fill="none"
            stroke="#d6af65"
            strokeWidth="5"
          />
        ))}
        {pads.map(([x, y]) => (
          <circle
            key={x + '-' + y}
            cx={x}
            cy={y}
            r="7.6"
            fill="none"
            stroke="#e4bd79"
            strokeWidth="4.3"
          />
        ))}
        {passives.map(([x, y, angle = 0], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${angle})`}>
            <rect x="-8" y="-4" width="16" height="8" rx="1" fill="#c6c6c3" />
            <rect x="-4.5" y="-4" width="9" height="8" fill={i % 3 ? '#a38c6d' : '#111217'} />
          </g>
        ))}
        {/* PoE supply and isolated flyback transformer */}
        <path
          d="M35 68h46v88H35zM96 52h112v124H96z"
          stroke="#d5b84f"
          strokeWidth="1.6"
          fill="none"
        />
        {[78, 88, 98, 108, 118, 128, 138, 148].map((y) => (
          <path key={y} d={`M30 ${y}h56`} stroke="#b9bcc1" strokeWidth="5" />
        ))}
        <rect x="39" y="72" width="38" height="80" rx="2" fill="#101115" />
        <circle cx="46" cy="80" r="2.8" fill="#505157" />
        {[110, 131, 152, 173, 194].map((x) => (
          <path key={x} d={`M${x} 48v132`} stroke="#c7c3b9" strokeWidth="8" />
        ))}
        <rect
          x="97"
          y="59"
          width="110"
          height="110"
          rx="6"
          fill="#101115"
          stroke="#47484c"
          strokeWidth="2"
        />
        <rect x="105" y="72" width="94" height="84" rx="9" fill="#e3b640" />
        <rect x="119" y="62" width="66" height="104" rx="3" fill="#333338" />
        <path d="M119 114h66" stroke="#16171a" strokeWidth="2" />
        <circle cx="108" cy="65" r="3" fill="#e2d7bc" />
        {/* Ethernet controller and crystal */}
        {[0, 90, 180, 270].map((angle) => (
          <path
            key={angle}
            transform={`rotate(${angle} 286 115)`}
            d="M247 75h78"
            fill="none"
            stroke="#c8c6bf"
            strokeDasharray="3.5 3"
            strokeWidth="13"
          />
        ))}
        <rect
          x="251"
          y="80"
          width="70"
          height="70"
          rx="3"
          fill="#141518"
          stroke="#424348"
          strokeWidth="1.6"
        />
        <circle cx="259" cy="88" r="3" fill="#55565c" />
        <text
          x="286"
          y="121"
          fontFamily="Arial, sans-serif"
          fontSize="16"
          fontWeight="600"
          textAnchor="middle"
          fill="#c5c5cb"
        >
          W5500
        </text>
        <rect
          x="247"
          y="169"
          width="48"
          height="22"
          rx="5"
          fill="#a4a7ac"
          stroke="#d9dadd"
          strokeWidth="2"
        />
        <rect x="252" y="173" width="38" height="14" rx="4" fill="#c3c5c7" />
        {/* Folded RJ45 shield */}
        <rect
          x="365"
          y="36"
          width="210"
          height="157"
          rx="4"
          fill="#bfc3c8"
          stroke="#e0e2e4"
          strokeWidth="2"
        />
        <path d="M369 40h201v6H369zM369 183h201v7H369z" fill="#a0a5ae" />
        <path d="M381 47v136M557 39v151" stroke="#878d96" strokeWidth="2" />
        <path d="M564 38v153" stroke="#e3e5e7" strokeWidth="5" />
        {[66, 163].map((y) => (
          <g key={y} transform={`translate(398 ${y})`}>
            <path d="M0 -9h59l9 5v8l-9 5H0" fill="#9fa5ae" stroke="#747b84" strokeWidth="1.6" />
            <path d="M0 -6h57l7 4v4l-7 4H0" fill="#caced3" />
          </g>
        ))}
        <path d="M521 78h17v12h-17zM521 139h17v12h-17z" fill="#757a82" />
      </g>
    </svg>
  )
}
