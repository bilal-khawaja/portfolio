import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { logos, type Logo } from './logos'

const RIM = '#d9cdb8'
const PATCH = '#f1e6d4'
const PATCH_RADIUS = 0.19
const PATCH_DEPTH = 0.04
/** Radius of the patch centre. Patches are bent to curve concentrically around the globe */
const PATCH_CENTER = 1.01

const OCEAN_CLAY = '#4f84a8'

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

/**
 * Recolours the Earth maps as flat clay: blue ocean, green and tan land, cream ice,
 * with speckle for a hand-worked surface. Also returns a height map (land raised)
 */
async function loadClayMaps() {
  const [atmos, spec] = await Promise.all([
    loadImage('/textures/earth_atmos_2048.jpg'),
    loadImage('/textures/earth_specular_2048.jpg'),
  ])
  const W = 1024
  const H = 512
  const read = (img: HTMLImageElement) => {
    const c = document.createElement('canvas')
    c.width = W
    c.height = H
    const ctx = c.getContext('2d', { willReadFrequently: true })!
    ctx.drawImage(img, 0, 0, W, H)
    return ctx.getImageData(0, 0, W, H).data
  }
  const a = read(atmos)
  const s = read(spec)

  const colorCanvas = document.createElement('canvas')
  const heightCanvas = document.createElement('canvas')
  colorCanvas.width = heightCanvas.width = W
  colorCanvas.height = heightCanvas.height = H
  const cctx = colorCanvas.getContext('2d')!
  const hctx = heightCanvas.getContext('2d')!
  const col = cctx.createImageData(W, H)
  const hgt = hctx.createImageData(W, H)

  const ocean = [79, 132, 168]
  const forest = [122, 150, 84]
  const dry = [201, 164, 104]
  const ice = [238, 232, 218]

  for (let i = 0; i < W * H; i++) {
    const p = i * 4
    const r = a[p], g = a[p + 1], b = a[p + 2]
    const water = clamp01((s[p] / 255 - 0.2) / 0.5)
    const lum = (r + g + b) / 3
    const dryness = clamp01((r - b) / 90)
    const snow = clamp01((lum - 170) / 50) * (1 - water)

    const land = [
      mix(forest[0], dry[0], dryness),
      mix(forest[1], dry[1], dryness),
      mix(forest[2], dry[2], dryness),
    ]
    const grain = (Math.random() - 0.5) * 14
    for (let k = 0; k < 3; k++) {
      const v = mix(mix(land[k], ice[k], snow), ocean[k], water)
      col.data[p + k] = v + grain
    }
    col.data[p + 3] = 255

    const h = mix(mix(190, 235, snow), 70, water) + (Math.random() - 0.5) * 18
    hgt.data[p] = hgt.data[p + 1] = hgt.data[p + 2] = h
    hgt.data[p + 3] = 255
  }
  cctx.putImageData(col, 0, 0)
  hctx.putImageData(hgt, 0, 0)

  // Soften coastlines so continents read as pressed-up clay, not cut-outs
  const soft = document.createElement('canvas')
  soft.width = W
  soft.height = H
  const sctx = soft.getContext('2d')!
  sctx.filter = 'blur(2px)'
  sctx.drawImage(heightCanvas, 0, 0)

  const color = new THREE.CanvasTexture(colorCanvas)
  color.colorSpace = THREE.SRGBColorSpace
  const height = new THREE.CanvasTexture(soft)
  return { color, height }
}

