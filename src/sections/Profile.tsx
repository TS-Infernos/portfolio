import { Award, Blocks, BookOpen, Braces, ChevronDown, CodeXml, Database, FileText, Globe2, GraduationCap, HeartHandshake, Languages, MapPin, PanelsTopLeft, Server, ShieldCheck, Sparkles, Users, Wrench } from 'lucide-react'
import { Enter, Score } from '../animations/Enter'
import { AssetImage, ResumeAction } from '../components/shared'
import { hasAsset } from '../data/assets'
import { certificateGallery, certificates, education, experience, person, scores, skills } from '../data/portfolio'

const focuses = [
  { label: 'Web development', Icon: PanelsTopLeft },
  { label: 'Full stack development', Icon: Blocks },
  { label: 'Secure applications', Icon: ShieldCheck },
  { label: 'Ethical hacking interest', Icon: CodeXml },
  { label: 'Team leadership', Icon: Users },
  { label: 'Continuous learning', Icon: BookOpen },
]

export function About() {
  return <section id="about" className="section shell" aria-labelledby="about-title">
    <Enter className="about-grid">
      <div>
        <div className="section-heading"><h2 id="about-title">About me</h2>
          <p className="section-lead">I’m a computer science postgraduate student and aspiring full-stack developer interested in building secure, practical, user-friendly web applications.</p>
        </div>
        <ul className="focus-grid">{focuses.map(({ label, Icon }) => <li className="glass" key={label}><Icon aria-hidden="true" />{label}</li>)}</ul>
      </div>
      <div className="about-portrait">
        <AssetImage src={person.portrait} alt={`Portrait of ${person.name}`} fallback={<span className="about-placeholder" aria-hidden="true">TS</span>} />
      </div>
    </Enter>
  </section>
}

export function Experience() {
  return <section id="experience" className="section shell" aria-labelledby="experience-title">
      <Enter className="intro-grid">
        <div className="section-heading"><h2 id="experience-title">Experience</h2></div>
        <article className="glass experience-card">
          <span className="icon-tile"><Users aria-hidden="true" /></span>
          <div>
            <p className="accent-text">{experience.role}</p>
            <h3>{experience.company}</h3>
            <p>{experience.description}</p>
            <a className="location-link" href={experience.map} target="_blank" rel="noreferrer"><MapPin aria-hidden="true" />{experience.location}</a>
            <ul className="tag-list">{['Leadership', 'Collaboration', 'Communication', 'Team management'].map(tag => <li key={tag}>{tag}</li>)}</ul>
          </div>
        </article>
      </Enter>
  </section>
}

export function Education() {
  return <section id="education" className="section shell" aria-labelledby="education-title">
      <Enter>
        <div className="section-heading"><h2 id="education-title">Education</h2></div>
        <ol className="education-list two-grid">{education.map(item => <li className="glass education-card" key={item.degree}>
          <div className="education-meta">
            <span className="icon-tile"><AssetImage src={item.logo} alt={`${item.college} logo`} fallback={<GraduationCap aria-hidden="true" />} /></span>
            <span>{item.years}</span>
          </div>
          <h3>{item.degree}</h3>
          <p className="college">{item.college}</p>
          <p>{item.place}</p>
          {item.university && <p>Affiliated to {item.university}</p>}
          {item.website && <a className="text-link" href={item.website} target="_blank" rel="noreferrer"><Globe2 aria-hidden="true" /> College website</a>}
        </li>)}</ol>
      </Enter>
  </section>
}

const skillIcons = [Braces, PanelsTopLeft, Server, Database, Wrench, Sparkles, BookOpen, ShieldCheck, HeartHandshake, Languages]

export function Skills() {
  return <section id="skills" className="section shell" aria-labelledby="skills-title">
    <Enter>
      <div className="section-heading"><h2 id="skills-title">Skills & toolkit</h2></div>
      <div className="skill-grid">{skills.map(({ title, items }, index) => {
        const Icon = skillIcons[index]
        return <article className="glass skill-card" key={title}>
          <Icon aria-hidden="true" />
          <h3>{title}</h3>
          <ul className="tag-list">{items.map(item => <li key={item}>{item}</li>)}</ul>
        </article>
      })}</div>
    </Enter>
  </section>
}

export function Credentials() {
  return <>
    <section id="certifications" className="section shell" aria-labelledby="certificates-title">
      <Enter className="intro-grid">
        <div className="section-heading"><h2 id="certificates-title">Certifications</h2></div>
        <div className="certificates">{[...certificates, ...certificateGallery].map(item => <details className="glass certificate" key={item.image}>
          <summary><Award aria-hidden="true" /><span>{item.title}{item.detail && <small>{item.detail}</small>}</span><ChevronDown className="disclosure-icon" aria-hidden="true" /></summary>
          <div className="certificate-preview"><AssetImage src={item.image} alt={`${item.title} certificate`} fallback={<p>Certificate preview unavailable.</p>} /></div>
        </details>)}</div>
      </Enter>
    </section>
    <section id="academics" className="section shell" aria-labelledby="academics-title">
      <Enter>
        <div className="section-heading"><h2 id="academics-title">Academic highlights</h2><p>Selected practical and lab scores</p></div>
        <ul className="score-grid">{scores.map(({ name, score }) => <li className="glass score" key={name}><Score value={score} /><span>{name}</span></li>)}</ul>
      </Enter>
    </section>
  </>
}

export function Resume() {
  return <section id="resume" className="section shell" aria-labelledby="resume-title">
    <Enter className="resume-panel">
      <span className="icon-tile"><FileText aria-hidden="true" /></span>
      <div><h2 id="resume-title">Resume</h2><p>{hasAsset(person.resume) ? 'View or download my resume as a PDF.' : 'My resume is currently unavailable.'}</p></div>
      <div className="actions"><ResumeAction /><ResumeAction download /></div>
    </Enter>
  </section>
}
