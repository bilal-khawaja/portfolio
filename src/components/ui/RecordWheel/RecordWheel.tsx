import { useCallback, useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, MouseEvent, PointerEvent } from 'react'
import RecordCover, { recordPalettes } from '@/components/ui/RecordCover'
import type { Project } from '@/types'

/** Ring radius, in cover widths */
const RADIUS = 1.3
/** How far side records turn away from the viewer, at the widest point of the ring */
const SIDE_TURN = 35
/** Pixels a pointer must move before a press counts as a drag rather than a click */
const DRAG_SLOP = 5
/** Snap spring. Damping a little under critical, so the ring settles with a slight overshoot */
const STIFFNESS = 140
const DAMPING = 2 * Math.sqrt(STIFFNESS) * 0.82
/** Fling: how far ahead (in ms of current velocity) to aim the snap */
const FLING_MS = 180

type Drag = {
  pointerId: number
  startX: number
  startRot: number
  lastRot: number
  lastT: number
  /** Ring velocity, degrees per ms */
  velocity: number
  moved: boolean
}

type RecordWheelProps = {
  projects: Project[]
}

/**
 * Record sleeves on a horizontal ring seen from the front, like a carousel.
 * Swiping, dragging, horizontal scrolling or the arrow keys turn the ring, so
 * the next record swings round from behind. It loops, and springs to rest with
 * one record facing front; that record's disc rolls out. Discs spin as the ring turns.
 *
 * The ring is driven from one requestAnimationFrame loop that writes plain
 * transforms and opacity, which the compositor can move without restyling or
 * repainting anything; React only re-renders when the front record changes.
 */
