// SPDX-License-Identifier: AGPL-3.0-or-later
import { ArrowLeft } from 'lucide-react'

import { cn } from '@/lib/utils'

/** Decorative part of the existing brand link. Keep a single tab stop. */
export function HomeArrow({ compact = false }: { compact?: boolean }) {
  return (
    <span
      data-slot='home-arrow'
      aria-hidden='true'
      className={cn(
        'inline-flex shrink-0 items-center justify-center border border-[#785534]/25 bg-[#fffaf1] text-[#3d3026] shadow-sm transition-colors group-hover:bg-[#f7e3c7] group-active:bg-[#f1d6b5]',
        'dark:border-white/20 dark:bg-[#364154] dark:text-[#fffaf0] dark:group-hover:bg-[#49576c] dark:group-active:bg-[#59687e]',
        compact
          ? 'size-8 rounded-[9px] sm:size-9 sm:rounded-[10px]'
          : 'size-11 rounded-xl sm:size-12 sm:rounded-[13px]'
      )}
    >
      <ArrowLeft
        strokeWidth={1.7}
        className={compact ? 'size-6' : 'size-7 sm:size-8'}
      />
    </span>
  )
}
