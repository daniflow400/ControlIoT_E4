export const drinks = {1:"Naranja + Pepino",2:"Naranja + Mango",3:"Pepino + Mango"};
export const phases = {
  MENU:"Disponible", VERIFICANDO:"Verificando vaso", PREPARANDO:"Preparando",
  MEZCLANDO:"Mezclando", SIRVIENDO:"Sirviendo", FINALIZADO:"Finalizado",
  CANCELADO:"Cancelado", DESCONECTADO:"Desconectado"
};
export function fresh(timestamp, now, maxAge = 8000) {
  return typeof timestamp === "number" && timestamp > 0 &&
    now - timestamp <= maxAge && timestamp - now <= 2000;
}
export function canControl(data, online, now, command, drink) {
  if (!online || !data || !data.estado || !data.control) return false;
  const {estado, sensores, control} = data;
  if (estado.conectado !== true || !fresh(estado.ultimaConexion, now) || control.ejecutar !== false) return false;
  if (command === "STOP") return drink === 0;
  if (!["SELECT","START"].includes(command) || !drinks[drink] ||
      estado.activo !== true || estado.fase !== "MENU") return false;
  return command !== "START" || (sensores?.vasoDetectado === true && fresh(sensores.ultimaActualizacion, now));
}
export function commandPayload(current, command, drink, uid, now) {
  const id = String(Math.trunc(now));
  if (!current || current.ejecutar !== false || current.idComando === id ||
      !/^\d{13}$/.test(id) || !uid) return undefined;
  return {...current, comando:command, bebida:drink, ejecutar:true,
    idComando:id, fechaComando:id, fechaEnvio:Math.trunc(now), solicitadoPor:uid};
}
export function validUid(uid) {
  return typeof uid === "string" && uid.length >= 1 && uid.length <= 128 &&
    ![...uid].some(c => ".#$[]/".includes(c) || /\s/.test(c) || c.charCodeAt(0)<32 || c.charCodeAt(0)===127);
}
