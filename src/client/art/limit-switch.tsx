export function LimitSwitch() {
  return (
    <svg
      className="art"
      role="img"
      aria-label="SS-5GL straight lever switch with three solder lugs"
      viewBox="-222 -130 444 260"
    >
      <g transform="rotate(-16) scale(.9)">
        {[-146, -4, 133].map((x) => (
          <path
            key={x}
            transform={`translate(${x} 42)`}
            fill="#c5b38b"
            fillRule="evenodd"
            d="M-13 -10H13V39L8 44H-8L-13 39Z M-7 27a7 7 0 1 0 14 0a7 7 0 1 0 -14 0"
          />
        ))}
        <rect x="-70" y="-67" width="28" height="25" rx="6" fill="#ba453e" />
        <path
          d="M-116 -40V-60L159 -90"
          fill="none"
          stroke="#bfc3c8"
          strokeWidth="6"
          strokeLinejoin="round"
        />
        <path
          fill="#24262c"
          stroke="#565960"
          strokeWidth="2"
          fillRule="evenodd"
          d="M-153 -50H153Q161 -50 161 -42V40Q161 48 153 48H-153Q-161 48 -161 40V-42Q-161 -50 -153 -50Z M-99 6a20 20 0 1 0 40 0a20 20 0 1 0 -40 0 M56 6a19 19 0 1 0 38 0a19 19 0 1 0 -38 0"
        />
        <path stroke="#383a40" strokeWidth="4" fill="none" d="M-150 -38H150V36H-150Z" />
        {[-130, 130].map((x) => (
          <circle key={x} cx={x} cy="-17" r="8" fill="#484a50" />
        ))}
      </g>
    </svg>
  )
}
