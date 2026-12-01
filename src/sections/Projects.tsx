import { useRef, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, CloudUpload, ExternalLink, FileKey, Folder, HardDrive, Layers, LockKeyhole } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion, useSpring } from 'motion/react'
import { AssetImage } from '../components/shared'
import { Enter } from '../animations/Enter'
import { person, project } from '../data/portfolio'

function ProjectLinks() {
  return <div className="actions project-links">
    {[{ url: project.source, label: 'GitHub Source' }, { url: project.demo, label: 'Live Demo' }].map(({ url, label }) => url
      ? <a className="button button-secondary" href={url} key={label} target="_blank" rel="noreferrer"><ExternalLink aria-hidden="true" />{label}</a>
      : <span className="unavailable" key={label}>{label} unavailable</span>)}
  </div>
}

function Concept() {
  return <div className="concept">
    <div className="concept-side" aria-hidden="true"><LockKeyhole /><Folder /><HardDrive /></div>
    <div className="concept-main">
      <span className="concept-kicker">Interface concept</span>
      <h3>Private dashboard</h3>
      <div className="concept-upload"><CloudUpload aria-hidden="true" /><span>File uploads</span></div>
      <div className="concept-row"><Folder aria-hidden="true" /><span>My files</span></div>
      <div className="concept-row"><FileKey aria-hidden="true" /><span>File access and sharing</span></div>
    </div>
  </div>
}

export function Projects() {
  const screenshots = project.screenshots
  const [slide, setSlide] = useState(0)
  const caseStudy = useRef<HTMLDetailsElement>(null)
  const reduce = useReducedMotion()
  const rotateX = useSpring(0, { stiffness: 220, damping: 26 })
  const rotateY = useSpring(0, { stiffness: 220, damping: 26 })
  const image = screenshots[slide]
  const changeSlide = (step: number) => setSlide(index => (index + step + screenshots.length) % screenshots.length)

  return <section className="section shell" id="projects" aria-labelledby="projects-title">
    <Enter>
      <div className="section-heading"><h2 id="projects-title">Featured project</h2></div>
      <article className="project-board">
        <div className="project-copy">
          <span className="badge"><Layers aria-hidden="true" /> {project.technology}</span>
          <h3>{project.name}</h3>
          <p className="project-subtitle">{project.subtitle}</p>
          <p>{project.description}</p>
          <ul className="project-points" aria-label="Project highlights">
            <li><LockKeyhole aria-hidden="true" /> User authentication</li>
            <li><CloudUpload aria-hidden="true" /> File uploads</li>
            <li><Folder aria-hidden="true" /> Private dashboard</li>
          </ul>
          <a className="button button-primary" href="#gravityvault-details" onClick={() => {
            if (caseStudy.current) caseStudy.current.open = true
          }}>View Full Project</a>
          <ProjectLinks />
          <a className="project-profile" href={person.github} target="_blank" rel="noreferrer">View All Projects on GitHub</a>
        </div>
        <div className="project-display" onPointerMove={event => {
          if (reduce || event.pointerType !== 'mouse') return
          const box = event.currentTarget.getBoundingClientRect()
          rotateX.set((.5 - (event.clientY - box.top) / box.height) * 8)
          rotateY.set(((event.clientX - box.left) / box.width - .5) * 10)
        }} onPointerLeave={() => {
          rotateX.set(0)
          rotateY.set(0)
        }}>
          <motion.figure className="project-window" style={{ rotateX, rotateY }}>
            <div className="window-bar"><span className="window-dots" aria-hidden="true" /><span><LockKeyhole aria-hidden="true" /> {project.name}</span></div>
            <div className="project-screen">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={image?.src ?? 'concept'} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : .18 }}>
                  {image ? <AssetImage src={image.src} alt={image.alt} fallback={<Concept />} /> : <Concept />}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.figure>
          {screenshots.length > 1 && <div className="gallery-controls">
            <button className="icon-button" type="button" aria-label="Previous screenshot" onClick={() => changeSlide(-1)}><ChevronLeft aria-hidden="true" /></button>
            <span role="status">{slide + 1} / {screenshots.length}</span>
            <button className="icon-button" type="button" aria-label="Next screenshot" onClick={() => changeSlide(1)}><ChevronRight aria-hidden="true" /></button>
          </div>}
        </div>
      </article>
      <details ref={caseStudy} id="gravityvault-details" className="glass case-study">
        <summary>GravityVault case study <ChevronDown aria-hidden="true" /></summary>
        <div className="case-body">
          <div><h3>Overview</h3><p>{project.description}</p><h3>Technology</h3><p>{project.technology}</p><ProjectLinks /></div>
          <div><h3>Features</h3><ul>{project.features.map(feature => <li key={feature}>{feature}</li>)}</ul></div>
          <div className="case-images"><h3>Screenshots</h3>
            {screenshots.length ? <div className="two-grid">{screenshots.map(screenshot => <figure key={screenshot.src}><AssetImage {...screenshot} fallback={<p>Preview unavailable</p>} /><figcaption>{screenshot.alt}</figcaption></figure>)}</div> : <p>Project screenshots are currently unavailable. The showcase above includes an interface concept.</p>}
          </div>
        </div>
      </details>
    </Enter>
  </section>
}
