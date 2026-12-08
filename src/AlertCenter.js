import React,{useEffect,useRef,useState} from "react";
import {newAlerts} from "./alerts";

const labels={critical:"Crítica",warning:"Advertencia",success:"Confirmación"};
const icons={critical:"!",warning:"!",success:"✓"};
function beep(ctx,critical){
  const t=ctx.currentTime;
  const notes=critical?[880,660,880]:[660,880];
  notes.forEach((frequency,i)=>{
    const osc=ctx.createOscillator(), gain=ctx.createGain();
    osc.type="sine";osc.frequency.value=frequency;
    const start=t+i*.19;
    gain.gain.setValueAtTime(0,start);
    gain.gain.linearRampToValueAtTime(.09,start+.025);
    gain.gain.exponentialRampToValueAtTime(.001,start+.145);
    osc.connect(gain);gain.connect(ctx.destination);
    osc.start(start);osc.stop(start+.16);
  });
}
export default function AlertCenter({alerts,ready,scope}){
  const [enabled,setEnabled]=useState(false),[soundMessage,setSoundMessage]=useState(""),[events,setEvents]=useState([]);
  const context=useRef(null),previous=useRef(null),serial=useRef(0);
  const enabledRef=useRef(false);
  useEffect(()=>()=>{const c=context.current; if(c&&c.state!=="closed")c.close().catch(()=>{});context.current=null;},[]);
  useEffect(()=>{
    previous.current=null;setEvents([]);enabledRef.current=false;setEnabled(false);setSoundMessage("");
  },[scope]);
  useEffect(()=>{
    if(!ready)return;
    const prior=previous.current;
    previous.current=alerts;
    if(prior===null){
      // Show present conditions, but don't replay old alarms at login.
      return;
    }
    const added=newAlerts(prior,alerts);
    const recovered=prior.filter(a=>["cloud","device","sensor"].includes(a.key)&&!alerts.some(b=>b.key===a.key));
    const recovery=recovered.length&&!alerts.some(a=>a.level==="critical")?[{key:"recovery",level:"success",title:"Comunicación recuperada",detail:"Los datos del equipo vuelven a estar vigentes."}]:[];
    const changes=[...added,...recovery];
    if(!changes.length)return;
    const stamp=Date.now();
    setEvents(old=>[...changes.map(a=>({...a,time:stamp,eventId:++serial.current})).reverse(),...old].slice(0,20));
    if(enabledRef.current&&context.current?.state==="running"){
      try{beep(context.current,changes.some(a=>a.level==="critical"));}
      catch{setSoundMessage("No se pudo reproducir el aviso. Revisa el sonido del navegador.");}
    }
  },[alerts,ready]);
  async function toggleSound(){
    if(enabledRef.current){enabledRef.current=false;setEnabled(false);setSoundMessage("Sonido desactivado.");return;}
    try{
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio)throw new Error("unsupported");
      if(!context.current||context.current.state==="closed")context.current=new Audio();
      await context.current.resume();
      if(context.current.state!=="running")throw new Error("blocked");
      enabledRef.current=true;setEnabled(true);
      beep(context.current,false);setSoundMessage("Sonido activado. Se avisará de nuevos eventos mientras el panel esté abierto.");
    }catch{enabledRef.current=false;setEnabled(false);setSoundMessage("El navegador no permitió el sonido; las alertas visuales siguen activas.");}
  }
  const critical=alerts.filter(a=>a.level==="critical").length;
  const warning=alerts.filter(a=>a.level==="warning").length;
  return <section className="panel alert-center" aria-label="Centro de alertas">
    <div className="section-head"><div><p className="eyebrow">SEGURIDAD Y COMUNICACIÓN · E4</p><h2>Centro de alertas</h2></div>
      <div className="alerts-controls"><span className={"alert-count "+(critical?"critical":warning?"warning":"success")}>{critical?critical+" crítica(s)":warning?warning+" aviso(s)":"Sin alertas críticas"}</span>
      <button type="button" className="outline" aria-pressed={enabled} onClick={toggleSound}>{enabled?"🔊 Silenciar":"🔈 Activar sonido"}</button></div></div>
    <small aria-live="polite">{soundMessage||"Activa el sonido (emite una prueba breve). Los avisos se reproducen solo con el panel abierto."}</small>
    <div className="alert-list">
      {alerts.length===0?<div className="alert-row success"><span className="alert-symbol">✓</span><div><strong>{ready?"Sistema sin alertas activas":"Esperando datos del dispensador"}</strong><p>{ready?"No se detectan condiciones de aviso en este momento.":"Verificando conexión y telemetría."}</p></div></div>:alerts.map(a=><div className={"alert-row "+a.level} key={a.key} role={a.level==="critical"?"alert":"status"}><span className="alert-symbol" aria-hidden="true">{icons[a.level]}</span><div><strong>{a.title}</strong><p>{a.detail}</p></div><span className="alert-level">{labels[a.level]}</span></div>)}
    </div>
    <details className="event-log" open><summary>Eventos de esta sesión <span>{events.length} / 20</span></summary>
      {events.length===0?<p className="muted">Los cambios nuevos aparecerán aquí. No es un historial permanente ni se escribe en Firebase.</p>:<ol>{events.map(e=><li key={e.eventId}><span className={"event-dot "+e.level}/><div><strong>{e.title}</strong><small>{e.detail}</small></div><time>{new Date(e.time).toLocaleTimeString("es-MX")}</time></li>)}</ol>}
    </details>
  </section>
}
