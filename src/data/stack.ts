import type { StackGroup } from '@/types'

export const stack: StackGroup[] = [
  { label: 'Languages', items: ['Python', 'JavaScript', 'TypeScript', 'SQL'] },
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
  { label: 'Databases & Caching', items: ['PostgreSQL', 'Redis', 'Neo4j', 'Qdrant'] },
  { label: 'Tools & Platforms', items: ['Git/GitHub', 'Docker', 'n8n', 'DigitalOcean'] },
]
