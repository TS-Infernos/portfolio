import { useState, type FormEvent } from 'react'
import { Check, Copy, LoaderCircle, Mail, MapPin, Phone, Send } from 'lucide-react'
import { Enter } from '../animations/Enter'
import { Socials } from '../components/shared'
import { person } from '../data/portfolio'

const endpoint = import.meta.env.VITE_CONTACT_ENDPOINT?.trim()
const fields = [
  { id: 'name', label: 'Name', limit: 120, type: 'text', complete: 'name' },
  { id: 'email', label: 'Email', limit: 254, type: 'email', complete: 'email' },
  { id: 'subject', label: 'Subject', limit: 160, type: 'text' },
  { id: 'message', label: 'Message', limit: 4000, type: 'textarea' },
] as const
type Field = typeof fields[number]['id']
type Feedback = { type: 'success' | 'error' | 'info'; text: string }

export function Contact() {
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const [feedback, setFeedback] = useState<Feedback>()
  const [pending, setPending] = useState(false)
  const [copyStatus, setCopyStatus] = useState('')
  const mailLink = `mailto:${person.email}`

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(person.email)
      setCopyStatus('Email copied.')
    } catch {
      setCopyStatus('Could not copy. You can select and copy the email address.')
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const form = event.currentTarget
    const data = new FormData(form)
    const values = Object.fromEntries(fields.map(({ id }) => [id, String(data.get(id) ?? '').trim()])) as Record<Field, string>
    const invalid: Partial<Record<Field, string>> = {}
    for (const { id, label, limit } of fields) {
      if (!values[id]) invalid[id] = `Enter your ${label.toLowerCase()}.`
      else if (values[id].length > limit) invalid[id] = `Use ${limit} characters or fewer.`
    }
    const emailInput = form.elements.namedItem('email') as HTMLInputElement
    if (values.email && emailInput.validity.typeMismatch) invalid.email = 'Enter a valid email address.'
    setFeedback(undefined)
    setErrors(invalid)
    const first = fields.find(({ id }) => invalid[id])
    if (first) {
      document.getElementById(`field-${first.id}`)?.focus()
      return
    }

    if (!endpoint) {
      const body = `${values.message}\n\nFrom ${values.name} (${values.email})`
      window.location.href = `${mailLink}?subject=${encodeURIComponent(values.subject)}&body=${encodeURIComponent(body)}`
      setFeedback({ type: 'info', text: 'Send the draft from your email app to finish. You can also email me directly using the address beside this form.' })
      return
    }

    setPending(true)
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(values),
        signal: AbortSignal.timeout(15000),
      })
      const result = await response.json().catch(() => null)
      if (!response.ok || result?.ok !== true) throw new Error('Delivery not confirmed')
      form.reset()
      setFeedback({ type: 'success', text: 'Your message was sent.' })
    } catch {
      setFeedback({ type: 'error', text: 'Delivery couldn’t be confirmed. Try again or email me directly.' })
    } finally {
      setPending(false)
    }
  }

  return <section id="contact" className="section shell" aria-labelledby="contact-title">
    <Enter>
      <div className="section-heading"><h2 id="contact-title">Let’s connect.</h2></div>
      <div className="contact-grid">
        <div className="contact-info">
          <h3>{person.name}</h3>
          <div className="contact-row"><Mail aria-hidden="true" /><a href={mailLink}>{person.email}</a><button className="icon-button" type="button" aria-label="Copy email" onClick={copyEmail}>{copyStatus === 'Email copied.' ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}</button></div>
          <div className="contact-row"><Phone aria-hidden="true" /><a href={`tel:${person.phone.replaceAll(' ', '')}`}>{person.phone}</a></div>
          <div className="contact-row"><MapPin aria-hidden="true" /><span>{person.location}</span></div>
          <Socials />
          <p className="feedback" role="status">{copyStatus}</p>
        </div>
        <form className="glass contact-form" noValidate onSubmit={submit} aria-busy={pending}>
          <h3>Send me a message</h3>
          <div className="form-grid">
            {fields.map(field => {
              const { id, label, limit, type } = field
              const props = { id: `field-${id}`, name: id, required: true, maxLength: limit, 'aria-invalid': errors[id] ? true : undefined, 'aria-describedby': errors[id] ? `error-${id}` : undefined, onChange: () => {
                if (errors[id]) setErrors(current => ({ ...current, [id]: undefined }))
              } }
              return <div className={id === 'subject' || id === 'message' ? 'wide' : undefined} key={id}>
                <label htmlFor={props.id}>{label}</label>
                {type === 'textarea' ? <textarea {...props} rows={4} /> : <input {...props} type={type} autoComplete={'complete' in field ? field.complete : undefined} />}
                {errors[id] && <p id={`error-${id}`} className="form-error">{errors[id]}</p>}
              </div>
            })}
          </div>
          <button className="button button-primary" type="submit" disabled={pending}>{pending ? <LoaderCircle className="spinner" aria-hidden="true" /> : <Send aria-hidden="true" />}{pending ? 'Sending…' : endpoint ? 'Send Message' : 'Open email draft'}</button>
          {!endpoint && <p className="form-note">This form opens a draft in your email app.</p>}
          {feedback && <p className={feedback.type === 'error' ? 'feedback form-error' : 'feedback'} role={feedback.type === 'error' ? 'alert' : 'status'}>{feedback.text}</p>}
        </form>
      </div>
    </Enter>
  </section>
}
