// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Bookhouse breeze page-turn transition renderer.
 * Zero-dependency 2D canvas animation: diagonal twilight/dawn wind veil,
 * hand-drawn curling parchment pages, silk breeze ribbons, and 4-pointed
 * bookhouse stars (✦) sweeping from the toggle button across the viewport.
 */

export const BREEZE_DURATION_MS = 1080

type PaperLeaf = {
  delay: number
  duration: number
  sx: number
  sy: number
  vx: number
  vy: number
  arc: number
  width: number
  height: number
  curl: number
  spin: number
  spinSpeed: number
  flutterFreq: number
  flutterPhase: number
  tint: number
}

type StarSpark = {
  delay: number
  duration: number
  x: number
  y: number
  dx: number
  dy: number
  radius: number
  diamond: boolean
  twinklePhase: number
  twinkleSpeed: number
}

type WindRibbon = {
  delay: number
  duration: number
  offsetY: number
  bend: number
  width: number
  alpha: number
}

export type BreezeScene = {
  leaves: PaperLeaf[]
  sparks: StarSpark[]
  ribbons: WindRibbon[]
  originX: number
  originY: number
  toNight: boolean
}

const TAU = Math.PI * 2

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v))
}

function easeOutCubic(t: number): number {
  const u = 1 - clamp01(t)
  return 1 - u * u * u
}

