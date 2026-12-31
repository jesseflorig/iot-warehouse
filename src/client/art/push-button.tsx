export function PushButton() {
  return (
    <svg
      className="art"
      role="img"
      aria-label="Flat-head stainless steel momentary push button, side view"
      viewBox="-222 -130 444 260"
    >
      <g transform="rotate(-16)">
        {[-40, 40].map((y) => (
          <g key={y} transform={`translate(105 ${y})`}>
            <rect x="-8" y="-15" width="50" height="30" rx="3" fill="#c4a46b" />
            <circle cx="23" r="13" fill="#c7cbd0" stroke="#6b7078" strokeWidth="2" />
            <path d="M14 -5L32 5" stroke="#464951" strokeWidth="4" />
          </g>
        ))}
        <rect
          x="50"
          y="-68"
          width="58"
          height="136"
          rx="6"
          fill="#24262c"
          stroke="#53555a"
          strokeWidth="2"
        />
        <rect x="-99" y="-78" width="165" height="156" rx="3" fill="#bfc3c8" />
        {Array.from({ length: 14 }, (_, i) => (
          <path key={i} d={`M${-47 + i * 8} -77l7 154`} stroke="#848990" strokeWidth="3" />
        ))}
        <rect x="-99" y="-84" width="10" height="168" rx="4" fill="#191a20" />
        <rect x="-85" y="-92" width="30" height="184" rx="3" fill="#999fa7" />
        <rect x="-85" y="-48" width="30" height="96" fill="#d7dade" />
        <rect
          x="-131"
          y="-95"
          width="31"
          height="190"
          rx="5"
          fill="#d4d7da"
          stroke="#8a919a"
          strokeWidth="2"
        />
        <rect x="-134" y="-63" width="6" height="126" rx="2" fill="#a4aab1" />
      </g>
    </svg>
  )
}
