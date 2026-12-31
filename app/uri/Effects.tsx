"use client";
import {useCallback,useEffect,useRef,useState,type ReactNode} from "react";
import "./effects.css";
import {CHOICES,DEFAULT_CAT,catPortrait,createCat} from "../../lib/uri/cat";
import ClickSpark from "./react-bits/ClickSpark";
import HoloCard from "./react-bits/HoloCard";
import Stack from "./react-bits/Stack";

const KEY="uri-cats",OLD_KEY="uri-cat";
export type CatChoice={on:boolean;color:string;change:(next:{on?:boolean;color?:string})=>void};
/* 貓咪設定只存在這台裝置，雙方可以各選各的。舊設定只沿用開關，讓大家先看到梨子和花花。 */
function savedCat() {
 if(typeof window==="undefined")return null;
 let saved:{on?:unknown;color?:unknown}={};try{const mine=localStorage.getItem(KEY);saved=JSON.parse(mine||localStorage.getItem(OLD_KEY)||"{}")||{};if(!mine)saved={on:saved.on};}catch{}
 return {on:saved.on!==false,color:typeof saved.color==="string"&&CHOICES[saved.color]?saved.color:DEFAULT_CAT};
}
export function useCat():CatChoice {
 const [choice,setChoice]=useState(savedCat),cat=useRef<ReturnType<typeof createCat>|null>(null);
 const on=choice?.on??true,color=choice?.color??DEFAULT_CAT;
 useEffect(()=>{if(!on)return;const made=createCat(DEFAULT_CAT);cat.current=made;return()=>{made.destroy();cat.current=null;};},[on]);
 useEffect(()=>{cat.current?.setColor(color);},[on,color]);
 const change=useCallback((next:{on?:boolean;color?:string})=>setChoice(old=>{const value={on:true,color:DEFAULT_CAT,...old,...next};try{localStorage.setItem(KEY,JSON.stringify(value));}catch{}return value;}),[]);
 return {on,color,change};
}
export function CatSettings({cat}:{cat:CatChoice}) {
 return <article className="settings-card"><h3>會跑的貓咪</h3><p>電腦上牠們會一起追著滑鼠跑，手機和平板點哪裡就跑到哪裡。選擇只會記在這台裝置。</p>
  <div className="cat-colors" role="group" aria-label="選擇貓咪">{Object.entries(CHOICES).map(([key,[name]])=><button type="button" key={key} aria-pressed={cat.on&&cat.color===key} onClick={()=>cat.change({on:true,color:key})}><img src={catPortrait(key)} alt="" width={key===DEFAULT_CAT?144:56} height={key===DEFAULT_CAT?72:56}/>{name}</button>)}</div>
  <button type="button" className="outline-button" aria-pressed={cat.on} onClick={()=>cat.change({on:!cat.on})}>{cat.on?"讓貓咪休息":"叫貓咪出來"}</button></article>;
}
const SPARKS=["#c1efe1","#ffd88a","#ff9aa8","#b9a5ff","#ffffff"];
export function Sparks({children}:{children:ReactNode}) {return <ClickSpark className="uri-sparks" sparkColor={SPARKS} sparkCount={10} sparkRadius={42} sparkSize={13} duration={460} style={{height:"auto"}}>{children}</ClickSpark>;}
/* 首頁照片堆疊：甩開換下一張，點一下打開回憶。 */
export function KeepsakeStack({cards,onOpen}:{cards:ReactNode[];onOpen:()=>void}) {
 const from=useRef<[number,number]|null>(null);
 return <div className="keepsake-stack" onPointerDown={e=>{from.current=[e.clientX,e.clientY];}} onClick={e=>{const start=from.current;from.current=null;if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])<6)onOpen();}}>
  <Stack cards={cards} layout="fan" spread={1} depth={.25} radius={3} visible={3} threshold={60} tilt={24}/>
  <button type="button" className="keepsake-open" onClick={e=>{e.stopPropagation();onOpen();}}>查看我們的回憶</button></div>;
}
/* 第一本相簿的全息封面。先裁成相框的 4:3，載入前和不支援 WebGL 時都看得到原本的照片。 */
export function HoloCover({src}:{src:string}) {
 const [art,setArt]=useState<{src:string;url:string}|null>(null);
 useEffect(()=>{
  let active=true,url="";const image=new Image();image.decoding="async";
  image.onload=()=>{const w=image.naturalWidth,h=image.naturalHeight,cw=Math.min(w,h*4/3),ch=cw*.75,canvas=document.createElement("canvas");canvas.width=Math.min(1200,Math.round(cw));canvas.height=Math.round(canvas.width*.75);
   canvas.getContext("2d")?.drawImage(image,(w-cw)/2,(h-ch)/2,cw,ch,0,0,canvas.width,canvas.height);canvas.toBlob(blob=>{if(!active||!blob)return;url=URL.createObjectURL(blob);setArt({src,url});},"image/jpeg",.9);};
  image.src=src;return()=>{active=false;if(url)URL.revokeObjectURL(url);};
 },[src]);
 return art?.src===src?<HoloCard image={art.url} preset="rainbow" intensity={.36} edgeSparkle={.7} frame={3} glare={.45} radius={6} tiltMax={11} hoverScale={1.02} style={{position:"absolute",inset:0,width:"100%"}}/>:null;
}
/* 一次瀏覽只播一次的開場。GSAP 只在要播放時才下載；點一下或按任何鍵就能跳過。 */
const OPENED="uri-opened";
export function Opening({ready}:{ready:boolean}) {
 const root=useRef<HTMLDivElement>(null),[done,setDone]=useState(false);
 const [play]=useState(()=>{if(typeof window==="undefined")return false;try{return !sessionStorage.getItem(OPENED)&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches;}catch{return false;}});
 useEffect(()=>{if(play)void import("gsap").catch(()=>{});},[play]);
 useEffect(()=>{
  const node=root.current;if(!play||!ready||!node)return;
  let active=true,timeline:{kill:()=>void}|undefined;const finish=()=>{if(!active)return;active=false;timeline?.kill();setDone(true);};
  try{sessionStorage.setItem(OPENED,"1");}catch{}
  const late=setTimeout(()=>{if(!timeline)finish();},1500);
  void import("gsap").then(({gsap})=>{if(!active)return;clearTimeout(late);const q=gsap.utils.selector(node);
   timeline=gsap.timeline({onComplete:finish,defaults:{ease:"power3.out"}})
    .fromTo(q(".opening-bar"),{scaleY:0},{scaleY:1,duration:.5},0)
    .fromTo(q(".opening-line"),{scaleX:0,opacity:0},{scaleX:1,opacity:1,duration:.9,ease:"expo.inOut"},.1)
    .fromTo(q(".opening-title b"),{yPercent:70,rotationX:-80,opacity:0,filter:"blur(14px)"},{yPercent:0,rotationX:0,opacity:1,filter:"blur(0px)",duration:.95,stagger:.16,ease:"expo.out"},.35)
    .fromTo(q(".opening-note"),{opacity:0,letterSpacing:".6em"},{opacity:1,letterSpacing:".28em",duration:.8},.75)
    .to(q(".opening-title,.opening-note,.opening-line"),{scale:1.35,opacity:0,filter:"blur(10px)",duration:.65,ease:"power2.in"},1.75)
    .to(q(".opening-bar"),{scaleY:0,duration:.6,ease:"power3.inOut"},2.05)
    .to(q(".opening-shade"),{opacity:0,duration:.7,ease:"power2.inOut"},2.05);
  }).catch(finish);
  window.addEventListener("keydown",finish);
  return()=>{active=false;clearTimeout(late);timeline?.kill();window.removeEventListener("keydown",finish);};
 },[play,ready]);
 if(!play||!ready||done)return null;
 return <div ref={root} className="uri-opening" aria-hidden="true" onPointerDown={()=>setDone(true)}><i className="opening-shade"/><i className="opening-bar is-top"/><i className="opening-bar is-bottom"/><div className="opening-title"><b>우</b><b>리</b></div><i className="opening-line"/><span className="opening-note">OUR LITTLE UNIVERSE</span></div>;
}
