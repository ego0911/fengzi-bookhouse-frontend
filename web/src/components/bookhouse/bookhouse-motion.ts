/* 风子的书屋 | 16 秒无缝循环。装饰层无依赖，不读取页面数据。 */
type Context = CanvasRenderingContext2D
type Ink = string | CanvasGradient
type Point = { x: number; y: number }
type Air = (t: number) => number

export const WIDTH = 1586,
  HEIGHT = 992,
  LOOP = 16
const TAU = 2 * Math.PI,
  w = TAU / LOOP
const { sin, cos, exp, sqrt, PI, min, max } = Math
const clamp = (x: number): number => min(1, max(0, x)),
  mix = (a: number, b: number, f: number): number => a + (b - a) * f,
  smooth = (x: number): number => clamp(x) ** 2 * (3 - 2 * clamp(x))
function gust(t: number, c: number, d: number): number {
  return exp((cos(w * (t - c)) - 1) / (w * d) ** 2)
}
function breeze(t: number): number {
  return clamp(
    0.065 +
      0.805 * gust(t, 1.35, 1.03) +
      0.34 * gust(t, 3.06, 0.4) +
      0.66 * gust(t, 6.28, 1.04) +
      0.235 * gust(t, 7.73, 0.47) +
      0.935 * gust(t, 11.31, 1.06) +
      0.54 * gust(t, 13.02, 0.5) +
      0.042 * cos(5 * w * t + 0.31)
  )
}
function grad(
  c: Context,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  ...stops: (number | string)[]
): CanvasGradient {
  const g = c.createLinearGradient(x0, y0, x1, y1)
  for (let k = 0; k < stops.length; k += 2) {
    const offset = stops[k],
      color = stops[k + 1]
    if (typeof offset === 'number' && typeof color === 'string') {
      g.addColorStop(offset, color)
    }
  }
  return g
}
function paint(c: Context, fill: Ink | null, stroke?: Ink, l = 1): void {
  if (fill) {
    c.fillStyle = fill
    c.fill()
  }
  if (stroke) {
    c.lineWidth = l
    c.strokeStyle = stroke
    c.stroke()
  }
}
function cubic(c: Context, points: number[]): void {
  c.bezierCurveTo(
    points[2],
    points[3],
    points[4],
    points[5],
    points[6],
    points[7]
  )
}
function line(c: Context, p: number[], col: Ink, width = 1): void {
  c.beginPath()
  c.moveTo(p[0], p[1])
  if (p.length === 8) {
    cubic(c, p)
  } else if (p.length === 6) {
    c.quadraticCurveTo(p[2], p[3], p[4], p[5])
  } else {
    c.lineTo(p[2], p[3])
  }
  paint(c, null, col, width)
}
function oval(
  c: Context,
  x: number,
  y: number,
  rx: number,
  ry: number,
  a: number,
  f: Ink,
  s?: Ink,
  l = 1
): void {
  c.beginPath()
  c.ellipse(x, y, rx, ry, a, 0, TAU)
  paint(c, f, s, l)
}
function pxy(c: Context, p: Point, op: 'lineTo' | 'moveTo' = 'lineTo'): void {
  c[op](p.x, p.y)
}
function rng(seed: number): () => number {
  return function () {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
// 风铃在悬点摆动，纸签的下端滞后于玻璃球。
function chime(c: Context, t: number, air: Air, night = false): void {
  const a = w * t,
    tilt =
      0.09 +
      air(t - 0.1) * 0.128 +
      0.044 * sin(8 * a - 0.74) +
      0.017 * sin(12 * a + 0.6)
  c.save()
  c.translate(260, 76)
  c.rotate(-tilt)
  const brown = night ? '#e5b476' : '#67422f'
  line(
    c,
    [0, -5, -15, 24, -7, 42, 0, 70],
    grad(c, 0, 0, 2, 60, 0, '#a1704200', 1, brown),
    1.45
  )
  line(
    c,
    [7, -6, 1, 9, 5, 54, 1, 69],
    grad(c, 0, 0, 2, 48, 0, '#b8794200', 1, brown),
    1.3
  )
  oval(c, 0, 72, 3, 4, 0, '#ffe2ba', brown, 1.3)
  c.translate(0, 104)
  const glass = c.createRadialGradient(-13, -12, 2, -1, -1, 37)
  glass.addColorStop(0, '#fffef5ef')
  glass.addColorStop(0.38, '#f6c3adbd')
  glass.addColorStop(0.7, '#f2d9c39d')
  glass.addColorStop(0.92, '#fffdf9ea')
  glass.addColorStop(1, '#d1af9a')
  c.beginPath()
  c.moveTo(-22, 20)
  c.bezierCurveTo(-41, 4, -28, -28, -3, -29)
  c.bezierCurveTo(23, -31, 40, 1, 22, 20)
  c.quadraticCurveTo(-1, 29, -22, 20)
  paint(c, glass, brown, 1.5)
  oval(c, 0, 19, 22, 6.9, 0, '#fff5e7', brown, 1.2)
  oval(c, 0, 19, 19, 4.6, 0, '#7d64538c')
  oval(c, -16, -10, 4, 9, 0.42, '#fffef7de')
  oval(c, -20, 1, 2, 2, 0, '#fffefbbb')
  line(c, [8, -24, 18, -22, 28, -9, 25, 6], '#ffffffed', 1.85)
  line(c, [0, -26, 0, 10], '#85533264', 1)
  for (let i = 0; i < 5; i++) {
    const j = (TAU * i) / 5
    oval(c, 10 + 3 * cos(j), 4 + 3 * sin(j), 3.4, 1.7, j, '#e28d775e')
  }
  oval(c, 0, 12, 3, 2.7, 0, '#a78460', brown, 0.75)
  c.translate(0, 13)
  c.rotate(
    -(
      0.065 +
      0.39 * air(t - 0.3) +
      0.082 * sin(7 * a - 1.5) +
      0.065 * sin(11 * a) -
      tilt * 0.36
    )
  )
  line(c, [0, 0, 0, 40], '#fff7df', 3.6)
  line(c, [0, 0, 0, 40], brown, 1.5)
  const d = 11 * sin(7 * a - 2.7) + 11 * air(t - 0.45) + 4 * sin(12 * a),
    e = d * 0.36 + 6 * sin(9 * a + 1)
  c.beginPath()
  c.moveTo(-14, 35)
  c.lineTo(14, 35)
  c.bezierCurveTo(13 + e, 67, 14 + d, 82, d + 15, 115)
  c.quadraticCurveTo(d, 112, d - 17, 116)
  c.bezierCurveTo(d - 16, 83, e - 14, 67, -14, 35)
  paint(
    c,
    grad(
      c,
      -6,
      28,
      16,
      118,
      0,
      '#ffb582',
      0.34,
      '#f58b60',
      0.7,
      '#ffb087',
      1,
      '#ffdaa7'
    ),
    brown,
    1.25
  )
  line(c, [11, 37, 10 + e, 66, 11 + d, 84, d + 12, 111], '#fff4caec', 1.6)
  oval(c, 0, 40, 2, 2, 0, '#935533')
  c.restore()
}
// 帘头沿窗洞内侧的木槽固定。坐标与 scene.png 的拱形内沿共用。
const innerArch = [
  [0, 130.8],
  [8, 128.7],
  [19, 125.85],
  [29, 124.35],
  [39, 124.05],
  [48, 124.65],
  [58, 125.95],
  [68, 128.25],
  [77, 131.15],
  [87, 135.4],
  [97, 141.05],
  [103, 145.3],
  [110, 151.6],
  [119, 161.2],
  [125, 169.6],
]
function archY(x: number): number {
  let i = 1
  while (i < innerArch.length - 1 && x > innerArch[i][0]) i++
  const [x0, y0] = innerArch[i - 1],
    [x1, y1] = innerArch[i]
  return mix(y0, y1, (x - x0) / (x1 - x0))
}
const pins = [17, 31, 42, 58, 69, 88, 100]
const gathers = [-0.1, 1.5, -0.35, 2.2, -0.4, 2, 0.35]
function archPath(
  c: Context,
  left: number,
  right: number,
  drop: number,
  move = true
): void {
  c[move ? 'moveTo' : 'lineTo'](left, archY(left) + drop)
  const step = (right - left) / 36
  for (let j = 1; j <= 36; j++) {
    c.lineTo(left + step * j, archY(left + step * j) + drop)
  }
}
function valance(c: Context, edges: number[][]): void {
  c.save()
  // 封闭帘头和窗框之间的接缝，并绘制不透光的折边。
  c.beginPath()
  archPath(c, pins[0], pins[6], 1.8)
  for (let i = 6; i >= 0; i--) {
    const [x, y] = edges[i]
    c.lineTo(x, y + 1.9)
  }
  c.closePath()
  paint(c, '#f7dbb9')
  for (let i = 0; i < 6; i++) {
    const f = i % 2 === 0
    const [px, py] = edges[i],
      [qx, qy] = edges[i + 1],
      left = pins[i],
      right = pins[i + 1]
    const seam = [
      px,
      py,
      px + (qx - px) * 0.32,
      py + (qy - py) * 0.24 + (f ? 2.1 : -0.9),
      qx - (qx - px) * 0.26,
      qy - (qy - py) * 0.25 + (f ? 1.25 : -0.7),
      qx,
      qy,
    ]
    const folded = grad(
      c,
      left,
      archY(left) + 6,
      right,
      archY(left) + 5,
      0,
      f ? '#e9ba91' : '#e5b181',
      0.17,
      f ? '#ffdfbd' : '#ffe3c5',
      0.46,
      f ? '#fffbee' : '#f4cda3',
      0.78,
      f ? '#fff1da' : '#d79865',
      1,
      f ? '#fad2ad' : '#e9b78f'
    )
    c.beginPath()
    archPath(c, right, left, 1.3)
    c.quadraticCurveTo(left - 0.25, archY(left) + 7, px, py)
    cubic(c, seam)
    c.quadraticCurveTo(right - 0.2, archY(right) + 7, right, archY(right) + 1.3)
    c.closePath()
    paint(c, folded, '#8d542c5c', 0.72)
    line(
      c,
      seam.map((n, k) => (k % 2 ? n - 0.85 : n)),
      '#fffcecbd',
      1
    )
    line(c, seam, '#99613f7a', 0.72)
    const x = mix(left, right, 0.3),
      fy = archY(x)
    line(c, [x, fy + 3, x - 0.7, fy + 7, x + 1.6, fy + 10], '#fffcdd8f', 1.2)
  }
  // 隐入压边下的投影和窄木条。固定的弧线在布料之上，窗扇在其后。
  for (let d = 0; d < 7; d++) {
    c.beginPath()
    archPath(c, 17, 100, 3.2 + d)
    paint(c, null, `rgba(127,66,32,${0.26 * (1 - d / 7) ** 2})`, 1.35)
  }
  c.beginPath()
  archPath(c, 12, 104, -0.8)
  archPath(c, 104, 12, 3.3, false)
  c.closePath()
  paint(
    c,
    grad(
      c,
      12,
      124,
      102,
      143,
      0,
      '#e8b88b',
      0.33,
      '#f4d3a9',
      0.84,
      '#d9a079',
      1,
      '#b6835c'
    ),
    '#704025c9',
    1.02
  )
  c.beginPath()
  archPath(c, 13, 103, 0.13)
  paint(c, null, '#fff5d9e6', 1.15)
  c.beginPath()
  archPath(c, 12.3, 103.6, 3.16)
  paint(c, null, '#734124d8', 0.84)
  c.restore()
}

function drawCurtain(c: Context, t: number, air: Air, night = false): void {
  const a = w * t
  // 每一条纵向褶线有独立的悬点、面向和摆动延迟。上部固定，波沿布面向下传播。
  const s = air(t - 0.2),
    lead = air(t + 0.12),
    lag = air(t - 0.38)
  const low = sin(4 * a - 0.6),
    flutter = sin(9 * a - 1.8),
    depth = sin(5 * a - 0.67)
  const sway = 11 * low + 3 * flutter
  const edge = (
    id: number,
    bx: number,
    by: number,
    dx: number,
    dy: number
  ): number[] => {
    const tx = pins[id] + 0.95 + id * 0.21,
      ty = archY(pins[id]) + 12.8 + gathers[id]
    const u = id / 6,
      phase = u * 1.78,
      k = air(t - 0.48 + u * 0.22)
    const ex = bx + dx * k + sway + (4 + u * 4) * sin(8 * a - phase - 2.4)
    const ey =
      by +
      dy * k -
      6 * low +
      6 * cos(5 * a - phase - 0.52) +
      4 * sin(8 * a + phase - 2.8)
    let p1x = tx - 4 + 17 * u + 34 * lead + 14 * sin(5 * a + phase),
      p1y = ty + 176 - 16 * u + 20 * cos(a * 5 + phase)
    let p2x =
      mix(tx, ex, 0.92) +
      u * 39 -
      22 +
      80 * (s - lag) +
      26 * sin(5 * a + phase - 1.5)
    let p2y = ey - 148 + 58 * u + 22 * sin(6 * a + phase - 0.3)
    // 用连续的三次曲线将两个方向的波叠加到下部。
    const h = 0.86 * air(t - 0.055) + 0.13
    p1x += 19 * u + 6 * sin(a * 5 - 1.1)
    p1x = mix(tx + 7 + 18 * u, p1x, 0.71)
    p1y += 13 * u - 15
    p2x -= (0.3 + u * 0.7) * 61 * h + 8 * sin(8 * a - phase)
    p2y -= 36 * h
    return [tx, ty, p1x, p1y, p2x, p2y, ex, ey]
  }
  const edges = [
    edge(0, 111, 648, 89, -47),
    edge(1, 151, 629, 114, -59),
    edge(2, 123, 596, 113, -61),
    edge(3, 226, 580, 106, -83),
    edge(4, 190, 546, 102, -72),
    edge(5, 285, 523, 122, -89),
    edge(6, 271, 494, 121, -95),
  ]
  const hem = [
    [22, 2, 8, 15],
    [6, -27, -25, 9],
    [16, -44, -12, 49],
    [6, -36, -12, 36],
    [22, -44, -21, 40],
    [4, -12, 7, 9],
  ]
  const backGradient = night
    ? ['#b6cfe644', '#708cba6a', '#5573a665', '#98bbee5a']
    : ['#fff5e8ed', '#ffe7d3d8', '#edbc94e3', '#ffead5e0']
  const surfaceGradient = night
    ? ['#c5dcff62', '#ebf4ff96', '#a6c9fc73', '#688ec448']
    : ['#fff8edbe', '#fffdf3e8', '#fff2dbda', '#ffe0c2be']
  c.save()
  c.lineJoin = 'round'
  c.lineCap = 'round'
  // 光透过反卷处后再落在相邻一层，保留褶线的远近顺序。
  for (const i of [0, 1, 2, 3, 4, 5]) {
    const p = edges[i],
      q = edges[i + 1],
      h = hem[i]
    const front = i % 2 === 0
    const dx = q[6] - p[6],
      dy = q[7] - p[7]
    const f = front ? surfaceGradient : backGradient
    const ink = night
      ? '#bfdeff9a'
      : grad(
          c,
          15,
          110,
          p[6],
          p[7],
          0,
          '#a6766350',
          0.28,
          '#8756438a',
          0.72,
          '#a25a2e9f',
          1,
          '#80411fbe'
        )
    const light = grad(
      c,
      p[6] - 0.12 * dy,
      p[7] + 0.12 * dx,
      q[6] + 0.08 * dy,
      q[7] - 0.08 * dx,
      0,
      f[0],
      0.18,
      f[1],
      0.75,
      f[2],
      1,
      f[3]
    )
    c.beginPath()
    c.moveTo(p[0], p[1])
    cubic(c, p)
    const hemline = [
      p[6],
      p[7],
      p[6] + h[0],
      p[7] + h[1],
      q[6] + h[2],
      q[7] + h[3],
      q[6],
      q[7],
    ]
    cubic(c, hemline)
    c.bezierCurveTo(q[4], q[5], q[2], q[3], q[0], q[1])
    c.closePath()
    paint(c, light, ink, 0.96)
    c.save()
    c.clip()
    for (const [f0, f1, wt, col] of [
      [0.03, 0.08, 2.2, '#fffef9c4'],
      [0.09, 0.44, 5, '#fffdf167'],
      [0.21, 0.68, 2.4, '#ffffff42'],
      [0.68, 0.82, 4.4, '#ffb38b25'],
    ] as const) {
      const u = p.map((x, k) => mix(x, q[k], mix(f0, f1, k / 7)))
      line(c, u, col, wt)
    }
    line(
      c,
      hemline.map((x, k) => x - (k % 2 ? 3 : 2)),
      '#fffdf1f0',
      2.1
    )
    c.restore()
    line(c, hemline, night ? '#accef7a0' : '#945026bf', 1.05)
  }
  // 柔光和透明归拢的布头
  c.save()
  if (night) c.globalAlpha = 0.65
  valance(c, edges)
  c.restore()
  const flap = 56 + 24 * s + 6 * depth
  c.beginPath()
  c.moveTo(-42, 449)
  c.bezierCurveTo(-15, 587, flap - 12, 613, flap, 703 - 18 * s)
  c.bezierCurveTo(flap - 15, 681 - 12 * s, 21, 720, 0, 726)
  c.lineTo(-36, 740)
  c.closePath()
  paint(
    c,
    night
      ? grad(
          c,
          -10,
          588,
          38,
          703,
          0,
          '#87b8ef75',
          0.45,
          '#c3defda6',
          1,
          '#6899d750'
        )
      : grad(
          c,
          -10,
          588,
          38,
          703,
          0,
          '#ffefdac9',
          0.45,
          '#fffbebf4',
          1,
          '#ffdcb6c2'
        ),
    night ? '#d4e6ff80' : '#bb85589c',
    1.15
  )
  line(
    c,
    [-17, 553, 10, 614, flap - 7, 647, flap - 5, 695 - 18 * s],
    '#fffef8d4',
    2
  )
  c.restore()
}

// 由尾根向末端逐节积分。关节旋转有时间差，尾尖会独立轻勾。
function drawTail(c: Context, t: number, night = false): void {
  c.save()
  const pts: (Point & { th: number; r: number; dx: number; dy: number })[] = [],
    n = 38
  let x = night ? 1374 : 1420,
    y = night ? 800 : 825
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      a = (t - u * 0.67) * w
    const bend =
      0.42 * sin(3 * a + 0.48) +
      0.098 * sin(5 * a - 1.15) +
      0.072 * sin(2 * a + 1.92)
    const flick =
      0.43 * gust(t - 0.38 * u, 4.0, 0.33) -
      0.26 * gust(t - 0.42 * u, 4.6, 0.36) +
      0.53 * gust(t - 0.37 * u, 10.21, 0.39)
    const th = night
      ? 0.18 -
        1.25 * smooth((u - 0.04) / 0.6) -
        1.25 * smooth((u - 0.57) / 0.49) +
        0.88 * bend * smooth((u - 0.14) / 0.51) +
        flick * smooth((u - 0.57) / 0.38)
      : -0.11 +
        1.42 * smooth((u - 0.04) / 0.55) +
        0.77 * smooth((u - 0.48) / 0.51) +
        bend * smooth((u - 0.18) / 0.51) +
        flick * smooth((u - 0.64) / 0.35)
    const r =
      (19 + 1.7 * sin(PI * u) - 3.9 * smooth((u - 0.56) / 0.5)) *
      (0.35 + 0.65 * smooth((u + 0.01) / 0.145))
    pts.push({ x, y, th, r, dx: cos(th), dy: sin(th) })
    x += (cos(th) * 195) / n
    y += (sin(th) * 195) / n
  }
  function offset(i: number, h: number, j = 0): Point {
    const p = pts[i]
    return {
      x: p.x - h * p.dy * p.r + j * p.dx,
      y: p.y + h * p.dx * p.r + j * p.dy,
    }
  }
  function border(h: number): void {
    for (let i = 0; i <= n; i++) pxy(c, offset(i, h), i ? 'lineTo' : 'moveTo')
  }
  const last = pts[n]
  function body(): void {
    c.beginPath()
    border(-1)
    c.arc(last.x, last.y, last.r, last.th - PI / 2, last.th + PI / 2)
    for (let i = n; i >= 0; i--) pxy(c, offset(i, 1))
    c.closePath()
  }
  c.save()
  c.translate(4, 5)
  c.shadowColor = '#75411d4a'
  c.shadowBlur = 9
  c.shadowOffsetY = 2
  body()
  paint(c, '#96532223')
  c.restore()
  body()
  paint(
    c,
    night
      ? grad(
          c,
          1366,
          812,
          1490,
          678,
          0,
          '#a0785d',
          0.25,
          '#dca065',
          0.5,
          '#c7a793',
          0.79,
          '#e6be87',
          1,
          '#fae4c7'
        )
      : grad(
          c,
          1425,
          805,
          1490,
          967,
          0,
          '#f8deb9',
          0.22,
          '#ffe4c2',
          0.38,
          '#fff4e3',
          0.68,
          '#ffeacb',
          0.86,
          '#ffefcf',
          1,
          '#eec5a5'
        )
  )
  c.save()
  c.clip()
  // 贴合弯曲中心线的水彩色斑
  const seed = rng(592)
  for (const [i0, i1, color] of [
    [0, 6, '#c68552'],
    [7, 10, '#c6a895'],
    [13, 17, '#f0a76f'],
    [21, 23, '#b89e86'],
    [26, 28, '#e69e60'],
    [32, 37, '#b49579'],
  ] as const) {
    for (let j = 0; j < 6; j++) {
      const lo = max(0, i0 + (j % 3) - 1),
        hi = min(n, i1 + (j % 3 === 2 ? -1 : 1))
      function stripe(i: number, sg: number): void {
        for (let k = 0; k <= 28; k++) {
          const f = sg * (1.14 - (2.28 * k) / 28)
          const v = offset(
            i,
            f,
            1.6 * cos(f * 4 + 1 + i) + f * 3 + (seed() - 0.5) * 9
          )
          pxy(c, v, k === 0 && sg === 1 ? 'moveTo' : 'lineTo')
        }
      }
      c.beginPath()
      stripe(lo, 1)
      stripe(hi, -1)
      c.closePath()
      paint(c, `${color}22`)
    }
  }
  for (let j = 0; j < 18; j++) {
    c.beginPath()
    border(-0.92 + j * 0.11)
    c.lineWidth = 5
    if (j < 6) {
      c.strokeStyle = `rgba(255,255,255,${0.026 + j * 0.023})`
    } else if (j > 11) {
      c.strokeStyle = `rgba(109,53,26,${(j - 11) * 0.012})`
    } else {
      c.strokeStyle = '#fff6dd0a'
    }
    c.stroke()
  }
  for (let v = 0; v < 240; v++) {
    const i = ~~(seed() * (n + 1)),
      h = seed() * 2 - 1,
      p = offset(i, h, (seed() - 0.5) * 5),
      q = offset(min(n, i + 2), h + (seed() - 0.4) * 0.17, seed() * 5)
    line(
      c,
      [p.x, p.y, q.x, q.y],
      seed() > 0.48 ? '#fffbec50' : '#94482119',
      0.4 + 1.0 * seed()
    )
  }
  for (let i = 0; i < 84; i++) {
    const h = seed() * 2 - 1,
      rad = sqrt(1 - h * h)
    const p = offset(n, h, -5 - 3 * seed()),
      q = offset(n, h + 0.09 * (seed() - 0.5), rad * last.r)
    line(
      c,
      [p.x, p.y, q.x, q.y],
      seed() > 0.4 ? '#f6dfba7c' : '#69482222',
      0.25 + seed()
    )
  }
  c.restore()
  body()
  paint(
    c,
    null,
    grad(
      c,
      1410,
      822,
      1474,
      921,
      0,
      '#99663600',
      0.19,
      '#86532975',
      0.4,
      '#6e3e22be',
      1,
      '#653715af'
    ),
    1.12
  )
  for (let j = 0; j < 63; j++) {
    const f = seed() * 1.99 - 0.995,
      rad = sqrt(1 - f * f)
    const pa = offset(n, f * 0.88, rad * (last.r - 8)),
      pb = offset(n, f * 0.96 + 0.05, rad * (last.r + 8 * seed() - 3))
    line(
      c,
      [pa.x, pa.y, pb.x, pb.y],
      ['#bb7e5579', '#fff2d8c0', '#ab775265', '#6e3a2a6b', '#fff1d8bf'][j % 5],
      0.4 + seed() * 0.84
    )
  }
  for (let j = 0; j < 90; j++) {
    const h = seed() > 0.5 ? 1 : -1,
      a = 2 + ~~(seed() * (n - 3))
    const p = offset(a, h * 0.84),
      q = offset(a + 1, h * (0.97 + seed() * 0.215), 5 * seed())
    line(
      c,
      [p.x, p.y, q.x, q.y],
      seed() > 0.37 ? '#6e352049' : '#fff4e7c9',
      0.3 + seed() * 0.8
    )
  }
  c.restore()
}
// 从书脊沿叶片向外积分。各页以略不同的弧度和时差迎风，边长保持恒定。
function drawBook(c: Context, t: number, air: Air): void {
  c.save()
  const v = air(t - 0.52)
  oval(c, 1394, 840, 68, 7, -0.045, `rgba(128,66,25,${0.075 + v * 0.11})`)
  for (let j = 0; j < 5; j++) {
    const k = j / 4,
      a = w * (t - 0.028 * j)
    const g = clamp((air(t - 0.46 - 0.019 * j) - 0.084) * 1.096)
    const lift = clamp(
      g * (0.9 + 0.088 * k) +
        (0.022 + 0.019 * k) * sin(10 * a - 1.6) * g +
        0.029 * k
    )
    const outer: Point[] = [],
      inner: Point[] = [],
      N = 30
    let x = 1317.6,
      y = 858.4 - j * 0.95,
      z = 0
    for (let i = 0; i <= N; i++) {
      const u = i / N
      // 在纸张本地坐标中计算卷曲、透视缩短和落纸的弧度
      const rising = smooth((u - 0.265) / 0.39),
        twist = sin(6 * a + u * 4) * 0.048 * lift
      const angle =
        (0.78 - 0.064 * k) * exp(-u * 15) +
        (0.05 - 0.064 * u) +
        lift * (0.1 + 1.205 * rising - 0.97 * smooth((u - 0.77) / 0.3)) +
        twist
      const thickness =
        (0.045 + sin(PI * u) ** 0.72) * (9 + 1 * k + lift * 13) * (1 - 0.1 * u)
      const persp = 1 + z / 2800
      outer.push({ x, y })
      inner.push({
        x: x - thickness * (0.5 + 0.14 * lift),
        y: y - thickness * (0.88 + 0.17 * cos(angle)),
      })
      const de = (192 - 0.8 * k) / N
      const yaw = 0.685 - lift * 0.55 + twist * 0.45
      x += cos(angle) * cos(yaw) * de * persp
      z += cos(angle) * sin(yaw) * de
      y -= sin(angle) * de + 0.03 * cos(angle) * sin(yaw) * de
    }
    function leaf(): void {
      c.beginPath()
      inner.forEach((p, i) => pxy(c, p, i ? 'lineTo' : 'moveTo'))
      for (let i = N; i >= 0; i--) pxy(c, outer[i])
      c.closePath()
    }
    leaf()
    const gpaper = grad(
      c,
      1317,
      855,
      Math.max(1420, x),
      Math.min(840, y),
      0,
      '#f3ca96',
      0.12,
      '#fffbeb',
      0.32,
      '#fff7e6',
      0.62,
      '#ffe5bf',
      0.82,
      '#fff7dc',
      1,
      '#fffdfa'
    )
    paint(c, gpaper, j === 4 ? '#995527dd' : '#ae6a36ae', j === 4 ? 1.15 : 0.86)
    if (j === 4) {
      for (const f of [0.21, 0.63, 0.77]) {
        c.beginPath()
        for (let i = 0; i <= N; i++) {
          const p = inner[i],
            q = outer[i]
          c[i ? 'lineTo' : 'moveTo'](mix(p.x, q.x, f), mix(p.y, q.y, f))
        }
        paint(
          c,
          null,
          f === 0.63 ? '#d08f4145' : '#fffef1ee',
          f === 0.63 ? 0.75 : 1.6
        )
      }
    }
  }
  const a = w * t,
    d = sin(6 * a - 1.45),
    f = sin(11 * a + 0.3)
  const ex = 1423 + 10 * v + 2 * d,
    ey = 915 - 17 * v + 4 * d
  c.beginPath()
  c.moveTo(1324, 860)
  c.bezierCurveTo(1371, 839, 1372, 891 - 9 * v, 1390, 892 - 10 * v + 3 * f)
  c.bezierCurveTo(1402, 894 - 11 * v + 3 * f, ex - 13, ey - 19, ex + 6, ey - 3)
  c.lineTo(ex, ey - 2)
  c.lineTo(ex - 2, ey + 3)
  c.bezierCurveTo(
    ex - 14,
    ey - 7,
    1402,
    904 - 11 * v + 3 * f,
    1389,
    901 - 10 * v + 3 * f
  )
  c.bezierCurveTo(1363, 895 - 9 * v, 1365, 850, 1324, 864)
  c.closePath()
  c.save()
  c.shadowColor = '#95351132'
  c.shadowBlur = 4
  c.shadowOffsetY = 4
  paint(
    c,
    grad(
      c,
      1325,
      860,
      ex,
      ey,
      0,
      '#ac4528',
      0.25,
      '#fc9a71',
      0.58,
      '#eb7846',
      0.88,
      '#ffc58c',
      1,
      '#e78e68'
    ),
    '#924326',
    1.2
  )
  c.restore()
  line(
    c,
    [1326, 861, 1369, 843, 1370, 894 - 9 * v, 1390, 894 - 10 * v + 3 * f],
    '#ffe0baad',
    1.1
  )
  c.restore()
}

function leaf(
  c: Context,
  x: number,
  y: number,
  rot: number,
  size: number,
  a: number
): void {
  c.save()
  c.translate(x, y)
  c.rotate(rot)
  c.scale(size, size)
  c.globalAlpha *= a
  c.beginPath()
  c.moveTo(-19, 0)
  c.bezierCurveTo(-8, 2, -6, -6, 18, -1)
  c.bezierCurveTo(6, 1, 1, 11, -19, 0)
  paint(c, '#ffe8c7bf', '#b27047cf', 0.95)
  line(c, [-18, 0.1, -6, 2, 6, 0.1, 15, -0.5], '#d7824595', 0.87)
  c.restore()
}
function atmosphere(c: Context, t: number, air: Air): void {
  const a = w * t
  const rand = rng(61836)
  for (let i = 0; i < 54; i++) {
    const x0 = rand(),
      X = x0 < 0.48 ? 20 + 655 * x0 : 1140 + 360 * (x0 - 0.48) * 2
    const y = 94 + 710 * rand(),
      h = rand() * 6,
      D = rand() * 2.1 + 0.55
    const x = X + sin(a * 2 + h) * 27 + sin(5 * a + h) * 7,
      ty = y + cos(a * 2 + h) * 17 + 7 * cos(4 * a + h)
    const opacity = (0.2 + 0.8 * (0.5 + 0.5 * sin(a * 3 + h * 5)) ** 3) * 0.9
    c.globalAlpha = opacity
    oval(c, x, ty, D, D, 0, '#fffcdeec')
    oval(c, x, ty, D * 2.25, D * 2.25, 0, '#fff9bb42')
  }
  c.globalAlpha = 1
  const v = air(t - 0.46)
  leaf(
    c,
    310 + 45 * v + 26 * sin(2 * a),
    599 - 34 * v + 14 * sin(3 * a),
    -0.3 + 0.29 * sin(5 * a),
    1,
    0.84
  )
  leaf(
    c,
    376 + 27 * v + 12 * sin(3 * a + 0.4),
    256 - 29 * v + 13 * sin(4 * a + 1),
    0.36 + 0.39 * sin(5 * a + 0.57),
    0.94,
    0.82
  )
  leaf(
    c,
    1490 + 27 * air(t - 0.77) + 20 * sin(3 * a - 0.1),
    732 - 26 * v + 12 * sin(4 * a + 0.6),
    -0.18 + 0.3 * sin(4 * a),
    0.88,
    0.84
  )
  line(
    c,
    [249, 563, 265, 599 - 7 * v, 308, 623 - 11 * v, 361, 630 - 9 * v],
    grad(
      c,
      251,
      555,
      349,
      622,
      0,
      '#8e88ad00',
      0.42,
      '#8885b27e',
      1,
      '#8281bd00'
    ),
    1.22
  )
  const u = air(t - 0.73)
  line(
    c,
    [
      1320,
      765,
      1362,
      699 + 16 * sin(4 * a),
      1409,
      750 - 39 * u,
      1460,
      681 - 17 * u,
    ],
    grad(
      c,
      1320,
      765,
      1460,
      678,
      0,
      '#9184a200',
      0.43,
      '#7d7b9d9e',
      1,
      '#7d7b9d00'
    ),
    1.19
  )
  line(
    c,
    [
      1420,
      692 - 18 * u,
      1457,
      647 - 4 * u,
      1510,
      696 - 42 * u,
      1557,
      666 - 5 * u,
    ],
    grad(
      c,
      1420,
      701,
      1543,
      669,
      0,
      '#7d7b9d00',
      0.52,
      '#7d7b9d8e',
      1,
      '#7d7b9d00'
    ),
    1
  )
}
// 月光下的星星和远处的流星。保留中间的标题区。
function starlight(c: Context, t: number): void {
  const a = w * t,
    random = rng(8347)
  function shine(x: number, y: number, r: number, opacity: number): void {
    c.save()
    c.translate(x, y)
    c.globalAlpha = opacity
    const halo = c.createRadialGradient(0, 0, 0, 0, 0, r * 4)
    halo.addColorStop(0, '#ffdf98b0')
    halo.addColorStop(0.21, '#ffbd5760')
    halo.addColorStop(1, '#df895500')
    oval(c, 0, 0, r * 4, r * 4, 0, halo)
    c.beginPath()
    c.moveTo(0, -r * 1.35)
    c.quadraticCurveTo(0.11 * r, -0.1 * r, r, 0)
    c.quadraticCurveTo(0.12 * r, 0.12 * r, 0, r * 1.35)
    c.quadraticCurveTo(-0.12 * r, 0.12 * r, -r, 0)
    c.quadraticCurveTo(-0.1 * r, -0.1 * r, 0, -r * 1.35)
    paint(c, '#fff6ce')
    c.restore()
  }
  c.save()
  for (let j = 0; j < 63; j++) {
    const x = 70 + 1450 * random(),
      y = 118 + 647 * random(),
      k = random() * TAU
    if (x > 435 && x < 1140 && y > 213) continue
    if (x > 1160 && y > 540) continue
    const s = (0.5 + 0.5 * sin(((j % 4) + 2) * a + k)) ** 3
    if (j % 6 === 1) shine(x, y, 1.5 + s * 3, 0.25 + 0.7 * s)
    else {
      c.globalAlpha = 0.25 + 0.65 * s
      oval(c, x, y, 0.64 + s, 0.64 + s, 0, '#d6ecff')
      c.globalAlpha = 1
    }
  }
  for (const [start, cx, cy] of [
    [2.6, 1310, 102],
    [11, 733, 123],
  ]) {
    const u = (t - start) / 1.28
    if (u < 0 || u > 1) continue
    const x = cx - 203 * u,
      y = cy + 84 * u
    c.globalAlpha = 0.68 * sin(u * PI) ** 2
    line(
      c,
      [x, y, x + 124, y - 51],
      grad(
        c,
        x,
        y,
        x + 124,
        y - 51,
        0,
        '#ffedcf',
        0.25,
        '#ecedffb5',
        1,
        '#92aafa00'
      ),
      1.65
    )
    oval(c, x, y, 2.3, 2.3, 0, '#fff3da')
    c.globalAlpha = 1
  }
  const pulse = 0.5 + 0.5 * sin(6 * a - 0.2)
  shine(1156, 558, 13 + 6 * pulse, 0.34 + 0.63 * pulse)
  for (let j = 0; j < 7; j++) {
    const phase = (TAU * j) / 7 + 2 * a
    shine(
      1155 + cos(phase) * (28 + 2 * j),
      556 + sin(phase) * 30,
      1.3 + 1.15 * sin(phase * 3),
      0.5 + 0.36 * sin(phase)
    )
  }
  c.restore()
}
function draw(c: Context, t: number, night: boolean): void {
  c.save()
  c.lineJoin = 'round'
  c.lineCap = 'round'
  if (night) {
    starlight(c, t)
  } else {
    atmosphere(c, t, breeze)
  }
  drawCurtain(c, t, breeze, night)
  chime(c, t, breeze, night)
  drawTail(c, t, night)
  if (!night) drawBook(c, t, breeze)
  c.restore()
}
export function renderBookhouse(
  c: Context,
  t: number,
  width = WIDTH,
  height = HEIGHT,
  night = false
): void {
  c.save()
  c.scale(width / WIDTH, height / HEIGHT)
  draw(c, ((t % LOOP) + LOOP) % LOOP, night)
  c.restore()
}
