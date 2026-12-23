import { useSyncExternalStore } from 'react'
import MeadowBlush from '@/components/ui/MeadowBlush'
import ThemeToggle from '@/components/ui/ThemeToggle'
import { meadowThemes } from '@/data/meadow'
import { profile } from '@/data/profile'
import type { Theme } from '@/types'

type HeaderProps = {
  theme: Theme
  onToggleTheme: () => void
}

const NARROW = '(max-width: 639px)'
const subscribeNarrow = (cb: () => void) => {
  const mq = window.matchMedia(NARROW)
  mq.addEventListener('change', cb)
  return () => mq.removeEventListener('change', cb)
}
const isNarrow = () => window.matchMedia(NARROW).matches

function Header({ theme, onToggleTheme }: HeaderProps) {
  const { scene: baseScene, textClass } = meadowThemes[theme]
  const narrow = useSyncExternalStore(subscribeNarrow, isNarrow, () => false)
  // A phone shows the same field in a much smaller frame: finer voxels and fewer flowers keep
  // it from reading as a crowd
  const scene = narrow ? { ...baseScene, voxelSize: 6.5, flowers: 2.4 } : baseScene
  const shadow = '[text-shadow:0_2px_24px_rgb(0_0_0/0.25)]'

  return (
    <header className="relative h-[78dvh] min-h-[32rem] w-full sm:h-dvh sm:min-h-[36rem]">
      <div className="absolute inset-x-0 top-0 bottom-0">
        <MeadowBlush {...scene} />
      </div>

      {/* Fade into the page colour, eased at both ends. It is solid for the last stretch, so the
          meadow is gone well before the header's edge and leaves no line there */}
      <div
        className="pointer-events-none absolute inset-x-0 -bottom-0.5 h-28 [--page:243_234_217] sm:h-44 dark:[--page:10_10_10]"
        style={{ backgroundImage: "linear-gradient(to top,rgb(var(--page)) 0%,rgb(var(--page)) 8%,rgb(var(--page)/0.99) 17.2%,rgb(var(--page)/0.94) 26.4%,rgb(var(--page)/0.83) 35.6%,rgb(var(--page)/0.66) 44.8%,rgb(var(--page)/0.47) 54%,rgb(var(--page)/0.29) 63.2%,rgb(var(--page)/0.15) 72.4%,rgb(var(--page)/0.06) 81.6%,rgb(var(--page)/0.01) 90.8%,rgb(var(--page)/0) 100%)" }}
      />

      {/* pointer-events-none lets the meadow underneath keep reacting to the pointer */}
      <div className="pointer-events-none relative flex h-full flex-col">
        <div
          className={`flex flex-col gap-3 px-6 pt-[57dvh] sm:flex-row sm:items-start sm:justify-between sm:gap-12 sm:px-12 sm:pt-[10svh] ${textClass}`}
        >
          <div>
            <h1
              className={`font-display text-[clamp(2.75rem,6.7vw,6rem)] leading-none tracking-tight text-[#f8f5ec] ${shadow}`}
            >
              {profile.name}
            </h1>
            <p
              className={`mt-3 font-display text-[clamp(1.3rem,2.5vw,2.25rem)] text-[#f8f5ec]/85 italic ${shadow}`}
            >
              {profile.role}
            </p>
          </div>
          <p
            className={`max-sm:absolute max-sm:top-[57%] max-sm:right-6 max-sm:-translate-y-1/2 max-sm:text-right max-sm:w-[13em] max-sm:text-balance font-display text-[clamp(1rem,1.7vw,1.5rem)] leading-snug max-sm:text-[3.4vw] text-[#f8f5ec] sm:mt-3 sm:max-w-xs sm:text-right sm:text-[#f8f5ec]/85 ${shadow}`}
          >
            {profile.tagline}
          </p>
        </div>
      </div>

      <ThemeToggle
        theme={theme}
        onToggle={onToggleTheme}
        className={`absolute top-4 right-6 text-[#f8f5ec] sm:right-12 ${shadow}`}
      />
    </header>
  )
}

export default Header
