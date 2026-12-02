import type { MeadowBlushProps } from '@/components/ui/MeadowBlush'
import type { Theme } from '@/types'

type MeadowTheme = {
  scene: MeadowBlushProps
  textClass: string
}

export const meadowThemes: Record<Theme, MeadowTheme> = {
  light: {
    scene: {
      // 15 h: full daylight, with the sun high on the left, clear of the heading
      day: { time: 15 },
      // Only used by the static backdrop (before the first frame, or without WebGL) at this hour
      sky: { top: '#5E9BE6', horizon: '#BCD9F2' },
    },
    textClass: 'text-neutral-900',
  },
  dark: {
    scene: {
      // 22:45: full night, with the moon high, right of centre and clear of the intro text
      day: { time: 22.75 },
      sky: { top: '#060A20', horizon: '#1A2350' },
    },
    textClass: 'text-neutral-100',
  },
}
