import { useEffect, useRef, useState, type CSSProperties } from 'react'
import * as THREE from 'three'
import type { Project } from '@/types'
import { createCrtMaterial } from './crtMaterial'
import { drawBlueScreen, drawVideo, SCREEN_HEIGHT, SCREEN_WIDTH, type ScreenStatus } from './screen'
import { createTelly, SCREEN_W, type TellyControl } from './tellyModel'

type CrtTvProps = {
  projects: Project[]
  /** Which project is loaded */
  channel: number
  /** A previous or next button was pressed */
  onStep: (delta: 1 | -1) => void
}

/** How close two taps on the screen must be to count as a double tap, in ms */
const DOUBLE_TAP = 300

/**
 * A clay PC monitor that plays project demos. It shows whichever project is
 * loaded: a blue screen until played.
 * The video plays in a hidden element and is copied onto the glass of the 3D
 * model, through a CRT shader. Click its buttons or screen.
 */
function CrtTv({ projects, channel, onStep }: CrtTvProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  // Remembered with the project it is about, so loading another one starts clean
  const [report, setReport] = useState<{ channel: number; status: ScreenStatus }>({ channel, status: 'idle' })
  const status = report.channel === channel ? report.status : 'idle'
  const setStatus = (next: ScreenStatus) => setReport({ channel, status: next })
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  /** The demo is shown large, over the page */
  const [zoomed, setZoomed] = useState(false)
  /** Width over height of the loaded demo, so the enlarged player is exactly its shape */
  const [shape, setShape] = useState(4 / 3)
  /** A frame of the tape is on the tube, playing or paused */
  const [onAir, setOnAir] = useState(false)
  const [noWebGl, setNoWebGl] = useState(false)

  // The draw loop and the model's click handler read the latest of these, so the scene is built once
  const live = useRef({ channel, status, playing, muted, onAir, zoomed })
  const press = useRef<(control: TellyControl) => void>(() => {})
  // The last tap on the screen, and the pause it is holding back in case a second one follows
  const tap = useRef({ at: -Infinity, timer: 0 })

  useEffect(() => {
    const host = hostRef.current
    const video = videoRef.current
    if (!host || !video) return

    // The flat picture the tube shows. The CRT effect is the glass's material
    const source = document.createElement('canvas')
    source.width = SCREEN_WIDTH
    source.height = SCREEN_HEIGHT
    const ctx = source.getContext('2d')
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    } catch {
      setNoWebGl(true)
      return
    }
    if (!ctx) {
      renderer.dispose()
      return
    }

    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
    renderer.shadowMap.enabled = true
    const canvas = renderer.domElement
    canvas.style.cssText = 'display:block;width:100%;height:100%'
    host.appendChild(canvas)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 50)

    // Warm sun from high on the left, low fill so the sides fall into shade, and a rim from behind
    scene.add(new THREE.HemisphereLight('#ffe9d2', '#6a5c60', 1.2))
    const key = new THREE.DirectionalLight('#fff0dd', 2.1)
    key.position.set(-4, 6, 5)
    key.castShadow = true
    key.shadow.mapSize.set(1024, 1024)
    key.shadow.radius = 9
    key.shadow.bias = -0.0005
    key.shadow.normalBias = 0.03
    Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 })
    scene.add(key)
    const fill = new THREE.DirectionalLight('#9db8ff', 0.5)
    fill.position.set(5, -1, 3)
    scene.add(fill)
    const rim = new THREE.DirectionalLight('#ffd9a8', 0.9)
    rim.position.set(4, 3, -4)
    scene.add(rim)

    const texture = new THREE.CanvasTexture(source)
    texture.generateMipmaps = false
    texture.minFilter = THREE.LinearFilter
    const crt = createCrtMaterial(texture)
    const telly = createTelly(crt.material, projects.length)
    // Square on to the viewer. It does not turn
    const YAW = 0
    telly.group.rotation.y = YAW
    telly.group.position.x = 0
    scene.add(telly.group)

    // Shadow on the desk, painted: dark and tight where the foot touches, then a faint wide
    // spill falling away from the light. The card is FLOOR_W by FLOOR_D scene units
    const FLOOR_W = 6.4
    const FLOOR_D = 4.8
    const PX = 80
    const blob = document.createElement('canvas')
    blob.width = FLOOR_W * PX
    blob.height = FLOOR_D * PX
    const paint = blob.getContext('2d')!
    /** A soft-edged rounded patch. x and z are where it sits under the monitor */
    const patch = (x: number, z: number, w: number, d: number, blur: number, alpha: number) => {
      // Drawn off the canvas, so only its blurred shadow lands on it. Works in every browser
      const away = blob.width * 2
      paint.shadowColor = `rgba(58,38,22,${alpha})`
      paint.shadowBlur = blur * PX
      paint.shadowOffsetX = away
      paint.beginPath()
      paint.roundRect((FLOOR_W / 2 + x - w / 2) * PX - away, (FLOOR_D / 2 + z - d / 2) * PX, w * PX, d * PX, (d / 2.5) * PX)
      paint.fill()
    }
    patch(0.2, -0.2, 3.1, 2.3, 0.65, 0.22)
    patch(0.14, -0.05, 3.2, 2.3, 0.35, 0.3)
    patch(0.02, 0, 3, 2.2, 0.08, 0.45)
    // The dark line right under the front edge
    patch(0.03, 1.08, 2.95, 0.22, 0.12, 0.4)
    const shadowTexture = new THREE.CanvasTexture(blob)
    shadowTexture.colorSpace = THREE.SRGBColorSpace
    const floorGeometry = new THREE.PlaneGeometry(FLOOR_W, FLOOR_D)
    const floorMaterial = new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    })
    const floor = new THREE.Mesh(floorGeometry, floorMaterial)
    floor.rotation.x = -Math.PI / 2
    // Level with the underside of the foot, and centred on it
    floor.position.set(0, -2.505, -0.5)
    scene.add(floor)

    let glassWidth = 0
    const resize = () => {
      const { width, height } = host.getBoundingClientRect()
      if (!width || !height) return
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      // Far enough back that the whole set fits, aerial and legs included
      const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
      const distance = Math.max(2.35 / half, 2.3 / (half * camera.aspect)) + 1
      camera.position.set(0, -0.3 + distance * 0.1, distance)
      camera.lookAt(0, -0.32, 0)
      glassWidth = ((SCREEN_W * Math.cos(YAW)) / (2 * half * camera.aspect * (distance - 0.8))) * width
    }
    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(host)
    resize()

    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    const controlAt = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect()
      pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1)
      raycaster.setFromCamera(pointer, camera)
      let node: THREE.Object3D | null = raycaster.intersectObject(telly.group, true)[0]?.object ?? null
      while (node && !node.userData.control) node = node.parent
      return node ? (node.userData.control as TellyControl) : null
    }
    const onMove = (e: PointerEvent) => {
      canvas.style.cursor = controlAt(e) ? 'pointer' : 'default'
    }
    const onClick = (e: MouseEvent) => {
      const control = controlAt(e)
      if (control) press.current(control)
    }
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('click', onClick)

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1
    let frame = 0
    let lastDrawn = -Infinity

    const tick = (t: number) => {
      const state = live.current
      const showTape = state.onAir && video.videoWidth > 0
      // The blue screen only changes a few times a second; video is copied every frame
      const changed = showTape || t - lastDrawn > 96
      if (changed) {
        if (showTape) drawVideo(ctx, video)
        else drawBlueScreen(ctx, projects, state.channel, state.status, t / 1000)
        lastDrawn = t
      }
      if (changed) texture.needsUpdate = true
      crt.update(t / 1000, showTape ? 'video' : 'blueScreen', motion, glassWidth)
      telly.update(state)
      renderer.render(scene, camera)
      frame = requestAnimationFrame(tick)
    }

    // Draw, and keep the tape running, only while the telly is on screen
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame)
      if (entry.isIntersecting) frame = requestAnimationFrame(tick)
      else if (!live.current.zoomed) video.pause()
    })
    visibilityObserver.observe(host)

    return () => {
      cancelAnimationFrame(frame)
      visibilityObserver.disconnect()
      resizeObserver.disconnect()
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('click', onClick)
      telly.dispose()
      texture.dispose()
      floorGeometry.dispose()
      floorMaterial.dispose()
      shadowTexture.dispose()
      crt.material.dispose()
      renderer.dispose()
      canvas.remove()
    }
  }, [projects])

  const eject = () => {
    const video = videoRef.current
    if (!video?.getAttribute('src')) return
    video.pause()
    video.removeAttribute('src')
    video.load()
  }

  // Loading another project takes the current demo out
  useEffect(eject, [channel])

  // Escape puts an enlarged demo back on the monitor
  useEffect(() => {
    if (!zoomed) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setZoomed(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [zoomed])

  const togglePlay = () => {
    const video = videoRef.current
    if (!video) return
    if (playing) return video.pause()
    const demo = projects[channel].demo
    if (!demo) return setStatus('missing')
    if (video.getAttribute('src') !== demo) {
      video.src = demo
      setStatus('loading')
    }
    // A missing or broken file is reported by onError
    video.play().catch(() => {})
  }


  // Told apart here and not by `dblclick`, which touch screens do not all send
  const tapScreen = () => {
    const now = performance.now()
    const second = now - tap.current.at < DOUBLE_TAP
    window.clearTimeout(tap.current.timer)
    tap.current.at = second ? -Infinity : now
    if (second) {
      if (!onAir && status !== 'loading') return
      videoRef.current?.play().catch(() => {})
      setZoomed(true)
    } else if (playing) {
      tap.current.timer = window.setTimeout(() => videoRef.current?.pause(), DOUBLE_TAP)
    } else {
      togglePlay()
    }
  }

  useEffect(() => () => window.clearTimeout(tap.current.timer), [])

  useEffect(() => {
    live.current = { channel, status, playing, muted, onAir, zoomed }
    press.current = (control) => {
      if (control.kind === 'step') onStep(control.delta)
      else if (control.kind === 'mute') setMuted(!muted)
      else if (control.kind === 'screen') tapScreen()
      else togglePlay()
    }
  })

  const project = projects[channel]

  return (
    <div className="telly">
      {!noWebGl && <div ref={hostRef} className="telly__stage" aria-hidden="true" />}
      {zoomed && (
        <button type="button" className="telly__backdrop" aria-label="Close the enlarged demo" onClick={() => setZoomed(false)} />
      )}
      <video
        ref={videoRef}
        className={noWebGl ? 'telly__video is-plain' : zoomed ? 'telly__video is-zoomed' : 'telly__video'}
        playsInline
        style={{ '--shape': shape } as CSSProperties}
        onLoadedMetadata={(e) => setShape(e.currentTarget.videoWidth / e.currentTarget.videoHeight)}
        muted={muted}
        controls={noWebGl || zoomed}
        onPlaying={() => {
          setOnAir(true)
          setPlaying(true)
          setStatus('idle')
        }}
        onPause={() => setPlaying(false)}
        onEmptied={() => {
          setOnAir(false)
          setPlaying(false)
          setZoomed(false)
        }}
        onEnded={eject}
        onError={() => {
          if (!videoRef.current?.getAttribute('src')) return
          eject()
          setStatus('missing')
        }}
      />

      {/* The model's controls again, for keyboards, screen readers and small screens */}
      <div className={noWebGl ? 'telly__controls is-plain' : 'telly__controls'}>
        <button type="button" className={noWebGl ? 'telly__button' : 'telly__button max-sm:hidden'} aria-label="Previous demo" onClick={() => onStep(-1)}>
          Prev
        </button>
        <button type="button" className={noWebGl ? 'telly__button' : 'telly__button max-sm:hidden'} aria-label="Next demo" onClick={() => onStep(1)}>
          Next
        </button>
        <button type="button" className={noWebGl ? 'telly__button' : 'telly__button max-sm:hidden'} onClick={togglePlay}>
          {playing ? 'Pause' : 'Play'}
        </button>
        <button type="button" className={noWebGl ? 'telly__button' : 'telly__button max-sm:hidden'} aria-pressed={muted} onClick={() => setMuted(!muted)}>
          Mute
        </button>
        <button type="button" className={noWebGl ? 'telly__button' : 'telly__button max-sm:hidden'} onClick={() => setZoomed(true)} disabled={!onAir}>
          Zoom
        </button>
      </div>

      <p className="sr-only" aria-live="polite">
        Monitor: {project.name}
        {status === 'missing' && ', no recording yet'}
      </p>
    </div>
  )
}

export default CrtTv
