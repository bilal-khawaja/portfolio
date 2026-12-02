import { useState } from 'react'
import ClayGlobe from '@/components/ui/ClayGlobe'
import TechStack from '@/components/ui/TechStack'
import { stack } from '@/data/stack'

function Stack() {
  const [active, setActive] = useState<string | null>(null)

  return (
    <section id="stack" className="w-full">
      <div className="mx-auto flex w-full max-w-7xl flex-col items-center gap-0 px-6 pt-8 pb-24 sm:px-12">
        <div className="relative aspect-square w-full max-w-md">
          {/* Soft contact shadow under the sphere: light mode only */}
          <div className="pointer-events-none absolute bottom-[7%] left-1/2 h-5 w-1/2 -translate-x-1/2 rounded-full bg-black/50 blur-lg dark:hidden" />
          <ClayGlobe className="size-full" onHover={setActive} />
        </div>
        {/* Pull up into the globe canvas's empty bottom margin */}
        <div className="-mt-16 w-full">
          <TechStack groups={stack} activeItem={active} />
        </div>
      </div>
    </section>
  )
}

export default Stack
