import type { Link } from '@/types'

// Location and contact links are still placeholders.
export const profile = {
  name: 'Khawaja Bilal',
  role: 'Associate Software Engineer',
  tagline: 'I build scalable backends and AI systems that hold up under load.',
  location: 'Your City, Country',
}

export const contactLinks: Link[] = [
  { label: 'Email', href: 'mailto:you@example.com' },
  { label: 'GitHub', href: 'https://github.com/your-username' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/your-username' },
]
