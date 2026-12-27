import type { Frame, Settings } from '../contracts'

// Original effects. Persistent voices share a generated mono noise buffer.
function mixer(ctx:AudioContext) {
  const noise = ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
  const samples = noise.getChannelData(0)
  for (let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1
  // Shared compressor controls peaks when wheel slip, braking and impacts coincide.
  const bus = ctx.createDynamicsCompressor()
  bus.threshold.value = -12
  bus.knee.value = 9
  bus.ratio.value = 6
  bus.attack.value = 0.004
  bus.release.value = 0.12
  bus.connect(ctx.destination)
  const active = new Set<GainNode>()
  function output() {
    const node = ctx.createGain()
    node.gain.value = 0
    node.connect(bus)
    return node
  }
  function band(frequency:number,q:number) {
    const gain = output()
    const source = ctx.createBufferSource()
    source.buffer = noise
    source.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = frequency
    filter.Q.value = q
    source.connect(filter).connect(gain)
    source.start()
    return gain.gain
  }
  const motor = output()
  const voices = (['sawtooth','triangle','sine'] as const).map(type => {
    const voice=ctx.createOscillator()
    voice.type=type
    voice.connect(motor)
    voice.start()
    return voice.frequency
  })
  const wind = band(480,0.6)
  const brake = band(2900,1.3)
  const skid = band(1250,11)
  const impact = band(150,0.8)
  function pulse(frequency:number,level:number,length:number,end=frequency) {
    if (!level || active.size>=3) return
    const now=ctx.currentTime
    const voice=ctx.createOscillator()
    const gain=output()
    active.add(gain)
    gain.gain.setValueAtTime(0,now)
    voice.frequency.setValueAtTime(frequency,now)
    voice.frequency.exponentialRampToValueAtTime(end,now+length)
    gain.gain.linearRampToValueAtTime(level,now+0.008)
    gain.gain.exponentialRampToValueAtTime(0.00001,now+length)
    voice.connect(gain)
    voice.start()
    voice.stop(now+length)
    voice.onended=()=>{active.delete(gain); gain.disconnect()}
  }
  let count = 0
  let lastHit = -1
  let lastClick = -1
  let lastShift = -1
  let gear = 0
  let last = -1
  function mute() {
    gear = 0
    for (const node of active) {
      node.gain.cancelScheduledValues(ctx.currentTime)
      node.gain.setTargetAtTime(0,ctx.currentTime,0.005)
    }
    active.clear()
    for (const gain of [motor.gain,wind,brake,skid,impact]) {
      gain.cancelScheduledValues(ctx.currentTime)
      gain.setTargetAtTime(0,ctx.currentTime,0.01)
    }
  }
  return {
    mute,
    click(s:Settings){
      if(ctx.currentTime-lastClick<0.06) return
      lastClick=ctx.currentTime
      pulse(770,s.volume*s.effectsVolume*0.16,0.075,510)
    },
    update(frame: Frame) {
      const s=frame.settings
      const fx=s.volume*s.effectsVolume
      if (frame.phase!=='racing') {
        mute()
        if (frame.phase==='finished') pulse(400,fx*0.35,0.6,1850)
        if (frame.phase!=='paused') count=0
        last=-1
        return
      }
      const remaining=Math.ceil(frame.countdown)
      if (remaining!==count) {
        pulse(remaining ? 540 : 1050,fx*0.4,remaining?0.2:0.5)
        count=remaining
      }
      const car=frame.cars[0]
      const now=ctx.currentTime
      if (car.impact>0.08 && now-lastHit>0.22) {
        lastHit=now
        impact.setValueAtTime(fx*car.impact*1.2,now)
        impact.setTargetAtTime(0,now,0.06)
        pulse(105,fx*car.impact*0.5,0.18,32)
      }
      // Suppress drivetrain clicks during a collision or rapid gear hunting.
      if (gear>0 && car.gear>0 && car.gear!==gear && !remaining &&
          now-lastShift>0.13 && now-lastHit>0.15) {
        lastShift=now
        const up=car.gear>gear
        pulse(up?320:165,fx*0.33,0.09,up?68:270)
      }
      gear=car.gear
      if (now-last<0.028) return
      last=now
      const speed=Math.min(1,Math.abs(car.speed)/70)
      const fundamental=Math.max(950,car.rpm)/60
      voices[0].setTargetAtTime(fundamental,now,0.025)
      voices[1].setTargetAtTime(fundamental*2.02,now,0.025)
      voices[2].setTargetAtTime(fundamental*4,now,0.025)
      const duck=now-lastHit<0.15 || now-lastShift<0.08 ? 0.32 : 1
      motor.gain.setTargetAtTime(duck*s.volume*s.engineVolume*(0.035+speed*0.06+0.08*car.throttle),now,0.03)
      wind.setTargetAtTime(fx*(0.025+speed*speed*0.32),now,0.08)
      brake.setTargetAtTime(fx*car.brake*Math.min(speed*2,1)*0.22,now,0.025)
      skid.setTargetAtTime(duck*fx*Math.max(0,car.slip-0.3)*speed,now,0.025)
    }
  }
}

export function engine() {
  let context:AudioContext | undefined
  let effects:ReturnType<typeof mixer> | undefined
  return {
    interact(s:Settings) {
      try {
        context ??= new AudioContext()
        effects ??= mixer(context)
        if (context.state==='suspended') void context.resume().catch(()=>{})
        effects.click(s)
      } catch { /* Continue silently if Web Audio is unavailable. */ }
    },
    update(frame:Frame) { effects?.update(frame) },
    mute() { effects?.mute() },
    dispose() { void context?.close().catch(()=>{}) }
  }
}
