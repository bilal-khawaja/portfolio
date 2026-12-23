import RecordWheel from '@/components/ui/RecordWheel'
import { projects } from '@/data/projects'

function Projects() {
  return (
    <section id="projects" className="w-full overflow-x-clip">
      {/* Quiet divider from the stack section above */}
      <div className="w-full px-6 sm:px-12">
        <hr className="border-t border-black/10 dark:border-white/10" />
      </div>
      <div className="w-full px-6 pt-[4.5rem] pb-24 max-sm:pt-8 max-sm:pb-10 sm:px-12">
        <h2 className="font-display text-[clamp(1.75rem,5vw,3.75rem)] tracking-tight">What I've worked on</h2>

        <div className="mx-auto mt-14 w-full max-w-7xl">
          <RecordWheel projects={projects} />
        </div>
      </div>
    </section>
  )
}

export default Projects
