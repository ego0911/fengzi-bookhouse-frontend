// SPDX-License-Identifier: AGPL-3.0-or-later
export function BookMark(props: { className?: string }) {
  return (
    <svg
      viewBox='0 0 48 40'
      fill='none'
      className={props.className}
      aria-hidden='true'
    >
      <path
        d='m3 7 1 28q10-3 20 1 9-4 20-1l1-28'
        fill='#ead1b2'
        stroke='#473328'
        strokeWidth='1.35'
      />
      <path
        d='M24 9Q16 3 6 5L6 32Q15 30 24 35Q33 30 42 32L42 5Q33 3 24 9Z'
        fill='#fff6e7'
        stroke='#483526'
        strokeWidth='1.55'
      />
      <path
        d='M24 9V34M8.8 7.8Q16 7 21.5 11M27 11Q32 7 39 8M9 28.5Q15 27.3 21.5 31M27 31Q34 27.5 39.5 28.5'
        stroke='#846044'
        strokeWidth='1.05'
      />
      <path d='M33 30q2.25-.75 4.8-.6v9l-2.5-1.6-2.3 2Z' fill='#c65a32' />
    </svg>
  )
}
