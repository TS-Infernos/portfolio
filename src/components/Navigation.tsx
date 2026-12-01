import { useRef, useState } from 'react'
import { FileText, Menu, X } from 'lucide-react'
import { Brand } from './shared'
import { useActiveSection } from '../hooks/useActiveSection'

const items = ['Home', 'About', 'Education', 'Skills', 'Experience', 'Projects', 'Contact']
const ids = items.map(item => item.toLowerCase())

export function Navigation() {
  const active = useActiveSection(ids)
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)

  return <header className="navigation" onKeyDown={event => {
    if (event.key === 'Escape' && open) {
      setOpen(false)
      toggle.current?.focus()
    }
  }}>
    <Brand />
    <button ref={toggle} className="icon-button menu-toggle" type="button" aria-expanded={open} aria-controls="navigation-links" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
      {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
    </button>
    <nav className={open ? 'nav-links is-open' : 'nav-links'} id="navigation-links" aria-label="Main">
      {items.map((item, index) => <a key={item} href={`#${ids[index]}`} aria-current={active === ids[index] ? 'location' : undefined} onClick={() => setOpen(false)}>{item}</a>)}
      <a className="button nav-resume" href="#resume" onClick={() => setOpen(false)}><FileText aria-hidden="true" />Resume</a>
    </nav>
  </header>
}
