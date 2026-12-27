/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import { Link } from '@tanstack/react-router'
import { Sparkle } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { BookMark } from '@/components/bookhouse/book-mark'
import { BookhouseScene } from '@/components/bookhouse/bookhouse-scene'
import { HomeArrow } from '@/components/bookhouse/home-arrow'
import moonPoster from '@/components/bookhouse/moon.webp'
import dayArt from '@/components/bookhouse/scene.png'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useTheme } from '@/context/theme-provider'
import { useSystemConfig } from '@/hooks/use-system-config'

import {
  BREEZE_DURATION_MS,
  createBreezeScene,
  renderBreezeTransition,
} from './components/breeze-transition'
import {
  DayNightToggle,
  type BreezeTriggerPayload,
} from './components/day-night-toggle'

import './auth-layout.css'

type AuthLayoutProps = {
  children: React.ReactNode
}

export function AuthLayout({ children }: AuthLayoutProps) {
  const { t } = useTranslation()
  const { systemName, logo, loading } = useSystemConfig()
  const { resolvedTheme } = useTheme()
  const [breeze, setBreeze] = useState<BreezeTriggerPayload | null>(null)
  const breezeCanvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!breeze) return
    const canvas = breezeCanvasRef.current
    const ctx = canvas?.getContext('2d')
    let frame = 0

    const doneTimer = window.setTimeout(() => {
      setBreeze((current) => (current?.id === breeze.id ? null : current))
    }, BREEZE_DURATION_MS + 40)

    if (!canvas || !ctx) {
      return () => window.clearTimeout(doneTimer)
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const width = window.innerWidth || 1280
    const height = window.innerHeight || 800
    canvas.width = Math.max(1, Math.round(width * dpr))
    canvas.height = Math.max(1, Math.round(height * dpr))
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const scene = createBreezeScene(
      width,
      height,
      breeze.originX,
      breeze.originY,
      breeze.toNight,
      breeze.id
    )
    const start = performance.now()

    const tick = (now: number) => {
      const progress = (now - start) / BREEZE_DURATION_MS
      renderBreezeTransition(ctx, scene, width, height, progress)
      if (progress < 1) {
        frame = requestAnimationFrame(tick)
      }
    }
    frame = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(doneTimer)
    }
  }, [breeze])

  let breezeDirection: 'to-night' | 'to-day' | undefined
  if (breeze) {
    breezeDirection = breeze.toNight ? 'to-night' : 'to-day'
  }

  return (
    <div
      data-breeze-turn={breezeDirection}
      className='bh-auth-root relative isolate bg-(--bh-paper) text-(--bh-ink) transition-[background-color] duration-500'
    >
      <div
        aria-hidden='true'
        className='pointer-events-none fixed inset-0 isolate -z-10'
      >
        <BookhouseScene night={resolvedTheme === 'dark'} />
        {/* Feathered diagonal dissolve of the outgoing scene behind the wind gust */}
        {breeze && (
          <div
            key={breeze.id}
            data-outgoing={breeze.toNight ? 'day' : 'night'}
            className='bh-backdrop-exit'
          >
            <img
              src={breeze.toNight ? dayArt : moonPoster}
              alt=''
              draggable={false}
            />
          </div>
        )}
        <div className='absolute inset-0 bg-[#433020]/15 backdrop-blur-[1.5px] transition-colors duration-600 dark:bg-[#00091b]/35' />
      </div>
      <header className='absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-3 px-4 py-3 sm:px-[3.35%] sm:py-5'>
        <Link
          to='/'
          title={t('Go to home')}
          aria-label={loading ? t('Go to home') : undefined}
          className='group focus-visible:outline-ring flex min-w-0 items-center gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 sm:gap-3'
        >
          <HomeArrow />
          <div className='flex min-w-0 items-center gap-2 rounded-full bg-(--bh-glass) py-1.5 ps-1.5 pe-4 shadow-sm transition-colors duration-500'>
            {loading ? (
              <>
                <Skeleton className='size-9 rounded-lg' />
                <Skeleton className='h-6 w-24' />
              </>
            ) : (
              <>
                <img
                  src={logo}
                  alt=''
                  className='size-9 shrink-0 rounded-lg object-contain'
                />
                <h1 className='truncate text-base font-semibold'>
                  {systemName}
                </h1>
              </>
            )}
          </div>
        </Link>
        <div className='flex shrink-0 items-center'>
          <DayNightToggle onBreezeToggle={setBreeze} />
        </div>
      </header>
      <main className='flex min-h-dvh flex-col items-center justify-center px-4 py-20 sm:py-24'>
        <Card className='bh-auth-sheet relative isolate w-full max-w-[26rem] min-w-0 shrink-0 gap-2 overflow-visible rounded-[18px] pt-5 pb-6 ring-1 ring-(--bh-line)'>
          <div aria-hidden='true' className='pointer-events-none'>
            <span className='bh-auth-ribbon absolute start-6 top-0 flex h-[46px] w-[22px] justify-center pt-3 sm:start-8'>
              <Sparkle className='size-3 fill-current' />
            </span>
            <div className='bh-auth-emblem relative mx-auto h-14 w-28 text-(--bh-accent)'>
              <svg
                viewBox='0 0 120 66'
                className='size-full'
                fill='none'
                stroke='currentColor'
                strokeLinecap='round'
              >
                <path d='M60 3v6M47 6l2.5 5.5M36 14l4.5 4M73 6l-2.5 5.5M84 14l-4.5 4' />
                <path
                  d='M4 44q8 3 15-1t14 1M87 44q7-5 14-1t15 1M19 49q7-4 12-1M89 48q5-3 12 1'
                  opacity='.7'
                />
              </svg>
              <Sparkle className='absolute top-2 left-1/2 size-3 -translate-x-1/2 fill-current' />
              <BookMark className='absolute bottom-0 left-1/2 w-11 -translate-x-1/2' />
            </div>
          </div>
          <CardContent className='min-w-0 px-4 min-[368px]:px-6 min-[448px]:px-9'>
            {children}
          </CardContent>
        </Card>
      </main>
      {/* 60fps Bookhouse breeze canvas: tumbling pages, silk wind lines, and 4-pointed stars */}
      {breeze && (
        <canvas
          key={breeze.id}
          ref={breezeCanvasRef}
          aria-hidden='true'
          data-slot='bookhouse-breeze-canvas'
          className='pointer-events-none fixed inset-0 z-50 h-full w-full'
        />
      )}
    </div>
  )
}
