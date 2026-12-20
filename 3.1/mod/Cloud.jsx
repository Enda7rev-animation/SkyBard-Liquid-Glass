// SkyBard 1.6.0 — Cloud Glass. The host supplies its React instance, icons & handlers.
import {GlassButton} from '@zakisheriff/liquid-glass'
export {followNotes} from './Notes.js'
export {reveal} from './Motion.js'
import {installMotion,mountIndicator,setMotion} from './Motion.js'
import {Toggle,Choices,Range} from './Controls.jsx'
import {installOptics} from './Optics.js'
const root = document.documentElement
const prefsKey = 'skybard.cloud-glass.v3.1'
const defaults = {classic:false,clear:false,still:false,tone:0,contrast:34,lite:false,auto:true,material:'cloud',depth:78}
const materials=['cloud','mica','acrylic']
function initial(){
  try{
    const p=JSON.parse(localStorage.getItem(prefsKey)||localStorage.getItem('skybard.cloud-glass.v3')||localStorage.getItem('skybard.cloud-glass.v2.1')||localStorage.getItem('skybard.cloud-glass.v2')||localStorage.getItem('skybard.cloud-glass.v1'))
    if(p && [0,1,2].includes(p.tone) && Number.isFinite(p.contrast))
      return {classic:p.classic===true,clear:p.clear===true,still:p.still===true,tone:p.tone,contrast:Math.min(85,Math.max(0,p.contrast)),lite:p.lite===true,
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
  const style=document.getElementById('sky-glass-css')
  const media=prefs.classic?'not all':'all'
  if(style.media!==media)style.media=media
  root.dataset.skySkin=prefs.classic?'classic':'glass'
  root.dataset.skyFinish=prefs.clear?'clear':'regular'
  const title=prefs.classic?'SkyBard':'SkyBard · Liquid Glass'
  if(document.title!==title)document.title=title
  const lite=isLite()||prefs.classic, kind=lite?'cloud':prefs.material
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
  setMotion(!lite&&!prefs.still)
  optics(!lite,applied==='cloud',prefs.depth,mount,prefs.clear)
}
function refresh(){
  prefs={...prefs}
  draw()
  listeners.forEach(fn=>fn())
}
function update(value){
  if(Object.keys(value).every(key=>value[key]===prefs[key]))return
  prefs={...prefs,...value}
  refresh()
  try {localStorage.setItem(prefsKey,JSON.stringify(prefs))}catch{}
}
function subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn)}
const usePrefs=()=>React.useSyncExternalStore(subscribe,()=>prefs)
const useLite=()=>React.useSyncExternalStore(subscribe,isLite)
nativeAPI?.onPower(flag=>{battery=flag;refresh()})
installMotion()
systemLite.addEventListener('change',()=>{last='';refresh()})
draw()

