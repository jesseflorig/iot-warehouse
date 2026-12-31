import { useId } from 'react'

// Horizontal Micro-B variant, drawn in the orientation of Silicognition's pinout photo.
// https://silicognition.com/Products/rp2040-shim/
const outline = [
  'M0 440V24Q0 0 24 0H196Q220 0 220 24V440H190V364Q190 359 185 359H35Q30 359 30 364V440Z',
  'M52 94Q52 88 58 88H162Q168 88 168 94V208Q168 214 162 214H58Q52 214 52 208Z',
]
const pads = [
  ...Array.from({ length: 16 }, (_, i) => [12, 60 + i * 24.45]),
  ...Array.from({ length: 12 }, (_, i) => [208, 60 + (i + 4) * 24.45]),
]
const mounts = [25, 196]
const cutouts = [...mounts.map((x) => [x, 23, 14]), ...pads.map(([x, y]) => [x, y, 5.2])]
const board =
  outline.join('') +
  cutouts
    .map(([x, y, r]) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`)
    .join('')

const passives = [
  [37, 170, 90],
  [37, 198, 0, 1.55],
  [30, 232],
  [41, 232],
  [31, 243],
  [42, 243],
  [92, 229],
  [104, 229],
  [116, 229],
  [130, 226],
  [141, 226],
  [154, 226],
  [143, 243, 90],
  [151, 256, 90],
  [151, 268, 90],
  [151, 281, 90],
  [151, 294, 90],
  [177, 279, 90, 1.6],
  [177, 343, 90, 1.6],
  [179, 257],
  [31, 343],
  [39, 343],
  [81, 344],
  [94, 344],
  [109, 344],
  [123, 344],
  [137, 344],
]

export function Shim() {
  const metal = useId()
  const silver = 'url(#' + metal + ')'
  return (
    <svg
      className="art"
      role="img"
      aria-label="RP2040 Shim illustration"
      viewBox="-325 -210 650 420"
    >
      <defs>
        <linearGradient id={metal} x2="90%" y2="25%">
          <stop stopColor="#a3a9b0" />
          <stop offset=".28" stopColor="#d8dad8" />
          <stop offset=".68" stopColor="#bbbfc5" />
          <stop offset="1" stopColor="#d1d3d0" />
        </linearGradient>
      </defs>
      <g transform="rotate(-106) translate(-110 -214)">
        <path d={board} fill="#24262c" fillRule="evenodd" stroke="#626368" strokeWidth="1.5" />
        {mounts.map((x) => (
          <g key={x} fill="none">
            <circle cx={x} cy="23" r="16.5" stroke="#d7ae62" strokeWidth="5" />
            <circle cx={x} cy="23" r="20" stroke="#efcc51" strokeWidth="1.5" />
          </g>
        ))}
        {pads.map(([x, y]) => (
          <circle
            key={x + '-' + y}
            cx={x}
            cy={y}
            r="6.9"
            fill="none"
            stroke="#e0b87a"
            strokeWidth="3.4"
          />
        ))}
        <g fill="#bd945d">
          <circle cx="54" cy="13" r="6" />
          <circle cx="149" cy="320" r="6" />
          <path d="M29 129h16v12H29zM29 145h16v12H29z" />
        </g>
        {/* USB shell, retention slots and five contacts */}
        <rect x="71" y="-10" width="80" height="79" rx="6" fill="#131418" />
        <rect
          x="74"
          y="-13"
          width="74"
          height="55"
          rx="4"
          fill={silver}
          stroke="#e2e2db"
          strokeWidth="2"
        />
        <path d="M74 -10h74M79 40h64" stroke="#f2efe4" strokeWidth="3" />
        {[88, 134].map((x) => (
          <rect key={x} x={x - 3} y="0" width="6" height="16" rx="1.5" fill="#393a40" />
        ))}
        {[99, 105, 111, 117, 123].map((x) => (
          <path key={x} d={`M${x} 40v12`} stroke="#e6cca1" strokeWidth="3" />
        ))}
        <path d="M76 54v14M145 54v14" stroke={silver} strokeWidth="8" />
        {/* Reset switch and status lights */}
        <rect x="39" y="40" width="27" height="37" rx="3" fill={silver} />
        <circle cx="52.5" cy="58.5" r="10" fill="#414145" stroke="#777779" strokeWidth="2" />
        <rect x="158" y="16" width="10" height="29" rx="2" fill={silver} />
        <rect x="159" y="22" width="8" height="17" fill="#f2cb80" />
        <rect x="178" y="57" width="35" height="35" rx="3" fill="#f3f0df" />
        <circle cx="195.5" cy="74.5" r="13" fill="#e5d8b1" />
        <circle cx="192" cy="75" r="3" fill="#c5af7d" />
        <path d="M205 98v42" stroke={silver} strokeWidth="10" />
        <rect x="198" y="104" width="14" height="30" rx="2" fill="#141419" />
        {/* Logic and oscillator on the bridge between the two openings */}
        <g fill="#121318" stroke="#62636a">
          <rect x="51" y="218" width="34" height="22" rx="2" />
          <rect x="29" y="250" width="20" height="44" rx="2" />
          <rect x="164" y="306" width="26" height="14" rx="2" />
          <rect
            x="63"
            y="249"
            width="74"
            height="74"
            rx="3"
            stroke="#cfb88d"
            strokeWidth="4"
            strokeDasharray="2.5 2.8"
          />
          <rect x="66" y="252" width="68" height="68" rx="2" fill="#1b1c20" />
          <circle cx="73" cy="259" r="3" fill="#404046" />
          <text
            transform="translate(100 286) rotate(90)"
            y="5.5"
            textAnchor="middle"
            fontFamily="Arial, sans-serif"
            fontSize="15"
            fontWeight="600"
            stroke="none"
            fill="#c5c5cb"
          >
            RP2040
          </text>
          <rect x="43" y="333" width="27" height="21" rx="3" fill={silver} />
        </g>
        <path
          d="M29 125h18v35H29zM41 331h31v25H41zM50 217h36v24H50z"
          fill="none"
          stroke="#dac354"
          strokeWidth="1.5"
        />
        {passives.map(([x, y, angle = 0, size = 1], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${angle}) scale(${size})`}>
            <rect x="-3.8" y="-8.5" width="7.6" height="17" rx="1" fill={silver} />
            <rect x="-4" y="-5" width="8" height="10" fill={i % 3 ? '#a39175' : '#16161b'} />
          </g>
        ))}
      </g>
    </svg>
  )
}
