import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const CASE = '#eae6db'
const CASE_SHADE = '#d5cfc0'
const LIP = '#2c2b28'
const INK = '#5a554a'
const GREEN = '#55e06a'

/** Width of the glass, in scene units. 4:3 */
export const SCREEN_W = 3.2
const SCREEN_H = 2.4
/** The tube sits high in the face, leaving a chin for the controls */
const SCREEN_Y = 0.33
const CHIN_Y = -1.42

export type TellyControl =
  | { kind: 'screen' }
  | { kind: 'step'; delta: 1 | -1 }
  | { kind: 'play' }
  | { kind: 'mute' }

type TellyState = { channel: number; playing: boolean; muted: boolean }

/** Speckle for the colour, and dents for the bump map, so every surface reads as grainy clay */
function clayGrain() {
  const size = 512
  const paint = (base: number, draw: (ctx: CanvasRenderingContext2D) => void) => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = `rgb(${base},${base},${base})`
    ctx.fillRect(0, 0, size, size)
    draw(ctx)
    const texture = new THREE.CanvasTexture(canvas)
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping
    texture.repeat.set(0.9, 0.9)
    texture.anisotropy = 8
    return texture
  }
  /** Noise on every pixel: the grain itself */
  const sand = (ctx: CanvasRenderingContext2D, strength: number) => {
    const image = ctx.getImageData(0, 0, size, size)
    for (let i = 0; i < image.data.length; i += 4) {
      const n = (Math.random() - 0.5) * strength
      image.data[i] += n
      image.data[i + 1] += n
      image.data[i + 2] += n
    }
    ctx.putImageData(image, 0, 0)
  }
  const dots = (ctx: CanvasRenderingContext2D, count: number, radius: number, alpha: number) => {
    for (let i = 0; i < count; i++) {
      const v = Math.random() > 0.5 ? 255 : 0
      ctx.fillStyle = `rgba(${v},${v},${v},${alpha})`
      ctx.beginPath()
      ctx.arc(Math.random() * size, Math.random() * size, radius * (0.5 + Math.random()), 0, Math.PI * 2)
      ctx.fill()
    }
  }

  const speckle = paint(225, (ctx) => {
    sand(ctx, 34)
    dots(ctx, 900, 1.3, 0.2)
  })
  speckle.colorSpace = THREE.SRGBColorSpace
  const dents = paint(128, (ctx) => {
    dots(ctx, 220, 16, 0.07)
    sand(ctx, 60)
  })
  return { speckle, dents }
}

function roundedRect<T extends THREE.Path>(path: T, w: number, h: number, r: number, cx = 0, cy = 0) {
  const x = cx - w / 2
  const y = cy - h / 2
  path.moveTo(x + r, y)
  path.lineTo(x + w - r, y)
  path.quadraticCurveTo(x + w, y, x + w, y + r)
  path.lineTo(x + w, y + h - r)
  path.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  path.lineTo(x + r, y + h)
  path.quadraticCurveTo(x, y + h, x, y + h - r)
  path.lineTo(x, y + r)
  path.quadraticCurveTo(x, y, x + r, y)
  return path
}

