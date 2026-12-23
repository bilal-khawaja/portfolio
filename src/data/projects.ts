import type { Project } from '@/types'

export const projects: Project[] = [
  {
    name: 'CodeSentinel',
    cover: '/covers/codesentinel.jpg',
    demo: '/demos/codesentinel.mp4',
    description:
      'AI code security scanner for GitHub repos and local folders. Maps code into a Neo4j graph, finds vulnerabilities, leaked secrets and risky dependencies, and answers questions about it.',
    year: '2026',
  },
  {
    name: 'Interview Assistant',
    cover: '/covers/interview-assistant.jpg',
    demo: '/demos/interview-assistant.mp4',
    description:
      'Desktop app for meetings and interviews with realtime voice AI, a side chatbot with web search and file attachments, and a built-in browser.',
    year: '2026',
  },
  {
    name: 'SellerMath',
    href: 'https://seller-math.com/',
    cover: '/covers/sellermath.jpg',
    description:
      'Team planning and time tracking web app with drag-and-drop task scheduling, cost centers, role-based access and time evaluation. Built with React, Django and GraphQL.',
    year: '2025',
  },
  {
    name: 'Moodflik',
    href: 'https://moodflik.com/',
    cover: '/covers/moodflik.jpg',
    coverInk: '#111',
    description:
      'Mood-based social network for web and mobile with posts, reactions, "why" threads, follows and real-time chat. Worked on the backend: Django REST, WebSockets and Redis.',
    year: '2025',
  },
]
