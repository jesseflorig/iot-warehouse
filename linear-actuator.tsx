export function LinearActuator() {
  return (
    <svg
      className="art"
      role="img"
      aria-label="Illustrative long-stroke electric linear actuator"
      viewBox="-222 -130 444 260"
    >
      <g transform="rotate(-16) translate(0 -18)">
        <rect x="-148" y="-9" width="327" height="18" fill="#bfc3c8" />
        <rect x="-137" y="-17" width="238" height="34" fill="#969da6" />
        <rect x="-139" y="-12" width="238" height="23" fill="#ced2d6" />
        <rect x="94" y="-18" width="16" height="36" rx="3" fill="#35383e" />
        <rect x="-133" y="21" width="44" height="60" rx="5" fill="#a3a9b0" />
        <rect x="-133" y="71" width="44" height="12" rx="3" fill="#303238" />
        <rect
          x="-155"
          y="-24"
          width="77"
          height="56"
          rx="9"
          fill="#32353b"
          stroke="#555a63"
          strokeWidth="2"
        />
        {[-145, -88].map((x) =>
          [-14, 21].map((y) => <circle key={x + ',' + y} cx={x} cy={y} r="3" fill="#bfc3c8" />),
        )}
        {[-182, 182].map((x) => (
          <g key={x}>
            <rect
              x={x < 0 ? -182 : 162}
              y="-10"
              width={x < 0 ? 27 : 20}
              height="20"
              fill="#90969e"
            />
            <circle cx={x} r="10" fill="#90969e" />
            <circle cx={x} r="5" fill="#17181d" />
          </g>
        ))}
      </g>
    </svg>
  )
}
