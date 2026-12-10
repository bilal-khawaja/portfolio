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
}

export type Link = {
  label: string
  href: string
}

export type Theme = 'light' | 'dark'
