export type StackGroup = {
  label: string
  items: string[]
}

export type Project = {
  name: string
  description: string
  href?: string
  /** Shown on the sleeve and the disc label */
  year?: string
  /** Square image for the sleeve, replaces the printed title */
  cover?: string
  /** Type colour over the cover, white unless set */
  coverInk?: string
  /** Demo video, plays on the telly */
  demo?: string
}

export type Link = {
  label: string
  href: string
}

export type Theme = 'light' | 'dark'
