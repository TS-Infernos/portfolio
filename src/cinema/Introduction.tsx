import { INTRO_DIALOGUE } from './audio/VoiceAndAudioController'
import type { CinemaStatus } from './CinemaEngine'

interface IntroductionProps {
  scenePaused: boolean
  status: CinemaStatus | null
  onPlayVoice: () => void
  onStopVoice: () => void
  onVolumeChange: (volume: number) => void
}

export function Introduction({
  scenePaused,
  status,
  onPlayVoice,
  onStopVoice,
  onVolumeChange,
}: IntroductionProps) {
  const playing = status?.speech.speaking ?? false
  const voiceAvailable = status?.speech.voiceAvailable ?? true
  const volume = status?.volume ?? 0.8

  return (
    <details
      className="introduction"
      onToggle={event => {
        if (!event.currentTarget.open && playing) {
          onStopVoice()
        }
      }}
    >
      <summary className="button button-secondary">Introduction</summary>
      <div className="introduction-card">
        <button
          className="button button-secondary"
          type="button"
          onClick={playing ? onStopVoice : onPlayVoice}
          disabled={scenePaused && !playing}
        >
          {playing ? 'Stop narration' : 'Play narration'}
        </button>
        <label className="introduction-volume">
          Volume
          <input
            type="range"
            min="0"
            max="1"
            step=".1"
            value={volume}
            onChange={event => onVolumeChange(event.currentTarget.valueAsNumber)}
          />
        </label>
        {!voiceAvailable && <p role="status">Speech synthesis voice is unavailable on this browser; subtitles remain active.</p>}
        {INTRO_DIALOGUE.map((paragraph, index) => (
          <p
            key={paragraph}
            className={status?.speech.activeLineIndex === index ? 'is-speaking-line' : undefined}
          >
            {paragraph}
          </p>
        ))}
      </div>
    </details>
  )
}
