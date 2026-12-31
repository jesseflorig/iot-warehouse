// Single-channel module, control side on the left. Small part positions are approximate.
// https://manuals.plus/asin/B07XGZSYJV.pdf, pages 3–5
const silver = '#bfc3c8'

function TerminalBlock({ output = false }) {
  return (
    <g transform={output ? 'translate(350 85) rotate(180)' : undefined}>
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(0 ${5 + i * 25})`}>
          <rect width="38" height="25" rx="1.6" fill="#4b974e" stroke="#265b35" />
          <path d="M4 2v21" stroke="#78bb70" strokeWidth="3" />
          <circle cx="21" cy="12.5" r="10" fill="#245a38" />
          <circle cx="21" cy="12.5" r="7.7" fill={silver} />
          <path d="M16 17.5l10-10" stroke="#555b61" strokeWidth="2.5" />
        </g>
      ))}
    </g>
  )
}

export function RelayModule() {
  const holes = [54, 296].flatMap((x) => [13, 72].map((y) => [x, y]))
  const board =
    'M4 0H346Q350 0 350 4V81Q350 85 346 85H4Q0 85 0 81V4Q0 0 4 0Z' +
    holes.map(([x, y]) => `M${x - 7} ${y}a7 7 0 1 0 14 0a7 7 0 1 0 -14 0`).join('')
  return (
    <svg
      className="art"
      role="img"
      aria-label="3.3V single-channel relay module"
      viewBox="-218 -125 436 250"
    >
      <g transform="rotate(-16) translate(-175 -42.5)">
        <path d={board} fill="#24252a" fillRule="evenodd" stroke="#65656b" strokeWidth="1.2" />
        {holes.map(([x, y]) => (
          <circle
            key={x + '-' + y}
            cx={x}
            cy={y}
            r="8.5"
            fill="none"
            stroke="#d6af65"
            strokeWidth="2"
          />
        ))}
        <TerminalBlock />
        <TerminalBlock output />
        {/* Supply jumpers and indicator */}
        {[30, 46].map((y) => (
          <g key={y}>
            <rect x="48" y={y} width="26" height="13" rx="2" fill="#15151a" stroke="#606168" />
            {[55, 67].map((x) => (
              <rect key={x} x={x - 2} y={y + 4} width="4" height="4" fill="#e4bd79" />
            ))}
          </g>
        ))}
        <rect x="80" y="9" width="18" height="9" rx="1" fill={silver} />
        <rect x="84" y="9" width="10" height="9" fill="#dd5149" />
        {/* Optocoupler and driver */}
        {[107, 120].map((x) => (
          <path key={x} d={`M${x} 21v43`} stroke={silver} strokeWidth="4" />
        ))}
        <rect x="99" y="30" width="29" height="25" rx="2" fill="#101115" stroke="#55565b" />
        <circle cx="104" cy="35" r="1.6" fill="#696a70" />
        <text
          x="113.5"
          y="46"
          textAnchor="middle"
          fontFamily="Arial, sans-serif"
          fontSize="7"
          fill="#c5c5cb"
        >
          EL817
        </text>
        {[
          [86, 33],
          [86, 51],
          [86, 69],
          [144, 16],
          [144, 69],
          [170, 69],
        ].map(([x, y]) => (
          <g key={x + '-' + y}>
            <rect x={x - 7} y={y - 3.5} width="14" height="7" rx="1" fill={silver} />
            <rect x={x - 4} y={y - 3.5} width="8" height="7" fill="#876f55" />
          </g>
        ))}
        <path d="M140 29v13m12-13v13m-6 0v13" stroke={silver} strokeWidth="4" />
        <rect x="136" y="35" width="20" height="14" rx="1" fill="#111216" />
        <path d="M173 13v41" stroke={silver} strokeWidth="6" />
        <rect x="167" y="20" width="12" height="27" rx="2" fill="#111216" />
        <path d="M167 25h12" stroke="#92969b" strokeWidth="3" />
        {/* Blue Songle relay case */}
        <rect
          x="189"
          y="4"
          width="94"
          height="77"
          rx="3"
          fill="#166fba"
          stroke="#4295d5"
          strokeWidth="1.5"
        />
        <rect x="193" y="8" width="86" height="69" rx="2" fill="none" stroke="#135e9e" />
        <circle cx="271" cy="16" r="3.6" fill="#135e9e" />
        <text
          x="236"
          y="46"
          textAnchor="middle"
          fill="#e5eef6"
          fontFamily="Arial, sans-serif"
          fontWeight="600"
          fontSize="9"
        >
          SRD-DC03V-SL-C
        </text>
      </g>
    </svg>
  )
}
