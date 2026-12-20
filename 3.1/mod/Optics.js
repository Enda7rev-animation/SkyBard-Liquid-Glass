// One time rasterization of a fixed wallpaper. Resizing and the refraction
// slider share a trailing debounce. A static CSS version is always available.
export function installOptics(){
  const root=document.documentElement, layer=document.createElement('canvas')
  layer.className='sky-prism'
  layer.setAttribute('aria-hidden','true')
  const ctx=layer.getContext('bitmaprenderer')
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  let clearGlass=false,depth=0,timer=0,id=0,worker=null,enabled=false,failed=!ctx,busy=false,pending=false,watch=null
  const elements=()=>['.sidebar','.main-area','.player-bar'].map(sel=>document.querySelector(sel))
  function clear(){
    clearTimeout(timer);id++
    worker?.terminate();worker=null;busy=pending=false
    watch?.disconnect();watch=null
    layer.remove();layer.width=1;layer.height=1
    delete root.dataset.skyLens
  }
  function fallback(){failed=true;clear()}
  async function render(){
    if(!enabled || failed || document.hidden)return
    if(busy){pending=true;return}
    const nodes=elements()
    if(!nodes.every(Boolean))return
    if(!watch){
      watch=new ResizeObserver(()=>schedule(130))
      nodes.forEach(node=>watch.observe(node))
    }
    const width=innerWidth,height=innerHeight
    if(width<2||height<2)return
    const ratio=Math.min(devicePixelRatio,1.7,Math.sqrt(1750000/(width*height)))
    const panes=nodes.map(el=>{
      const r=el.getBoundingClientRect()
      return [r.left,r.top,r.right,r.bottom,parseFloat(getComputedStyle(el).borderTopLeftRadius)||27]
    })
    const job={id:++id,width:Math.round(width*ratio),height:Math.round(height*ratio),depth,ratio,panes,clear:clearGlass}
    const signature=JSON.stringify([job.width,job.height,depth,panes,clearGlass])
    if(layer.isConnected && layer.dataset.layout===signature)return
    busy=true
    try {
      if(!worker){
        const w=new Worker('./assets/cloud/lens.js',{name:'SkyBard Glass'})
        worker=w
        w.onerror=event=>{event.preventDefault();if(worker===w)fallback()}
        w.onmessage=({data})=>{
          if(worker!==w){data.image?.close();return}
          if(data.failed){fallback();return}
          busy=false
          const current=enabled && data.id===id && w.depth===depth && w.clearGlass===clearGlass &&
            w.width===innerWidth && w.height===innerHeight
          if(current){
            if(!layer.isConnected)document.body.prepend(layer)
            if(layer.width!==data.image.width)layer.width=data.image.width
            if(layer.height!==data.image.height)layer.height=data.image.height
            ctx.transferFromImageBitmap(data.image)
            layer.dataset.layout=w.layout
            root.dataset.skyLens='ready'
          }else data.image?.close()
          if(pending){pending=false;schedule(16)}
        }
        const img=new Image()
        img.src='./assets/cloud/cloud.png'
        await img.decode()
        if(worker!==w)return
        job.bitmap=await createImageBitmap(img)
        if(worker!==w){job.bitmap.close();return}
      }
      Object.assign(worker,{layout:signature,depth:job.depth,clearGlass:job.clear,width,height})
      worker.postMessage(job,job.bitmap?[job.bitmap]:[])
    } catch { if(job.id===id)fallback() }
  }
  function schedule(delay){
    if(!enabled||failed)return
    clearTimeout(timer);timer=setTimeout(render,delay)
  }
  window.addEventListener('resize',()=>schedule(140),{passive:true})
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule(50)})
  // Only the hovered item receives a small specular spot. No idle RAF.
  let hit=null,frame=0,x=0,y=0,rim=null
  function resetRim(){
    if(!rim)return
    rim.removeAttribute('data-rim')
    rim.style.removeProperty('--rx')
    rim.style.removeProperty('--ry')
    rim=null
  }
  function vanish(){
    resetRim()
    cancelAnimationFrame(frame);frame=0
    if(hit){hit.removeAttribute('data-shine');hit.style.removeProperty('--sx');hit.style.removeProperty('--sy');hit=null}
  }
  function light(){
    frame=0
    // Read both bounds before any style changes to avoid a second layout.
    if(hit&&!hit.isConnected){vanish();return}
    const r=rim?.isConnected?rim.getBoundingClientRect():null
    const box=hit?.getBoundingClientRect()
    if(r){
      rim.style.setProperty('--rx',Math.round(x-r.left)+'px')
      rim.style.setProperty('--ry',Math.round(y-r.top)+'px')
      if(!rim.hasAttribute('data-rim'))rim.dataset.rim=''
    }
    if(!hit)return
    hit.style.setProperty('--sx',Math.round(x-box.left)+'px')
    hit.style.setProperty('--sy',Math.round(y-box.top)+'px')
    if(!hit.hasAttribute('data-shine'))hit.dataset.shine='on'
  }
  function move(e){
    if(e.pointerType==='touch'||motion.matches||root.dataset.skyMotion!=='spring')return
    const node=e.target.closest('.song-card,.nav-item,.cloud-tools,.sky-empty-body,.user-profile,.btn-add,#btnMainPlay,.explore-seg button')
    const nextRim=e.target.closest('.cloud-dialog')?null:e.target.closest('.player-bar,.sidebar')?.querySelector(':scope>.light-rim')||null
    if(node!==hit||nextRim!==rim){vanish();hit=node;rim=nextRim}
    if(!hit&&!rim)return
    x=e.clientX;y=e.clientY
    if(!frame)frame=requestAnimationFrame(light)
  }
  document.addEventListener('pointerleave',vanish)
  document.addEventListener('scroll',vanish,{passive:true,capture:true})
  window.addEventListener('blur',vanish)
  motion.addEventListener('change',vanish)
  let running=false
  return (full,cloud,amount,mount,transparent)=>{
    if(root.dataset.skyMotion!=='spring'&&(hit||rim))vanish()
    const shine=full&&amount>0
    if(shine!==running) {
      running=shine
      if(shine)document.addEventListener('pointermove',move,{passive:true})
      else {document.removeEventListener('pointermove',move);vanish()}
    }
    const next=shine&&cloud
    if(!next && enabled)clear()
    const delay=enabled?90:0
    enabled=next
    if(mount||depth!==amount||!delay||clearGlass!==transparent){clearGlass=transparent;depth=amount;schedule(delay)}
  }
}
