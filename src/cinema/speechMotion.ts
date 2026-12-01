let active = false
let until = 0
let strength = .45

export function setSpeechActive(value: boolean) {
  active = value
  until = 0
}

export function markSpokenWord(word: string) {
  until = performance.now() + Math.min(420, Math.max(100, word.length * 42))
  strength = /[aou]/i.test(word) ? .9 : .57
}

export function mouthOpening(now: number) {
  if (!active || window.speechSynthesis?.paused) return 0
  const envelope = until > now ? Math.min(1, (until - now) / 85) * strength : .24
  return envelope * Math.abs(Math.sin(now * .018))
}
