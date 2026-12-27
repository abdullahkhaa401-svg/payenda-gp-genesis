import type { Frame, Simulation } from '../contracts.ts'

export function createSimulation(): Simulation {
  let frame: Frame = {
    phase: 'garage', elapsed: 0,
    cars: [{id:'player', x:0, z:0, yaw:0, speed:0, rpm:0, gear:0, lap:0}],
    settings: {camera:'chase', paint:'#ff5324', volume:0.5}
  }
  return {
    command(action) {
      if (typeof action === 'object') {
        frame = {...frame, settings: {...frame.settings, ...action}}
      } else if (action === 'reset') {
        frame = {...frame, phase:'garage', elapsed:0}
      } else if (action === 'pause' && frame.phase === 'racing') {
        frame = {...frame, phase:'paused'}
      } else if ((action === 'start' && frame.phase === 'garage') ||
                 (action === 'resume' && frame.phase === 'paused')) {
        frame = {...frame, phase:'racing'}
      }
    },
    step(seconds) {
      if (frame.phase === 'racing') frame = {...frame, elapsed:frame.elapsed + seconds}
      return frame
    },
    dispose() {}
  }
}
