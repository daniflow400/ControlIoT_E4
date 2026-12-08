import {canControl, commandPayload, fresh, validUid} from "./protocol";
const now=1780000000000;
const data={estado:{conectado:true,ultimaConexion:now-2000,activo:true,fase:"MENU"},sensores:{vasoDetectado:true,ultimaActualizacion:now-2000},control:{ejecutar:false,idComando:"old",resultado:"ACEPTADO",idConfirmado:"old",fechaConfirmacion:now-5000}};
test("starts and selects only under valid conditions",()=>{
 expect(canControl(data,true,now,"START",2)).toBe(true);
 expect(canControl({...data,sensores:{...data.sensores,vasoDetectado:false}},true,now,"START",2)).toBe(false);
 expect(canControl({...data,sensores:{...data.sensores,ultimaActualizacion:now-9000}},true,now,"START",2)).toBe(false);
 expect(canControl(data,false,now,"SELECT",2)).toBe(false);
 expect(canControl(data,true,now+9000,"SELECT",2)).toBe(false);
 expect(canControl({...data,control:{ejecutar:true}},true,now,"STOP",0)).toBe(false);
 expect(canControl({...data,estado:{...data.estado,activo:false,fase:"SIRVIENDO"}},true,now,"STOP",0)).toBe(true);
 expect(canControl(data,true,now,"START",0)).toBe(false);
});
test("command payload keeps acknowledgment and uses correct types",()=>{
 const p=commandPayload(data.control,"START",3,"UID",now);
 expect(p).toEqual({...data.control,comando:"START",bebida:3,ejecutar:true,idComando:String(now),fechaComando:String(now),fechaEnvio:now,solicitadoPor:"UID"});
 expect(commandPayload({...data.control,ejecutar:true},"STOP",0,"UID",now)).toBeUndefined();
 expect(commandPayload({...data.control,idComando:String(now)},"STOP",0,"UID",now)).toBeUndefined();
});
test("timestamps and UIDs",()=>{
 expect(fresh(0,now)).toBe(false); expect(fresh(now+3000,now)).toBe(false);
 expect(validUid("LKbeS0IykzL9snoULYz0khy13B53")).toBe(true); expect(validUid("bad/path")).toBe(false); expect(validUid("")).toBe(false);
});
