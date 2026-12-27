import type { Driver } from './driving.ts'
import { length } from './track.ts'

// Compare passage times at the latest common timing line, spaced five metres apart.
export function standings(field:Driver[]) {
  const order = [...field]
  const splits = new Map(field.map(car=>[car,[0]]))
  const finish = 3*length
  return (time:number) => {
    if (field.length===1) return
    for (const car of field) {
      const marks = splits.get(car)!
      if (!car.finish && car.distance>=marks.length*5) marks.push(time)
    }
    order.sort((a,b) => {
      if (a.finish && b.finish) return a.finish-b.finish
      if (a.finish || b.finish) return a.finish ? -1 : 1
      return b.distance-a.distance
    })
    const leader=order[0]
    const leading = splits.get(leader)!
    order.forEach((car,i)=>{
      car.rank=i+1
      if (!i) car.gap=0
      else if (car.finish) car.gap=car.finish-leader.finish
      else {
        const marks = splits.get(car)!
        const index = Math.max(0,Math.min(Math.floor(car.distance/5),leading.length-1,marks.length-1))
        const gap = marks[index]-leading[index]
        const next = leading[index+1] ?? (leader.finish && car.distance<finish ? leader.finish : time)
        car.gap=Math.max(0,gap,time-next)
      }
    })
  }
}
