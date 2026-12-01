import { useEffect, useState } from 'react'
import { markSpokenWord, setSpeechActive } from './speechMotion'

const dialogue = [
  "Hello, I'm Tamilselvan.",
  "I'm a Web Developer and an aspiring Full Stack Developer with a passion for building modern digital experiences.",
  "I'm currently pursuing my Master's degree in Computer Science.",
  'I enjoy bringing ideas to life through technology, creative design, and interactive development.',
  "For me, development is more than writing code. It's about creating meaningful experiences that connect creativity with technology.",
  'Welcome to my digital world.',
  "Let's explore what I've been building.",
]

export function Introduction({ scenePaused }: { scenePaused: boolean }) {
  const [playing, setPlaying] = useState(false)
  const [volume, setVolume] = useState(.8)
  const [unavailable, setUnavailable] = useState(false)
  const speech = window.speechSynthesis

  useEffect(() => {
    speech?.getVoices()
    return () => {
      speech?.cancel()
      setSpeechActive(false)
    }
  }, [speech])

  useEffect(() => {
    if (!playing || !speech) return
    const sync = () => {
      if (scenePaused || document.hidden) speech.pause()
      else speech.resume()
    }
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => document.removeEventListener('visibilitychange', sync)
  }, [playing, scenePaused, speech])

  function toggle() {
    if (playing) {
      speech.cancel()
      setSpeechActive(false)
      setPlaying(false)
      return
    }

    const line = new SpeechSynthesisUtterance(dialogue.join(' '))
    line.lang = 'en-IN'
    line.rate = .93
    const voice = speech.getVoices().find(candidate => candidate.localService && candidate.lang.toLowerCase() === 'en-in')
      ?? speech.getVoices().find(candidate => candidate.localService && candidate.lang.startsWith('en'))
    if (!voice) {
      setUnavailable(true)
      return
    }
    line.voice = voice
    line.volume = volume
    line.onstart = () => setSpeechActive(true)
    line.onboundary = event => {
      if (event.name !== 'word') return
      const token = line.text.slice(event.charIndex).match(/^\S+/)?.[0] ?? ''
      markSpokenWord(token)
    }
    line.onend = () => {
      setSpeechActive(false)
      setPlaying(false)
    }
    line.onerror = event => {
      setSpeechActive(false)
      setPlaying(false)
      if (event.error !== 'canceled' && event.error !== 'interrupted') setUnavailable(true)
    }
    setUnavailable(false)
    setPlaying(true)
    speech.speak(line)
  }

  return <details className="introduction" onToggle={event => {
    if (!event.currentTarget.open && playing) toggle()
  }}>
    <summary className="button button-secondary">Introduction</summary>
    <div className="introduction-card">
      {speech && <button className="button button-secondary" type="button" onClick={toggle} disabled={scenePaused && !playing}>
        {playing ? 'Stop narration' : 'Play narration'}
      </button>}
      {speech && <label className="introduction-volume">
        Volume
        <input type="range" min="0" max="1" step=".1" value={volume} disabled={playing}
          onChange={event => setVolume(event.currentTarget.valueAsNumber)} />
      </label>}
      {unavailable && <p role="status">Narration is unavailable on this device.</p>}
      {dialogue.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
    </div>
  </details>
}