function RecordWheel({ projects }: RecordWheelProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<(HTMLDivElement | null)[]>([])
  const spinnerRefs = useRef<(HTMLElement | null)[]>([])

  /** Ring rotation in degrees, unbounded so it can loop either way */
  const rotation = useRef(0)
  /** Where the spring is heading */
  const target = useRef(0)
  /** Spring velocity, degrees per second */
  const velocity = useRef(0)
  const frame = useRef(0)
  const lastFrameT = useRef(0)
  /** Cover width in px, kept current by a ResizeObserver so drags never read layout */
  const size = useRef(256)
  const drag = useRef<Drag | null>(null)
  const suppressClick = useRef(false)
  const reducedMotion = useRef(false)
  const activeRef = useRef(0)
  const [active, setActive] = useState(0)

  const count = projects.length
  /** Degrees between neighbouring records */
  const step = 360 / count
  const wrap = useCallback((i: number) => ((i % count) + count) % count, [count])

  const degPerPx = () => 180 / (Math.PI * size.current * RADIUS)

  /** Place every record for the current rotation */
  const render = useCallback(() => {
    const rot = rotation.current
    const radius = size.current * RADIUS
    for (let i = 0; i < count; i++) {
      const el = itemRefs.current[i]
      if (!el) continue
      const a = ((i * step - rot) * Math.PI) / 180
      const s = Math.sin(a)
      const c = Math.cos(a)
      el.style.transform = `translate3d(${s * radius}px, 0, ${(c - 1) * radius}px) rotateY(${s * SIDE_TURN}deg)`
      el.style.opacity = String(0.2 + 0.4 * (c + 1))
      el.style.zIndex = String(Math.round((c + 1) * 50))
    }
    // One full disc turn per record, so labels come to rest upright
    const spin = reducedMotion.current ? 0 : (rot / step) * 360
    for (const sp of spinnerRefs.current) if (sp) sp.style.transform = `rotate(${spin}deg)`

    const idx = wrap(Math.round(rot / step))
    if (idx !== activeRef.current) {
      activeRef.current = idx
      setActive(idx)
    }
  }, [count, step, wrap])

  /** Make sure the animation loop is running. It stops itself once the spring is at rest */
  const kick = useCallback(() => {
    if (frame.current) return
    lastFrameT.current = performance.now()
    const tick = (t: number) => {
      const dt = Math.min((t - lastFrameT.current) / 1000, 1 / 30)
      lastFrameT.current = t
      // While dragging, the ring is wherever the finger put it; otherwise the spring moves it
      if (!drag.current?.moved) {
        const x = rotation.current - target.current
        velocity.current += (-STIFFNESS * x - DAMPING * velocity.current) * dt
        rotation.current += velocity.current * dt
        if (Math.abs(x) < 0.01 && Math.abs(velocity.current) < 0.01) {
          rotation.current = target.current
          velocity.current = 0
          render()
          frame.current = 0
          return
        }
      }
      render()
      frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
  }, [render])

  /** Spring to a whole number of steps from the start */
  const snapTo = useCallback(
    (steps: number) => {
      target.current = steps * step
      if (reducedMotion.current) {
        rotation.current = target.current
        velocity.current = 0
        render()
        return
      }
      kick()
    },
    [kick, render, step],
  )

  const nearest = () => Math.round(target.current / step)

  /** Turn the short way round to a project */
  const goTo = (i: number) => {
    let d = wrap(i - activeRef.current)
    if (d > count / 2) d -= count
    snapTo(nearest() + d)
  }

  useEffect(() => {
    reducedMotion.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const stage = stageRef.current
    if (!stage) return
    spinnerRefs.current = Array.from(stage.querySelectorAll<HTMLElement>('.record__spinner'))
    const sleeve = stage.querySelector<HTMLElement>('.record__sleeve')
    const observer = new ResizeObserver(() => {
      if (sleeve) size.current = sleeve.offsetWidth
      render()
    })
    if (sleeve) observer.observe(sleeve)
    render()
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame.current)
      frame.current = 0
    }
  }, [render])

  // Horizontal trackpad scroll turns the ring. Native listener: React's wheel handler is passive
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    let timer: number | undefined
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
      e.preventDefault()
      // Follow the scroll closely, with the spring smoothing out the trackpad's steps
      target.current += e.deltaX * degPerPx()
      kick()
      window.clearTimeout(timer)
      timer = window.setTimeout(() => snapTo(Math.round(target.current / step)), 120)
    }
    stage.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      stage.removeEventListener('wheel', onWheel)
      window.clearTimeout(timer)
    }
  }, [kick, snapTo, step])

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    // A second finger or a resting palm must not take over a drag, or nothing would snap it
    if (e.button !== 0 || drag.current?.moved) return
    drag.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startRot: rotation.current,
      lastRot: rotation.current,
      lastT: e.timeStamp,
      velocity: 0,
      moved: false,
    }
  }

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || d.pointerId !== e.pointerId) return
    // Button let go where we never heard about it: finish the drag rather than follow a hover
    if (e.pointerType === 'mouse' && e.buttons === 0) return endDrag(e)
    const dx = e.clientX - d.startX
    if (!d.moved) {
      if (Math.abs(dx) < DRAG_SLOP) return
      d.moved = true
      // Capture only once it is a drag, so a plain click still reaches the sleeve's link
      e.currentTarget.setPointerCapture(e.pointerId)
      stageRef.current?.classList.add('is-dragging')
      velocity.current = 0
    }
    // Dragging left carries the front record left and brings the next one round from the right.
    // The ring follows the finger 1:1; the loop draws it on the next frame
    const deg = d.startRot - dx * degPerPx()
    const dt = e.timeStamp - d.lastT
    if (dt > 0) d.velocity = 0.8 * ((deg - d.lastRot) / dt) + 0.2 * d.velocity
    d.lastRot = deg
    d.lastT = e.timeStamp
    rotation.current = deg
    target.current = deg
    kick()
  }

  const endDrag = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || d.pointerId !== e.pointerId) return
    drag.current = null
    if (!d.moved) return
    stageRef.current?.classList.remove('is-dragging')
    suppressClick.current = true
    // Fling: hand the finger's speed to the spring and aim a little ahead of it
    velocity.current = d.velocity * 1000
    snapTo(Math.round((rotation.current + d.velocity * FLING_MS) / step))
  }

  const onClickCapture = (e: MouseEvent) => {
    if (!suppressClick.current) return
    suppressClick.current = false
    e.preventDefault()
    e.stopPropagation()
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') snapTo(nearest() + 1)
    else if (e.key === 'ArrowLeft') snapTo(nearest() - 1)
    else return
    e.preventDefault()
  }

  return (
    <div className="record-wheel">
      <div
        ref={stageRef}
        className="record-wheel__stage"
        tabIndex={0}
        role="group"
        aria-roledescription="carousel"
        aria-label="Projects. Use the arrow keys to turn."
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={onClickCapture}
        onKeyDown={onKeyDown}
      >
        <div className="record-wheel__track">
          {projects.map((project, i) => (
            <div
              key={project.name}
              ref={(el) => {
                itemRefs.current[i] = el
              }}
              className={`record-wheel__item ${i === active ? 'is-active' : ''}`}
              aria-hidden={i !== active}
              onClick={i === active ? undefined : () => goTo(i)}
            >
              <RecordCover
                project={project}
                index={i}
                palette={recordPalettes[i % recordPalettes.length]}
                active={i === active}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 sm:mt-10 flex flex-col items-center gap-4 text-center">
        {/* Every caption shares one cell and only the current one shows, so the space is always that
            of the longest and nothing below moves as the wheel turns */}
        <div className="grid max-w-xl max-sm:max-w-[18rem]" aria-live="polite">
          {projects.map((project, i) => (
            <p
              key={project.name}
              className={`[grid-area:1/1] text-[clamp(0.8rem,1.5vw,1rem)] max-sm:text-[9px] text-neutral-600 dark:text-neutral-400 ${i === active ? '' : 'invisible'}`}
            >
              <span className="mb-2 block font-display text-[clamp(1.2rem,2.2vw,1.5rem)] text-neutral-900 italic dark:text-neutral-100">
                {project.name}
              </span>
              {project.description}
              {project.href && (
                <>
                  {' '}
                  <a href={project.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
                    Visit
                  </a>
                </>
              )}
            </p>
          ))}
        </div>
      </div>
    </div>
  )
}

export default RecordWheel
