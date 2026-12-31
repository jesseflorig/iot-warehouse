// Millimetres from the top left, based on Adafruit's original Feather RP2040 PCB.
// https://github.com/adafruit/Adafruit-Feather-RP2040-PCB
const mounts = [
  [2.54, 2.54],
  [2.54, 20.32],
  [48.26, 2.54],
  [48.26, 20.32],
]
const pads = [
  ...Array.from({ length: 12 }, (_, i) => [16.51 + i * 2.54, 1.21]),
  ...Array.from({ length: 16 }, (_, i) => [6.35 + i * 2.54, 21.59]),
]
const passives = [
  [5.7, 2],
  [5.7, 5, 90],
  [5.7, 18.4],
  [8, 16.8, 90],
  [8, 10.5, 90],
  [8.4, 13.6, 90],
  [14, 13.2],
  [15, 9],
  [15, 16.4, 90],
  [14.4, 18.7],
  [15.9, 5.6, 90],
  [18.4, 4.4],
  [19, 11.5, 90],
  [21.8, 4.4],
  [24.9, 4.4],
  [26.5, 6.7, 90],
  [28, 4.4],
  [27.4, 10, 90],
  [28.7, 10, 90],
  [27.9, 13.3, 90],
  [32.4, 17.1],
  [34, 5.2],
  [37.8, 5.4],
  [38.3, 17.6],
  [39.4, 15.2, 90],
  [40.9, 15.2, 90],
  [42.4, 15.2, 90],
  [44, 15.2, 90],
  [45.4, 9.6, 90],
  [45.4, 6.6, 90],
]
const outline =
  'M2.54 0H48.26Q50.8 0 50.8 2.54V20.32Q50.8 22.86 48.26 22.86H2.54Q0 22.86 0 20.32V2.54Q0 0 2.54 0Z'
const holes = mounts
  .map(([x, y]) => `M${x - 1.27} ${y}a1.27 1.27 0 1 0 2.54 0a1.27 1.27 0 1 0 -2.54 0`)
  .join('')

export function Feather() {
  const silver = '#bfc3c8'
  return (
    <svg
      className="art"
      role="img"
      aria-label="Feather RP2040 illustration"
      viewBox="-34 -22 68 44"
    >
      <g transform="rotate(-16) translate(-25.4 -11.43)">
        <path
          d="M0 20.32Q0 23.25 2.54 23.25H48.26Q50.8 23.25 50.8 20.32"
          fill="none"
          stroke="#101014"
          strokeWidth=".85"
        />
        <path
          d={outline + holes}
          fillRule="evenodd"
          fill="#28272f"
          stroke="#696973"
          strokeWidth=".16"
        />
        {mounts.map(([x, y], i) => (
          <circle
            key={i}
            cx={x}
            cy={y}
            r="1.57"
            fill="none"
            stroke={x < 10 ? '#eaba69' : '#777580'}
            strokeWidth={x < 10 ? 0.6 : 0.22}
          />
        ))}
        {pads.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r=".73" fill="#100f13" stroke="#ebc57c" strokeWidth=".48" />
        ))}
        {passives.map(([x, y, r = 0], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
            <rect x="-.91" y="-.42" width="1.82" height=".84" rx=".1" fill="#d4d2ca" />
            <rect x="-.49" y="-.43" width=".98" height=".86" fill={i % 3 ? '#997c5a' : '#141419'} />
          </g>
        ))}
        {/* USB-C shell, status LEDs and battery socket */}
        <rect
          x="-.95"
          y="6.93"
          width="8"
          height="9"
          rx=".55"
          fill={silver}
          stroke="#666975"
          strokeWidth=".16"
        />
        <path d="M-.4 7.1v8.6M.1 7.1v8.6M5 8h1.4m-1.4 6h1.4" stroke="#53565f" strokeWidth=".28" />
        <rect x="1" y="5" width="1.6" height=".85" fill="#e06b55" />
        <rect x="1" y="17" width="1.6" height=".85" fill="#e9bd73" />
        <rect x="6.95" y="-.2" width="7.95" height="6.3" rx=".32" fill="#e4e1d7" />
        <path
          d="M7.5 0v5.4h6.8V0M9.9 0v3.5m2-3.5V0"
          fill="none"
          stroke="#b1aea9"
          strokeWidth=".42"
        />
        <path d="M9.9 2v5.5m2-5.5v5.5" stroke="#8b897e" strokeWidth=".52" />
        {/* Power circuitry and NeoPixel */}
        {[
          [12, 10.7],
          [11.4, 13.4],
          [16.5, 11.9],
          [18.5, 7.4],
        ].map(([x, y], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <path d="M-1 -1.35v2.7M0 -1.35v2.7M1 -1.35v2.7" stroke="#c5c5c7" strokeWidth=".43" />
            <rect x="-1.5" y="-.85" width="3" height="1.7" rx=".15" fill="#131317" />
          </g>
        ))}
        <rect x="16" y="15.13" width="3.5" height="3.5" rx=".3" fill="#f3f1df" />
        <circle cx="17.75" cy="16.88" r="1.35" fill="#ddc998" />
        <circle cx="17.75" cy="16.88" r=".48" fill="#908a77" />
        {/* Debug header, crystal and RP2040 */}
        <rect
          x="20.95"
          y="8"
          width="4.45"
          height="9.15"
          rx=".4"
          stroke="#898895"
          strokeWidth=".2"
          fill="#17171d"
        />
        {Array.from({ length: 10 }, (_, i) => (
          <circle
            key={i}
            cx={22.54 + (i % 2) * 1.27}
            cy={10.03 + Math.floor(i / 2) * 1.27}
            r=".43"
            fill="#eac17e"
          />
        ))}
        <rect x="27.32" y="5.42" width="2" height="2.5" rx=".42" fill={silver} />
        <rect
          x="30.55"
          y="7.56"
          width="7.74"
          height="7.74"
          fill="none"
          stroke="#c8c5c1"
          strokeWidth=".62"
          strokeDasharray=".25 .25"
        />
        <rect
          x="30.92"
          y="7.93"
          width="7"
          height="7"
          rx=".21"
          fill="#15151a"
          stroke="#515159"
          strokeWidth=".15"
        />
        <circle cx="31.62" cy="8.63" r=".28" fill="#575761" />
        <text
          x="34.42"
          y="12"
          textAnchor="middle"
          fontFamily="Arial, sans-serif"
          fontSize="1.54"
          fontWeight="600"
          fill="#c5c5cb"
        >
          RP2040
        </text>
        {/* Flash, BOOTSEL and STEMMA QT */}
        {[6.2, 7.47, 8.74, 10.01].map((y) => (
          <path key={y} d={`M39.45 ${y}h5.6`} stroke="#c5c5c7" strokeWidth=".58" />
        ))}
        <rect x="40.3" y="5.55" width="4" height="5.1" rx=".22" fill="#111116" />
        <rect x="47.6" y="5.32" width="2.84" height="4.6" rx=".35" fill={silver} />
        <circle cx="49.02" cy="7.62" r="1.06" fill="#26242a" />
        <rect
          x="45.9"
          y="11.6"
          width="5"
          height="6"
          rx=".28"
          fill="#111116"
          stroke="#777781"
          strokeWidth=".2"
        />
        {[13.1, 14.1, 15.1, 16.1].map((y) => (
          <path key={y} d={`M45.2 ${y}h1.8`} stroke="#c6c4c1" strokeWidth=".46" />
        ))}
        <path d="M48 12.2h2.5v4.8H48" stroke="#45454b" fill="none" strokeWidth=".4" />
      </g>
    </svg>
  )
}