function makeLogoTexture(logo: Logo, anisotropy: number) {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = PATCH
  ctx.fillRect(0, 0, size, size)
  ctx.fillStyle = `#${logo.hex}`
  if (logo.path) {
    const inset = size * 0.2
    const scale = (size - inset * 2) / 24
    ctx.translate(inset, inset)
    ctx.scale(scale, scale)
    ctx.fill(new Path2D(logo.path))
  } else {
    ctx.font = `700 ${size * 0.3}px Geist Variable, system-ui, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(logo.item, size / 2, size / 2)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = anisotropy
  return tex
}

/**
 * Bends a flat patch (local +Z outward, z=0 at its centre) onto the globe, so every
 * point keeps its distance from the globe centre. No gap at the rim, however big the patch
 */
function bendOntoGlobe(geo: THREE.BufferGeometry) {
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const r = PATCH_CENTER + pos.getZ(i)
    pos.setZ(i, Math.sqrt(r * r - x * x - y * y) - PATCH_CENTER)
  }
  pos.needsUpdate = true
  geo.computeVertexNormals()
}

/** Evenly spread points on a unit sphere */
function fibonacciSphere(count: number) {
  const golden = Math.PI * (3 - Math.sqrt(5))
  return Array.from({ length: count }, (_, i) => {
    const y = 1 - ((i + 0.5) / count) * 2
    const r = Math.sqrt(1 - y * y)
    const a = i * golden
    return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)
  })
}

type ClayGlobeProps = {
  className?: string
  /** Fires with the stack item name under the pointer, or null when none */
  onHover?: (item: string | null) => void
}

function ClayGlobe({ className, onHover }: ClayGlobeProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  // Ref keeps the scene from rebuilding when the parent passes a new callback
  const onHoverRef = useRef(onHover)
  useEffect(() => {
    onHoverRef.current = onHover
  })

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    const canvas = renderer.domElement
    // clip-path also clips hit-testing: the square canvas only reacts over the sphere itself, so
    // drags, swipes and touch scrolling in its empty corners reach the page. 35% of the width
    // covers the sphere plus patches (~0.69 of the half-width)
    canvas.style.cssText =
      'display:block;width:100%;height:100%;touch-action:none;cursor:grab;clip-path:circle(35% at 50% 50%)'
    host.appendChild(canvas)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 20)
    camera.position.set(0, 0, 5.6)

    // Warm sun from upper left, soft cool fill, low ambient
    scene.add(new THREE.HemisphereLight('#ffe9d2', '#3b2a3a', 0.9))
    const key = new THREE.DirectionalLight('#fff0dd', 2.4)
    key.position.set(-3, 3, 4)
    scene.add(key)
    const fill = new THREE.DirectionalLight('#9db8ff', 0.5)
    fill.position.set(4, -1, 2)
    scene.add(fill)

    const globe = new THREE.Group()
    scene.add(globe)

    // Earth's land/ocean layout, re-coloured as matte modelling clay with raised continents
    let disposed = false
    const clayTextures: THREE.Texture[] = []
    const earth = new THREE.MeshStandardMaterial({
      color: OCEAN_CLAY,
      roughness: 0.96,
      metalness: 0,
      bumpScale: 2.2,
      displacementScale: 0.04,
      displacementBias: -0.022,
    })
    loadClayMaps().then(({ color, height }) => {
      if (disposed) {
        color.dispose()
        height.dispose()
        return
      }
      for (const t of [color, height]) t.anisotropy = renderer.capabilities.getMaxAnisotropy()
      clayTextures.push(color, height)
      earth.color.set('#ffffff')
      earth.map = color
      earth.bumpMap = height
      earth.displacementMap = height
      earth.needsUpdate = true
    })
    const rimMaterial = new THREE.MeshStandardMaterial({ color: RIM, roughness: 0.9 })
    const sphereGeo = new THREE.SphereGeometry(1, 256, 128)
    globe.add(new THREE.Mesh(sphereGeo, earth))

    const rimGeo = new THREE.CylinderGeometry(PATCH_RADIUS, PATCH_RADIUS * 1.06, PATCH_DEPTH, 48)
    rimGeo.rotateX(Math.PI / 2)
    bendOntoGlobe(rimGeo)
    // Rings, not a plain circle, so the face has interior vertices to bend
    const faceGeo = new THREE.RingGeometry(0, PATCH_RADIUS * 0.96, 48, 8)
    faceGeo.translate(0, 0, PATCH_DEPTH / 2 + 0.001)
    bendOntoGlobe(faceGeo)
    const textures: THREE.Texture[] = []
    const faceMaterials: THREE.Material[] = []
    const anisotropy = renderer.capabilities.getMaxAnisotropy()

    // Invisible low-poly stand-in so back-side patches are occluded without
    // raycasting the 16k-triangle globe mesh every frame
    const proxy = new THREE.Mesh(
      new THREE.SphereGeometry(1, 16, 12),
      new THREE.MeshBasicMaterial(),
    )
    proxy.visible = false
    globe.add(proxy)

    const patches: THREE.Group[] = []
    const dir = new THREE.Vector3()
    fibonacciSphere(logos.length).forEach((normal, i) => {
      const tex = makeLogoTexture(logos[i], anisotropy)
      textures.push(tex)
      const faceMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 })
      faceMaterials.push(faceMat)

      const patch = new THREE.Group()
      patch.add(new THREE.Mesh(rimGeo, rimMaterial))
      const face = new THREE.Mesh(faceGeo, faceMat)
      patch.add(face)

      // Bent patch sits just proud of the clay (land relief reaches ~1.015), face pointing
      // outward
      patch.position.copy(normal).multiplyScalar(PATCH_CENTER)
      dir.copy(normal).multiplyScalar(2)
      patch.up.set(0, 1, 0)
      patch.lookAt(dir)
      patch.userData.item = logos[i].item
      patches.push(patch)
      globe.add(patch)
    })

    // Slight tilt so the globe has a lean
    globe.rotation.x = 0.25

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const IDLE_SPIN = reduceMotion ? 0 : 0.0025
    const FRICTION = 0.985
    const MAX_SPEED = 0.35
    /** Share of the not-yet-applied rotation consumed per frame: lower is smoother but laggier */
    const FOLLOW = 0.3
    /** On-screen radius of the virtual trackball, in normalised device units */
    const ARC_RADIUS = 0.7
    const spinStep = new THREE.Quaternion()
    const spinAxis = new THREE.Vector3()
    const yAxis = new THREE.Vector3(0, 1, 0)
    const tmp = new THREE.Vector3()
    let dragging = false
    let lastMove = 0
    // Rotation vectors (axis * angle, screen space): asked for but not yet applied,
    // and the per-frame spin that carries on after release
    const pending = new THREE.Vector3()
    const vel = new THREE.Vector3()
    const arcPrev = new THREE.Vector3()
    const arcNow = new THREE.Vector3()

    const applyRotation = (r: THREE.Vector3) => {
      const angle = r.length()
      if (angle < 1e-7) return
      spinAxis.copy(r).divideScalar(angle)
      spinStep.setFromAxisAngle(spinAxis, angle)
      globe.quaternion.premultiply(spinStep)
    }

    /**
     * Virtual trackball: maps the pointer onto a sphere (and a hyperbolic sheet beyond
     * its rim). Dragging across the middle tumbles the globe; circling near the edge
     * rolls it about the viewing axis
     */
    const arcballPoint = (e: PointerEvent, out: THREE.Vector3) => {
      const rect = canvas.getBoundingClientRect()
      const x = (((e.clientX - rect.left) / rect.width) * 2 - 1) / ARC_RADIUS
      const y = (-((e.clientY - rect.top) / rect.height) * 2 + 1) / ARC_RADIUS
      const d2 = x * x + y * y
      out.set(x, y, d2 <= 0.5 ? Math.sqrt(1 - d2) : 0.5 / Math.sqrt(d2)).normalize()
    }

    const onDown = (e: PointerEvent) => {
      dragging = true
      arcballPoint(e, arcPrev)
      lastMove = performance.now()
      vel.set(0, 0, 0)
      pending.set(0, 0, 0)
      canvas.setPointerCapture(e.pointerId)
      canvas.style.cursor = 'grabbing'
    }
    const onMove = (e: PointerEvent) => {
      if (!dragging) return
      arcballPoint(e, arcNow)
      tmp.crossVectors(arcPrev, arcNow)
      const sin = tmp.length()
      if (sin > 1e-9) {
        pending.add(tmp.multiplyScalar(Math.atan2(sin, arcPrev.dot(arcNow)) / sin))
      }
      arcPrev.copy(arcNow)
      lastMove = performance.now()
    }
    const onUp = (e: PointerEvent) => {
      dragging = false
      canvas.releasePointerCapture(e.pointerId)
      canvas.style.cursor = 'grab'
      // Held still before letting go: no throw
      if (performance.now() - lastMove > 80) vel.set(0, 0, 0)
      if (vel.length() > MAX_SPEED) vel.setLength(MAX_SPEED)
    }
    // Two-finger swipe on a touchpad arrives as wheel events, not pointer drags.
    // A swipe is claimed for the globe or left to the page as a whole: deciding event by
    // event let a fast swipe slip through and scroll the page. The OS keeps sending
    // momentum events after the fingers lift, so each window below outlasts the gap
    const GESTURE_GAP = 200
    let captureUntil = 0
    let passUntil = 0
    let lastOutsideWheel = 0
    const onPageWheel = (e: WheelEvent) => {
      if (e.target !== canvas) lastOutsideWheel = performance.now()
    }
    window.addEventListener('wheel', onPageWheel, { passive: true })

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.deltaMode !== 0) return // pinch-zoom, line-based wheels
      const now = performance.now()
      if (now >= captureUntil) {
        // New gesture. Leave it to the page if the page is already scrolling under
        // the cursor, or if it looks like a notched mouse wheel
        const notched = e.deltaX === 0 && Number.isInteger(e.deltaY) && Math.abs(e.deltaY) >= 100
        if (now < passUntil || now - lastOutsideWheel < GESTURE_GAP || notched) {
          passUntil = now + GESTURE_GAP
          return
        }
      }
      captureUntil = now + GESTURE_GAP
      e.preventDefault()
      vel.set(0, 0, 0)
      pending.add(tmp.set(-e.deltaY * 0.005, -e.deltaX * 0.005, 0))
    }
    // Hover: pointer position in normalised device coords, null when outside.
    // Hit-testing runs per frame in tick(), since the globe moves under a still cursor
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    let pointerInside = false
    let hovered: string | null = null
    const hitTargets: THREE.Object3D[] = [proxy, ...patches]

    const setHovered = (item: string | null) => {
      if (item === hovered) return
      hovered = item
      canvas.style.cursor = dragging ? 'grabbing' : item ? 'pointer' : 'grab'
      onHoverRef.current?.(item)
    }
    const trackPointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      pointer.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      )
      pointerInside = true
    }
    const onLeave = () => {
      pointerInside = false
      setHovered(null)
    }
    canvas.addEventListener('pointermove', trackPointer)
    canvas.addEventListener('pointerdown', trackPointer)
    canvas.addEventListener('pointerleave', onLeave)
    canvas.addEventListener('wheel', onWheel, { passive: false })
    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointercancel', onUp)

    const resize = () => {
      const { width, height } = host.getBoundingClientRect()
      if (!width || !height) return
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }
    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(host)
    resize()

    let visible = true
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
    })
    visibilityObserver.observe(host)

    let frame = 0
    const tick = () => {
      frame = requestAnimationFrame(tick)
      if (!visible) return
      // Ease toward the requested rotation instead of jumping to it
      if (pending.lengthSq() > 1e-12) {
        tmp.copy(pending).multiplyScalar(FOLLOW)
        pending.sub(tmp)
        applyRotation(tmp)
        if (dragging) vel.lerp(tmp, 0.35)
      } else if (dragging) {
        vel.multiplyScalar(0.8)
      }
      if (!dragging) {
        // A fast swipe keeps spinning, then friction eases it into the idle spin
        applyRotation(vel)
        vel.multiplyScalar(FRICTION)
        spinStep.setFromAxisAngle(yAxis, IDLE_SPIN)
        globe.quaternion.premultiply(spinStep)
      }

      let target: string | null = null
      if (pointerInside && !dragging) {
        raycaster.setFromCamera(pointer, camera)
        const hit = raycaster.intersectObjects(hitTargets, true)[0]
        if (hit) {
          // Walk up from the face or rim mesh to its patch group
          let node: THREE.Object3D | null = hit.object
          while (node && node.userData.item === undefined) node = node.parent
          target = node ? (node.userData.item as string) : null
        }
      }
      setHovered(target)
      // Ease the hovered patch out of the clay
      for (const patch of patches) {
        const goal = patch.userData.item === hovered ? 1.35 : 1
        patch.scale.setScalar(patch.scale.x + (goal - patch.scale.x) * 0.2)
      }

      renderer.render(scene, camera)
    }
    tick()

    return () => {
      cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      visibilityObserver.disconnect()
      canvas.removeEventListener('pointermove', trackPointer)
      canvas.removeEventListener('pointerdown', trackPointer)
      canvas.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('wheel', onPageWheel)
      canvas.removeEventListener('wheel', onWheel)
      proxy.geometry.dispose()
      proxy.material.dispose()
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onUp)
      sphereGeo.dispose()
      rimGeo.dispose()
      faceGeo.dispose()
      earth.dispose()
      rimMaterial.dispose()
      disposed = true
      clayTextures.forEach((t) => t.dispose())
      textures.forEach((t) => t.dispose())
      faceMaterials.forEach((m) => m.dispose())
      renderer.dispose()
      canvas.remove()
    }
  }, [])

  return <div ref={hostRef} className={className} aria-hidden="true" />
}

export default ClayGlobe
