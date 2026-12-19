// SkyBard 1.6.0 — Cloud Glass. The host supplies its React instance, icons & handlers.
import {GlassButton,GlassSlider,GlassSwitch,GlassSegmented} from '@zakisheriff/liquid-glass'
import {installOptics} from './Optics.js'
const root = document.documentElement
const prefsKey = 'skybard.cloud-glass.v2'
const defaults = {tone:0,contrast:34,lite:false,auto:true,material:'cloud',depth:78}
const materials=['cloud','mica','acrylic']
function initial(){
  try{
    const p=JSON.parse(localStorage.getItem(prefsKey)||localStorage.getItem('skybard.cloud-glass.v1'))
    if(p && [0,1,2].includes(p.tone) && Number.isFinite(p.contrast))
      return {tone:p.tone,contrast:Math.min(85,Math.max(0,p.contrast)),lite:p.lite===true,
        auto:p.auto!==false,material:materials.includes(p.material)?p.material:'cloud',
        depth:Number.isFinite(p.depth)?Math.min(100,Math.max(0,p.depth)):defaults.depth}
  } catch{}
  return defaults
}
let prefs=initial()
const listeners = new Set()
const systemLite=matchMedia('(prefers-reduced-transparency: reduce), (forced-colors: active)')
const nativeAPI=window.api?.appearance
const optics=installOptics()
let battery=false,native=false,applied='cloud',last='',request=0
export function isLite(){return prefs.lite||systemLite.matches||(prefs.auto&&battery)}
function draw(mount=false) {
  const lite=isLite(), kind=lite?'cloud':prefs.material
  if(nativeAPI && last!==kind){
    last=kind
    const current=++request
    nativeAPI.setMaterial(kind).then(state=>{
      if(current!==request)return
      battery=!!state.battery
      native=!!state.native
      applied=state.applied
      refresh()
    }).catch(()=>{if(current===request){native=false;applied='cloud';refresh()}})
  }
  root.dataset.skyTone=String(prefs.tone)
  root.dataset.skyFx=lite?'lite':'full'
  root.dataset.skyMaterial=lite?'cloud':applied
  root.style.setProperty('--sky-strength',String(prefs.contrast/100))
  root.style.setProperty('--depth',String(lite?0:prefs.depth/100))
  optics(!lite,applied==='cloud',prefs.depth,mount)
}
function refresh(){
  prefs={...prefs}
  draw()
  listeners.forEach(fn=>fn())
}
function update(value){
  prefs={...prefs,...value}
  refresh()
  try {localStorage.setItem(prefsKey,JSON.stringify(prefs))}catch{}
}
function subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn)}
const usePrefs=()=>React.useSyncExternalStore(subscribe,()=>prefs)
const useLite=()=>React.useSyncExternalStore(subscribe,isLite)
nativeAPI?.onPower(flag=>{battery=flag;refresh()})
systemLite.addEventListener('change',()=>{last='';refresh()})
draw()

