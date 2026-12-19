const fs=require('node:fs'), path=require('node:path'), esbuild=require('esbuild'),crypto=require('node:crypto')
const loc='src/out/renderer/', dest='ready/out/renderer/', js='assets/index-v1df1gji.js',css='assets/index-CbSNaPYf.css'
const read=f=>fs.readFileSync(f,'utf8')
const write=(f,t)=>fs.writeFileSync(dest+f,t)
const lib='node_modules/@zakisheriff/liquid-glass/dist/'
const fonts='node_modules/@fontsource-variable/inter/'
const original='orig/resources/app.asar'
if(crypto.createHash('sha256').update(fs.readFileSync(original)).digest('hex')!=='78d3b4b8b6ccdd2e8630531f287f08f50013f5dd10f35b42bb0b3fd3ad24a139') throw Error('Expected SkyBard Desktop v1.6.0')
if(!fs.existsSync('ready')) fs.cpSync('src','ready',{recursive:true})
const out=dest+'assets/cloud/'
fs.mkdirSync(out+'files',{recursive:true})
fs.copyFileSync('mod/cloud.png',out+'cloud.png')
for(const f of fs.readdirSync(fonts+'files'))if(f.endsWith('-wght-normal.woff2'))fs.copyFileSync(fonts+'files/'+f,out+'files/'+f)
write('assets/cloud/glass.css',read(fonts+'index.css')+'\n'+read(lib+'index.css')+'\n'+read('mod/cloud.css'))
write('index.html',read(loc+'index.html').replace('</head>','  <link rel="stylesheet" href="./assets/cloud/glass.css">\n</head>').replace('<title>SkyBard</title>','<title>SkyBard · Liquid Glass</title>'))
write(css,read(loc+css).replace(/^@import url\([^;]+;?[^)]*\);/,''))
// Inject appearance-only hooks at two unique entry points. Keep the original
// trust check, CSP, sandbox, playback and network handlers intact.
function insert(file, marker, snippet, after=false){
 const code=read('src/out/'+file)
 if(code.split(marker).length!==2)throw new Error('Wrong host file '+file)
 fs.writeFileSync('ready/out/'+file,code.replace(marker,()=>after?marker+'\n'+snippet:snippet+'\n'+marker))
}
insert('main/index.js','  registerPlayerHandlers();','  ('+require('./platform.cjs').toString()+')(electron,handleTrusted);')
insert('preload/index.js','const api = {','  appearance: ('+require('./preload.cjs').toString()+')(electron.ipcRenderer),',true)
async function build(){
 // The pinned ESM entry also initializes React and an SVG engine. The worker
 // only needs the upstream pure math and constants, without a second React.
 const upstream=read('node_modules/liquid-glass-web-react/dist/index.js')
 const a=upstream.indexOf('// src/core/math.ts'), b=upstream.indexOf('// src/core/engine.ts')
 if(a<0||b<a)throw Error('Expected liquid-glass-web-react 0.1.1')
 await esbuild.build({entryPoints:['mod/Lens.worker.js'],outfile:out+'lens.js',bundle:true,minify:true,format:'iife',target:'chrome130',
  banner:{js:'/*! Adapted from liquid-glass-web-react 0.1.1 (c) 2026 Pallav Agarwal, MIT. See Cloud Glass/LICENSE-Liquid-Glass-Web-React.txt */'},
  plugins:[{name:'glass-math',setup(bld){
   bld.onResolve({filter:/^liquid-glass-web-react$/},()=>({path:'math',namespace:'glass-math'}))
   bld.onLoad({filter:/.*/,namespace:'glass-math'},()=>({contents:upstream.slice(a,b)+'\nexport {computeDisplacementMap,DEFAULT_OPTIONS}'}))
  }}]})
 const result=await esbuild.build({entryPoints:['mod/Cloud.jsx'],bundle:true,format:'iife',globalName:'SkyLens',write:false,minify:true,target:'chrome130',plugins:[{name:'host-react',setup(b){
  b.onResolve({filter:/^react(?:-dom|\/jsx-runtime)?$/},args=>({path:args.path,namespace:'host'}))
  b.onLoad({filter:/.*/,namespace:'host'},args=>({contents:'module.exports='+({'react':'reactExports','react/jsx-runtime':'jsxRuntimeExports','react-dom':'requireReactDom()'})[args.path]}))
 }}]})
 let originalJS=read(loc+js)
 function sub(a,b){
   if(originalJS.split(a).length!==2)throw Error('Missing or ambiguous: '+a.slice(0,75))
   originalJS=originalJS.replace(a,()=>b)
 }
 function replaceFromTo(start,end,repl){
   const a=originalJS.indexOf(start),b=originalJS.indexOf(end,a)
   if(a<0||b<=a)throw Error(start)
   sub(originalJS.slice(a,b),repl)
 }
 sub('ReactDOM.createRoot(document.getElementById("root")).render(',result.outputFiles[0].text+'\nReactDOM.createRoot(document.getElementById("root")).render(')
 sub('root.classList.add(theme);','root.classList.add(theme); root.dataset.theme=theme;')
 replaceFromTo('jsxRuntimeExports.jsx("ul", { className: "nav-menu",','jsxRuntimeExports.jsxs(\n      "div",\n      {\n        className: "user-profile",','jsxRuntimeExports.jsx(SkyLens.SideNav,{items:navItems, active:activeTab,go:goTo}), jsxRuntimeExports.jsx(SkyLens.Tools,{}), ')
 sub('className: "user-profile",','className: "user-profile", role:"button", tabIndex:0,onKeyDown:SkyLens.activate,')
 sub('className: "player-bar", children: [','className: "player-bar", children: [jsxRuntimeExports.jsx(SkyLens.Dock,{}),')
 sub('jsxRuntimeExports.jsxs("button", { id: "btnMainPlay",','jsxRuntimeExports.jsxs(SkyLens.Action, { id: "btnMainPlay",')
 const add='"button",\n        {\n          className: `btn-add ${addMode'
 sub(add,add.replace('"button"','SkyLens.Action'))
 sub('className: "song-thumbnail",','className: "song-thumbnail","data-cover":SkyLens.cover(currentSong?.name),')
 sub('className: "np-art",','className: "np-art","data-cover":SkyLens.cover(currentSong?.name),')
 sub('className: `player-left ${currentSong ? "clickable" : ""}`,','className: `player-left ${currentSong ? "clickable" : ""}`,role:currentSong?"button":undefined,tabIndex:currentSong?0:undefined,onKeyDown:SkyLens.activate,')
 sub('const { songAccess, deleteSong, removeFromLibrary, addToLibrary, toggleFavorite } = useApp();','const { currentSong, isPlaying, songAccess, deleteSong, removeFromLibrary, addToLibrary, toggleFavorite } = useApp();')
 sub('className: `song-card ${locked ? "locked" : ""}`, onClick: onPlay,','className: `song-card ${locked ? "locked" : ""}`, "data-cover":SkyLens.cover(song.name), "data-current":currentSong?.key===songKey ? (isPlaying?"playing":"selected"):undefined, tabIndex:0,onKeyDown:SkyLens.activate,onClick: onPlay,')
 const empty='jsxRuntimeExports.jsxs("div", { style: { padding: "20px" }, children: [\n      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { style: { color: "var(--text-sub)", margin: 0 }, children: t("library.empty") })'
 sub(empty,empty.replace('"div", { style: { padding: "20px" },','SkyLens.Empty, { filtered:!!searchQuery.trim()||keyCounts.length>0, favorites:libTab==="favorites", reset:()=>{setSearchQuery("");setKeyCounts([])},'))
 sub('background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",','background: "transparent",')
 sub('children: "Đang tải SkyBard..."','children:t("common.loading")')
 sub('id: "libList", className: "song-grid",','id: "libList", className: displayKeys.length>40?"song-grid cloud-long-list":"song-grid",')
 // Throttle the progress indicator in lightweight mode. Always read the
 // original playback clock. Audio and game input stay on their native paths.
 sub('const tick = () => {\n      setLivePos(Math.min(clockPosition(), duration || Infinity));',
     'let lastPaint=-Infinity; const tick = (time=performance.now()) => {\n      if(SkyLens.isLite() && time-lastPaint<32){ id2=requestAnimationFrame(tick);return; } lastPaint=time;\n      setLivePos(Math.min(clockPosition(), duration || Infinity));')
 write(js,originalJS)
}
build().catch(e=>{console.error(e);process.exitCode=1})
