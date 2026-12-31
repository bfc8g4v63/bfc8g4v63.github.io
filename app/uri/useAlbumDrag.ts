"use client";
import {useEffect,useRef} from "react";
import {edgeScroll} from "../../lib/uri/album";
import {swallowGhost} from "../../lib/uri/effects";

const HOLD_MS=350,MOUSE_SLOP=6,TOUCH_SLOP=10;
type Drag={id:string;card:HTMLElement;pointer:number;touch:boolean;x:number;y:number;startX:number;startY:number;active:boolean;over:HTMLElement|null;ghost:HTMLElement|null;timer:ReturnType<typeof setTimeout>|undefined;frame:number};

/**
 * Drag one album card onto another. A mouse drag starts after a few pixels; touch needs a
 * short hold first, so ordinary scrolling never picks up an album. Cards carry
 * data-album-id and data-album-count; the hook only ever changes data attributes on them.
 */
export function useAlbumDrag(enabled:boolean,onDrop:(sourceId:string,targetId:string)=>void) {
 const drop=useRef(onDrop);
 useEffect(()=>{drop.current=onDrop;},[onDrop]);
 useEffect(()=>{
  if(!enabled)return;
  let drag:Drag|null=null,swallowClick=false;
  const cardAt=(x:number,y:number)=>document.elementFromPoint(x,y)?.closest<HTMLElement>("[data-album-id]")||null;
  function tick(){
   if(!drag?.active||!drag.ghost)return;
   const scroll=edgeScroll(drag.y,window.innerHeight);if(scroll)window.scrollBy(0,scroll);
   const {offsetWidth:width,offsetHeight:height}=drag.ghost;
   const left=Math.max(4,Math.min(window.innerWidth-width-4,drag.x-width/2)),top=Math.max(16,drag.y-(drag.touch?height+18:height/2));
   drag.ghost.style.transform=`translate3d(${left}px,${top}px,0)`;
   const found=cardAt(drag.x,drag.y),over=found&&found!==drag.card?found:null;
   if(over!==drag.over){
    drag.over?.removeAttribute("data-drop");drag.over=over;
    if(over)over.dataset.drop=`放開合併，共 ${Number(drag.card.dataset.albumCount)+Number(over.dataset.albumCount)} 張`;
   }
   drag.frame=requestAnimationFrame(tick);
  }
  function start(){
   if(!drag)return;
   clearTimeout(drag.timer);drag.active=true;drag.card.dataset.dragging="true";document.documentElement.classList.add("uri-album-dragging");
   window.getSelection()?.removeAllRanges();
   const ghost=document.createElement("div"),count=document.createElement("b"),photo=drag.card.querySelector<HTMLImageElement>("img.entry-photo");
   ghost.className="album-ghost";ghost.setAttribute("aria-hidden","true");count.textContent=`${drag.card.dataset.albumCount} 張`;
   if(photo){const image=document.createElement("img");image.src=photo.currentSrc||photo.src;image.alt="";ghost.appendChild(image);}
   ghost.appendChild(count);(drag.card.closest(".uri-app")||document.body).appendChild(ghost);drag.ghost=ghost;
   if(drag.touch)navigator.vibrate?.(15);
   tick();
  }
  function finish(commit:boolean){
   if(!drag)return;
   const done=drag;drag=null;clearTimeout(done.timer);cancelAnimationFrame(done.frame);
   // A committed drop lets the held photo shrink into the target; it removes itself.
   if(commit&&done.active&&done.over&&done.ghost)swallowGhost(done.ghost,done.over);else done.ghost?.remove();
   delete done.card.dataset.dragging;done.over?.removeAttribute("data-drop");document.documentElement.classList.remove("uri-album-dragging");
   if(!done.active)return;
   // The browser may still send a click for this press; it must not open the album.
   swallowClick=true;setTimeout(()=>{swallowClick=false;},60);
   if(commit&&done.over)drop.current(done.id,done.over.dataset.albumId!);
  }
  function down(event:PointerEvent){
   const target=event.target instanceof Element?event.target:null,card=target?.closest<HTMLElement>("[data-album-id]");
   if(drag||!target||!card||!event.isPrimary||event.button!==0)return;
   const control=target.closest("button,a,input,select,textarea");
   if(control&&!control.classList.contains("entry-cover"))return;
   const touch=event.pointerType!=="mouse";
   // Text stays selectable with a mouse.
   if(!touch&&target.closest(".entry-body"))return;
   drag={id:card.dataset.albumId!,card,pointer:event.pointerId,touch,x:event.clientX,y:event.clientY,startX:event.clientX,startY:event.clientY,active:false,over:null,ghost:null,timer:undefined,frame:0};
   if(touch)drag.timer=setTimeout(start,HOLD_MS);
  }
  function move(event:PointerEvent){
   if(!drag||event.pointerId!==drag.pointer)return;
   drag.x=event.clientX;drag.y=event.clientY;
   if(drag.active)return;
   const distance=Math.hypot(drag.x-drag.startX,drag.y-drag.startY);
   if(drag.touch){if(distance>TOUCH_SLOP)finish(false);}else if(distance>MOUSE_SLOP)start();
  }
  const up=(event:PointerEvent)=>{if(event.pointerId===drag?.pointer)finish(true);};
  const cancel=(event:PointerEvent)=>{if(event.pointerId===drag?.pointer)finish(false);};
  const touchMove=(event:TouchEvent)=>{if(drag?.active&&event.cancelable)event.preventDefault();};
  const touchStart=(event:TouchEvent)=>{if(event.touches.length>1)finish(false);};
  const menu=(event:Event)=>{if(drag?.touch)event.preventDefault();};
  const native=(event:Event)=>{if(event.target instanceof Element&&event.target.closest("[data-album-id]"))event.preventDefault();};
  const click=(event:Event)=>{if(swallowClick){swallowClick=false;event.preventDefault();event.stopPropagation();}};
  const key=(event:KeyboardEvent)=>{if(event.key==="Escape")finish(false);};
  const blur=()=>finish(false);
  document.addEventListener("pointerdown",down);window.addEventListener("pointermove",move);window.addEventListener("pointerup",up);window.addEventListener("pointercancel",cancel);
  window.addEventListener("touchstart",touchStart,{passive:true});window.addEventListener("touchmove",touchMove,{passive:false});
  window.addEventListener("contextmenu",menu);window.addEventListener("dragstart",native);window.addEventListener("click",click,true);window.addEventListener("keydown",key);window.addEventListener("blur",blur);
  return ()=>{
   finish(false);
   document.removeEventListener("pointerdown",down);window.removeEventListener("pointermove",move);window.removeEventListener("pointerup",up);window.removeEventListener("pointercancel",cancel);
   window.removeEventListener("touchstart",touchStart);window.removeEventListener("touchmove",touchMove);
   window.removeEventListener("contextmenu",menu);window.removeEventListener("dragstart",native);window.removeEventListener("click",click,true);window.removeEventListener("keydown",key);window.removeEventListener("blur",blur);
  };
 },[enabled]);
}
