import RecordWheel from '@/components/ui/RecordWheel'
import { projects } from '@/data/projects'

function Projects() {
  return (
    <section id="projects" className="w-full overflow-x-clip">
      <div className="mx-auto flex min-h-svh w-full max-w-7xl flex-col justify-center px-6 py-24 sm:px-12">
        <h2 className="font-display text-5xl tracking-tight sm:text-6xl">What I've worked on</h2>

        <div className="mt-14">
          <RecordWheel projects={projects} />
        </div>
      </div>
    </section>
  )
}

export default Projects
