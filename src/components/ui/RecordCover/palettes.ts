/** Sleeve colours, taken from the meadow's sunset and grass */
export type RecordPalette = {
  /** Sleeve gradient, top-left to bottom-right */
  from: string
  to: string
  /** Text on the sleeve */
  ink: string
}

export const recordPalettes: RecordPalette[] = [
  { from: '#E2A8AE', to: '#F8A68E', ink: '#3b1f1c' },
  { from: '#2b2f58', to: '#b9798a', ink: '#f8f5ec' },
  { from: '#FFCB8C', to: '#E2A832', ink: '#3b2a10' },
  { from: '#34500E', to: '#8AAA18', ink: '#f8f5ec' },
]
