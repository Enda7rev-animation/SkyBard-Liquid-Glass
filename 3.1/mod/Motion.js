// Cloud Glass 2.1. Native pointer events, no timer loop when at rest.
const root=document.documentElement
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const enabled=()=>root.dataset.skyMotion==='spring' && !reduced.matches
const resetters=new Set()
const animations=new Map()
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
function animate(el,frames,ms,easing){
  animations.get(el)?.cancel()
  const animation=el.animate(frames,{duration:ms,easing,fill:'none'})
  animations.set(el,animation)
  animation.onfinish=animation.oncancel=()=>{if(animations.get(el)===animation)animations.delete(el)}
}
let held
function release(){
  if(!held)return
  const {el,ratio}=held
  held=null
  const scale=getComputedStyle(el).scale
  el.removeAttribute('data-down')
  if(!el.isConnected||!enabled())return
  const start=scale==='none'?ratio:Number.parseFloat(scale)
  animate(el,[{scale:String(Math.min(start,1-(1-ratio)*.42))},{scale:String(1+(1-ratio)*.19),offset:.49},{scale:'0.997',offset:.8},{scale:'1'}],265,'cubic-bezier(.19,.65,.33,1)')
}
function reset(){
  release()
  for(const a of animations.values())a.cancel()
  animations.clear()
  for(const fn of resetters)fn()
}
export function setMotion(on){
  const state=on?'spring':'still'
  if(root.dataset.skyMotion===state)return
  root.dataset.skyMotion=state
  if(!on)reset()
}
function press(el){
  if(!enabled() || held?.el===el)return
  release()
  if(!el||el.matches(':disabled,[inert],[aria-disabled=true]')||el.closest('[inert],.card-pop'))return
  const ratio=el.matches('.song-card,.user-profile,.cloud-tools,.nav-item,.explore-seg button')
    ? .978 : el.matches('#btnMainPlay,.btn-add,.btn-icon,.btn-control') ? .90 : .945
  const from=getComputedStyle(el).scale
  held={el,ratio}
  el.dataset.down=''
  el.style.setProperty('--press-scale',String(ratio))
  animate(el,[{scale:from==='none'?'1':from},{scale:String(ratio)}],74,'cubic-bezier(.13,.8,.3,1)')
}
const control='button:not(.lg-switch,.lg-track__item),.song-card,.user-profile,.player-left.clickable'
export function installMotion(){
  window.addEventListener('pointerdown',e=>{
    if(e.button===0&&e.isPrimary&&enabled())press(e.target.closest(control))
  },true)
  for(const name of ['pointerup','pointercancel'])window.addEventListener(name,e=>{if(e.isPrimary)release()},true)
  document.addEventListener('scroll',release,{passive:true,capture:true})
  window.addEventListener('keydown',e=>{
    if(!e.repeat&&(e.key==='Enter'||e.key===' ')&&e.target.matches?.(control))press(e.target)
  },true)
  window.addEventListener('keyup',e=>{if(e.key==='Enter'||e.key===' ')release()},true)
  window.addEventListener('blur',reset)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()})
  reduced.addEventListener('change',reset)
}

// Exact damped harmonic oscillator. Preserve velocity when a new destination
// replaces the previous one, including consecutive clicks during a transition.
export function advance(position,velocity,target,dt,omega=30,damping=.804){
  const decay=omega*damping,wd=omega*Math.sqrt(1-damping*damping)
  const e=Math.exp(-decay*dt), c=Math.cos(wd*dt), s=Math.sin(wd*dt)/wd
  const x=position-target
  return [target+e*(x*c+(velocity+decay*x)*s),e*(velocity*c-(decay*velocity+omega*omega*x)*s)]
}

