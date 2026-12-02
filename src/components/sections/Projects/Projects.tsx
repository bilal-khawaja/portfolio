import { projects } from '@/data/projects'

function Projects() {
  return (
    <section
      id="projects"
      className="mx-auto flex min-h-svh w-full max-w-3xl flex-col justify-center px-6 py-12"
    >
      <h2 className="mb-8 text-sm text-neutral-500">Projects</h2>
      <ul className="divide-y divide-neutral-200 dark:divide-neutral-800">
        {projects.map((project) => (
          <li key={project.name} className="py-5">
            <h3 className="text-xl font-medium">
              {project.href ? (
                <a href={project.href} className="hover:underline">
                  {project.name}
                </a>
              ) : (
                project.name
              )}
            </h3>
            <p className="mt-1 text-neutral-600 dark:text-neutral-400">{project.description}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default Projects
