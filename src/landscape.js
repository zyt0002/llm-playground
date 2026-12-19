// The home figure samples a smooth logit field. Each depth slice represents
// a separate synthetic distribution, normalized over exactly 181 positions.
import { normalize } from './labs/attention.js'
const bump = (x, center, width) => Math.exp(-(((x - center) / width) ** 2))
export function landscape(t) {
  return Array.from({ length: 61 }, (_, i) => {
    const d = i / 60
    return normalize(
      Array.from({ length: 181 }, (_, j) => {
        const x = j / 180
        return (
          (2.2 * bump(x, 0.28 + 0.14 * d, 0.096) +
            2.85 * bump(x, 0.64 - 0.18 * d, 0.081) +
            1.85 * bump(x, 0.79 + 0.11 * d, 0.075) +
            0.45 * Math.sin(16 * x + 5 * d) +
            0.21 * Math.cos(27 * x - 8 * d)) /
          t
        )
      }),
    )
  })
}
export function paint(canvas, temp) {
  const { width: w, height: h } = canvas.getBoundingClientRect()
  if (!w || !h) return
  const dpr = Math.min(2.5, window.devicePixelRatio || 1.5)
  canvas.width = w * dpr
  canvas.height = h * dpr
  const ctx = canvas.getContext('2d')
  ctx.scale((w * dpr) / 800, (h * dpr) / 350)
  const data = landscape(temp)
  const shades = ['#7050e9', '#a470ff', '#7956ff', '#9abaff', '#42ddef', '#8cb6ff', '#bc81ff']
  const grad = ctx.createLinearGradient(40, 0, 810, 0)
  shades.forEach((c, i) => grad.addColorStop(i / (shades.length - 1), c))
  const map = (i, j) => [(j / 180) * 920 - 100 + i * 2.4, 177 + 2.17 * i - j * 0.21 - 3200 * data[i][j]]
  // Back-to-front translucent contours, with a denser ridge at each tenth slice.
  for (let i = 0; i < data.length; i++) {
    const row = data[i],
      line = new Path2D()
    row.forEach((_, j) => line.lineTo(...map(i, j)))
    ctx.strokeStyle = grad
    ctx.fillStyle = grad
    const bold = i % 10 === 0
    ctx.globalAlpha = bold ? 0.87 : 0.31
    ctx.lineWidth = bold ? 1.25 : 0.73
    ctx.stroke(line)
    if (bold) {
      ctx.lineWidth = 7
      ctx.globalAlpha = 0.09
      ctx.stroke(line)
    }
    const body = new Path2D(line)
    body.lineTo(1050, 430)
    body.lineTo(-180, 430)
    ctx.globalAlpha = 0.012
    ctx.fill(body)
    if (i > 0) {
      ctx.beginPath()
      for (let j = 0; j < 181; j += 2) {
        ctx.moveTo(...map(i - 1, j))
        ctx.lineTo(...map(i, j))
      }
      ctx.globalAlpha = 0.22
      ctx.lineWidth = 0.6
      ctx.stroke()
    }
    ctx.fillStyle = '#e5eeff'
    for (let j = 0; j < 181; j += 2) {
      ctx.globalAlpha = 0.26 + Math.min(0.7, row[j] * 29)
      ctx.beginPath()
      ctx.arc(...map(i, j), bold && j % 4 === 0 ? 1.35 : 0.67, 0, 2 * Math.PI)
      ctx.fill()
    }
  }
  ctx.globalAlpha = 1
  for (let i of [10, 30, 50]) {
    const line = data[i],
      j = line.indexOf(Math.max(...line)),
      [x, y] = map(i, j)
    const glow = ctx.createRadialGradient(x, y, 1, x, y, 24)
    glow.addColorStop(0, '#ffffffda')
    glow.addColorStop(0.2, '#a7d6ff66')
    glow.addColorStop(1, '#61a1ff00')
    ctx.fillStyle = glow
    ctx.fillRect(x - 24, y - 24, 48, 48)
    ctx.beginPath()
    ctx.fillStyle = '#fff'
    ctx.arc(x, y, 2.6, 0, 2 * Math.PI)
    ctx.fill()
  }
}
