import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { StrictMode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { BookhouseScene } from '../bookhouse-scene'
import movie from '../moon.mp4'
import poster from '../moon.webp'
import dayArt from '../scene.png'

// jsdom has no drawing surface. Run the real drawing code and track the frames
// handed to the lower crop, without relying on the browser's rasterizer.
function provideCanvas() {
  const noop = (): void => {}
  const gradient = (): { addColorStop: () => void } => ({ addColorStop: noop })
  const context = {
    drawImage: vi.fn(),
    createLinearGradient: gradient,
    createRadialGradient: gradient,
    save: noop,
    restore: noop,
    rotate: noop,
    scale: noop,
    translate: noop,
    clearRect: noop,
    beginPath: noop,
    closePath: noop,
    clip: noop,
    arc: noop,
    ellipse: noop,
    moveTo: noop,
    lineTo: noop,
    bezierCurveTo: noop,
    quadraticCurveTo: noop,
    fill: noop,
    stroke: noop,
  }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    context as unknown as CanvasRenderingContext2D
  )
  return context
}

function trackFrames(): Set<number> {
  const scheduled = new Set<number>()
  let handle = 0
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => {
    scheduled.add(++handle)
    return handle
  })
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
    scheduled.delete(id)
  })
  return scheduled
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('BookhouseScene', () => {
  it('keeps a still frame for reduced motion until explicitly played and cancels on pause', () => {
    provideCanvas()
    const frames = trackFrames()
    const changed = vi.fn()
    const { rerender } = render(
      <BookhouseScene night={false} onPlayingChange={changed} />
    )
    expect(changed).toHaveBeenLastCalledWith(false)
    expect(frames.size).toBe(0)

    rerender(
      <BookhouseScene night={false} paused={false} onPlayingChange={changed} />
    )
    expect(changed).toHaveBeenLastCalledWith(true)
    expect(frames.size).toBe(1)

    rerender(<BookhouseScene night={false} paused onPlayingChange={changed} />)
    expect(changed).toHaveBeenLastCalledWith(false)
    expect(frames.size).toBe(0)
  })

  it('runs one animation under StrictMode, suspends in a hidden tab and releases it on unmount', () => {
    provideCanvas()
    const frames = trackFrames()
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
    const { unmount } = render(
      <StrictMode>
        <BookhouseScene night={false} paused={false} />
      </StrictMode>
    )
    expect(frames.size).toBe(1)
    hidden.mockReturnValue(true)
    document.dispatchEvent(new Event('visibilitychange'))
    expect(frames.size).toBe(0)
    hidden.mockReturnValue(false)
    document.dispatchEvent(new Event('visibilitychange'))
    expect(frames.size).toBe(1)
    unmount()
    document.dispatchEvent(new Event('visibilitychange'))
    expect(frames.size).toBe(0)
  })

  it('keeps both day crops aligned and replaces them with the night poster when paused', () => {
    const context = provideCanvas()
    const original = window.matchMedia
    vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
      ...original(query),
      matches: query.includes('max-width: 740px'),
    }))
    const { container, rerender } = render(
      <BookhouseScene night={false} paused />
    )
    expect(
      Array.from(container.querySelectorAll('img'), (img) =>
        img.getAttribute('src')
      )
    ).toEqual([dayArt, dayArt])
    const surfaces = container.querySelectorAll('canvas')
    expect(surfaces).toHaveLength(2)
    expect(surfaces[1].width).toBe(surfaces[0].width)
    expect(surfaces[1].height).toBe(surfaces[0].height)
    expect(context.drawImage).toHaveBeenLastCalledWith(surfaces[0], 0, 0)
    rerender(<BookhouseScene night paused />)
    expect(container.querySelector('video')).toHaveAttribute('poster', poster)
    expect(container.querySelector('[data-art="lower"] img')).toHaveAttribute(
      'src',
      poster
    )
  })

  it('uses a single inline muted video with no canvas on wide screens', () => {
    const play = vi
      .spyOn(HTMLMediaElement.prototype, 'play')
      .mockResolvedValue()
    const changed = vi.fn()
    const { container } = render(
      <BookhouseScene night onPlayingChange={changed} />
    )
    const player = container.querySelector('video')
    expect(player).toHaveAttribute('src', movie)
    expect(player).toHaveAttribute('poster', poster)
    expect(player).toHaveAttribute('preload', 'none')
    expect(player?.muted).toBe(true)
    expect(player?.loop).toBe(true)
    expect(player?.playsInline).toBe(true)
    expect(container.querySelector('canvas')).toBeNull()
    expect(play).not.toHaveBeenCalled()
    expect(changed).toHaveBeenLastCalledWith(false)
  })

  it('uses one decoder for phone crops and keeps its position on landscape rotation', () => {
    const context = provideCanvas()
    const original = window.matchMedia
    let landscape = false
    vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
      ...original(query),
      matches:
        query.includes('max-width: 740px') ||
        (landscape && query.includes('orientation: landscape')),
    }))
    const { container, rerender } = render(<BookhouseScene night paused />)
    expect(container.querySelectorAll('video')).toHaveLength(1)
    const player = container.querySelector('video')
    expect.assert(player)
    player.currentTime = 6
    Object.defineProperties(player, {
      videoWidth: { value: 1344 },
      videoHeight: { value: 756 },
      readyState: { value: 4 },
    })
    fireEvent.playing(player)
    expect(context.drawImage).toHaveBeenLastCalledWith(
      player,
      0,
      378,
      1344,
      378,
      0,
      0,
      1344,
      378
    )
    landscape = true
    rerender(<BookhouseScene night paused />)
    expect(container.querySelector('canvas')).toBeNull()
    expect(container.querySelector('video')).toBe(player)
    expect(player.currentTime).toBe(6)
  })

  it('allows explicit playback with reduced motion and resumes from the paused frame', async () => {
    const play = vi
      .spyOn(HTMLMediaElement.prototype, 'play')
      .mockResolvedValue()
    const pause = vi
      .spyOn(HTMLMediaElement.prototype, 'pause')
      .mockImplementation(() => {})
    const changed = vi.fn()
    const { container, rerender } = render(
      <BookhouseScene night onPlayingChange={changed} />
    )
    rerender(<BookhouseScene night paused={false} onPlayingChange={changed} />)
    await waitFor(() => expect(changed).toHaveBeenLastCalledWith(true))
    const player = container.querySelector('video')
    expect.assert(player)
    player.currentTime = 7
    rerender(<BookhouseScene night paused onPlayingChange={changed} />)
    expect(pause).toHaveBeenCalledOnce()
    expect(changed).toHaveBeenLastCalledWith(false)
    rerender(<BookhouseScene night paused={false} onPlayingChange={changed} />)
    expect(play).toHaveBeenCalledTimes(2)
    expect(container.querySelector('video')?.currentTime).toBe(7)
  })

  it('suspends the movie in a hidden tab and releases it on theme change', () => {
    const play = vi
      .spyOn(HTMLMediaElement.prototype, 'play')
      .mockResolvedValue()
    const pause = vi
      .spyOn(HTMLMediaElement.prototype, 'pause')
      .mockImplementation(() => {})
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
    provideCanvas()
    const { container, rerender } = render(
      <BookhouseScene night paused={false} />
    )
    expect(play).toHaveBeenCalledOnce()
    hidden.mockReturnValue(true)
    fireEvent(document, new Event('visibilitychange'))
    expect(pause).toHaveBeenCalledOnce()
    hidden.mockReturnValue(false)
    fireEvent(document, new Event('visibilitychange'))
    expect(play).toHaveBeenCalledTimes(2)
    rerender(<BookhouseScene night={false} paused />)
    expect(pause).toHaveBeenCalledTimes(2)
    expect(container.querySelector('video')).toBeNull()
    expect(container.querySelector('img')).toHaveAttribute('src', dayArt)
  })

  it('keeps the poster and accepts a play action after autoplay is denied', async () => {
    const original = window.matchMedia
    vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
      ...original(query),
      matches: false,
    }))
    vi.spyOn(HTMLMediaElement.prototype, 'play')
      .mockRejectedValueOnce(new DOMException('Blocked', 'NotAllowedError'))
      .mockResolvedValue(undefined)
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
    const changed = vi.fn()
    const { container, rerender } = render(
      <BookhouseScene night onPlayingChange={changed} />
    )
    await waitFor(() => expect(changed).toHaveBeenLastCalledWith(false))
    expect(container.querySelector('video')).toHaveAttribute('poster', poster)
    rerender(<BookhouseScene night paused={false} onPlayingChange={changed} />)
    await waitFor(() => expect(changed).toHaveBeenLastCalledWith(true))
  })
})
