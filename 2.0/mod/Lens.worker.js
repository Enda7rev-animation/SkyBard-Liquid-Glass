// A single background pass for the three fixed panes. No capture of the desktop,
// window contents, songs or user data. Input is the bundled sky artwork only.
import {computeDisplacementMap,DEFAULT_OPTIONS} from 'liquid-glass-web-react'
let sky
const clamp=(a,l,h)=>Math.max(l,Math.min(h,a))
function paint({width:w,height:h,ratio:s,panes,depth,bitmap}) {
  if(bitmap) sky=bitmap
  const surface=new OffscreenCanvas(w,h)
  const ctx=surface.getContext('2d',{alpha:false,willReadFrequently:true})
  const fit=Math.max((w+16)/sky.width,(h+16)/sky.height)
  const iw=sky.width*fit, ih=sky.height*fit
  ctx.filter='blur('+ Math.max(1,2.25*s)+'px)'
  ctx.drawImage(sky,(w-iw)/2,(h-ih)/2,iw,ih)
  ctx.filter='none'
  const frame=ctx.getImageData(0,0,w,h), out=frame.data
  const raw=out.slice()
  const power=depth/100
  const maps=new Map()
  for(const [left,top,right,bottom,r] of panes) {
    const x0=Math.round(left*s),y0=Math.round(top*s),x1=Math.round(right*s),y1=Math.round(bottom*s)
    const width=x1-x0,height=y1-y0
    if(width<10||height<10)continue
    // Nine-slice the optical map at native edge resolution. Reuse the central
    // strip along a straight edge, skipping the flat middle of each panel.
    const span=Math.max(3,Math.min(52,Math.floor(Math.min(width,height)/(2*s))))
    const size=span*4
    const k=r+':'+span
    if(!maps.has(k))maps.set(k,computeDisplacementMap({...DEFAULT_OPTIONS,
      size,halfWidth:span,halfHeight:span,radius:r,depth:6.5+power*4.5,
      domeDepth:0,splay:0,glow:.09,glowSpread:.8,edgeWidth:2.4,edgeHighlight:.55}))
    const data=maps.get(k)
    const band=Math.ceil(span*s), bend=(12+power*36)*s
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
        const reflect=(data[m+2]-128)*.78+strength*14
        const mix=power*(.78+.22*strength)
        // Chromatic edge dispersion. Text, icons and hit targets never warp.
        for(let c=0;c<3;c++){
          const offset=(c-1)*3.8*s
          const cx=clamp(Math.round(px+dx*offset),0,w-1),cy=clamp(Math.round(py+dy*offset),0,h-1)
          out[i+c]+=mix*(raw[(cy*w+cx)*4+c]-raw[i+c]+reflect*(1+c*.12))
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
