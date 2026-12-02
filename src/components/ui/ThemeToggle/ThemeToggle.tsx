import type { Theme } from '@/types'

type ThemeToggleProps = {
  theme: Theme
  onToggle: () => void
  className?: string
}

function ThemeToggle({ theme, onToggle, className = '' }: ThemeToggleProps) {
  const label = theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      className={`cursor-pointer p-0 leading-none ${className}`}
    >
      {/* Material Symbols font, loaded in index.html */}
      <span className="material-symbols-outlined block size-6 overflow-hidden text-[1.5rem]!" aria-hidden="true">
        {theme === 'light' ? 'mode_night' : 'light_mode'}
      </span>
    </button>
  )
}

export default ThemeToggle
