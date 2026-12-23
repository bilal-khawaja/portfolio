import { useState } from 'react'
import CrtTv from '@/components/ui/CrtTv'
import { projects } from '@/data/projects'

const demos = projects.filter((project) => project.demo)

/** What the monitor's buttons do, with the marks printed under them */
const controls = [
  { key: '\u25B6', action: 'Play or pause. Clicking the screen does the same', short: 'Play or pause' },
  { key: '\u00AB \u00BB', action: 'Switch between demos', short: 'Switch demos' },
  { key: '\u266A', action: 'Sound on or off', short: 'Sound on or off' },
  { key: '2\u00D7', action: 'Double-click the screen while a demo is on to enlarge it', short: 'Double-tap: enlarge' },
]

function Demos() {
  const [channel, setChannel] = useState(0)

  return (
    <section id="demos" className="w-full overflow-x-clip">
      {/* Quiet divider from the projects section above */}
      <div className="w-full px-6 sm:px-12">
        <hr className="border-t border-black/10 dark:border-white/10" />
      </div>
      <div className="w-full px-6 pt-[4.5rem] pb-24 sm:px-12">
        <h2 className="font-display text-[clamp(1.75rem,5vw,3.75rem)] tracking-tight">Demos</h2>
        <p className="mt-2 font-display text-[clamp(0.95rem,1.6vw,1.25rem)] text-neutral-500 italic dark:text-neutral-400">See my personal projects</p>

        {/* Monitor in the middle, instructions to its right. Below it on mid-size screens; on a phone
            the monitor shrinks and they sit beside it */}
        <div className="mt-8 grid items-center gap-8 max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:gap-3 xl:grid-cols-[1fr_25rem_1fr]">
          <div className="xl:col-start-2">
            <CrtTv
              projects={demos}
              channel={channel}
              onStep={(delta) => setChannel((i) => (i + delta + demos.length) % demos.length)}
            />
          </div>
          <ul className="mx-auto flex w-full max-w-xs flex-col gap-3 text-sm max-sm:self-start max-sm:pt-[9vw] max-sm:gap-2 max-sm:text-[0.65rem] max-sm:leading-tight text-neutral-600 xl:mx-0 dark:text-neutral-400">
            {controls.map(({ key, action, short }) => (
              <li key={key} className="flex items-center gap-3 max-sm:gap-1.5">
                <kbd className="keycap">{key}</kbd>
                <span className="max-sm:hidden">{action}</span>
                <span className="whitespace-nowrap sm:hidden">{short}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

export default Demos
