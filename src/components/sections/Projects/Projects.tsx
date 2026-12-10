import RecordWheel from '@/components/ui/RecordWheel'
import { projects } from '@/data/projects'

function Projects() {
  return (
    <section id="projects" className="w-full overflow-x-clip">
      <div className="mx-auto flex min-h-svh w-full max-w-7xl flex-col justify-center px-6 py-24 sm:px-12">
        <h2 className="font-display text-5xl tracking-tight sm:text-6xl">Projects</h2>
        <p className="mt-2 font-display text-xl text-neutral-500 italic dark:text-neutral-400">
          Selected releases
        </p>

        <div className="mt-14">
          <RecordWheel projects={projects} />
        </div>
      </div>
    </section>
  )
}

export default Projects