// Stationary panels share a cached lens. The two small transport controls
// use live displacement. No library row allocates a filter.
export function Dock(){
  return <div aria-hidden="true" className="cloud-dock"/>
}
export function Action({children,...p}){
  const primary = p.id==='btnMainPlay'
  const lite=useLite(),amount=React.useSyncExternalStore(subscribe,()=>prefs.depth)
  if(lite || !amount) return <button {...p} aria-label={p.title}>{children}</button>
  return <GlassButton {...p} aria-label={p.title} icon={children} size={primary?'lg':'md'} intensity={Math.round((primary?10:8)*amount/100)} thickness={0.93} />
}
function keyboard(event){
  if (event.target === event.currentTarget && (event.key==='Enter'||event.key===' ')){event.preventDefault();event.currentTarget.click()}
}
export const activate=keyboard
export function SideNav({items,active,go}){
  return <ul className="nav-menu">
    <SegIndicator selector="li:has(.nav-item.active)"/>
    {items.map(({id,label,icon:Icon})=><li key={id}>
      <button type="button" id={'nav-'+id} onClick={()=>go(id)} className={'nav-item'+(active===id?' active':'')} aria-current={active===id?'page':undefined} aria-label={label} title={label}>
        <Icon size={21} stroke={1.8} className="nav-icon"/><span>{label}</span>
      </button></li>)}
  </ul>
}
const langs={
 es:['Tono del cielo','Crepúsculo','Aurora','Atardecer','Contraste','Modo ligero','Reduce efectos de cristal y animaciones','Restablecer','Importar','Biblioteca vacía','Abre una partitura o un archivo MIDI.','Sin resultados','Quitar filtros','Sin favoritos','Pulsa el corazón junto a una canción para guardarla.'],
 id:['Warna langit','Senja biru','Aurora','Senja ungu','Kontras','Mode ringan','Kurangi efek kaca dan gerakan','Atur ulang','Impor musik','Koleksi masih kosong','Buka berkas partitur atau MIDI lokal.','Lagu tidak ditemukan','Hapus filter','Belum ada favorit','Tekan ikon hati pada lagu untuk menyimpannya di sini.'],
 ja:['空の色','夕暮れ','オーロラ','夕焼け','コントラスト','軽量モード','ガラス効果と動きを抑えます','リセット','読み込む','ライブラリは空です','楽譜または MIDI ファイルを開いてください。','該当する曲がありません','絞り込みを解除','お気に入りはありません','曲の横のハートを押すと、ここに保存されます。'],
 pt:['Cor do céu','Anoitecer','Aurora','Pôr do sol','Contraste','Modo leve','Reduz os efeitos de vidro e movimento','Redefinir','Importar','Biblioteca vazia','Abra uma partitura ou um arquivo MIDI.','Nenhuma música encontrada','Limpar filtros','Sem favoritos','Clique no coração ao lado da música para salvá-la aqui.'],
 ru:['Цвет неба','Сумерки','Сияние','Закат','Контрастность','Лёгкий режим','Меньше эффектов стекла и анимации','Сбросить','Импорт','Библиотека пуста','Откройте файл нот или MIDI.','Ничего не найдено','Сбросить фильтры','В избранном пока пусто','Нажмите на сердце рядом с песней, чтобы сохранить её здесь.'],
 th:['สีท้องฟ้า','ยามค่ำ','แสงเหนือ','ยามเย็น','ความเปรียบต่าง','โหมดเบา','ลดเอฟเฟกต์กระจกและการเคลื่อนไหว','รีเซ็ต','นำเข้าเพลง','คลังเพลงว่างเปล่า','เปิดไฟล์โน้ตเพลงหรือ MIDI จากเครื่อง','ไม่พบเพลง','ล้างตัวกรอง','ยังไม่มีเพลงโปรด','กดรูปหัวใจข้างเพลงเพื่อบันทึกที่นี่'],

 vi:['Màu trời','Đêm xanh','Cực quang','Hoàng hôn','Độ tương phản','Chế độ nhẹ','Giảm hiệu ứng kính và chuyển động','Đặt lại','Nhập nhạc','Chưa có bản nhạc nào','Mở tệp sheet hoặc MIDI từ máy tính.','Không tìm thấy bài hát','Xóa bộ lọc','Chưa có bài hát yêu thích','Nhấn vào hình trái tim cạnh bài hát để lưu vào đây.'],
 en:['Sky color','Twilight','Aurora','Sunset','Contrast','Lightweight mode','Reduce glass effects and motion','Reset','Import music','Your library is empty','Open a local sheet or MIDI file.','No matching songs','Clear filters','No favorites yet','Select the heart next to a song to save it here.']
}
const finishes={
  vi:['Nền','Mây','Độ khúc xạ','Tự giảm khi dùng pin','Đang tiết kiệm pin','Windows đang giảm độ trong suốt','Cường độ kính'],
  en:['Backdrop','Clouds','Refraction','Reduce effects on battery','Saving battery','Reduced transparency is on','Glass strength'],
  es:['Fondo','Nubes','Refracción','Ahorrar batería','Ahorro de batería','Transparencia reducida','Intensidad'],
  pt:['Fundo','Nuvens','Refração','Poupar bateria','Economia de bateria','Transparência reduzida','Intensidade'],
  id:['Latar','Awan','Refraksi','Hemat daya saat memakai baterai','Hemat baterai','Transparansi dikurangi','Intensitas'],
  ja:['背景','雲','屈折','バッテリー時は効果を抑える','省電力中','透明度が下がっています','ガラスの強さ'],
  ru:['Фон','Облака','Преломление','Экономить заряд','Экономия заряда','Прозрачность снижена','Интенсивность'],
  th:['พื้นหลัง','เมฆ','การหักเห','ลดเอฟเฟกต์เมื่อใช้แบตเตอรี่','ประหยัดแบตเตอรี่','ลดความโปร่งใส','ความเข้ม']
}
function Appearance({onClose}){
  const p=usePrefs()
  const {theme,toggleTheme}=useTheme()
  const {t,language}=useLanguage()
  const l=langs[language]||langs.en
  const f=finishes[language]||finishes.en
  const lite=isLite()
  const sky=lite||!native||p.material==='cloud'
  return <div className="cloud-panel">
    <header><strong>Liquid Glass</strong><button type="button" className="sky-close" onClick={onClose} aria-label={t('common.close')}><IconX size={18}/></button></header>
    <div className="cloud-row"><span>{t('settings.mode')}</span>
    <GlassSegmented size="sm" aria-label={t('settings.mode')} options={[t('settings.dark'),t('settings.light')]} value={theme==='light'?1:0} onChange={v=>{if((v===1)!==(theme==='light'))toggleTheme()}}/></div>
    {native && !lite && <div className="cloud-row"><span>{f[0]}</span><GlassSegmented size="sm" aria-label={f[0]} options={[f[1],'Mica','Acrylic']} value={materials.indexOf(p.material)} onChange={v=>update({material:materials[v]})}/></div>}
    {sky && <><div className="cloud-row"><span>{l[0]}</span></div>
    <div className="cloud-colors">{[0,1,2].map(i=><button key={i} type="button" aria-pressed={p.tone===i} onClick={()=>update({tone:i})}>
      <span className={'sky-swatch swatch-'+i}>{p.tone===i?<IconCheck size={22} stroke={2.5}/>:null}</span>
      {l[1+i]}</button>)}</div></>}
    <div className="cloud-row"><span>{l[4]}</span><output>{Math.round(p.contrast)}%</output></div>
    <GlassSlider min={0} max={85} step={1} aria-label={l[4]} value={p.contrast} onChange={value=>update({contrast:Math.round(value)})}/>
    {!lite && <><div className="cloud-row"><span>{sky?f[2]:f[6]}</span><output>{p.depth}%</output></div>
    <GlassSlider min={0} max={100} step={1} aria-label={sky?f[2]:f[6]} value={p.depth} onChange={value=>update({depth:Math.round(value)})}/></>}
    <div className="cloud-row"><div>{l[5]}<small>{systemLite.matches?f[5]:p.auto&&battery?f[4]:l[6]}</small></div>
      <GlassSwitch aria-label={l[5]} checked={p.lite} onChange={lite=>update({lite})}/></div>
    {nativeAPI && <div className="cloud-row"><span>{f[3]}</span>
      <GlassSwitch aria-label={f[3]} checked={p.auto} onChange={auto=>update({auto})}/></div>}
    <button type="button" className="sky-reset" onClick={()=>update(defaults)}>{l[7]}</button>
  </div>
}
export function Tools(){
  React.useLayoutEffect(()=>{draw(true)},[])
  const [open,setOpen]=React.useState(false)
  const dialog=React.useRef(null)
  const close=()=>dialog.current?.close()
  return <><button type="button" className="cloud-tools" title="Liquid Glass" aria-label="Liquid Glass" aria-haspopup="dialog" onClick={()=>{setOpen(true);dialog.current.showModal()}}>
     <span className="sky-orb"/><span>Liquid Glass</span><IconChevronDown size={15}/></button>
     <dialog ref={dialog} onClose={()=>setOpen(false)} aria-label="Liquid Glass" className="cloud-dialog" onKeyDown={e=>{if(e.key==="Escape")e.stopPropagation()}} onClick={e=>{if(e.target===dialog.current)close()}}>
       {open?<Appearance onClose={close}/>:null}
     </dialog></>
}
export function Empty({filtered,reset,favorites,children}){
  const {language,t}=useLanguage()
  const l=langs[language]||langs.en
  const {importSongFile,setActiveTab,setActiveLibraryTab}=useApp()
  const lite=useLite()
  const Button=lite?'button':GlassButton
  const title=filtered?l[11]:favorites?l[13]:l[9]
  const art=filtered?<IconSearch size={39}/>:favorites?<IconHeart size={39}/>:<IconMusic size={44} stroke={1.65}/>
  return <section className="sky-empty">
    <div className="sky-empty-body">
      <div className="sky-stack" aria-hidden="true"><div>{art}</div></div>
      <div className="sky-start"><h2>{title}</h2>
        {!filtered && <p>{favorites?l[14]:l[10]}</p>}
        <div className="sky-start-actions">
          {filtered?<Button className="sky-cta" onClick={reset}>{l[12]}</Button>:
            favorites?<Button className="sky-cta" onClick={()=>setActiveLibraryTab('all')}>{t('library.allSongs')}</Button>:
            <><Button className="sky-cta" title={t('player.importFile')} onClick={importSongFile}><IconPlus size={18}/>{l[8]}</Button>
            <Button className="sky-secondary" onClick={()=>setActiveTab('explore')}><IconCompass size={17}/>{t('sidebar.explore')}</Button></>}
        </div>
      </div>
    </div>
    {!filtered && !favorites && <div className="sky-note">{children.slice(1)}</div>}
  </section>
}
export function cover(name) {
  let x=0;for(const c of (name||''))x=(x*33+c.charCodeAt(0))>>>0
  return (x%7).toString()
}
