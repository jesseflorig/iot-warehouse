// Bare MAX-M10S package, top view. Dimensions in tenths of a millimetre.
// https://content.u-blox.com/sites/default/files/MAX-M10S_DataSheet_UBX-20035208.pdf
export function MaxM10S() {
  return (
    <svg
      className="art"
      role="img"
      aria-label="MAX-M10S-00B-01 GNSS receiver"
      viewBox="-122 -76 244 152"
    >
      <g transform="rotate(-16) translate(-48.5 -50.5)">
        <rect width="97" height="101" rx="1" fill="#25272b" stroke="#58595e" />
        {[0, 97].map((x) => (
          <g key={x} transform={`translate(${x} 0) scale(${x ? -1 : 1} 1)`}>
            {Array.from({ length: 9 }, (_, i) => {
              const width = i === 0 || i === 8 ? 7 : 8
              return (
                <path
                  key={i}
                  transform={`translate(0 ${6.5 + 11 * i})`}
                  d={`M0 -${width / 2}H7V${width / 2}H0V2.2a2.2 2.2 0 0 0 0 -4.4Z`}
                  fill="#e4bd79"
                />
              )
            })}
          </g>
        ))}
        <rect x="7.5" y="3" width="82" height="95" rx="4" fill="#bfc3c8" stroke="#797f85" />
        <rect x="11" y="6.5" width="75" height="88" rx="3" stroke="#979ca2" fill="none" />
        <circle cx="17" cy="13" r="2.5" fill="#45494f" />
        <text
          x="48.5"
          y="54"
          fontFamily="Arial, sans-serif"
          fontSize="11"
          fontWeight="600"
          textAnchor="middle"
          fill="#30343a"
        >
          MAX-M10S
        </text>
      </g>
    </svg>
  )
}
