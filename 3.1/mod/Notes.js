// A read-only view of the host clock. One transient layer per sounding key,
// including repeated notes. Layout, audio scheduling and key output stay native.
export function followNotes(els,events,clock,lowerBound,quiet){
  if(!events.length||!els.size)return
  const active=new Map(), motion=matchMedia('(prefers-reduced-motion: reduce)')
  let raf=0,previous=-Infinity,index=0,visible=false
  function clear(){
    for(const fx of active.values())fx.remove()
    active.clear()
  }
  function strike(key,extras){
    if(!key)return
    const last=active.get(key)
    if(last){
      // Restart on repeated strikes without adding stacked rings or timers.
      for(const a of last.getAnimations({subtree:true}))a.currentTime=0
      return
    }
    const fx=document.createElement('span')
    fx.className='note-light'+(quiet||motion.matches?' steady':extras&&active.size<10?' bloom':'')
    fx.setAttribute('aria-hidden','true')
    fx.onanimationend=e=>{
      if(e.pseudoElement)return
      if(active.get(key)===fx)active.delete(key)
      fx.remove()
    }
    key.appendChild(fx)
    active.set(key,fx)
  }
  function tick(){
    const time=clock()
    if(time<previous || time-previous>260){
      clear()
      index=lowerBound(events,Math.max(0,time-65))
    }
    previous=time
    let accents=0
    while(index<events.length && events[index].t<=time){
      const id=events[index++].id
      strike(els.get(id),accents++<6)
      strike(els.get('s'+id),false)
    }
    raf=requestAnimationFrame(tick)
  }
  function sync(){
    cancelAnimationFrame(raf)
    clear();previous=-Infinity
    if(visible&&!document.hidden)raf=requestAnimationFrame(tick)
  }
  const observer=new IntersectionObserver(([entry])=>{
    if(visible!==entry.isIntersecting){visible=entry.isIntersecting;sync()}
  })
  observer.observe(els.values().next().value.closest('.kb-fit'))
  document.addEventListener('visibilitychange',sync)
  motion.addEventListener('change',sync)
  return ()=>{
    observer.disconnect()
    motion.removeEventListener('change',sync)
    document.removeEventListener('visibilitychange',sync)
    cancelAnimationFrame(raf)
    clear()
  }
}
