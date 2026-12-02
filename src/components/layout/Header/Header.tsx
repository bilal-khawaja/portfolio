import MeadowBlush from '@/components/ui/MeadowBlush'
import ThemeToggle from '@/components/ui/ThemeToggle'
import { meadowThemes } from '@/data/meadow'
import { profile } from '@/data/profile'
import type { Theme } from '@/types'

type HeaderProps = {
  theme: Theme
  onToggleTheme: () => void
}

function Header({ theme, onToggleTheme }: HeaderProps) {
  const { scene, textClass } = meadowThemes[theme]
  const shadow = '[text-shadow:0_2px_24px_rgb(0_0_0/0.25)]'

  return (
    <header className="relative h-svh min-h-[36rem] w-full">
      <div className="absolute inset-0">
        <MeadowBlush {...scene} />
      </div>

      {/* pointer-events-none lets the meadow underneath keep reacting to the pointer */}
      <div className="pointer-events-none relative flex h-full flex-col">
        <div
          className={`flex flex-col gap-6 px-6 pt-[10svh] sm:flex-row sm:items-start sm:justify-between sm:gap-12 sm:px-12 ${textClass}`}
        >
          <div>
            <h1
              className={`font-display text-6xl leading-none tracking-tight text-[#f8f5ec] sm:text-8xl ${shadow}`}
            >
              {profile.name}
            </h1>
            <p
              className={`mt-3 font-display text-2xl text-[#f8f5ec]/85 italic sm:text-4xl ${shadow}`}
            >
              {profile.role}
            </p>
          </div>
          <p
            className={`max-w-xs font-display text-xl leading-snug text-[#f8f5ec]/85 sm:mt-3 sm:text-right sm:text-2xl ${shadow}`}
          >
            {profile.tagline}
          </p>
        </div>
      </div>

      <ThemeToggle
        theme={theme}
        onToggle={onToggleTheme}
        className={`absolute top-4 right-4 ${textClass}`}
      />
    </header>
  )
}

export default Header
