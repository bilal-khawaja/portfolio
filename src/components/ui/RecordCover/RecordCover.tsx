import type { CSSProperties } from 'react'
import type { Project } from '@/types'
import type { RecordPalette } from './palettes'

type RecordCoverProps = {
  project: Project
  index: number
  palette: RecordPalette
  /** The active record's disc is rolled out of its sleeve */
  active?: boolean
}

function RecordCover({ project, index, palette, active = false }: RecordCoverProps) {
  const number = `No. ${String(index + 1).padStart(2, '0')}`
  const style = {
    '--sleeve-from': palette.from,
    '--sleeve-to': palette.to,
    '--sleeve-ink': palette.ink,
  } as CSSProperties

  const sleeve = (
    <div className={`record__sleeve ${project.cover ? 'record__sleeve--cover' : ''}`} style={{ color: project.coverInk }}>
      {project.cover && (
        <img src={project.cover} alt="" className="record__cover" draggable={false} />
      )}
      <div className="relative flex items-start justify-between font-sans text-[length:calc(var(--size)*0.0406)] tracking-[0.2em] uppercase opacity-80">
        <span>{number}</span>
        {project.year && <span>{project.year}</span>}
      </div>
      <h3 className={project.cover ? 'sr-only' : 'record__title font-display'}>{project.name}</h3>
    </div>
  )

  return (
    <div className={`record ${active ? 'is-active' : ''}`} style={style}>
      {/* Disc sits behind the sleeve and rolls out of it when the record is active */}
      <div className="record__disc" aria-hidden="true">
        {/* Roll: the extra turn as the disc slides out (CSS). Spinner: turns with the ring (JS) */}
        <div className="record__roll">
          <div className="record__spinner">
            <div className="record__label">
              <span className="font-display text-[length:calc(var(--size)*0.05)] leading-none italic">{project.name}</span>
              {project.year && (
                <span className="mt-1 font-sans text-[length:calc(var(--size)*0.028)] tracking-[0.2em] uppercase">
                  {project.year}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* The link wraps the sleeve whether active or not: adding it only when active would remount
          the sleeve and make its cover flash. Without href it is inert */}
      {project.href ? (
        <a
          href={active ? project.href : undefined}
          target="_blank"
          rel="noopener noreferrer"
          className="record__link"
          aria-label={active ? `Open ${project.name}` : undefined}
        >
          {sleeve}
        </a>
      ) : (
        sleeve
      )}
    </div>
  )
}

export default RecordCover
