export function MiniPir({
  compact = false,
  generic = false,
}: {
  compact?: boolean
  generic?: boolean
}) {
  return (
    <svg
      className="art"
      role="img"
      aria-label={
        generic
          ? 'Generic PIR module illustration'
          : compact
            ? 'Compact PIR motion sensor'
            : 'Mini PIR motion sensor illustration'
      }
      viewBox="-222 -130 444 260"
    >
      <g transform="rotate(-16)">
        <rect
          x={generic ? -126 : compact ? -120 : -136}
          y="-78"
          width={generic ? 252 : compact ? 195 : 211}
          height="156"
          rx="10"
          fill="#20554b"
          stroke="#52887a"
          strokeWidth="2"
        />
        {!generic &&
          [-39, 0, 39].map((y) => (
            <g key={y}>
              <rect x="51" y={y - 5} width="99" height="10" rx="2" fill="#e4bd79" />
              <rect x="61" y={y - 19} width="34" height="38" rx="4" fill="#191a20" />
              <rect x="37" y={y - 9} width="21" height="18" rx="3" fill="#bfc3c8" />
            </g>
          ))}
        <g
          transform={
            generic
              ? 'translate(0 0)'
              : compact
                ? 'translate(-39 0) scale(1.04)'
                : 'translate(-54 0)'
          }
        >
          <circle r="74" fill="#bfc3c8" />
          <circle r="69" fill="#ebedea" />
          {[0, 1].map((ring) =>
            Array.from({ length: ring ? 14 : 7 }, (_, i) => (
              <path
                key={i}
                transform={`rotate(${(i * 360) / (ring ? 14 : 7)}) translate(0 ${ring ? -52 : -27})`}
                d="M0 -13L11 -6V6L0 13L-11 6V-6Z"
                fill={i % 2 ? '#d8dddc' : '#e0e4e2'}
                stroke="#f6f7f6"
              />
            )),
          )}
          <circle r="13" fill="#fff" />
        </g>
      </g>
    </svg>
  )
}
