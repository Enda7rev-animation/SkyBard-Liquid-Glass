const assert=require('node:assert/strict'),{EventEmitter}=require('events')
const platform=require('./platform.cjs')
function check(ver,can,highContrast=false,forceError=false){
 let material,opacity,handler
 const powerMonitor=new EventEmitter(), wc=new EventEmitter(),signals=[]
 powerMonitor.isOnBatteryPower=()=>false
 wc.isDestroyed=()=>false;wc.send=(k,p)=>signals.push([k,p])
 let browser={isDestroyed:()=>false,setBackgroundColor:c=>opacity=c,
  setBackgroundMaterial:m=>{if(forceError&&m!=='none')throw Error('fail');material=m}}
 platform({powerMonitor,BrowserWindow:{fromWebContents:()=>browser},nativeTheme:{shouldUseHighContrastColors:highContrast}},
  (k,h)=>{assert.equal(k,'cloud:appearance');handler=kind=>h({sender:wc},kind)},'win32','10.0.'+ver)
 assert.throws(()=>handler('unknown'))
 for(const kind of ['acrylic','mica']){
  assert.deepEqual(handler(kind),{native:can,battery:false,applied:can?kind:'cloud'})
  if(can){assert.equal(material,kind);assert.equal(opacity,'#00000000')}
 }
 assert.equal(handler('cloud').applied,'cloud')
 if(can){assert.equal(material,'none');assert.notEqual(opacity,'#00000000')}
 powerMonitor.emit('on-battery');powerMonitor.emit('on-ac');wc.emit('destroyed');powerMonitor.emit('on-ac')
 assert.deepEqual(signals,[['cloud:power',true],['cloud:power',false]])
}
check(19045,false);check(22000,false);check(22621,true);check(26100,true)
check(26100,false,true);check(26100,false,false,true)
console.log('PASS simulated OS builds, high contrast, error fallback, power, cleanup')
const bridge=require('./preload.cjs')
const ipc=new EventEmitter()
ipc.invoke=(channel,kind)=>[channel,kind]
const api=bridge(ipc),log=[]
assert.deepEqual(api.setMaterial('cloud'),['cloud:appearance','cloud'])
const unsub=api.onPower((...args)=>log.push(args))
ipc.emit('cloud:power',{},true)
unsub()
ipc.emit('cloud:power',{},false)
assert.deepEqual(log,[[true]])
console.log('PASS typed power events, listener disposal')
// Test the actual shipped motion function across display rates. No DOM needed.
const esbuild=require('esbuild'),path=require('node:path')
const entry=path.join(__dirname,'Motion.js')
const code=esbuild.buildSync({entryPoints:[entry],bundle:true,platform:'node',write:false,format:'cjs'}).outputFiles[0].text
const bundle={exports:{}}
new Function('module','document','matchMedia',code)(bundle,{},()=>({matches:false}))
const {advance}=bundle.exports
for(const hz of [60,90,120,144,165,240]){
  let x=0,v=0,peak=0
  for(let frame=0;frame<hz;frame++){
    ;[x,v]=advance(x,v,100,1/hz)
    peak=Math.max(peak,x)
  }
  assert(Math.abs(x-100)<.001 && peak<102 && peak>100)
  ;[x,v]=advance(0,0,90,.05)
  const before=x
  ;[x,v]=advance(x,v,0,.00001)
  assert(x>before && v>0)
  for(let frame=0;frame<hz;frame++){
    ;[x,v]=advance(x,v,0,1/hz)
  }
  assert(Math.abs(x)<.001)
}
console.log('PASS spring simulation at 60, 90, 120, 144, 165 and 240 Hz')
