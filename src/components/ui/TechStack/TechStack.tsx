import type { StackGroup } from '@/types'

type TechStackProps = {
  groups: StackGroup[]
  /** Item to mark with a dimmer colour and a nudge. Null leaves all items alone */
  activeItem?: string | null
}

function TechStack({ groups, activeItem }: TechStackProps) {
  const half = Math.ceil(groups.length / 2)

  // Groups wrap on narrow screens, since each one is as wide as its columns of items
  return (
    <dl className="flex w-full flex-wrap gap-x-10 gap-y-8 text-xs lg:flex-nowrap lg:justify-between">
      {groups.map((group, i) => (
        <div
          key={group.label}
          // Groups sit a little lower on wide screens. The first of the right half gets extra room
          // around the globe: widening it narrows the gap within each pair equally.
          // shrink-0: a squeezed group would let its items spill right and leave the title off-centre;
          // the globe gap is smaller at lg so the row still fits at 1024px
          className={`shrink-0 lg:mt-14 ${i === half ? 'lg:ml-64 xl:ml-80' : ''}`}
        >
          {/* Titles are centred over their columns of items */}
          <dt className="text-center font-bold text-neutral-500 dark:text-neutral-400">
            {group.label}
          </dt>
          {/* Two items per column, filling down then across: 1 and 2 stacked, 3 and 4 beside them, and so on */}
          <dd className="mt-3 grid w-max grid-flow-col grid-rows-2 gap-x-4 gap-y-1 text-neutral-900 dark:text-neutral-100">
            {group.items.map((item) => (
              <span
                key={item}
                className={`transition-all duration-200 ${
                  item === activeItem ? 'translate-x-1 text-neutral-400 dark:text-neutral-500' : ''
                }`}
              >
                {item}
              </span>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export default TechStack
