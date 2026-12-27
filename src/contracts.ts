// Metres, seconds, radians. Y up, yaw zero faces -Z, positive yaw turns left.
export const circuit = {
  width: 14, barrier: 11,
  // Closed polyline [x,z], start at first point toward second.
  points: [[0,0],[0,-195],[10,-220],[35,-235],[112,-235],[136,-224],
    [151,-200],[151,-166],[164,-143],[190,-136],[236,-148],[262,-144],
    [280,-123],[280,-93],[264,-72],[200,-43],[180,-20],[170,28],
    [145,56],[112,62],[65,48],[36,52],[12,44],[0,25]]
} as const

export const paints = ['#15171c','#f6f8ff','#db212c','#aabac6'] as const
export const accents = ['#e4b249','#105cff','#15151c','#00dcca'] as const
export const cameras = ['chase','cockpit','tcam','nose'] as const
export interface Car {
  readonly steer: number // radians, left positive
  readonly wheelSpin: number // around X, negative forward
  readonly wheelAngles: readonly number[] // front left, front right, rear left, rear right
  readonly angularSpeed: number
  readonly acceleration: number
  readonly throttle: number
  readonly brake: number
  readonly suspension: number // vertical offset in metres
  readonly roll: number // radians around Z
  readonly pitch: number // radians around X, positive nose up
  readonly slip: number // normalized 0..1
  readonly impact: number // normalized 0..1
  readonly offTrack: boolean
  readonly gap: number // seconds behind leader
  readonly rank: number // one-based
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
  readonly camera: typeof cameras[number]
  readonly mode: 'race' | 'timeTrial' | 'practice'
  readonly paint: string // CSS hex
  readonly language: 'fa' | 'en'
  readonly quality: 'auto' | 'low' | 'medium' | 'high'
  readonly fps: 30 | 60
  readonly shake: boolean
  readonly sensitivity: number // 0.5..1.5
  readonly engineVolume: number // 0..1
  readonly effectsVolume: number // 0..1
  readonly garageAngle: number // radians
  readonly volume: number // 0..1
}

export const defaults: Settings = {
  camera:'chase', mode:'race', paint:paints[0], volume:0.6, language:'fa',
  quality:'auto', fps:60, shake:true, sensitivity:1, engineVolume:0.7,
  effectsVolume:0.7, garageAngle:0
}

export interface Frame {
  readonly countdown: number // seconds remaining while racing, elapsed starts at green
  readonly wrongWay: boolean
  readonly valid: boolean // record eligibility, false after recovery
  readonly lapTime: number
  readonly bestLap: number // zero until a completed lap
  readonly totalLaps: number
  readonly phase: 'garage' | 'racing' | 'paused' | 'finished'
  readonly cars: readonly Car[] // player first, then AI
  readonly elapsed: number
  readonly settings: Settings
}

export interface Drive {
  type: 'drive'
  steer: number // -1..1, left positive
  throttle: number // 0..1
  brake: number // 0..1
}
export type Command = Drive | 'recover' | 'start' | 'pause' | 'resume' | 'reset' | Partial<Settings>
export interface Simulation {
  command(action: Command): void
  step(seconds: number): Frame
  dispose(): void
}
export interface View {
  render(frame: Frame): void
  dispose(): void
}

// Ackermann steering at the AP27 front hubs. Positive steer turns left.
export function frontSteering(steer: number): readonly [number, number] {
  if (!steer) return [0, 0]
  const tangent = Math.tan(steer)
  const offset = 0.83 * tangent / 2.955
  return [Math.atan(tangent / (1-offset)), Math.atan(tangent / (1+offset))]
}
