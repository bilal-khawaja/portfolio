# Portfolio

React, TypeScript, Vite and Tailwind CSS. Commands run through [just](https://github.com/casey/just).

## Commands

Run `just` to list all recipes. Start with `just install`, then `just dev`.

## Structure

```
src/
  assets/       images, fonts
  components/
    layout/     navbar, footer, wrappers
    sections/   page sections (hero, projects, contact)
    ui/         reusable building blocks
  data/         static content
  hooks/        custom hooks
  lib/          helpers
  types/        shared types
  App.tsx       composes the page
```

Each component lives in its own folder, imported through the `@` alias:

```
components/ui/Button/
  Button.tsx
  index.ts      export { default } from './Button'
```

Style with Tailwind utility classes. `src/index.css` imports Tailwind and sets up fonts: `font-sans` (Geist Variable, default) and `font-brand` (Geist Brand, header intro).