export function mountIndicator(ind,selector){
  const box=ind.parentElement
  const library=box.matches('.library-header .explore-seg')
  const items=()=>Array.from(box.children).filter(el=>el!==ind)
  let current=null, goal=null, speed=[0,0,0,0], last=0, raf=0,drag=null,skip=-1,skipUntil=0
  let baseW=1,baseH=1,previous=null
  const active=()=>items().find(el=>el.matches(selector))
  const geometry=el=>[el.offsetLeft+el.offsetWidth/2,el.offsetTop+el.offsetHeight/2,el.offsetWidth,el.offsetHeight]
  function stop(){cancelAnimationFrame(raf);raf=0;speed.fill(0)}
  function paint(){
    const [x,y,w,h]=current
    // A tiny, velocity-dependent stretch, confined to the moving lens.
    const stretch=clamp(Math.abs(speed[0])*.000036,0,.075)
    const lift=clamp(Math.abs(speed[1])*.000036,0,.065)
    ind.style.transform='translate3d('+(x-baseW/2)+'px,'+(y-baseH/2)+'px,0) scale('+
      (w/baseW*(1+stretch-lift*.28))+','+(h/baseH*(1+lift-stretch*.28))+')'
  }
  function frame(t){
    raf=0
    const dt=clamp((t-last)/1000,0,.064)
    last=t
    let done=true
    for(let i=0;i<4;i++){
      const [p,v]=advance(current[i],speed[i],goal[i],dt)
      current[i]=p;speed[i]=v
      if(Math.abs(p-goal[i])>.08||Math.abs(v)>2)done=false
    }
    if(done||!enabled()){current=goal.slice();speed.fill(0);delete ind.dataset.moving}
    else raf=requestAnimationFrame(frame)
    paint()
  }
  function place(snap=false){
    if(drag?.moving)return
    const el=active()
    if(!el||!el.offsetWidth){stop();ind.style.opacity='0';current=null;goal=null;return}
    const different=previous!==el
    previous=el
    const next=geometry(el)
    if(!snap&&!different&&goal&&goal.every((n,i)=>n===next[i]))return
    goal=next
    baseW=goal[2];baseH=goal[3]
    ind.style.width=baseW+'px';ind.style.height=baseH+'px'
    ind.style.borderRadius=getComputedStyle(el).borderRadius
    ind.style.opacity='1'
    if(snap||!current||!enabled()){
      stop();current=goal.slice();delete ind.dataset.moving
    }else if(!raf){
      ind.dataset.moving=''
      last=performance.now()
      raf=requestAnimationFrame(frame)
    }
    paint()
  }
  // Dragging only changes the library tab. Other controls never commit
  // via a gesture, in particular keyboard output and game settings.
  function down(e){
    if(!e.isPrimary||e.button!==0||drag)return
    const el=e.target.closest('button')
    if(!el||el.parentElement!==box||!current)return
    skip=-1
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,el,moving:false}
  }
  function move(e){
    if(!drag||drag.id!==e.pointerId)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!drag.moving){
      if(Math.abs(dx)<5)return
      if(Math.abs(dy)>Math.abs(dx)){drag=null;return}
      const targets=items().filter(node=>node.matches('button:enabled'))
      const rects=targets.map(geometry)
      if(!targets.length||rects.some(r=>Math.abs(r[1]-rects[0][1])>2)){drag=null;return}
      drag.targets=targets;drag.rects=rects;drag.bounds=box.getBoundingClientRect()
      drag.origin=drag.bounds.left+box.clientLeft
      drag.moving=true
      box.setPointerCapture(e.pointerId)
      ind.dataset.dragging=''
      release();stop();delete ind.dataset.moving
    }
    const {rects,origin}=drag
    const x=clamp(e.clientX-origin,rects[0][0],rects.at(-1)[0])
    let i=0
    while(i<rects.length-1&&x>rects[i+1][0])i++
    const a=rects[i],b=rects[i+1]||a,k=(x-a[0])/(b[0]-a[0]||1)
    drag.index=i+(k>.5?1:0)
    const width=a[2]+(b[2]-a[2])*k
    current=[x,a[1],width*(enabled()?1.018:1),a[3]*(enabled()?1.06:1)]
    goal=null
    paint()
  }
  function finish(e,commit=false){
    if(!drag||(e&&drag.id!==e.pointerId))return
    const d=drag;drag=null
    if(!d.moving)return
    skip=d.id;skipUntil=performance.now()+450
    if(box.hasPointerCapture(d.id))box.releasePointerCapture(d.id)
    delete ind.dataset.dragging
    const target=d.targets[d.index],r=d.bounds
    if(commit&&e.clientY>=r.top-18&&e.clientY<=r.bottom+18&&e.clientX>=r.left-18&&e.clientX<=r.right+18&&target?.isConnected){
      target.focus({preventScroll:true})
      if(!target.matches(selector))target.click()
    }
    place()
  }
  function swallow(e){
    if(skip>=0&&e.detail>0&&performance.now()<skipUntil&&(e.pointerId==null||e.pointerId===skip)){
      skip=-1;e.preventDefault();e.stopImmediatePropagation()
    }
  }
  function cancel(){finish(null);place(true)}
  const abort=new AbortController()
  const on=(node,type,fn)=>node.addEventListener(type,fn,{capture:true,signal:abort.signal})
  if(library){
    on(box,'pointerdown',down);on(window,'pointermove',move)
    on(window,'pointerup',e=>finish(e,true));on(window,'pointercancel',e=>finish(e))
    on(box,'lostpointercapture',e=>{if(e.target===box)finish(e)});on(box,'click',swallow)
    on(window,'keydown',e=>{if(e.key==='Escape')finish(null)})
    on(window,'resize',cancel)
    on(box,'keydown',e=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)||e.altKey||e.ctrlKey||e.metaKey||!e.target.matches('button'))return
      const list=items().filter(n=>n.matches('button:enabled'))
      const i=list.indexOf(e.target)
      const idx=e.key==='Home'?0:e.key==='End'?list.length-1:(i+(e.key==='ArrowRight'?1:-1)+list.length)%list.length
      e.preventDefault();e.stopPropagation()
      list[idx].focus({preventScroll:true});list[idx].click()
    })
  }
  resetters.add(cancel)
  const watch=new MutationObserver(records=>{
    if(records.some(r=>r.target!==ind))place()
  })
  watch.observe(box,{subtree:true,childList:true,attributes:true,attributeFilter:['class']})
  const size=new ResizeObserver(()=>place())
  size.observe(box)
  for(const el of items())size.observe(el)
  place(true)
  return ()=>{abort.abort();resetters.delete(cancel);stop();watch.disconnect();size.disconnect()}
}

// Reveal new results immediately. The stock cascade hides rows before
// animating them, which flashes during rapid changes of tab or sort order.
export function reveal(view,dir=0,header='.explore-header'){
  if(!enabled()||!view)return
  const slide=(node,i=0)=>animate(node,[
    {opacity:.72,translate:dir?(dir*11)+'px 0':'0 5px'},
    {opacity:1,translate:'0 0'}
  ],162+Math.min(i,5)*8,'cubic-bezier(.18,.82,.26,1)')
  for(const el of view.children){
    if(el.matches(header))continue
    if(el.matches('.song-grid')){
      // Never promote the entire (potentially very tall) list to a layer.
      for(let i=0;i<Math.min(el.children.length,8);i++)slide(el.children[i],i)
    }else if(dir)slide(el)
  }
}
