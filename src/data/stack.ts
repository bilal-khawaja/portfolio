import type { StackGroup } from '@/types'

export const stack: StackGroup[] = [
  { label: 'Languages', items: ['TypeScript', 'JavaScript', 'Python', 'SQL'] },
  {
    label: 'Frameworks',
    items: [
      'FastAPI',
      'Django',
      'Angular',
      'React',
      'Tauri',
      'Electron',
    ],
  },
  { label: 'Databases & Caching', items: ['Qdrant', 'Redis', 'Neo4j', 'PostgreSQL'] },
  { label: 'Tools & Platforms', items: ['n8n', 'Docker', 'Git/GitHub', 'DigitalOcean'] },
]
