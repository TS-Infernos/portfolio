import { Captions, Film, Pause, Play, RotateCcw, SlidersHorizontal, Volume2, VolumeX } from 'lucide-react'
import { CINEMA_CHAPTERS, type CinemaStatus } from '../cinema/CinemaEngine'
import type { QualityMode } from '../cinema/quality'

interface CinemaHUDProps {
  status: CinemaStatus | null
  webglUnavailable: boolean
  reducedMotion: boolean
  qualityMode: QualityMode
  showSubtitles: boolean
  onToggleSubtitles: () => void
  onStartExperience: () => void
  onTogglePlay: () => void
  onReplay: () => void
  onToggleMute: () => void
  onChangeQuality: (mode: QualityMode) => void
  onSelectChapter: (anchorId: string, progress: number) => void
}

export function CinemaHUD({
  status,
  webglUnavailable,
  reducedMotion,
  qualityMode,
  showSubtitles,
  onToggleSubtitles,
  onStartExperience,
  onTogglePlay,
  onReplay,
  onToggleMute,
  onChangeQuality,
  onSelectChapter,
}: CinemaHUDProps) {
  if (webglUnavailable || reducedMotion || !status) return null

  const activeSubtitle = status.speech.activeSubtitle

  return (
    <>
      {showSubtitles && activeSubtitle && (
        <div className="cinema-subtitles" role="region" aria-live="polite" aria-label="Narration subtitles">
          <p>{activeSubtitle}</p>
        </div>
      )}

      <aside className="cinema-hud" aria-label="Cinematic scene controls">
        <div className="cinema-hud-chapter">
          <Film aria-hidden="true" />
          <span>{status.chapter.label}</span>
        </div>

        <div className="cinema-hud-dots" role="navigation" aria-label="Cinematic scenes">
          {CINEMA_CHAPTERS.map(ch => {
            const active = ch.id === status.chapter.id
            return (
              <button
                key={ch.id}
                type="button"
                className={active ? 'cinema-dot is-active' : 'cinema-dot'}
                title={ch.label}
                aria-label={`Jump to ${ch.label}`}
                aria-current={active ? 'step' : undefined}
                onClick={() => onSelectChapter(ch.anchorId, ch.startProgress + 0.02)}
              />
            )
          })}
        </div>

        <div className="cinema-hud-actions">
          <button
            type="button"
            className="cinema-hud-btn is-accent"
            onClick={status.autoplay ? onTogglePlay : status.speech.speaking ? onTogglePlay : onStartExperience}
            aria-label={status.paused ? 'Resume experience' : status.autoplay ? 'Pause guided tour' : 'Start guided cinema with voice'}
            title={status.paused ? 'Resume' : status.autoplay ? 'Pause tour' : 'Play cinema & voice'}
          >
            {status.paused || !status.autoplay ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
            <span>{status.autoplay && !status.paused ? 'Touring' : 'Play Cinema'}</span>
          </button>

          <button
            type="button"
            className="cinema-hud-btn"
            onClick={onReplay}
            aria-label="Replay cinematic journey"
            title="Replay from Arrival"
          >
            <RotateCcw aria-hidden="true" />
          </button>

          <button
            type="button"
            className="cinema-hud-btn"
            onClick={onToggleMute}
            aria-label={status.muted ? 'Unmute audio' : 'Mute audio'}
            title={status.muted ? 'Unmute' : 'Mute'}
          >
            {status.muted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
          </button>

          <button
            type="button"
            className={showSubtitles ? 'cinema-hud-btn is-selected' : 'cinema-hud-btn'}
            onClick={onToggleSubtitles}
            aria-pressed={showSubtitles}
            aria-label={showSubtitles ? 'Hide subtitles' : 'Show subtitles'}
            title="Toggle Subtitles"
          >
            <Captions aria-hidden="true" />
          </button>

          <label className="cinema-quality-select" title={`Render quality (${status.quality.label})`}>
            <SlidersHorizontal aria-hidden="true" />
            <span className="sr-only">Graphics quality</span>
            <select
              value={qualityMode}
              onChange={e => onChangeQuality(e.target.value as QualityMode)}
              aria-label="Graphics quality mode"
            >
              <option value="auto">Auto ({status.quality.label})</option>
              <option value="ultra">Ultra</option>
              <option value="high">High</option>
              <option value="balanced">Balanced</option>
              <option value="mobile">Mobile</option>
            </select>
          </label>
        </div>
      </aside>
    </>
  )
}