function easeInOutSine(t: number): number {
  return 0.5 - 0.5 * Math.cos(Math.PI * clamp01(t))
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function createBreezeScene(
  width: number,
  height: number,
  originX: number,
  originY: number,
  toNight: boolean,
  seed: number
): BreezeScene {
  const rand = mulberry32(seed)
  const diag = Math.hypot(width, height)
  const compact = width < 640
  const leafCount = compact ? 11 : 15
  const sparkCount = compact ? 28 : 40

  const leaves: PaperLeaf[] = []
  for (let i = 0; i < leafCount; i++) {
    const spread = i / Math.max(1, leafCount - 1)
    // Launch along an angled upper-right curtain band radiating from the toggle
    const sx =
      originX + (rand() - 0.35) * width * 0.38 - spread * width * 0.22 + 24
    const sy =
      originY + (rand() - 0.25) * height * 0.26 + spread * height * 0.18 - 18
    const travel = diag * (0.55 + rand() * 0.48)
    const angle = Math.PI * (0.64 + (rand() - 0.5) * 0.26)
    leaves.push({
      delay: 0.02 + spread * 0.26 + rand() * 0.08,
      duration: 0.56 + rand() * 0.26,
      sx,
      sy,
      vx: Math.cos(angle) * travel,
      vy: Math.sin(angle) * travel,
      arc: (rand() - 0.45) * Math.min(width, height) * 0.28,
      width: (compact ? 22 : 28) + rand() * 16,
      height: (compact ? 15 : 19) + rand() * 11,
      curl: 0.24 + rand() * 0.32,
      spin: (rand() - 0.5) * 1.4,
      spinSpeed: (rand() > 0.5 ? 1 : -1) * (1.8 + rand() * 2.4),
      flutterFreq: 5.5 + rand() * 5,
      flutterPhase: rand() * TAU,
      tint: rand(),
    })
  }

  const sparks: StarSpark[] = []
  for (let i = 0; i < sparkCount; i++) {
    const band = rand()
    // Distribute diagonally across the sweep path from top-right to bottom-left
    const along = rand()
    const perp = (rand() - 0.5) * 0.72
    const cx = width * (1.02 - along * 1.04) + height * perp * 0.36
    const cy = height * (0.04 + along * 0.92) + width * perp * 0.28
    sparks.push({
      delay: 0.03 + along * 0.34 + band * 0.1,
      duration: 0.42 + rand() * 0.32,
      x: cx,
      y: cy,
      dx: -24 - rand() * 72,
      dy: (toNight ? -18 : -8) + (rand() - 0.35) * 54,
      radius: i % 3 === 0 ? 4.5 + rand() * 6.5 : 1.8 + rand() * 2.6,
      diamond: i % 3 === 0,
      twinklePhase: rand() * TAU,
      twinkleSpeed: 7 + rand() * 8,
    })
  }

  const ribbons: WindRibbon[] = [
    { delay: 0.0, duration: 0.56, offsetY: -0.06, bend: 0.14, width: 2.2, alpha: 0.52 },
    { delay: 0.07, duration: 0.62, offsetY: 0.12, bend: -0.11, width: 1.6, alpha: 0.42 },
    { delay: 0.14, duration: 0.58, offsetY: 0.28, bend: 0.16, width: 1.25, alpha: 0.34 },
  ]

  return { leaves, sparks, ribbons, originX, originY, toNight }
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  alpha: number,
  fill: string,
  glow: string
) {
  if (alpha <= 0.01 || r <= 0.2) return
  ctx.save()
  ctx.translate(x, y)
  ctx.globalAlpha = alpha
  ctx.shadowColor = glow
  ctx.shadowBlur = r * 1.8
  ctx.beginPath()
  ctx.moveTo(0, -r * 1.32)
  ctx.quadraticCurveTo(r * 0.13, -r * 0.13, r, 0)
  ctx.quadraticCurveTo(r * 0.13, r * 0.13, 0, r * 1.32)
  ctx.quadraticCurveTo(-r * 0.13, r * 0.13, -r, 0)
  ctx.quadraticCurveTo(-r * 0.13, -r * 0.13, 0, -r * 1.32)
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
  ctx.restore()
}

function drawPaperLeaf(
  ctx: CanvasRenderingContext2D,
  leaf: PaperLeaf,
  progress: number,
  toNight: boolean
) {
  const u = (progress - leaf.delay) / leaf.duration
  if (u <= 0 || u >= 1) return

  const eased = easeOutCubic(u)
  const fade = Math.sin(Math.min(1, u) * Math.PI) ** 0.72
  const x = leaf.sx + leaf.vx * eased + Math.sin(u * Math.PI) * leaf.arc * 0.55
  const y = leaf.sy + leaf.vy * eased + Math.sin(u * Math.PI) * leaf.arc
  const flutter = Math.cos(u * leaf.flutterFreq + leaf.flutterPhase)
  const scaleY = 0.28 + 0.72 * Math.abs(flutter)
  const rot = leaf.spin + leaf.spinSpeed * u
  const hw = leaf.width * 0.5
  const hh = leaf.height * 0.5
  const bend = hh * leaf.curl * (flutter >= 0 ? 1 : -1)

  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rot)
  ctx.scale(1, scaleY)
  ctx.globalAlpha = clamp01(fade * 0.94)

  // Soft parchment silhouette with gently curled top & bottom edges
  ctx.beginPath()
  ctx.moveTo(-hw, -hh)
  ctx.quadraticCurveTo(0, -hh - bend, hw, -hh + bend * 0.35)
  ctx.quadraticCurveTo(hw + bend * 0.25, 0, hw - bend * 0.2, hh)
  ctx.quadraticCurveTo(0, hh - bend * 0.85, -hw, hh + bend * 0.2)
  ctx.quadraticCurveTo(-hw - bend * 0.2, 0, -hw, -hh)
  ctx.closePath()

  const grad = ctx.createLinearGradient(-hw, -hh, hw, hh)
  if (toNight) {
    grad.addColorStop(0, '#fff7e2')
    grad.addColorStop(0.58, '#e8d4b5')
    grad.addColorStop(1, '#c8b092')
    ctx.shadowColor = 'rgba(247, 195, 121, 0.45)'
    ctx.shadowBlur = 10
  } else {
    grad.addColorStop(0, '#fffdf7')
    grad.addColorStop(0.6, '#faecd5')
    grad.addColorStop(1, '#ebd2b1')
    ctx.shadowColor = 'rgba(138, 86, 44, 0.22)'
    ctx.shadowBlur = 8
  }
  ctx.fillStyle = grad
  ctx.fill()

  ctx.lineWidth = 0.95
  ctx.strokeStyle = toNight
    ? 'rgba(255, 224, 166, 0.78)'
    : 'rgba(148, 102, 64, 0.42)'
  ctx.stroke()

  // Delicate ink text lines curving along the page
  if (scaleY > 0.42) {
    ctx.shadowBlur = 0
    ctx.lineWidth = 0.75
    ctx.strokeStyle = toNight
      ? 'rgba(72, 54, 42, 0.32)'
      : 'rgba(128, 92, 60, 0.32)'
    for (let row = -1; row <= 1; row++) {
      const ly = row * hh * 0.42
      const len = row === 1 ? hw * 0.45 : hw * 0.68
      ctx.beginPath()
      ctx.moveTo(-hw * 0.66, ly)
      ctx.quadraticCurveTo(0, ly - bend * 0.45, len, ly + bend * 0.15)
      ctx.stroke()
    }
  }

  ctx.restore()
}

