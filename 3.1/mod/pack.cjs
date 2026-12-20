const fs=require('node:fs'),asar=require('@electron/asar'),crypto=require('node:crypto'),assert=require('node:assert/strict')
const target='SkyBard-Liquid-Glass-3.1', src='orig/resources/app.asar', dst=target+'/resources/app.asar'
const hash=b=>crypto.createHash('sha256').update(b).digest("hex")
async function main(){
if(!fs.existsSync(target))fs.cpSync('orig',target,{recursive:true})
const change=['out/main/index.js','out/preload/index.js','out/renderer/index.html','out/renderer/assets/index-CbSNaPYf.css','out/renderer/assets/index-v1df1gji.js']
await asar.createPackageWithOptions('ready',dst,{dot:true,unpackDir:'node_modules/{@nut-tree-fork/libnut-*,clipboardy}'})
const base=asar.listPackage(src).map(x=>x.slice(1))
const all=asar.listPackage(dst).map(x=>x.slice(1))
let changed=[],files=0,unpacked=0
for(const name of base){
 const orig=asar.statFile(src,name),next=asar.statFile(dst,name)
 if(orig.files)continue
 assert.equal(!!orig.unpacked,!!next.unpacked,name)
 if(orig.unpacked)unpacked++
 files++
 if(hash(asar.extractFile(src,name))!==hash(asar.extractFile(dst,name))) changed.push(name)
}
assert.deepEqual(changed.sort(),change.sort())
const additions=all.filter(x=>!base.includes(x))
assert(additions.every(x=>x.startsWith('out/renderer/assets/cloud')))
for(const name of all){
 const file=asar.statFile(dst,name)
 if(file.files)continue
 const bytes=asar.extractFile(dst,name)
 assert.equal(hash(bytes),hash(fs.readFileSync('ready/'+name)),name)
 if(file.integrity)assert.equal(hash(bytes),file.integrity.hash,name)
}
console.log({files,unpacked,changed,additions})
for(const filename of fs.readdirSync('orig',{recursive:true})){
 if(fs.statSync('orig/'+filename).isDirectory()||filename==='resources/app.asar')continue
 assert.equal(hash(fs.readFileSync('orig/'+filename)),hash(fs.readFileSync(target+'/'+filename)),filename)
}
console.log('SkyBard.exe',hash(fs.readFileSync(target+'/SkyBard.exe')))
console.log('resources/app.asar',hash(fs.readFileSync(dst)))
const licenses=target+'/Cloud Glass/'
fs.mkdirSync(licenses,{recursive:true})
fs.copyFileSync('node_modules/@zakisheriff/liquid-glass/LICENSE',licenses+'LICENSE-Liquid-Glass.txt')
fs.copyFileSync('node_modules/@zakisheriff/liquid-glass/THIRD_PARTY_NOTICES.md',licenses+'THIRD_PARTY_NOTICES.md')
fs.copyFileSync('node_modules/@fontsource-variable/inter/LICENSE',licenses+'LICENSE-Inter.txt')
fs.copyFileSync('node_modules/liquid-glass-web-react/LICENSE',licenses+'LICENSE-Liquid-Glass-Web-React.txt')
for (const f of ['Notes.js','notes.css','Controls.jsx','controls.css','selector.css','crystal.css','Motion.js','motion.css','README.txt','Thu-May.mid','package-lock.json','verify.cjs','BUILD.txt','Optics.js','Lens.worker.js','platform.cjs','preload.cjs','Cloud.jsx','cloud.css','build.cjs','pack.cjs']) fs.copyFileSync('mod/'+f,licenses+f)
fs.copyFileSync('mod/cloud.png',licenses+'cloud.png')
fs.copyFileSync('mod/Thu-May.mid',target+'/Thu-May.mid')
const notes=fs.readFileSync('mod/README.txt','utf8')+'\nSHA-256 của resources/app.asar sau khi thay giao diện\n'+hash(fs.readFileSync(dst))+'\n'
fs.writeFileSync(target+'/DOC-TRUOC.txt','\uFEFF'+notes.replace(/\r?\n/g,'\r\n'))
if(fs.existsSync('mod/package.json'))fs.copyFileSync('mod/package.json',licenses+'package.json')
}
main().catch(err=>{console.error(err);process.exitCode=1})