// Stationary panels share a cached lens. The two small transport controls
// use live displacement. No library row allocates a filter.
export function Segment({selector='.active'}){
  const ref=React.useRef(null)
  React.useLayoutEffect(()=>mountIndicator(ref.current,selector),[selector])
  return <span className="seg-indicator ready fluid-pick" aria-hidden="true" ref={ref}/>
}
export function Dock(){
  if(useClassic())return null
  return <><div aria-hidden="true" className="cloud-dock"/><span aria-hidden="true" className="light-rim"/></>
}
export function Action({children,...p}){
  const primary = p.id==='btnMainPlay'
  const lite=useLite(),amount=React.useSyncExternalStore(subscribe,()=>prefs.depth)
  if(useClassic() || lite || !amount) return <button {...p} aria-label={p.title}>{children}</button>
  return <GlassButton {...p} aria-label={p.title} icon={children} size={primary?'lg':'md'} intensity={Math.round((primary?10:8)*amount/100)} thickness={0.93} />
}
function keyboard(event){
  if (event.target === event.currentTarget && (event.key==='Enter'||event.key===' ')){event.preventDefault();event.currentTarget.click()}
}
export const activate=keyboard
export function SideNav({items,active,go}){
  return <><span className="light-rim" aria-hidden="true"/><ul className="nav-menu">
    <SegIndicator selector="li:has(.nav-item.active)"/>
    {items.map(({id,label,icon:Icon})=><li key={id}>
      <button type="button" id={'nav-'+id} onClick={()=>go(id)} className={'nav-item'+(active===id?' active':'')} aria-current={active===id?'page':undefined} aria-label={label} title={label}>
        <Icon size={21} stroke={1.8} className="nav-icon"/><span>{label}</span>
      </button></li>)}
  </ul></>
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
const skins={
 vi:['Tuỳ chỉnh kính','Chất kính','Tiêu chuẩn','Trong veo','Giao diện gốc Kchip','Kính lỏng'],
 en:['Customize glass','Glass','Regular','Clear','Original Kchip','Liquid Glass'],
 es:['Ajustar cristal','Cristal','Normal','Claro','Kchip original','Liquid Glass'],
 id:['Atur kaca','Kaca','Biasa','Jernih','Kchip asli','Liquid Glass'],
 ja:['ガラスを調整','ガラス','標準','クリア','Kchip オリジナル','Liquid Glass'],
 pt:['Ajustar vidro','Vidro','Normal','Claro','Kchip original','Liquid Glass'],
 ru:['Настроить стекло','Стекло','Обычное','Прозрачное','Оригинал Kchip','Liquid Glass'],
 th:['ปรับกระจก','กระจก','มาตรฐาน','ใส','Kchip ดั้งเดิม','Liquid Glass']
}
export const useQuietKeys=()=>React.useSyncExternalStore(subscribe,()=>isLite()||prefs.still)
export const useClassic=()=>React.useSyncExternalStore(subscribe,()=>prefs.classic)
export const classic=()=>prefs.classic
function Preview(){
  return <span className="skin-preview" aria-hidden="true">
    <span className="mini-side"><b/><b/><b/></span>
    <span className="mini-body"><span/><span/><span/></span>
    <span className="mini-player"><i/><i/><i/></span>
  </span>
}
export function Picker(){
  const p=usePrefs()
  const {t,language}=useLanguage()
  const f=skins[language]||skins.en
  return <div className="skin-block">
    <div className="skin-head">
      <div className="ios-section-title">{t('settings.interface')}</div>
      {!p.classic && <button className="skin-tune" type="button" aria-haspopup="dialog" onClick={()=>document.querySelector('.cloud-tools')?.click()}>
      <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><path d="M2 6h3m5 0h8M2 14h8m5 0h3"/><circle cx="7.5" cy="6" r="2.5"/><circle cx="12.5" cy="14" r="2.5"/></svg>{f[0]}</button>}
    </div>
    <div role="group" className="skin-grid" aria-label={t('settings.interface')}>
      {['classic','glass'].map((id,i)=>{
        const active=p.classic===(i===0)
        return <button type="button" className="skin-choice" key={id} id={'skin-'+id} onClick={()=>{if(!active)update({classic:i===0})}} aria-pressed={active}>
          <Preview/>
          <span className="skin-caption">{i===0?'Classic':'Liquid Glass'}<span className="skin-check">{active?<IconCheck size={13} stroke={3}/>:null}</span></span>
          <span className="skin-label">{i===0?f[4]:f[p.clear?3:2]}</span>
        </button>
      })}
    </div>
  </div>
}
function Appearance({onClose}){
  const p=usePrefs()
  const {theme,toggleTheme}=useTheme()
  const {t,language}=useLanguage()
  const l=langs[language]||langs.en
  const labels=skins[language]||skins.en
  const f=finishes[language]||finishes.en
  const lite=isLite()
  const motionLabel={vi:'Giảm chuyển động',es:'Reducir movimiento',ru:'Уменьшить движение',ja:'視差効果を減らす',pt:'Reduzir movimento',th:'ลดการเคลื่อนไหว',id:'Kurangi gerakan'}[language]||'Reduce motion'
  const sky=lite||!native||p.material==='cloud'
  return <div className="cloud-panel">
    <header><strong>Liquid Glass</strong><button type="button" className="sky-close" onClick={onClose} aria-label={t('common.close')}><IconX size={18}/></button></header>
    <Choices name="mode" label={t('settings.mode')} options={[t('settings.dark'),t('settings.light')]} value={theme==='light'?1:0} onChange={v=>{if((v===1)!==(theme==='light'))toggleTheme()}}/>
    {native && <Choices name="surface" label={f[0]} options={[f[1],'Mica','Acrylic']} value={lite?0:materials.indexOf(p.material)} disabled={lite} onChange={v=>update({material:materials[v]})}/>}
    <Choices name="finish" label={labels[1]} options={[labels[2],labels[3]]} value={p.clear?1:0} disabled={lite} onChange={v=>update({clear:v===1})}/>
    <div className="cloud-row" data-inactive={!sky||undefined}><span>{l[0]}</span></div>
    <div className="cloud-colors" data-inactive={!sky||undefined}>{[0,1,2].map(i=><button key={i} type="button" disabled={!sky} aria-pressed={p.tone===i} onClick={()=>update({tone:i})}>
      <span className={'sky-swatch swatch-'+i}>{p.tone===i?<IconCheck size={22} stroke={2.5}/>:null}</span>
      {l[1+i]}</button>)}</div>
    <Range name="contrast" label={l[4]} value={p.contrast} max={85} onChange={contrast=>update({contrast})}/>
    <Range name="depth" label={sky?f[2]:f[6]} value={p.depth} max={100} disabled={lite} onChange={depth=>update({depth})}/>
    <div className="switch-list">
      <Toggle name="lite" label={l[5]} detail={systemLite.matches?f[5]:p.auto&&battery?f[4]:l[6]} checked={p.lite} onChange={lite=>update({lite})}/>
      {nativeAPI && <Toggle name="auto" label={f[3]} checked={p.auto} onChange={auto=>update({auto})}/>}
      <Toggle name="still" label={motionLabel} checked={lite||p.still} disabled={lite} onChange={still=>update({still})}/>
    </div>
    <button type="button" className="sky-reset" onClick={()=>update(defaults)}>{l[7]}</button>
  </div>
}
export function Tools(){
  React.useLayoutEffect(()=>{draw(true)},[])
  const [open,setOpen]=React.useState(false)
  const dialog=React.useRef(null)
  const close=()=>dialog.current?.close()
  return <><button type="button" className="cloud-tools" title="Liquid Glass" aria-label="Liquid Glass" aria-haspopup="dialog" onClick={()=>{
      if(dialog.current.open)return
      setOpen(true)
      dialog.current.toggleAttribute("data-enter",document.documentElement.dataset.skyMotion==="spring")
      dialog.current.showModal()
      dialog.current.scrollTop=0
    }}>
     <span className="sky-orb"/><span>Liquid Glass</span><IconChevronDown size={15}/></button>
     <dialog ref={dialog} onAnimationEnd={e=>{if(e.target===dialog.current)dialog.current.removeAttribute("data-enter")}} onClose={()=>setOpen(false)} aria-label="Liquid Glass" className="cloud-dialog" onKeyDown={e=>{if(e.key==="Escape")e.stopPropagation()}} onClick={e=>{if(e.target===dialog.current)close()}}>
       {open?<Appearance onClose={close}/>:null}
     </dialog></>
}
export function Empty(props){
  return useClassic()?<div style={{padding:'20px'}}>{props.children}</div>:<GlassEmpty {...props}/>
}
function GlassEmpty({filtered,reset,favorites,children}){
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
