import {
  siAngular,
  siDigitalocean,
  siDjango,
  siDocker,
  siElectron,
  siFastapi,
  siGithub,
  siJavascript,
  siN8n,
  siNeo4j,
  siPostgresql,
  siPython,
  siQdrant,
  siReact,
  siRedis,
  siTauri,
  siTypescript,
} from 'simple-icons'

export type Logo = {
  /** Matches the item name in data/stack.ts, so hovering a patch can highlight it */
  item: string
  /** SVG path on a 24x24 grid. Missing: the name is drawn as text instead */
  path?: string
  /** Brand colour, without the leading # */
  hex: string
}

const entries: Logo[] = [
  { item: 'Python', ...siPython },
  { item: 'JavaScript', ...siJavascript },
  { item: 'TypeScript', ...siTypescript },
  { item: 'SQL', hex: '336791' },
  { item: 'FastAPI', ...siFastapi },
  { item: 'Django', ...siDjango },
  { item: 'Angular', ...siAngular },
  { item: 'React', ...siReact },
  { item: 'Tauri', ...siTauri },
  { item: 'Electron', ...siElectron },
  { item: 'PostgreSQL', ...siPostgresql },
  { item: 'Redis', ...siRedis },
  { item: 'Neo4j', ...siNeo4j },
  { item: 'Qdrant', ...siQdrant },
  { item: 'Git/GitHub', ...siGithub },
  { item: 'Docker', ...siDocker },
  { item: 'n8n', ...siN8n },
  { item: 'DigitalOcean', ...siDigitalocean },
]

// Keep only what the globe uses, not each icon's full simple-icons record
export const logos: Logo[] = entries.map(({ item, path, hex }) => ({ item, path, hex }))
