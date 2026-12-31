// Bare DHT22, front face. The long axis follows the catalog's −16° tilt.
export function DHT22() {
  return (
    <svg
      className="art"
      role="img"
      aria-label="Standalone four-lead DHT22 sensor"
      viewBox="-184 -116 368 232"
    >
      <g transform="rotate(-16)">
        {[-38.1, -12.7, 12.7, 38.1].map((y) => (
          <path
            key={y}
            transform={`translate(0 ${y})`}
            fill="#bfc3c8"
            d="M45 -5H68L73 -2.8H139V2.8H73L68 5H45Z"
          />
        ))}
        {/* Moulded mounting tab with a through hole */}
        <path
          fill="#deded9"
          fillRule="evenodd"
          stroke="#bfc0bd"
          strokeWidth="1.4"
          d="M-76 -56H-103L-134 -30Q-139 -26 -139 -20V20Q-139 26 -134 30L-103 56H-76Z
             M-130 0a15 15 0 1 0 30 0a15 15 0 1 0 -30 0"
        />
        <circle cx="-115" cy="0" r="18" fill="none" stroke="#f5f5f1" strokeWidth="2" />
        <rect
          x="-92"
          y="-60"
          width="150"
          height="120"
          rx="5"
          fill="#efefeb"
          stroke="#c8c9c6"
          strokeWidth="2"
        />
        <rect x="-84" y="-52" width="133" height="104" rx="3" fill="#dedfdb" />
        {Array.from({ length: 9 }, (_, row) =>
          [-34, 0, 34].map((y) => (
            <rect
              key={row + ':' + y}
              x={-80 + row * 14.6}
              y={y - 14}
              width="8.5"
              height="28"
              rx="1.5"
              fill="#35393c"
              stroke="#bfc2be"
              strokeWidth="1.2"
            />
          )),
        )}
      </g>
    </svg>
  )
}
