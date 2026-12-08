import React from "react";
import {render,screen,fireEvent,waitFor} from "@testing-library/react";
import AlertCenter from "./AlertCenter";
const cup={key:"cup",level:"warning",title:"Vaso no detectado",detail:"Coloca un vaso."};
const lost={key:"device",level:"critical",title:"Sin telemetría vigente",detail:"Comprueba el ESP32."};
test("alerts render, transitions logged once, recover with visible event",()=>{
 const {rerender}=render(<AlertCenter alerts={[]} ready scope="admin"/>);
 expect(screen.getByText("Sistema sin alertas activas")).toBeInTheDocument();
 rerender(<AlertCenter alerts={[cup]} ready scope="admin"/>);
 expect(screen.getAllByText(cup.title)).toHaveLength(2);
 rerender(<AlertCenter alerts={[cup]} ready scope="admin"/>);
 expect(screen.getAllByText(cup.title)).toHaveLength(2);
 rerender(<AlertCenter alerts={[lost]} ready scope="admin"/>);
 expect(screen.getByRole("alert")).toHaveTextContent(lost.title);
 rerender(<AlertCenter alerts={[]} ready scope="admin"/>);
 expect(screen.getByText("Comunicación recuperada")).toBeInTheDocument();
});
test("audio sound explicitly enabled, new events beep and mute stops it",async()=>{
 const original=window.AudioContext;
 const start=jest.fn();
 window.AudioContext=class {
   state="running";currentTime=0;destination={};
   resume=()=>Promise.resolve();close=()=>Promise.resolve();
   createOscillator=()=>({type:"",frequency:{},connect:jest.fn(),start,stop:jest.fn()});
   createGain=()=>({gain:{setValueAtTime:jest.fn(),linearRampToValueAtTime:jest.fn(),exponentialRampToValueAtTime:jest.fn()},connect:jest.fn()});
 };
 try{
   const {rerender}=render(<AlertCenter alerts={[]} ready scope="admin"/>);
   expect(start).not.toHaveBeenCalled();
   fireEvent.click(screen.getByRole("button",{name:/Activar sonido/}));
   await waitFor(()=>expect(start).toHaveBeenCalledTimes(2));
   rerender(<AlertCenter alerts={[lost]} ready scope="admin"/>);
   expect(start).toHaveBeenCalledTimes(5);
   rerender(<AlertCenter alerts={[lost]} ready scope="admin"/>);
   expect(start).toHaveBeenCalledTimes(5);
   fireEvent.click(screen.getByRole("button",{name:/Silenciar/}));
   rerender(<AlertCenter alerts={[cup]} ready scope="admin"/>);
   expect(start).toHaveBeenCalledTimes(5);
 }finally{window.AudioContext=original;}
});
