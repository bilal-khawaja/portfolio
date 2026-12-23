import { useEffect, useState } from 'react'
import { siGithub, siGmail } from 'simple-icons'
import { FlutedGlass } from '@/components/ui/fluted-glass'
import ReceiptPrinter from '@/components/ui/ReceiptPrinter'
import { contactLinks, profile } from '@/data/profile'
import type { Theme } from '@/types'

type FooterProps = {
  theme: Theme
}

// simple-icons no longer ships LinkedIn, so its mark is kept here
const linkedinPath =
  'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z'

const icons: Record<string, string> = {
  Email: siGmail.path,
  GitHub: siGithub.path,
  LinkedIn: linkedinPath,
}

const iconClass = 'pointer-events-auto block cursor-pointer p-1 transition-transform hover:-translate-y-0.5'

function Icon({ label }: { label: string }) {
  return (
    <svg viewBox="0 0 24 24" className="size-5 fill-current" aria-hidden="true">
      <path d={icons[label]} />
    </svg>
  )
}

/** Copies the address instead of opening a mail app, and says so for a moment */
function CopyEmail({ label, href }: { label: string; href: string }) {
  const [copied, setCopied] = useState(false)
  const address = href.replace('mailto:', '')

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 2000)
    return () => window.clearTimeout(timer)
  }, [copied])

  const copy = () =>
    // Where the clipboard is not allowed, fall back to writing the mail
    Promise.resolve()
      .then(() => navigator.clipboard.writeText(address))
      .then(() => setCopied(true))
      .catch(() => window.location.assign(href))

  return (
    <div className="relative">
      <button type="button" onClick={copy} aria-label={`Copy ${label.toLowerCase()} address`} title={`Copy ${address}`} className={iconClass}>
        <Icon label={label} />
      </button>
      <span role="status" className="absolute bottom-full left-1/2 -translate-x-1/2 text-xs whitespace-nowrap">
        {copied && 'Email copied'}
      </span>
    </div>
  )
}

function Footer({ theme }: FooterProps) {
  return (
    <footer className="relative h-[90dvh] min-h-[32rem] w-full overflow-hidden text-sm sm:h-dvh sm:min-h-[36rem]">
      {/* A still of the hero's meadow, seen through fluted glass */}
      {/* Night glints are dimmer and blue: white ones on a dark picture read as hard stripes */}
      <FlutedGlass
        className="absolute inset-y-0 -left-14"
        width="calc(100% + 7rem)"
        height="100%"
        image={`/footer/meadow-${theme}.jpg`}
        size={0.8}
        distortion={0.6}
        shadows={0.3}
        colorHighlight={theme === 'dark' ? '#5a6a9e' : '#ffffff'}
        highlights={theme === 'dark' ? 0.25 : 0.45}
        blur={0.3}
        edges={0}
      />

      {/* Fades in from the page colour so the glass does not start on a hard edge */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-52 [--page:243_234_217] sm:h-72 dark:[--page:10_10_10]"
        style={{ backgroundImage: "linear-gradient(to bottom,rgb(var(--page)) 0%,rgb(var(--page)/0.95) 10%,rgb(var(--page)/0.82) 24%,rgb(var(--page)/0.6) 42%,rgb(var(--page)/0.36) 60%,rgb(var(--page)/0.16) 78%,rgb(var(--page)/0.05) 92%,rgb(var(--page)/0) 100%)" }}
      />

      <div className="pointer-events-none absolute inset-0">
        <ReceiptPrinter
          page="/resume/page-1.png"
          pageRatio={612 / 792}
          file="/resume/khawaja_bilal_resume.pdf"
          fileName="khawaja_bilal_resume.pdf"
        />
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 px-6 pb-8 text-center text-[#f8f5ec] drop-shadow-[0_1px_6px_rgb(0_0_0/0.6)] sm:px-12">
        <p>Based in {profile.location}</p>
        <ul className="mt-4 flex flex-wrap justify-center gap-6">
          {contactLinks.map((link) => (
            <li key={link.label}>
              {link.href.startsWith('mailto:') ? (
                <CopyEmail {...link} />
              ) : (
                <a href={link.href} target="_blank" rel="noopener noreferrer" aria-label={link.label} title={link.label} className={iconClass}>
                  <Icon label={link.label} />
                </a>
              )}
            </li>
          ))}
        </ul>
        <p className="mt-6 text-xs opacity-80">© 2026 {profile.name}</p>
      </div>
    </footer>
  )
}

export default Footer
