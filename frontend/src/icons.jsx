import React from 'react'

const shapes = {
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.7" />
      <rect x="14" y="3" width="7" height="7" rx="1.7" />
      <rect x="3" y="14" width="7" height="7" rx="1.7" />
      <rect x="14" y="14" width="7" height="7" rx="1.7" />
    </>
  ),
  poll: (
    <>
      <path d="M5 12V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7M3 13v6a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-6ZM9 8.5l2 2 4-4M7 17h10" />
    </>
  ),
  transfer: <path d="M3 7h17m-4-4 4 4-4 4m5 6H4m4-4-4 4 4 4" />,
  add: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <path d="M12 8v8M8 12h8" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  remove: <path d="m6 6 12 12M6 18 18 6" />,
  down: <path d="m6 9 6 6 6-6" />,
  exit: <path d="M11 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h6m-2-9h12m-5-5 5 5-5 5" />,
  refresh: <path d="M20 5v5h-5M4 19v-5h5m-5-4A8.3 8.3 0 0 1 20 9m0 5A8.3 8.3 0 0 1 4 15" />,
  wallet: (
    <>
      <path d="M17 7V5a1 1 0 0 0-1.3-1L5 6a2.5 2.5 0 0 0-2 2.5v9a2.5 2.5 0 0 0 2.5 2.5H19a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2H5" />
      <path d="M21 11h-4a2.5 2.5 0 0 0 0 5h4M17 13.5h.2" />
    </>
  ),
  lock: (
    <>
      <rect x="4" y="10" width="16" height="11" rx="3" />
      <path d="M7 10V7a5 5 0 0 1 10 0v3M12 14v3" />
    </>
  ),
  block: <path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5" />,
  contract: (
    <>
      <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6zm0 0v6h6M8 13h8m-8 4h5" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20a7.65 6.3 0 0 1 15 0" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2 20a7 6.5 0 0 1 14 0M16 5a3.5 3.5 0 0 1 0 6.5M18 14a6 6 0 0 1 4 6" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M7 3v4m10-4v4M3 10h18m-14 4h.3m4.5 0h.3m4.5 0h.3M7 17.4h.3m4.5 0h.3" />
    </>
  ),
  time: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5m0-9v.4" />
    </>
  ),
  sort: <path d="M4 6h16M4 12h11M4 18h6" />,
  check: <path d="m5 12 4.5 4.5L19 7" />,
  verify: (
    <>
      <path d="m12 2 8 3v6c0 5-3 8-8 11-5-3-8-6-8-11V5z" />
      <path d="m8.6 11.6 2.3 2.3 4.7-5" />
    </>
  ),
  trophy: (
    <path d="M7 4h10v5c0 3-2 6-5 6S7 12 7 9zM7 6H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4m-5 3v5m-4 0h8" />
  ),
  ethereum: (
    <g stroke="none" fill="currentColor">
      <path d="M12 1 5 12l7 4 7-4zM5 13.7 12 23l7-9.3-7 4z" />
      <path fill="#897af8" opacity=".5" d="M12 1v15l7-4zM12 17.7V23l7-9.3z" />
      <path fill="#291b8b" opacity=".25" d="m5 12 7-3 7 3-7 4Z" />
    </g>
  ),
}
export function Icon({ name, size = 20 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {shapes[name]}
    </svg>
  )
}
export function Brand() {
  return (
    <div className="brand">
      <svg width="37" height="37" viewBox="0 0 40 40" aria-hidden="true">
        <path
          d="M10 19.8 17.3 27 30 13.4"
          stroke="#10100f"
          strokeWidth="4.3"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <circle cx="12.7" cy="12.2" r="2.45" fill="#10100f" />
        <circle cx="27.3" cy="27.8" r="2.45" fill="#10100f" />
      </svg>
    </div>
  )
}
