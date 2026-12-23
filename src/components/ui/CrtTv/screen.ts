import type { Project } from '@/types'

/** 4:3, like the tube it is shown on */
export const SCREEN_WIDTH = 1024
export const SCREEN_HEIGHT = 768

const MONO = 'ui-monospace, "SF Mono", "JetBrains Mono", Menlo, Consolas, monospace'

export type ScreenStatus = 'idle' | 'loading' | 'missing'

/** The blue screen shown while no demo is playing. Few, big lines: the tube is small on the page */
export function drawBlueScreen(
  ctx: CanvasRenderingContext2D,
  projects: Project[],
  channel: number,
  status: ScreenStatus,
  seconds: number,
) {
  const background = ctx.createLinearGradient(0, 0, 0, SCREEN_HEIGHT)
  background.addColorStop(0, '#212ec0')
  background.addColorStop(0.62, '#1a22a4')
  background.addColorStop(1, '#141a86')
  ctx.shadowBlur = 0
  ctx.fillStyle = background
  ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT)

  ctx.font = `600 40px ${MONO}`
  ctx.textBaseline = 'top'
  ctx.textAlign = 'left'

  const left = 56
  const lineHeight = 60
  let y = 62

  // Title in an inverted bar, centred
  const title = 'BILAL.SYS'
  const barWidth = ctx.measureText(title).width + 72
  ctx.fillStyle = '#e9ecff'
  ctx.fillRect((SCREEN_WIDTH - barWidth) / 2, y - 8, barWidth, 56)
  ctx.fillStyle = '#161d92'
  ctx.fillText(title, (SCREEN_WIDTH - barWidth) / 2 + 36, y)
  y += lineHeight * 2

  ctx.shadowColor = 'rgba(196,214,255,0.55)'
  ctx.shadowBlur = 10
  ctx.fillStyle = '#dfe5ff'
  const print = (text = '') => {
    ctx.fillText(text, left, y)
    y += lineHeight
  }

  print('No bugs shown to the audience.')
  print('Live demo replaced by a recording.')
  print()
  projects.forEach((project, i) => print(`${i === channel ? '>' : ' '} 0${i + 1}  ${project.name}`))
  print()

  let prompt = 'C:\\> press PLAY'
  if (status === 'loading') prompt = `C:\\> loading${'.'.repeat(Math.floor(seconds * 3) % 4)}`
  else if (status === 'missing') prompt = 'C:\\> no recording yet'
  print(prompt)
  if (Math.floor(seconds * 2) % 2 === 0) ctx.fillRect(left + ctx.measureText(prompt).width + 12, y - lineHeight, 24, 40)
}

/** A video frame, letterboxed to keep its shape */
export function drawVideo(ctx: CanvasRenderingContext2D, video: HTMLVideoElement) {
  const scale = Math.min(SCREEN_WIDTH / video.videoWidth, SCREEN_HEIGHT / video.videoHeight)
  const width = video.videoWidth * scale
  const height = video.videoHeight * scale
  ctx.shadowBlur = 0
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT)
  ctx.drawImage(video, (SCREEN_WIDTH - width) / 2, (SCREEN_HEIGHT - height) / 2, width, height)
}
