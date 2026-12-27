// SPDX-License-Identifier: AGPL-3.0-or-later
import { Moon, Sun } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import moonPoster from '@/components/bookhouse/moon.webp'
import dayArt from '@/components/bookhouse/scene.png'
import { useTheme } from '@/context/theme-provider'

export type BreezeTriggerPayload = {
  id: number
  originX: number
  originY: number
  toNight: boolean
}

type DayNightToggleProps = {
  onBreezeToggle?: (payload: BreezeTriggerPayload) => void
}

export function DayNightToggle({ onBreezeToggle }: DayNightToggleProps) {
  const { t } = useTranslation()
  const { resolvedTheme, setTheme } = useTheme()
  const isNight = resolvedTheme === 'dark'
  const buttonRef = useRef<HTMLButtonElement>(null)
  const [burstId, setBurstId] = useState(0)

  // Warm the alternate backdrop illustration so the feathered breeze dissolve has no blank frame.
  useEffect(() => {
    const img = new Image()
    img.decoding = 'async'
    img.src = isNight ? dayArt : moonPoster
  }, [isNight])

  const handleToggle = () => {
    const nextTheme = isNight ? 'light' : 'dark'
    const nextNight = nextTheme === 'dark'
    const reduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    setTheme(nextTheme)

    if (reduced || typeof window === 'undefined') return

    const rect = buttonRef.current?.getBoundingClientRect()
    const hasRect = Boolean(rect && rect.width > 0 && rect.height > 0)
    const originX =
      hasRect && rect ? rect.left + rect.width / 2 : window.innerWidth - 48
    const originY = hasRect && rect ? rect.top + rect.height / 2 : 36

    setBurstId((n) => n + 1)
    onBreezeToggle?.({
      id: Date.now() + Math.floor(Math.random() * 1000),
      originX,
      originY,
      toNight: nextNight,
    })
  }

  return (
    <button
      ref={buttonRef}
      type='button'
      onClick={handleToggle}
      aria-label={t('Toggle theme')}
      aria-pressed={isNight}
      title={isNight ? t('Light') : t('Dark')}
      data-slot='auth-day-night-toggle'
      data-mode={isNight ? 'night' : 'day'}
      className='bh-celestial-toggle focus-visible:outline-ring relative inline-flex h-10 w-[4.6rem] shrink-0 cursor-pointer items-center rounded-full p-1 transition-all duration-500 focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-95'
    >
      {/* Ambient Bookhouse sky details inside the pill track */}
      <span aria-hidden='true' className='bh-celestial-sky'>
        <span className='bh-celestial-stars'>
          <svg viewBox='0 0 24 24' fill='currentColor'>
            <path d='M12 1C10.5 9.5 9.5 10.5 1 12c8.5 1.5 9.5 2.5 11 11 1.5-8.5 2.5-9.5 11-11-8.5-1.5-9.5-2.5-11-11Z' />
          </svg>
          <svg viewBox='0 0 24 24' fill='currentColor'>
            <path d='M12 1C10.5 9.5 9.5 10.5 1 12c8.5 1.5 9.5 2.5 11 11 1.5-8.5 2.5-9.5 11-11-8.5-1.5-9.5-2.5-11-11Z' />
          </svg>
          <i />
        </span>
        <span className='bh-celestial-clouds'>
          <i />
          <i />
        </span>
      </span>

      {/* Sliding Sun / Moon thumb */}
      <span aria-hidden='true' className='bh-celestial-thumb'>
        <Sun className='bh-celestial-sun size-4' strokeWidth={2.1} />
        <Moon className='bh-celestial-moon size-4' strokeWidth={2.1} />
      </span>

      {/* Wind-chime starlight pulse on click */}
      {burstId > 0 && (
        <span key={burstId} aria-hidden='true' className='bh-celestial-burst' />
      )}
    </button>
  )
}
