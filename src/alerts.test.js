import {currentAlerts,newAlerts} from "./alerts";
const now=1780000000000;
const base={data:{estado:{fase:"MENU",activo:true},sensores:{vasoDetectado:true,distancia:7},control:{ejecutar:false}},online:true,connected:true,device:true,sensorOK:true,now};
const withData=patch=>({...base,data:{...base.data,...patch}});
test("normal idle with cup has no alerts",()=>expect(currentAlerts(base)).toEqual([]));
test("offline and stale data do not report cached cup or completion",()=>{
 const d=withData({estado:{fase:"FINALIZADO"},sensores:{vasoDetectado:false,distancia:20}});
 expect(currentAlerts({...d,online:false,connected:false,device:false}).map(a=>a.key)).toEqual(["cloud"]);
 expect(currentAlerts({...d,device:false}).map(a=>a.key)).toEqual(["device"]);
});
test("missing cup is warning at idle, critical during service",()=>{
 const d=withData({sensores:{vasoDetectado:false,distancia:20}});
 expect(currentAlerts(d)[0]).toMatchObject({key:"cup",level:"warning"});
 expect(currentAlerts({...d,data:{...d.data,estado:{fase:"SIRVIENDO",activo:true}}})[0]).toMatchObject({key:"cup-critical",level:"critical"});
});
test("invalid or stale sensor, remote restriction, cancel and finish",()=>{
 expect(currentAlerts({...base,sensorOK:false})[0].key).toBe("sensor");
 expect(currentAlerts(withData({sensores:{distancia:-1,vasoDetectado:false}}))[0].key).toBe("sensor");
 expect(currentAlerts(withData({estado:{activo:false,fase:"CANCELADO"}})).map(a=>a.key)).toEqual(["cancel","remote"]);
 expect(currentAlerts(withData({estado:{activo:true,fase:"FINALIZADO"}}))[0].key).toBe("finished");
});
test("ack must match command and be fresh; no completion claim",()=>{
 const c={ejecutar:false,idComando:"123",idConfirmado:"123",resultado:"ACEPTADO",fechaConfirmacion:now-1000,comando:"START"};
 expect(currentAlerts(withData({control:c}))[0]).toMatchObject({key:"ack:123",level:"success"});
 expect(currentAlerts(withData({control:{...c,resultado:"SIN_VASO"}}))[0].level).toBe("warning");
 expect(currentAlerts(withData({control:{...c,idConfirmado:"old"}}))).toEqual([]);
 expect(currentAlerts(withData({control:{...c,fechaConfirmacion:now-61000}}))).toEqual([]);
 expect(currentAlerts(withData({control:{...c,ejecutar:true,fechaEnvio:now-61000}}))[0].key).toBe("timeout:123");
});
test("repeated readings of the same condition do not create new events",()=>{
 const a=currentAlerts(withData({sensores:{vasoDetectado:false,distancia:20}}));
 expect(newAlerts(a,a)).toEqual([]);
 expect(newAlerts([],a)).toEqual(a);
});
