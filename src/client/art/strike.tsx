export function Strike() {
  return (
    <svg
      className="art"
      role="img"
      aria-label="Electric door strike illustration"
      viewBox="-222 -130 444 260"
    >
      <g transform="rotate(-16)">
        <path
          fill="#bfc3c8"
          stroke="#858a91"
          strokeWidth="2"
          fillRule="evenodd"
          d="M-167 -67H167Q172 -67 172 -62V62Q172 67 167 67H-167Q-172 67 -172 62V-62Q-172 -67 -167 -67Z M-151 0a10 10 0 1 0 20 0a10 10 0 1 0 -20 0 M131 0a10 10 0 1 0 20 0a10 10 0 1 0 -20 0"
        />
        {[-141, 141].map((x) => (
          <circle key={x} cx={x} r="14" stroke="#868c93" strokeWidth="7" fill="none" />
        ))}
        <rect x="-89" y="-57" width="178" height="116" rx="5" fill="#30323a" />
        <rect x="-80" y="-52" width="160" height="57" rx="3" fill="#191b21" />
        <path d="M-79 0H79V68H-79Z" fill="#9198a1" />
        <rect x="-77" y="7" width="154" height="46" rx="3" fill="#cdd1d6" />
        <path d="M-77 53H77V64H-77Z" fill="#757c85" />
        {[-106, 106].map((x) => (
          <g key={x}>
            {[-41, 41].map((y) => (
              <g key={y} transform={`translate(${x} ${y}) rotate(30)`}>
                <circle r="9" fill="#858b93" />
                <path stroke="#393d43" strokeWidth="3" d="M-6 0H6M0 -6V6" />
              </g>
            ))}
          </g>
        ))}
      </g>
    </svg>
  )
}
