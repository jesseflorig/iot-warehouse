export function Dimmer() {
  return (
    <svg
      className="art"
      role="img"
      aria-label="MOSFET PWM dimmer illustration"
      viewBox="-222 -130 444 260"
    >
      <g transform="rotate(-16) translate(-165 -80)">
        <path
          fill="#204979"
          stroke="#55789b"
          strokeWidth="2"
          fillRule="evenodd"
          d="M7 0H323Q330 0 330 7V153Q330 160 323 160H7Q0 160 0 153V7Q0 0 7 0Z M10 21a14 14 0 1 0 28 0a14 14 0 1 0 -28 0 M10 139a14 14 0 1 0 28 0a14 14 0 1 0 -28 0"
        />
        <path
          stroke="#315b8b"
          strokeWidth="5"
          fill="none"
          d="M27 54H65L79 40H118M27 106H65L79 120H118M66 105V55M182 40H267M182 120H267"
        />
        {[0, 1].map((i) => (
          <g key={i} transform={`translate(0 ${i * 80})`}>
            <g
              transform={`translate(0 ${i ? 26 : 54})`}
              fill="#11151e"
              stroke="#e4bd79"
              strokeWidth="4"
            >
              <circle cx="16" r="8" />
              <circle cx="39" cy="-12" r="7" />
              <circle cx="39" cy="12" r="7" />
            </g>
            <rect x="108" y="12" width="99" height="56" rx="3" fill="#a8adb5" />
            <rect x="106" y="23" width="24" height="34" fill="#204979" />
            <rect x="119" y="7" width="66" height="66" rx="4" fill="#101116" />
            <rect x="122" y="9" width="60" height="60" rx="3" fill="#202127" />
            <circle cx="132" cy="19" r="4" fill="#101116" />
            {[17, 63].map((y) => (
              <g key={y}>
                <rect x="89" y={y - 7} width="19" height="14" rx="2" fill="#9098a2" />
                <rect x="95" y={y - 4} width="26" height="8" fill="#ced2d6" />
              </g>
            ))}
            <g transform={i ? 'translate(0 80) scale(1 -1)' : undefined}>
              <rect x="223" width="103" height="79" rx="3" fill="#124d80" stroke="#102e50" />
              <rect x="224" y="4" width="101" height="65" rx="2" fill="#2887c1" />
              <path d="M225 6H324M225 65H324" stroke="#58aad6" strokeWidth="3" />
              {[249, 300].map((x, j) => (
                <g key={x} transform={`translate(${x} 35) rotate(${[32, -24, 61, 15][2 * i + j]})`}>
                  <circle r="21" fill="#123751" />
                  <circle r="17" fill="#bfc3c8" />
                  <path d="M-16 0H16" stroke="#464b54" strokeWidth="5" />
                </g>
              ))}
            </g>
          </g>
        ))}
        {[33, 80, 127].map((y) => (
          <g key={y}>
            <rect x="61" y={y - 12} width="12" height="24" rx="2" fill="#bfc3c8" />
            <rect
              x="61"
              y={y - 7}
              width="12"
              height="14"
              fill={y === 127 ? '#e06050' : '#17181d'}
            />
          </g>
        ))}
      </g>
    </svg>
  )
}
