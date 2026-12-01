import { useLayoutEffect, useState } from 'react'
import { ArrowUp } from 'lucide-react'
import { Atmosphere } from './components/Atmosphere'
import { Navigation } from './components/Navigation'
import { Brand, Socials } from './components/shared'
import { person } from './data/portfolio'
import { Hero } from './sections/Hero'
import { Projects } from './sections/Projects'
import { About, Experience, Education, Credentials, Resume, Skills } from './sections/Profile'
import { Contact } from './sections/Contact'

export default function App() {
  const [paused, setPaused] = useState(false)
  const [angle, setAngle] = useState<number | null>(null)
  const [characterAvailable, setCharacterAvailable] = useState(true)

  useLayoutEffect(() => {
    const id = window.location.hash.slice(1)
    if (id) document.getElementById(id)?.scrollIntoView({ behavior: 'instant' })
  }, [])
  return <>
    <Atmosphere paused={paused} angle={angle} onCharacterUnavailable={() => setCharacterAvailable(false)} />
    <a className="skip-link" href="#main">Skip to content</a>
    <Navigation />
    <main id="main" tabIndex={-1}>
      <Hero
        scenePaused={paused}
        toggleScene={() => setPaused(value => !value)}
        angle={angle}
        setAngle={setAngle}
        characterAvailable={characterAvailable}
      />
      <About />
      <Education />
      <Skills />
      <Experience />
      <Projects />
      <Credentials />
      <Resume />
      <Contact />
    </main>
    <footer className="footer">
      <div className="shell footer-inner">
        <div><Brand footer /><p>{person.tagline}</p></div>
        <Socials />
        <a className="button button-secondary" href="#home"><ArrowUp aria-hidden="true" />Back to Top</a>
        <small>© {new Date().getFullYear()} {person.brand}</small>
      </div>
    </footer>
  </>
}
