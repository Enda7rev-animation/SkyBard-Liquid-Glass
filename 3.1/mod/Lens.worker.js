// A single background pass for the three fixed panes. No capture of the desktop,
// window contents, songs or user data. Input is the bundled sky artwork only.
import {computeDisplacementMap,DEFAULT_OPTIONS} from 'liquid-glass-web-react'
let sky
const clamp=(a,l,h)=>Math.max(l,Math.min(h,a))
function paint({width:w,height:h,ratio:s,panes,depth,clear,bitmap}) {
  if(bitmap) sky=bitmap
  const surface=new OffscreenCanvas(w,h)
  const ctx=surface.getContext('2d',{alpha:false,willReadFrequently:true})
  // Sample only the packaged artwork. Controls sit above a more diffuse
  // version of the same scene, while the content panel remains translucent.
  const fit=Math.max((w+4)/sky.width,(h+4)/sky.height)
  const iw=sky.width*fit,ih=sky.height*fit
  ctx.drawImage(sky,(w-iw)/2,(h-ih)/2,iw,ih)
  const raw=ctx.getImageData(0,0,w,h).data
  const diffuse=new OffscreenCanvas(w,h)
  const dc=diffuse.getContext('2d',{alpha:false})
  dc.drawImage(surface,0,0)
  function scatter(rects,strength){
    ctx.save()
    ctx.beginPath()
    for(const [l,t,r,b,radius] of rects)ctx.roundRect(l*s,t*s,(r-l)*s,(b-t)*s,radius*s)
    ctx.clip()
    ctx.filter='blur('+Math.max(.6,strength*s)+'px) saturate(118%)'
    ctx.drawImage(diffuse,0,0)
    ctx.restore()
  }
  scatter([panes[1]],clear?1.05:3.1)
  scatter([panes[0],panes[2]],clear?2.1:9.6)
  const frame=ctx.getImageData(0,0,w,h),out=frame.data
  const power=depth/100
  const maps=new Map()
  for(const [index,[left,top,right,bottom,r]] of panes.entries()) {
    const control=index!==1
    const thickness=(control?1:.52)*(clear?.84:1)
    const x0=Math.round(left*s),y0=Math.round(top*s),x1=Math.round(right*s),y1=Math.round(bottom*s)
    const width=x1-x0,height=y1-y0
    if(width<10||height<10)continue
    // Nine-slice the optical map at native edge resolution. Reuse the central
    // strip along a straight edge, skipping the flat middle of each panel.
    const span=Math.max(3,Math.min(52,Math.floor(Math.min(width,height)/(2*s))))
    const size=span*4
    const k=thickness+":"+r+':'+span
    if(!maps.has(k))maps.set(k,computeDisplacementMap({...DEFAULT_OPTIONS,
      size,halfWidth:span,halfHeight:span,radius:r,depth:(6+power*6)*thickness,
      domeDepth:0,splay:0,glow:.09,glowSpread:.8,edgeWidth:2.9,edgeHighlight:.68}))
    const data=maps.get(k)
    const band=Math.ceil(span*s), bend=(10+power*39)*s*thickness
    const coord=(n,len)=>n<band?Math.floor((n+.5)*2/s):n>=len-band?size-1-Math.floor((len-n-.5)*2/s):size>>1
    for(let y=Math.max(y0,0);y<Math.min(h,y1);y++){
      const base=coord(y-y0,height)*size
      for(let x=Math.max(x0,0);x<Math.min(w,x1);x++){
        if(y>=y0+band && y<y1-band && x===x0+band && width>2*band)x=x1-band
        const m=(base+coord(x-x0,width))*4
        if(!data[m+3])continue
        const dx=(data[m]-128)/127, dy=(data[m+1]-128)/127
        const strength=Math.min(1,Math.abs(dx)+Math.abs(dy))
        if(strength<.008)continue
        const px=x+bend*dx,py=y+bend*dy
        const i=(y*w+x)*4
        // The rim catches two opposing light sources. Weight the reflected
        // light by direction, distance from the curved surface and luminance.
        const edgeStrength=Math.min(1,Math.hypot(dx,dy)*1.28)
        const normal=(dx*.57+dy*.82)/Math.max(.01,Math.hypot(dx,dy))
        const spec=Math.pow(Math.abs(normal),5)*Math.pow(edgeStrength,4)
        const light=(out[i]*.213+out[i+1]*.715+out[i+2]*.072)/255
        const reflection=((data[m+2]-128)*.74+strength*10+spec*(normal>0?74:54))*(1-light*.65)
        const mix=power*thickness
        // Bilinear sampling and a narrow RGB separation at steep angles.
        for(let c=0;c<3;c++){
          const offset=(c-1)*3.5*s*edgeStrength
          const u=clamp(px+dx*offset,0,w-1.001),v=clamp(py+dy*offset,0,h-1.001)
          const ix=Math.floor(u),iy=Math.floor(v),fx=u-ix,fy=v-iy
          const j=(iy*w+ix)*4+c,b=j+w*4
          const sample=(raw[j]*(1-fx)+raw[j+4]*fx)*(1-fy)+(raw[b]*(1-fx)+raw[b+4]*fx)*fy
          out[i+c]+=mix*((sample-out[i+c])*edgeStrength+reflection*(.92+c*.09))
        }
      }
    }
  }
  ctx.putImageData(frame,0,0)
  return surface.transferToImageBitmap()
}
self.onmessage=({data})=>{
  try{
    const image=paint(data)
    self.postMessage({id:data.id,image},[image])
  }catch{self.postMessage({id:data.id,failed:true})}
}