/** Builds a nineties PC monitor. `screen` is the material of its glass */
export function createTelly(screen: THREE.Material, channels: number) {
  const group = new THREE.Group()
  const disposables: { dispose(): void }[] = []
  const own = <T extends { dispose(): void }>(item: T) => {
    disposables.push(item)
    return item
  }
  const { speckle, dents } = clayGrain()
  own(speckle)
  own(dents)
  const clay = (color: string) =>
    own(
      new THREE.MeshStandardMaterial({
        // The speckle map darkens a little on average, so the colour is lifted to match
        color: new THREE.Color(color).multiplyScalar(1.25),
        map: speckle,
        roughness: 0.85,
        metalness: 0,
        bumpMap: dents,
        bumpScale: 1,
      }),
    )
  const casing = clay(CASE)
  const shade = clay(CASE_SHADE)
  const lip = clay(LIP)
  const ink = clay(INK)
  const keyCap = clay(CASE)

  const add = (
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
    parent: THREE.Object3D = group,
  ) => {
    const mesh = new THREE.Mesh(own(geometry), material)
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
  const box = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 6, r)

  /** A box whose back is smaller than its front, like the neck of a tube */
  const tapered = (w: number, h: number, d: number, r: number, backW: number, backH: number) => {
    const geometry = new RoundedBoxGeometry(w, h, d, 8, r)
    const position = geometry.attributes.position
    for (let i = 0; i < position.count; i++) {
      const t = 0.5 - position.getZ(i) / d
      position.setX(i, position.getX(i) * (1 + (backW / w - 1) * t))
      position.setY(i, position.getY(i) * (1 + (backH / h - 1) * t))
    }
    geometry.computeVertexNormals()
    return geometry
  }

  /** A rounded frame `depth` thick. `hole` is width, height, corner radius, centre height */
  const frame = (w: number, h: number, r: number, depth: number, bevel: number, hole: number[]) => {
    const shape = roundedRect(new THREE.Shape(), w - bevel * 2, h - bevel * 2, r)
    const [holeW, holeH, holeR, holeY = 0] = hole
    shape.holes.push(roundedRect(new THREE.Path(), holeW + bevel * 2, holeH + bevel * 2, holeR, 0, holeY))
    return new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 6,
      curveSegments: 32,
    })
  }

  // The face: a thick frame standing proud of the case behind it
  add(frame(4.15, 3.75, 0.16, 0.36, 0.07, [3.42, 2.62, 0.1, SCREEN_Y]), casing, 0, 0, 0.24)
  add(box(4.08, 3.68, 0.6, 0.12), casing, 0, 0, 0.02)
  add(frame(3.46, 2.66, 0.08, 0.1, 0.03, [3.1, 2.32, 0.1]), lip, 0, SCREEN_Y, 0.34)

  // Behind it the case steps in, then narrows to the neck of the tube
  add(box(3.66, 3.3, 0.55, 0.12), shade, 0, -0.02, -0.5)
  add(tapered(3.75, 3.2, 2.3, 0.16, 3.1, 2.4), casing, 0, -0.12, -1.85)
  // Vent slots down the side that shows, lying along its slope, and two screws
  const slope = Math.atan((3.75 - 3.1) / 2 / 2.3)
  const halfWidthAt = (z: number) => 1.875 - (-0.7 - z) * Math.tan(slope)
  for (let i = 0; i < 8; i++) {
    const slot = add(box(0.03, 0.035, 0.8, 0.012), ink, halfWidthAt(-1.9) + 0.004, 0.55 - i * 0.14, -1.9)
    slot.rotation.y = -slope
  }
  for (const y of [0.85, -0.95]) add(new THREE.SphereGeometry(0.035, 12, 8), ink, 1.83, y, -0.5)

  // Glass: a plane bulged towards the viewer
  const glass = new THREE.PlaneGeometry(SCREEN_W, SCREEN_H, 48, 36)
  const position = glass.attributes.position
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i) / (SCREEN_W / 2)
    const y = position.getY(i) / (SCREEN_H / 2)
    position.setZ(i, 0.12 * (1 - x * x) * (1 - y * y))
  }
  const display = add(glass, screen, 0, SCREEN_Y, 0.36)
  display.castShadow = display.receiveShadow = false
  display.userData.control = { kind: 'screen' } satisfies TellyControl

  // Room light caught on the curved glass
  const sheen = document.createElement('canvas')
  sheen.width = 256
  sheen.height = 192
  const gloss = sheen.getContext('2d')!
  const streak = gloss.createLinearGradient(0, 0, 150, 190)
  streak.addColorStop(0, 'rgba(255,245,225,0.22)')
  streak.addColorStop(0.42, 'rgba(255,245,225,0.03)')
  streak.addColorStop(0.43, 'rgba(255,245,225,0)')
  gloss.fillStyle = streak
  gloss.fillRect(0, 0, 256, 192)
  const glare = own(
    new THREE.MeshBasicMaterial({
      map: own(new THREE.CanvasTexture(sheen)),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  )
  const reflection = new THREE.Mesh(glass, glare)
  reflection.position.z = 0.004
  display.add(reflection)

  // The row of small round buttons in the chin, each with a mark printed under it
  const mark = (text: string, x: number) => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 64
    const ctx = canvas.getContext('2d')!
    ctx.font = '700 46px "Geist Variable", system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = INK
    ctx.fillText(text, 32, 34)
    const texture = own(new THREE.CanvasTexture(canvas))
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 8
    const material = own(new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false }))
    add(new THREE.PlaneGeometry(0.17, 0.17), material, x, CHIN_Y - 0.21, 0.672).castShadow = false
  }

  const button = (control: TellyControl, x: number, text: string) => {
    const mount = new THREE.Group()
    mount.position.set(x, CHIN_Y, 0.66)
    mount.userData.control = control
    group.add(mount)
    add(new THREE.TorusGeometry(0.115, 0.018, 10, 36), shade, 0, 0, 0.01, mount)
    const cap = add(new THREE.CylinderGeometry(0.095, 0.105, 0.13, 32).rotateX(Math.PI / 2), keyCap, 0, 0, 0.04, mount)
    mark(text, x)
    return cap
  }

  const previous = button({ kind: 'step', delta: -1 }, -0.3, '\u00AB')
  const next = button({ kind: 'step', delta: 1 }, 0.06, '\u00BB')
  const play = button({ kind: 'play' }, 0.52, '\u25B6')
  const sound = button({ kind: 'mute' }, 0.88, '\u266A')

  // Indicator lights, one a project: the lit one says which is loaded
  const led = clay(GREEN)
  led.emissive.set(GREEN)
  led.emissiveIntensity = 0.7
  const dot = new THREE.SphereGeometry(0.028, 12, 8)
  for (let i = 0; i < channels; i++) {
    add(dot.clone(), ink, -1.75 + i * 0.17, CHIN_Y - 0.11, 0.665)
    add(box(0.07, 0.025, 0.012, 0.005), ink, -1.75 + i * 0.17, CHIN_Y + 0.07, 0.668)
  }
  own(dot)
  const lamp = add(new THREE.SphereGeometry(0.036, 14, 10), led, -1.75, CHIN_Y - 0.11, 0.675)

  // Swivel collar and foot
  add(new THREE.CylinderGeometry(0.95, 1.12, 0.45, 48), shade, 0, -2.05, -0.55)
  add(box(3.1, 0.24, 2.3, 0.11), casing, 0, -2.38, -0.5)

  return {
    group,
    update({ channel, playing, muted }: TellyState) {
      // Latched buttons sit pushed in
      play.position.z = playing ? 0.005 : 0.04
      sound.position.z = muted ? 0.005 : 0.04
      lamp.position.x = -1.75 + channel * 0.17
      previous.position.z = next.position.z = 0.04
    },
    dispose() {
      disposables.forEach((item) => item.dispose())
    },
  }
}
