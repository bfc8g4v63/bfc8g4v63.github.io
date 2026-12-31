"use client";
import {useCallback,useEffect,useRef,useState,type RefObject} from "react";
import "./effects.css";
import {clickSparks,holoCard,photoStack} from "../../lib/uri/effects";
import {CATS,catSheet,createCat} from "../../lib/uri/cat";

const KEY="uri-cat";
export type CatChoice={on:boolean;color:string;change:(next:{on?:boolean;color?:string})=>void};
/* 貓咪設定只存在這台裝置，雙方可以各選各的顏色。 */
function savedCat() {
 if(typeof window==="undefined")return null;
 let saved:{on?:unknown;color?:unknown}={};try{saved=JSON.parse(localStorage.getItem(KEY)||"{}")||{};}catch{}
 return {on:saved.on!==false,color:typeof saved.color==="string"&&CATS[saved.color]?saved.color:"orange"};
}
export function useCat():CatChoice {
 const [choice,setChoice]=useState(savedCat),cat=useRef<ReturnType<typeof createCat>|null>(null);
 const on=choice?.on??true,color=choice?.color??"orange";
 useEffect(()=>{if(!on)return;const made=createCat();cat.current=made;return()=>{made.destroy();cat.current=null;};},[on]);
 useEffect(()=>{void cat.current?.setColor(color);},[on,color]);
 const change=useCallback((next:{on?:boolean;color?:string})=>setChoice(old=>{const value={on:true,color:"orange",...old,...next};try{localStorage.setItem(KEY,JSON.stringify(value));}catch{}return value;}),[]);
 return {on,color,change};
}
export function CatSettings({cat}:{cat:CatChoice}) {
 const [sheets,setSheets]=useState<Record<string,string>>({});
 useEffect(()=>{let active=true;void Promise.all(Object.keys(CATS).map(async key=>[key,await catSheet(key)] as const)).then(list=>{if(active)setSheets(Object.fromEntries(list));}).catch(()=>{});return()=>{active=false;};},[]);
 return <article className="settings-card"><h3>會跑的貓咪</h3><p>電腦上牠會追著滑鼠跑，手機和平板點哪裡就跑到哪裡。顏色只會記在這台裝置。</p>
  <div className="cat-colors" role="group" aria-label="貓咪顏色">{Object.entries(CATS).map(([key,[name]])=><button type="button" key={key} aria-pressed={cat.on&&cat.color===key} onClick={()=>cat.change({on:true,color:key})}><i style={{backgroundImage:sheets[key]?`url(${sheets[key]})`:undefined}}/>{name}</button>)}</div>
  <button type="button" className="outline-button" aria-pressed={cat.on} onClick={()=>cat.change({on:!cat.on})}>{cat.on?"讓貓咪休息":"叫貓咪出來"}</button></article>;
}
export function useClickSparks() {useEffect(()=>clickSparks(window,event=>{const target=event.target instanceof Element?event.target:null;return Boolean(target?.closest(".uri-app")&&!target.closest("input,textarea,select,.date-wheel"));}).destroy,[]);}
/* 首頁的照片堆疊：第一次出現時飛入，之後可以左右甩動換下一張。key 改變時重新建立。 */
let flown=false;
export function useKeepsakeStack(ref:RefObject<HTMLElement|null>,key:string) {
 useEffect(()=>{const root=ref.current;if(!root||!key)return;const small=window.matchMedia("(max-width:700px)").matches,step=small?9:18;
  const stack=photoStack(root,[...root.querySelectorAll<HTMLElement>(".keepsake-photo")],{poses:[{r:-3},{x:step,y:small?-2:-3,r:9},{x:-step,y:small?3:4,r:-12}],intro:!flown});flown=true;return stack.destroy;},[ref,key]);
}
export function useHolo(stage:RefObject<HTMLElement|null>,card:RefObject<HTMLElement|null>,active:boolean) {
 useEffect(()=>{if(!active||!stage.current||!card.current?.querySelector(".foil")||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;return holoCard(stage.current,card.current,{x:0,y:0},.6).destroy;},[stage,card,active]);
}
