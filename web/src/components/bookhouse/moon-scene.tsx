// SPDX-License-Identifier: AGPL-3.0-or-later
import {
  useEffectEvent,
  useLayoutEffect,
  useRef,
  type ReactElement,
} from 'react'

import type { BookhouseSceneProps } from './bookhouse-scene'
import movie from './moon.mp4'
import poster from './moon.webp'

type MoonSceneProps = Omit<BookhouseSceneProps, 'night'> & {
  crop: boolean
  reduced: boolean
}

export function MoonScene(props: MoonSceneProps): ReactElement {
  const video = useRef<HTMLVideoElement>(null)
  const lower = useRef<HTMLCanvasElement>(null)
  const { crop } = props
  const report = useEffectEvent((playing: boolean): void => {
    props.onPlayingChange?.(playing)
  })
  const paused = props.paused ?? props.reduced

  // Keep the decoder and playback position across resizing and orientation changes.
  useLayoutEffect(() => {
    const player = video.current
    if (!player) return
    if (paused) {
      report(false)
      return
    }

    let visible = true
    let active = false
    let request = 0
    const refresh = (): void => {
      const run = visible && !document.hidden
      if (run === active) return
      active = run
      const id = ++request
      if (!run) {
        player.pause()
        return
      }
      Promise.resolve(player.play())
        .then(() => {
          if (id === request) report(true)
        })
        .catch(() => {
          if (id === request) report(false)
        })
    }
    const viewport =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting
            refresh()
          })
    if (player.parentElement) viewport?.observe(player.parentElement)
    document.addEventListener('visibilitychange', refresh)
    refresh()
    return () => {
      request++
      viewport?.disconnect()
      document.removeEventListener('visibilitychange', refresh)
      if (active) player.pause()
    }
    // A manual play after a blocked autoplay should also retry playback.
  }, [paused, props.paused])

  // Only taller layouts need a second crop. Copy the bottom half once per
  // decoded frame, leaving the poster in place until a frame is available.
  useLayoutEffect(() => {
    const player = video.current
    const canvas = lower.current
    const context = canvas?.getContext('2d')
    if (!player || !canvas || !context) return

    let frame = 0
    const nativeFrames = 'requestVideoFrameCallback' in player
    const stop = (): void => {
      if (!frame) return
      if (nativeFrames) player.cancelVideoFrameCallback(frame)
      else cancelAnimationFrame(frame)
      frame = 0
    }
    const draw = (): void => {
      const w = player.videoWidth
      const h = player.videoHeight / 2
      if (w && h && player.readyState >= 2) {
        context.drawImage(player, 0, h, w, h, 0, 0, canvas.width, canvas.height)
      }
      if (player.paused || player.ended) return
      frame = nativeFrames
        ? player.requestVideoFrameCallback(draw)
        : requestAnimationFrame(draw)
    }
    const start = (): void => {
      stop()
      draw()
    }
    player.addEventListener('playing', start)
    player.addEventListener('pause', stop)
    draw()
    return () => {
      stop()
      player.removeEventListener('playing', start)
      player.removeEventListener('pause', stop)
    }
  }, [crop])

  return (
    <>
      <video
        ref={video}
        src={movie}
        poster={poster}
        muted
        loop
        playsInline
        preload='none'
        disablePictureInPicture
      />
      {crop && (
        <div data-art='lower'>
          <img src={poster} alt='' draggable={false} />
          <canvas ref={lower} width={1344} height={378} />
        </div>
      )}
    </>
  )
}
