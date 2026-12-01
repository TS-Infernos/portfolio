import { useState, type ReactNode } from 'react'
import { Download, FileText, Mail } from 'lucide-react'
import { person } from '../data/portfolio'
import { hasAsset } from '../data/assets'

export function AssetImage({ src, alt, fallback, className, eager = false }: {
  src: string
  alt: string
  fallback: ReactNode
  className?: string
  eager?: boolean
}) {
  const [failedSrc, setFailedSrc] = useState('')
  if (!hasAsset(src) || failedSrc === src) return fallback
  return <img className={className} src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setFailedSrc(src)} />
}

export function Brand({ footer = false }: { footer?: boolean }) {
  return <a className="brand" href="#home">
    <span className="brand-mark" aria-hidden="true">TS</span>
    {footer ? person.brand : person.wordmark}
  </a>
}

export function Socials() {
  return <div className="socials">
    <a className="icon-button" href={person.github} aria-label="GitHub" target="_blank" rel="noreferrer">
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 .75a11.25 11.25 0 0 0-3.56 21.92c.56.1.77-.25.77-.54v-2.1c-3.13.68-3.79-1.33-3.79-1.33-.51-1.3-1.25-1.65-1.25-1.65-1.02-.7.08-.68.08-.68 1.13.08 1.72 1.16 1.72 1.16 1 1.72 2.63 1.22 3.27.93.1-.73.4-1.22.71-1.5-2.5-.29-5.12-1.25-5.12-5.57 0-1.23.44-2.23 1.16-3.02-.11-.29-.5-1.43.11-2.98 0 0 .95-.3 3.1 1.15a10.76 10.76 0 0 1 5.62 0c2.15-1.45 3.1-1.15 3.1-1.15.61 1.55.22 2.69.11 2.98.72.8 1.16 1.79 1.16 3.02 0 4.33-2.63 5.28-5.14 5.56.4.35.76 1.04.76 2.1v3.1c0 .3.2.65.78.54A11.25 11.25 0 0 0 12 .75Z"/></svg>
    </a>
    <a className="icon-button" href={person.linkedin} aria-label="LinkedIn" target="_blank" rel="noreferrer">
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M4.98 3.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM3 10h4v11H3zm7 0h3.8v1.5h.06c.53-1 1.82-2.04 3.75-2.04 4 0 4.74 2.64 4.74 6.07V21h-4v-4.85c0-1.35-.03-3.09-1.89-3.09-1.89 0-2.18 1.48-2.18 2.99V21H10z"/></svg>
    </a>
    <a className="icon-button" href={`mailto:${person.email}`} aria-label="Email"><Mail aria-hidden="true" /></a>
  </div>
}

export function ResumeAction({ download = false }: { download?: boolean }) {
  const Icon = download ? Download : FileText
  const title = download ? 'Download Resume' : 'View Resume'
  const className = download ? 'button button-secondary' : 'button button-primary'
  return hasAsset(person.resume)
    ? <a className={className} href={person.resume} download={download || undefined} target={download ? undefined : '_blank'} rel="noreferrer"><Icon aria-hidden="true" />{title}</a>
    : <button type="button" className={className} disabled><Icon aria-hidden="true" />{title} unavailable</button>
}
