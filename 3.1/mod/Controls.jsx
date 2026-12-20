// All three rows share the same geometry and native toggle semantics.
export function Toggle({name,label,detail,checked,disabled=false,onChange}){
  return <label className="switch-row" data-option={name}>
    <span className="switch-text">{label}{detail && <small id={'hint-'+name}>{detail}</small>}</span>
    <input type="checkbox" role="switch" aria-label={label} aria-describedby={detail?'hint-'+name:undefined}
      disabled={disabled} checked={checked} onChange={e=>onChange(e.currentTarget.checked)}/>
  </label>
}

// One moving highlight for the whole group. Arrow keys are native radio navigation.
export function Choices({name,label,options,value,disabled=false,onChange}){
  return <div className="cloud-row" data-inactive={disabled||undefined}>
    <span>{label}</span>
    <div className="sky-choices" role="radiogroup" aria-label={label} data-choice={name}
      style={{'--count':options.length,'--choice':value}}>
      {options.map((text,i)=><label key={i}>
        <input type="radio" name={'cloud-'+name} checked={i===value} disabled={disabled} onChange={()=>onChange(i)}/>
        <span>{text}</span>
      </label>)}
    </div>
  </div>
}

// While dragging, only the slider and its readout change. A pending drag is
// committed once, even on capture loss or when the window loses focus.
export function Range({name,label,value,max,disabled=false,onChange}){
  const [draft,setDraft]=React.useState(value)
  const drag=React.useRef(null)
  const input=React.useRef(null)
  const latest=React.useRef(onChange)
  latest.current=onChange
  React.useLayoutEffect(()=>{drag.current=null;setDraft(value)},[value,disabled])
  React.useEffect(()=>{
    function finish(e){
      if(drag.current===null || (e.pointerId!=null && e.pointerId!==drag.current))return
      drag.current=null
      if(input.current)latest.current(input.current.valueAsNumber)
    }
    const controller=new AbortController()
    for(const type of ['pointerup','pointercancel','blur','pagehide']){
      window.addEventListener(type,finish,{signal:controller.signal,capture:type.startsWith('pointer')})
    }
    return ()=>controller.abort()
  },[])
  function change(e){
    const next=e.currentTarget.valueAsNumber
    setDraft(next)
    if(drag.current===null)latest.current(next)
  }
  return <div className="sky-range" data-inactive={disabled||undefined}>
    <div className="cloud-row"><label htmlFor={'glass-'+name}>{label}</label><output htmlFor={'glass-'+name}>{draft}%</output></div>
    <input ref={input} id={'glass-'+name} type="range" min={0} max={max} step={1} disabled={disabled} aria-label={label}
      value={draft} aria-valuetext={draft+'%'} style={{'--fill':(draft*100/max)+'%'}}
      onPointerDown={e=>{if(e.isPrimary&&e.button===0)drag.current=e.pointerId}}
      onChange={change} onKeyDown={()=>{drag.current=null}}/>
  </div>
}
