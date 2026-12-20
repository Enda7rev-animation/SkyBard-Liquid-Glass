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
write('assets/cloud/glass.css',read(fonts+'index.css')+'\n'+read(lib+'index.css')+'\n'+read('mod/cloud.css')+'\n'+read('mod/motion.css')+'\n'+read('mod/crystal.css')+'\n'+read('mod/controls.css')+'\n'+read('mod/notes.css'))
write('assets/cloud/selector.css',read(fonts+'index.css').replaceAll('Inter Variable','Inter')+'\n'+read('mod/selector.css'))
write('index.html',read(loc+'index.html').replace('</head>','  <link rel="stylesheet" id="sky-glass-css" href="./assets/cloud/glass.css">\n  <link rel="stylesheet" href="./assets/cloud/selector.css">\n</head>').replace('<title>SkyBard</title>','<title>SkyBard · Liquid Glass</title>'))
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
 // Use the built-in renderer for Classic and anonymous dot layouts.
 sub('const keyEls = reactExports.useRef(/* @__PURE__ */ new Map());',
     'const keyEls = reactExports.useRef(new Map()); const customKeys=!SkyLens.useClassic()&&!hidden, quietKeys=SkyLens.useQuietKeys();')
 sub('const els = keyEls.current;', 'const els = keyEls.current; if(customKeys)return playing?SkyLens.followNotes(els,events,clockPosition,firstAtOrAfter,quietKeys):undefined;')
 sub('}, [events, playing]);\n  const bind = (id2)', '}, [events, playing, customKeys, quietKeys, layout, hidden]);\n  const bind = (id2)')
 // Keep the unmodified selector component and tab transitions in Classic.
 sub('function SegIndicator({ selector = ".active" }) {',
   'function SegIndicator(props){return jsxRuntimeExports.jsx(SkyLens.useClassic()?KchipIndicator:SkyLens.Segment,props)}\nfunction KchipIndicator({ selector = ".active" }) {')
 sub('  if (!root || reduced()) return;','  if(!SkyLens.classic())return SkyLens.reveal(root);\n  if (!root || reduced()) return;')
 sub('    if (!view) return;\n    if (!before) {',`    if (!view) return;
    if (!SkyLens.classic()) {
      if(before && before.key!==key)SkyLens.reveal(view,order>=before.order?1:-1,headerSelector)
      return
    }
    if (!before) {`)
 // Move the existing interface section to the top, above game/key settings.
 const section='    /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "ios-section", children: ['
 const group=name=>originalJS.lastIndexOf(section,originalJS.indexOf('children: t("settings.'+name+'")',originalJS.indexOf('function Settings() {')))
 const game=group('game'),ui=group('interface'),lang=group('language')
 if(game<0||ui<=game||lang<=ui)throw Error('Settings layout')
 const title='jsxRuntimeExports.jsx("div", { className: "ios-section-title", children: t("settings.interface") })'
 const picker=originalJS.slice(ui,lang).replace(title,'jsxRuntimeExports.jsx(SkyLens.Picker,{})')
 if(picker===originalJS.slice(ui,lang))throw Error('Interface heading')
 sub(originalJS.slice(game,lang),picker+originalJS.slice(game,ui))
 // A long library must never leave the appearance selector scrolled out of view.
 sub('  if (authLoading || appLoading) {',`  reactExports.useLayoutEffect(()=>{
    const panel=document.querySelector('main.main-content')
    if(panel)panel.scrollTo({top:0,left:0,behavior:'instant'})
  },[activeTab])
  if (authLoading || appLoading) {`)
 sub('root.classList.add(theme);','root.classList.add(theme); root.dataset.theme=theme;')
 const navBegin=originalJS.indexOf('jsxRuntimeExports.jsx("ul", { className: "nav-menu",')
 const navEnd=originalJS.indexOf('    /* @__PURE__ */ jsxRuntimeExports.jsxs(\n      "div",\n      {\n        className: "user-profile",',navBegin)
 if(navBegin<0||navEnd<=navBegin)throw Error('Expected original sidebar')
 const nav=originalJS.slice(navBegin,navEnd)
 sub('function Sidebar({ onLoginClick }) {','function Sidebar({ onLoginClick }) {\n  const classic=SkyLens.useClassic();')
 sub(nav,'classic?'+nav.trim().slice(0,-1)+':jsxRuntimeExports.jsx(SkyLens.SideNav,{items:navItems,active:activeTab,go:goTo}), classic?null:jsxRuntimeExports.jsx(SkyLens.Tools,{}), ')
 sub('className: "user-profile",','className: "user-profile", role:"button", tabIndex:0,onKeyDown:SkyLens.activate,')
 sub('className: "player-bar", children: [','className: "player-bar", children: [jsxRuntimeExports.jsx(SkyLens.Dock,{}),')
 sub('jsxRuntimeExports.jsxs("button", { id: "btnMainPlay",','jsxRuntimeExports.jsxs(SkyLens.Action, { id: "btnMainPlay",')
 const add='"button",\n        {\n          className: `btn-add ${addMode'
 sub(add,add.replace('"button"','SkyLens.Action'))
 sub('className: "progress-bar", style: { width: `${progressPercentage}%` }','className: "progress-bar", "data-when":drag?.which==="seek"?formatTime(shownPos):undefined, style: { width: `${progressPercentage}%` }')
 sub('className: "song-thumbnail",','className: "song-thumbnail","data-cover":SkyLens.cover(currentSong?.name),')
 sub('className: "np-art",','className: "np-art","data-cover":SkyLens.cover(currentSong?.name),')
 sub('className: `player-left ${currentSong ? "clickable" : ""}`,','className: `player-left ${currentSong ? "clickable" : ""}`,role:currentSong?"button":undefined,tabIndex:currentSong?0:undefined,onKeyDown:SkyLens.activate,')
 sub('const { songAccess, deleteSong, removeFromLibrary, addToLibrary, toggleFavorite } = useApp();','const { currentSong, isPlaying, songAccess, deleteSong, removeFromLibrary, addToLibrary, toggleFavorite } = useApp();')
 sub('className: `song-card ${locked ? "locked" : ""}`, onClick: onPlay,','className: `song-card ${locked ? "locked" : ""}`, "data-cover":SkyLens.cover(song.name), "data-current":currentSong?.key===songKey ? (isPlaying?"playing":"selected"):undefined, tabIndex:0,onKeyDown:SkyLens.activate,onClick: onPlay,')
 const empty='jsxRuntimeExports.jsxs("div", { style: { padding: "20px" }, children: [\n      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { style: { color: "var(--text-sub)", margin: 0 }, children: t("library.empty") })'
 sub(empty,empty.replace('"div", { style: { padding: "20px" },','SkyLens.Empty, { filtered:!!searchQuery.trim()||keyCounts.length>0, favorites:libTab==="favorites", reset:()=>{setSearchQuery("");setKeyCounts([])},'))
 sub('background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",','background: SkyLens.classic()?"linear-gradient(135deg, #667eea 0%, #764ba2 100%)":"transparent",')
 sub('children: "Đang tải SkyBard..."','children:t("common.loading")')
 sub('id: "libList", className: "song-grid",','id: "libList", className: displayKeys.length>40?"song-grid cloud-long-list":"song-grid",')
 // Throttle the progress indicator in lightweight mode. Always read the
 // original playback clock. Audio and game input stay on their native paths.
 sub('const tick = () => {\n      setLivePos(Math.min(clockPosition(), duration || Infinity));',
     'let lastPaint=-Infinity; const tick = (time=performance.now()) => {\n      if(!SkyLens.classic() && SkyLens.isLite() && time-lastPaint<32){ id2=requestAnimationFrame(tick);return; } lastPaint=time;\n      setLivePos(Math.min(clockPosition(), duration || Infinity));')
 write(js,originalJS)
}
build().catch(e=>{console.error(e);process.exitCode=1})
