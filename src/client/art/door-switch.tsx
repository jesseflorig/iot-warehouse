export function DoorSwitch() {
  return (
    <svg
      className="art"
      role="img"
      aria-label="Illustrative cabinet door plunger switch"
      viewBox="-222 -130 444 260"
    >
      <g transform="rotate(-16)">
        <rect
          x="90"
          y="-23"
          width="79"
          height="46"
          rx="12"
          fill="#bfc3c8"
          stroke="#84878a"
          strokeWidth="2"
        />
        <rect x="94" y="-32" width="39" height="64" rx="5" fill="#a1a3a8" />
        <rect x="-169" y="-63" width="288" height="126" rx="15" fill="#cbccca" />
        <rect x="-164" y="-58" width="278" height="116" rx="12" fill="#f2f1eb" />
        <path d="M-83 -57V57" stroke="#bbbdbb" strokeWidth="3" />
        {[-125, 76].map((x) => (
          <g key={x}>
            <circle cx={x} r="19" fill="#c1c2c0" />
            <circle cx={x} r="14" fill="#e1e1dc" />
            <path d={`M${x - 6} 0h12M${x} -6v12`} stroke="#909399" strokeWidth="3" />
          </g>
        ))}
      </g>
    </svg>
  )
}
