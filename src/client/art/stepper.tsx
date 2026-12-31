export function Stepper() {
  return (
    <svg
      className="art"
      role="img"
      aria-label="NEMA 17 stepper motor with D-shaft"
      viewBox="-222 -130 444 260"
    >
      <g transform="rotate(-16)">
        {['#18191c', '#4eaa83', '#db5452', '#498ad2'].map((stroke, i) => (
          <path
            key={stroke}
            d={`M-106 ${i * 6} C-150 ${i * 6} -130 ${i * 6 - 44} -184 ${i * 6 - 44}`}
            stroke={stroke}
            strokeWidth="5"
            fill="none"
          />
        ))}
        <rect x="-120" y="-10" width="14" height="39" rx="2" fill="#dedbd2" />
        <rect
          x="-110"
          y="-83"
          width="192"
          height="166"
          rx="7"
          fill="#bfc3c8"
          stroke="#626368"
          strokeWidth="2"
        />
        <path d="M-106 -67H82M-106 67H82" stroke="#959ba2" strokeWidth="3" />
        <rect x="-81" y="-84" width="126" height="168" rx="2" fill="#24262c" />
        <path d="M-81 -67H45M-81 67H45" stroke="#393c44" strokeWidth="3" />
        {Array.from({ length: 20 }, (_, i) => (
          <path key={i} d={`M${-77 + i * 6} -82v164`} stroke="#1c1e24" strokeWidth="1.5" />
        ))}
        <rect x="82" y="-44" width="8" height="88" rx="2" fill="#8a909a" />
        <rect x="90" y="-10" width="88" height="20" rx="2" fill="#bfc3c8" />
        <path d="M118 -9h60v7h-60z" fill="#9299a1" />
        <rect x="-115" y="-16" width="16" height="50" rx="2" fill="#d9d6cc" />
      </g>
    </svg>
  )
}
