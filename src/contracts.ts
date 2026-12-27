// Metres, seconds, radians. Y up, yaw zero faces -Z, positive yaw turns left.
export const circuit = {
  width: 12,
  // Closed polyline [x,z], start at first point toward second.
  points: [[0,0],[0,-180],[40,-220],[120,-220],[160,-180],
           [160,20],[120,60],[40,60],[0,20]]
} as const

export interface Car {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly yaw: number
  readonly speed: number // m/s
  readonly rpm: number
  readonly gear: number
  readonly lap: number
}

export interface Settings {
  readonly camera: 'chase' | 'cockpit'
  readonly paint: string // CSS hex
  readonly volume: number // 0..1
}

export interface Frame {
  readonly phase: 'garage' | 'racing' | 'paused' | 'finished'
  readonly cars: readonly Car[] // player first, then AI
  readonly elapsed: number
  readonly settings: Settings
}

export type Command = 'start' | 'pause' | 'resume' | 'reset' | Partial<Settings>
export interface Simulation {
  command(action: Command): void
  step(seconds: number): Frame
  dispose(): void
}
export interface View {
  render(frame: Frame): void
  dispose(): void
}