function drawWindRibbon(
  ctx: CanvasRenderingContext2D,
  ribbon: WindRibbon,
  width: number,
  height: number,
  progress: number,
  toNight: boolean
) {
  const u = (progress - ribbon.delay) / ribbon.duration
  if (u <= 0 || u >= 1) return

  const head = easeOutCubic(Math.min(1, u * 1.28))
  const tail = easeInOutSine(Math.max(0, (u - 0.22) / 0.78))
  if (head <= tail + 0.01) return

  const x0 = width * 1.08
  const y0 = height * (0.04 + ribbon.offsetY)
  const cx = width * (0.52 + ribbon.bend * 0.5)
  const cy = height * (0.44 + ribbon.offsetY + ribbon.bend)
  const x1 = -width * 0.08
  const y1 = height * (0.78 + ribbon.offsetY)

  const pointAt = (t: number) => {
    const m = 1 - t
    return {
      x: m * m * x0 + 2 * m * t * cx + t * t * x1,
      y: m * m * y0 + 2 * m * t * cy + t * t * y1,
    }
  }

  const steps = 22
  const pStart = pointAt(tail)
  const pEnd = pointAt(head)

  ctx.save()
  ctx.beginPath()
  for (let i = 0; i <= steps; i++) {
    const t = tail + ((head - tail) * i) / steps
    const pt = pointAt(t)
    if (i === 0) ctx.moveTo(pt.x, pt.y)
    else ctx.lineTo(pt.x, pt.y)
  }

  const grad = ctx.createLinearGradient(pStart.x, pStart.y, pEnd.x, pEnd.y)
  if (toNight) {
    grad.addColorStop(0, 'rgba(255, 224, 166, 0)')
    grad.addColorStop(0.55, `rgba(247, 198, 128, ${ribbon.alpha})`)
    grad.addColorStop(1, 'rgba(176, 206, 255, 0)')
  } else {
    grad.addColorStop(0, 'rgba(255, 245, 224, 0)')
    grad.addColorStop(0.55, `rgba(255, 226, 174, ${ribbon.alpha + 0.16})`)
    grad.addColorStop(1, 'rgba(218, 128, 72, 0)')
  }

  ctx.lineCap = 'round'
  ctx.lineWidth = ribbon.width
  ctx.strokeStyle = grad
  ctx.stroke()
  ctx.restore()
}

export function renderBreezeTransition(
  ctx: CanvasRenderingContext2D,
  scene: BreezeScene,
  width: number,
  height: number,
  progress: number
) {
  ctx.clearRect(0, 0, width, height)
  const p = clamp01(progress)

  // 1. Feathered diagonal atmospheric glow riding the breeze front
  const frontProgress = easeOutCubic(Math.min(1, p / 0.64))
  const frontAlpha = Math.sin(clamp01(p / 0.72) * Math.PI) * 0.56
  if (frontAlpha > 0.01) {
    ctx.save()
    // Diagonal sweep vector from top-right to bottom-left
    const shift = frontProgress * 1.35 - 0.18
    const gx0 = width * (1.1 - shift * 0.85)
    const gy0 = height * (-0.1 + shift * 0.85)
    const bandHalf = Math.hypot(width, height) * 0.2
    const nx = -0.7071
    const ny = 0.7071
    const grad = ctx.createLinearGradient(
      gx0 - nx * bandHalf,
      gy0 - ny * bandHalf,
      gx0 + nx * bandHalf,
      gy0 + ny * bandHalf
    )
    if (scene.toNight) {
      grad.addColorStop(0, 'rgba(16, 27, 48, 0)')
      grad.addColorStop(0.42, `rgba(29, 49, 86, ${frontAlpha * 0.7})`)
      grad.addColorStop(0.58, `rgba(247, 195, 121, ${frontAlpha * 0.58})`)
      grad.addColorStop(1, 'rgba(255, 240, 210, 0)')
    } else {
      grad.addColorStop(0, 'rgba(255, 244, 219, 0)')
      grad.addColorStop(0.44, `rgba(255, 224, 166, ${frontAlpha * 0.72})`)
      grad.addColorStop(0.62, `rgba(255, 250, 238, ${frontAlpha * 0.62})`)
      grad.addColorStop(1, 'rgba(255, 250, 238, 0)')
    }
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, width, height)
    ctx.restore()
  }

  // 2. Flowing silk breeze streamlines
  for (const ribbon of scene.ribbons) {
    drawWindRibbon(ctx, ribbon, width, height, p, scene.toNight)
  }

  // 3. Hand-drawn 3D fluttering parchment book pages
  for (const leaf of scene.leaves) {
    drawPaperLeaf(ctx, leaf, p, scene.toNight)
  }

  // 4. Signature 4-pointed Bookhouse stars (✦) and drifting motes
  for (const spark of scene.sparks) {
    const u = (p - spark.delay) / spark.duration
    if (u <= 0 || u >= 1) continue
    const eased = easeOutCubic(u)
    const envelope = Math.sin(u * Math.PI)
    const twinkle =
      0.55 + 0.45 * Math.sin(u * spark.twinkleSpeed + spark.twinklePhase)
    const alpha = clamp01(envelope * twinkle * (scene.toNight ? 0.95 : 0.85))
    const x = spark.x + spark.dx * eased
    const y = spark.y + spark.dy * eased
    const fill = scene.toNight ? '#fff2c9' : '#fffaf0'
    const glow = scene.toNight
      ? 'rgba(247, 195, 121, 0.85)'
      : 'rgba(232, 152, 74, 0.75)'

    if (spark.diamond) {
      drawFourPointStar(
        ctx,
        x,
        y,
        spark.radius * (0.65 + 0.35 * twinkle),
        alpha,
        fill,
        glow
      )
    } else {
      ctx.save()
      ctx.globalAlpha = alpha * 0.85
      ctx.fillStyle = scene.toNight ? '#ffd996' : '#ffe3ad'
      ctx.shadowColor = glow
      ctx.shadowBlur = 6
      ctx.beginPath()
      ctx.arc(x, y, spark.radius, 0, TAU)
      ctx.fill()
      ctx.restore()
    }
  }
}
