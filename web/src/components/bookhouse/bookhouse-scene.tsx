import {
  useEffectEvent,
  useLayoutEffect,
  useRef,
  type ReactElement,
} from 'react'

import { useMediaQuery } from '@/hooks/use-media-query'

import { HEIGHT, LOOP, WIDTH, renderBookhouse } from './bookhouse-motion'
import { MoonScene } from './moon-scene'
import dayArt from './scene.png'

import './bookhouse-scene.css'

export type BookhouseSceneProps = {
  night: boolean
  /** Leave unset to follow the OS. An explicit play/pause action takes precedence. */
  paused?: boolean
  onPlayingChange?: (playing: boolean) => void
}

/** The positioned parent provides the scene bounds and an isolated stacking context. */
export function BookhouseScene(props: BookhouseSceneProps): ReactElement {
  const upper = useRef<HTMLCanvasElement>(null)
  const lower = useRef<HTMLCanvasElement>(null)
  const elapsed = useRef(0)
  const reported = useRef<boolean | undefined>(undefined)
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const narrow = useMediaQuery('(max-width: 740px), (max-aspect-ratio: 11/10)')
  const shortLandscape = useMediaQuery(
    '(max-height: 515px) and (min-width: 600px) and (orientation: landscape)'
  )
  const split = narrow && !shortLandscape
  const tall = useMediaQuery('(max-aspect-ratio: 5/3)')
  const crop = split || tall
  const playing = !(props.paused ?? reduced)
  const reportPlayback = useEffectEvent((active: boolean): void => {
    if (reported.current === active) return
    reported.current = active
    props.onPlayingChange?.(active)
  })

  useLayoutEffect(() => {
    if (props.night) {
      reported.current = undefined
      return
    }
    const canvas = upper.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) {
      reportPlayback(false)
      return
    }
    const copy = lower.current
    const copyContext = copy?.getContext('2d')
    let frame = 0
    let previous = 0
    let visible = true

    const paint = (): void => {
      context.clearRect(0, 0, canvas.width, canvas.height)
      renderBookhouse(context, elapsed.current, canvas.width, canvas.height)
      if (copy && copyContext) {
        if (copy.width !== canvas.width || copy.height !== canvas.height) {
          copy.width = canvas.width
          copy.height = canvas.height
        }
        copyContext.clearRect(0, 0, copy.width, copy.height)
        copyContext.drawImage(canvas, 0, 0)
      }
    }
    const resize = (): void => {
      const width = canvas.getBoundingClientRect().width || WIDTH
      const pixels = Math.ceil(width * (window.devicePixelRatio || 1))
      canvas.width = Math.max(800, Math.min(2600, pixels))
      canvas.height = Math.round((canvas.width * HEIGHT) / WIDTH)
      paint()
    }
    const tick = (now: number): void => {
      if (!previous) previous = now
      const delta = now - previous
      if (delta >= 1000 / 60 - 1) {
        previous = now
        elapsed.current =
          (elapsed.current + Math.min(0.085, delta / 1000)) % LOOP
        paint()
      }
      frame = requestAnimationFrame(tick)
    }
    const refresh = (): void => {
      cancelAnimationFrame(frame)
      previous = 0
      if (playing && visible && !document.hidden) {
        frame = requestAnimationFrame(tick)
      }
    }
    const size = new ResizeObserver(resize)
    size.observe(canvas)
    const viewport =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting
            refresh()
          })
    const scene = canvas.parentElement?.parentElement
    if (scene) viewport?.observe(scene)
    document.addEventListener('visibilitychange', refresh)
    resize()
    refresh()
    reportPlayback(playing)
    return () => {
      cancelAnimationFrame(frame)
      size.disconnect()
      viewport?.disconnect()
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [playing, props.night, split])

  return (
    <div
      aria-hidden='true'
      data-bookhouse-scene={props.night ? 'night' : 'day'}
      data-split={split}
      data-crop={props.night ? crop : undefined}
    >
      {props.night ? (
        <MoonScene
          crop={crop}
          paused={props.paused}
          reduced={reduced}
          onPlayingChange={props.onPlayingChange}
        />
      ) : (
        <>
          <div data-art='upper'>
            <img src={dayArt} alt='' draggable={false} />
            <canvas ref={upper} />
          </div>
          {split && (
            <div data-art='lower'>
              <img src={dayArt} alt='' draggable={false} />
              <canvas ref={lower} />
            </div>
          )}
        </>
      )}
    </div>
  )
}
