import {fresh} from "./protocol";

const activePhases = ["VERIFICANDO","PREPARANDO","MEZCLANDO","SIRVIENDO"];
const resultLabels = {
  OCUPADO:"Equipo ocupado", SIN_VASO:"Vaso no detectado", SIN_PROCESO:"No hay proceso activo",
  BLOQUEADO:"Comando bloqueado", INVALIDO:"Comando inválido", SIN_ENLACE:"Sin enlace UART",
  SIN_ACK:"Sin respuesta del Arduino", VENCIDO:"Comando vencido", DESHABILITADO:"Control deshabilitado",
  REPETIDO:"Comando repetido", SIN_RELOJ:"Reloj no sincronizado", ERROR_MEMORIA:"Error de memoria"
};
const alert = (key, level, title, detail) => ({key,level,title,detail});
export function currentAlerts({data,online,connected,device,sensorOK,now,readError}) {
  const a=[], s=data?.estado||{}, sensor=data?.sensores||{}, control=data?.control||{};
  const busy=activePhases.includes(s.fase)||s.sirviendo===true;
  if(readError) a.push(alert("read-error","critical","Error de lectura",readError));
  if(!online) a.push(alert("cloud","critical","Firebase sin conexión","Los datos no son vigentes. No se pueden enviar órdenes."));
  else if(!connected||!device) a.push(alert("device","critical","Sin telemetría vigente","Comprueba el ESP32, Arduino y el enlace UART. No se permite iniciar el servicio."));
  else {
    if(!sensorOK||typeof sensor.vasoDetectado!=="boolean"||typeof sensor.distancia!=="number"||!Number.isFinite(sensor.distancia)||sensor.distancia<0)
      a.push(alert("sensor","critical","Sensor sin lectura válida","Comprueba el HC-SR04. Verifica el equipo antes de operar."));
    else if(sensor.vasoDetectado===false)
      a.push(alert(busy?"cup-critical":"cup",(busy?"critical":"warning"),busy?"Vaso retirado durante servicio":"Vaso no detectado",busy?"Comprueba la detención de las bombas. Cancela físicamente si es necesario.":"Coloca un vaso antes de iniciar una preparación."));
    if(s.fase==="CANCELADO") a.push(alert("cancel","warning","Preparación cancelada","Comprueba el vaso y el estado físico antes de iniciar otra orden."));
    if(s.fase==="FINALIZADO") a.push(alert("finished","success","Preparación finalizada","El equipo reportó fin del ciclo. El volumen es un objetivo calibrado, no una medición."));
  }
  if(online&&s.activo===false) a.push(alert("remote","warning","Control remoto restringido","No se permiten nuevas selecciones ni preparaciones remotas."));
  if(connected&&control.ejecutar===true&&typeof control.fechaEnvio==="number"&&control.fechaEnvio>0&&now-control.fechaEnvio>=60000)
    a.push(alert("timeout:"+control.idComando,"critical","Orden sin confirmar","Han pasado 60 segundos. Revisa el equipo; no reenvíes automáticamente."));
  if(connected&&control.ejecutar===false&&control.idComando && control.idComando===control.idConfirmado &&
    control.resultado && control.resultado!=="NINGUNO" && fresh(control.fechaConfirmacion,now,60000)) {
    const accepted=control.resultado==="ACEPTADO";
    a.push(alert("ack:"+control.idComando,accepted?"success":"warning",accepted?"Comando aceptado":"Comando no aceptado",
      (control.comando||"Orden")+": "+(accepted?"confirmación recibida; no implica fin del servicio.":resultLabels[control.resultado]||control.resultado)));
  }
  return a;
}
export function newAlerts(previous,current) {
  const old=new Set(previous.map(a=>a.key));
  return current.filter(a=>!old.has(a.key));
}
