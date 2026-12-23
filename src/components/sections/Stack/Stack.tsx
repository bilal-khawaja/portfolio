import { useState } from 'react'
import ClayGlobe from '@/components/ui/ClayGlobe'
import TechStack from '@/components/ui/TechStack'
import { stack } from '@/data/stack'

function Stack() {
  const [active, setActive] = useState<string | null>(null)

  return (
    <section id="stack" className="w-full">
      {/* Same heading treatment as Projects, on the same left edge as the hero. Above the globe
          canvas, which is pulled up underneath it */}
      <div className="relative z-10 w-full px-6 pt-[4.5rem] sm:px-12">
        <h2 className="font-display text-[clamp(1.75rem,5vw,3.75rem)] tracking-tight">My Stack</h2>
        <p className="mt-2 font-display text-[clamp(0.95rem,1.6vw,1.25rem)] text-neutral-500 italic dark:text-neutral-400">
          What I build with
        </p>
      </div>
      <div className="mx-auto flex w-full max-w-7xl flex-col items-center gap-0 px-6 pb-24 max-sm:pb-10 sm:px-12">
        {/* Pull up into the globe canvas's empty top margin */}
        <div className="relative -mt-7 aspect-square max-sm:mt-6 w-[70%] max-w-md sm:-mt-16 sm:w-full">
          {/* Soft contact shadow under the sphere: light mode only */}
          <div className="pointer-events-none absolute bottom-[7%] left-1/2 h-5 w-1/2 -translate-x-1/2 rounded-full bg-black/50 blur-lg dark:hidden" />
          <ClayGlobe className="size-full" onHover={setActive} />
        </div>
        {/* Pull up into the globe canvas's empty bottom margin */}
        <div className="-mt-4 w-full max-sm:mt-6 lg:-mt-12">
          <TechStack groups={stack} activeItem={active} />
        </div>
      </div>
    </section>
  )
}

export default Stack
