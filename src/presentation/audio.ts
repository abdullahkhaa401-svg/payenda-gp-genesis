// Original engine sound synthesized from harmonics of the crankshaft.
export function engine() {
  let context: AudioContext | undefined
  let gain: GainNode
  let voices: OscillatorNode[] = []
  return {
    unlock() {
      try {
        if (!context) {
          context = new AudioContext()
          gain = context.createGain()
          gain.gain.value = 0
          gain.connect(context.destination)
          voices = ['sawtooth', 'triangle', 'sine'].map(type => {
            const node = context!.createOscillator()
            node.type = type as OscillatorType
            node.connect(gain)
            node.start()
            return node
          })
        }
        if (context.state === 'suspended') void context.resume().catch(() => {})
      } catch { /* Continue with muted audio on unsupported devices. */ }
    },
    update(rpm: number, volume: number) {
      if (!context || !voices.length) return
      const now = context.currentTime
      const fundamental = Math.max(950, rpm) / 60
      voices.forEach((voice, i) =>
        voice.frequency.setTargetAtTime(fundamental * [1, 2.02, 4][i], now, 0.03))
      gain.gain.setTargetAtTime(volume * (0.05 + Math.min(rpm/180000, 0.08)), now, 0.018)
    },
    dispose() { void context?.close().catch(() => {}) }
  }
}
