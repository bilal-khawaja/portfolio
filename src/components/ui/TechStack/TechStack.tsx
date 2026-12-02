import type { StackGroup } from '@/types'

type TechStackProps = {
  groups: StackGroup[]
  /** Item to mark with a dimmer colour and a nudge. Null leaves all items alone */
  activeItem?: string | null
}

function TechStack({ groups, activeItem }: TechStackProps) {
  return (
    <dl className="grid w-full grid-cols-2 gap-x-10 gap-y-8 text-xs lg:flex lg:justify-between">
      {groups.map((group, i) => (
        <div
          key={group.label}
          // Extra room between the two halves, under the globe
          className={i === Math.ceil(groups.length / 2) ? 'lg:ml-40' : undefined}
        >
          <dt className="font-bold text-neutral-500 dark:text-neutral-400">{group.label}</dt>
          <dd className="mt-3 flex flex-col gap-1 text-neutral-900 dark:text-neutral-100">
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
