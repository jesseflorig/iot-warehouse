// GY-302 component side, in tenths of a millimetre. Passive placement is approximate.
// https://www.handsontec.com/dataspecs/sensor/BH1750%20Light%20Sensor.pdf
const pads = Array.from({ length: 5 }, (_, i) => 69.5 + (i - 2) * 25.4)
const mounts = [26, 113]
const holes = [...pads.map((y) => [14, y, 5.2]), ...mounts.map((y) => [159, y, 15])]
const outline =
  'M3 0H182Q185 0 185 3V136Q185 139 182 139H3Q0 139 0 136V3Q0 0 3 0Z' +
  holes
    .map(([x, y, r]) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`)
    .join('')

export function BH1750() {
  const silver = '#bfc3c8'
  return (
    <svg
      className="art"
      role="img"
      aria-label="GY-302 BH1750 light sensor illustration"
      viewBox="-170 -110 340 220"
    >
      <g transform="rotate(-16) translate(-92.5 -69.5)">
        <path d={outline} fillRule="evenodd" fill="#19558f" stroke="#497eb1" strokeWidth="1.5" />
        {pads.map((y) => (
          <circle key={y} cx="14" cy={y} r="7.5" fill="none" stroke="#e4bd79" strokeWidth="4.6" />
        ))}
        {mounts.map((y) => (
          <circle key={y} cx="159" cy={y} r="16" fill="none" stroke="#7496b6" strokeWidth="2" />
        ))}
        {/* Three-lead regulator */}
        <path d="M51 30v12m19-12v12M60.5 11v12" stroke={silver} strokeWidth="6" />
        <rect x="45" y="18" width="31" height="17" rx="2" fill="#161920" />
        {[
          [94, 26],
          [116, 26],
          [51, 65],
          [51, 84],
          [51, 111],
          [73, 111],
          [95, 111],
          [117, 111],
        ].map(([x, y], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <rect x="-9" y="-5" width="18" height="10" rx="1" fill={silver} />
            <rect x="-5" y="-5" width="10" height="10" fill={i < 3 ? '#bc9f76' : '#1c2027'} />
          </g>
        ))}
        {/* Exposed optical window and sensor contacts */}
        {[88, 98, 108].map((x) => (
          <path key={x} d={`M${x} 55v29`} stroke={silver} strokeWidth="5" />
        ))}
        <rect x="82" y="60" width="32" height="19" rx="2" fill="#141821" stroke="#828b99" />
        <rect x="86" y="63" width="24" height="13" rx="1" fill="#696778" />
        <rect x="90" y="65" width="12" height="9" fill="#242337" />
        <path d="M105 65v9" stroke="#dab97f" strokeWidth="2" />
      </g>
    </svg>
  )
}
