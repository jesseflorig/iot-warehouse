function Contacts({ count, x, y }: { count: number; x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {Array.from({ length: count }, (_, i) => (
        <rect key={i} x="0" y={i * 5} width="19" height="3" fill="#e4bd79" />
      ))}
    </g>
  )
}
export function DisplayKitArt({ id }: { id: string }) {
  const panel = id === 'gdey029t94-ft01'
  const adapter = id === 'stm32-t01'
  return (
    <svg
      className="art"
      role="img"
      aria-label={panel ? '2.9-inch touch e-paper display' : id.toUpperCase() + ' illustration'}
      viewBox="-222 -130 444 260"
    >
      <g transform="rotate(-16)">
        {panel ? (
          <>
            {[-64, -32, 10].map((y, i) => (
              <g key={y}>
                <rect
                  x="119"
                  y={y}
                  width="64"
                  height={i === 2 ? 120 : 30}
                  fill="#bb742b"
                  transform={i === 2 ? 'translate(0 5) scale(1 .43)' : undefined}
                />
                <g transform={i === 2 ? 'translate(0 5) scale(1 .43)' : undefined}>
                  <Contacts x={164} y={y + 1} count={i === 2 ? 24 : 6} />
                </g>
              </g>
            ))}
            <rect
              x="-180"
              y="-70"
              width="302"
              height="140"
              rx="4"
              fill="#24262c"
              stroke="#747780"
            />
            <rect x="-170" y="-62" width="256" height="124" rx="2" fill="#bbbdb5" />
            <rect x="-165" y="-57" width="246" height="114" fill="#e1e3d8" />
            <text
              x="-42"
              y="18"
              textAnchor="middle"
              fontFamily="monospace"
              fontSize="50"
              fontWeight="bold"
              fill="#383c37"
            >
              2.9″
            </text>
          </>
        ) : (
          <g transform={adapter ? 'scale(.78)' : 'scale(1.32)'}>
            <rect
              x="-120"
              y={adapter ? -115 : -62}
              width="240"
              height={adapter ? 230 : 124}
              rx="6"
              fill="#254d68"
              stroke="#648498"
              strokeWidth="2"
            />
            {(adapter ? [-93, 54] : [-15]).map((y) => (
              <g key={y} transform={`translate(81 ${y})`}>
                <rect
                  x="-3"
                  y="-5"
                  width="35"
                  height={y === -93 ? 130 : 40}
                  rx="2"
                  fill="#dedad0"
                />
                <Contacts x={-8} y={0} count={y === -93 ? 24 : 6} />
                <rect x="12" y="-2" width="16" height={y === -93 ? 124 : 34} fill="#191c22" />
              </g>
            ))}
            {Array.from({ length: adapter ? 16 : 4 }, (_, i) => (
              <g key={i} transform={`translate(-98 ${(i - (adapter ? 7.5 : 1.5)) * 13})`}>
                <rect x="-7" y="-7" width="14" height="14" fill="#17181c" />
                <rect x="-3" y="-3" width="6" height="6" fill="#e4bd79" />
              </g>
            ))}
            <rect
              x="-61"
              y="-32"
              width="44"
              height="44"
              rx="5"
              fill="#363943"
              stroke="#18191e"
              strokeWidth="4"
            />
            {[-34, -10, 14].map((y) => (
              <g key={y} transform={`translate(6 ${y})`}>
                <rect width="30" height="13" fill="#bec3cc" />
                <rect x="6" width="18" height="13" fill={y === -10 ? '#16171d' : '#be966c'} />
              </g>
            ))}
            {adapter &&
              [-80, 58].map((y) => (
                <g key={y} transform={`translate(-54 ${y})`}>
                  <rect width="57" height="23" fill="#bfc3c8" />
                  <rect x="8" width="41" height="23" fill="#191b21" />
                </g>
              ))}
          </g>
        )}
      </g>
    </svg>
  )
}
