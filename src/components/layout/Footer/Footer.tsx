import { contactLinks, profile } from '@/data/profile'

function Footer() {
  return (
    <footer className="mx-auto w-full max-w-3xl border-t border-neutral-200 dark:border-neutral-800 px-6 py-12 text-sm">
      <p className="text-neutral-600 dark:text-neutral-400">Based in {profile.location}</p>
      <ul className="mt-4 flex flex-wrap gap-6">
        {contactLinks.map((link) => (
          <li key={link.label}>
            <a href={link.href} className="text-neutral-700 hover:text-black dark:text-neutral-300 dark:hover:text-white hover:underline">
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </footer>
  )
}

export default Footer
