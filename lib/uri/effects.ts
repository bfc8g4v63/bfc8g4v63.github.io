/* 우리相簿特效：不需要任何動畫套件。每個函式都回傳 destroy()，請在 useEffect 的清除函式裡呼叫。
   使用者開啟「減少動態」時，會直接跳到結果。 */
type Pose={x:number;y:number;r:number;s:number;o:number};
type Key=keyof Pose;
type Go={k?:number;d?:number;delay?:number;v?:Partial<Pose>};
export type Mover=Pose&{paint:()=>void;stop:()=>void;to:(goal:Partial<Pose>,go?:Go)=>Promise<void>;onpaint?:()=>void};
export const calm=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
export const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v));
export const wait=(ms:number)=>calm()?Promise.resolve():new Promise<void>(r=>setTimeout(r,ms));
export function bag(){const c=new AbortController();return{on:<K extends keyof HTMLElementEventMap>(t:HTMLElement|Window,n:K,f:(e:HTMLElementEventMap[K])=>void,o:AddEventListenerOptions={})=>t.addEventListener(n,f as EventListener,{...o,signal:c.signal}),off:()=>c.abort()};}

/* 彈簧從目前位置出發，隨時可以被手指接住 */
export function mover(el:HTMLElement,init:Partial<Pose>={}):Mover{
  const run:Partial<Record<Key,()=>void>>={};
  const end=(p:Key)=>{const stop=run[p];delete run[p];stop?.();};
  const m:Mover={x:0,y:0,r:0,s:1,o:1,...init,
    paint(){el.style.transform=`translate(${m.x}px,${m.y}px) rotate(${m.r}deg) scale(${m.s})`;el.style.opacity=String(m.o);m.onpaint?.();},
    stop(){(Object.keys(run) as Key[]).forEach(end);},
    async to(goal,{k=260,d=24,delay=0,v={}}={}){
      if(calm()){m.stop();Object.assign(m,goal);m.paint();return;}
      await Promise.all((Object.entries(goal) as [Key,number][]).map(([p,target])=>{end(p);return new Promise<void>(done=>{
        const near=p==="s"||p==="o"?.003:.4,from=performance.now()+delay*1000;let speed=v[p]||0,last=from,id=0;
        const step=(now:number)=>{if(now>from){let left=Math.min((now-last)/1000,.25);last=now;
            while(left>0){const h=Math.min(left,1/240);speed+=(k*(target-m[p])-d*speed)*h;m[p]+=speed*h;left-=h;}
            if(Math.abs(target-m[p])<near&&Math.abs(speed)<near*20){m[p]=target;m.paint();delete run[p];return done();}m.paint();}
          id=requestAnimationFrame(step);};
        run[p]=()=>{cancelAnimationFrame(id);done();};id=requestAnimationFrame(step);});}));}};
  m.paint();return m;}
/* 放開瞬間的速度：手指停住超過 50ms 就算沒有速度 */
export function tracker(){let l={t:0,x:0,y:0,vx:0,vy:0};return{add(e:PointerEvent){const t=performance.now(),dt=Math.max(t-l.t,8);l={t,x:e.clientX,y:e.clientY,vx:l.t?(e.clientX-l.x)/dt*1000:0,vy:l.t?(e.clientY-l.y)/dt*1000:0}},get:()=>performance.now()-l.t>50?{x:0,y:0}:{x:clamp(l.vx,-3000,3000),y:clamp(l.vy,-3000,3000)}}}

export function burst(x:number,y:number,{n=22,dist=130,size=9,len=size}:{n?:number;dist?:number;size?:number;len?:number}={}){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const cols=['#c1efe1','#ffd88a','#ff9aa8','#b9a5ff','#fff'];
  for(let i=0;i<n;i++){const b=document.createElement('i'),line=len>size,a=i/n*360+(line?0:Math.random()*20),r=dist*(line?1:.5+Math.random()*.6);b.className='fx-bit';b.setAttribute('aria-hidden','true');b.style.cssText=`position:fixed;left:0;top:0;z-index:1100;pointer-events:none;border-radius:9px;width:${len}px;height:${size}px;background:${cols[i%5]}`;document.body.appendChild(b);
    const at=(q:number,s:number)=>`translate(${x-len/2}px,${y-size/2}px) rotate(${a}deg) translateX(${q}px) scale(${s})`;
    b.animate([{transform:at(dist*.15,1),opacity:1},{transform:at(r,.2),opacity:0}],{duration:line?420:750,easing:'cubic-bezier(.23,1,.32,1)'}).onfinish=()=>b.remove()}}

/* 點擊火花：filter(event) 決定哪些點擊要有火花 */
export function clickSparks(root:HTMLElement|Window,filter:(e:MouseEvent)=>boolean=()=>true){const{on,off:destroy}=bag();on(root,'click',e=>{if((e.clientX||e.clientY)&&filter(e))burst(e.clientX,e.clientY,{n:10,dist:46,size:3,len:14})});return{destroy}}

/* 照片堆疊：els 是疊在 root 裡、絕對定位的照片，root 需設 touch-action:pan-y。
   poses 是每一層的位置；intro 會讓照片先飛進來；拖動過後的那一次點擊會被擋下，不會誤開相簿 */
type StackOptions={poses?:Partial<Pose>[];intro?:boolean;keys?:boolean;onChange?:(index:number)=>void};
export function photoStack(root:HTMLElement,els:HTMLElement[],{poses,intro=false,keys=false,onChange}:StackOptions={}){
  const{on,off}=bag(),all=els.map(e=>({e,m:mover(e)}));type Card=typeof all[number];
  let order=[...all],g:{c:Card;id:number;sx:number;sy:number;px:number;py:number;v:ReturnType<typeof tracker>}|null=null,dead=false,moved=false;
  const rest=(i:number):Partial<Pose>=>poses?{x:0,y:0,r:0,s:1,o:1,...poses[Math.min(i,poses.length-1)]}:{x:0,y:-i*7,r:[-3,6,-9,11][i]??0,s:1-Math.min(i,4)*.045,o:i<4?1:0};
  const z=()=>order.forEach((c,i)=>{c.e.style.zIndex=String(order.length+1-i);});
  async function next(dir=1,v?:{x:number;y:number}){const c=order[0];if(order.length<2)return;order=[...order.slice(1),c];z();order.slice(0,-1).forEach((o,i)=>o.m.to(rest(i)));c.e.style.zIndex=String(order.length+2);onChange?.(els.indexOf(order[0].e));
    void c.m.to({x:dir*root.offsetWidth*.62,r:dir*18},{k:300,d:30,v});await wait(230);if(dead)return;z();if(g?.c!==c)void c.m.to(rest(order.indexOf(c)),{k:240,d:28});}
  z();all.forEach((c,i)=>{const p=rest(i);Object.assign(c.m,p);
    if(intro&&!calm()){const q=i/all.length*6.28+3.6;Object.assign(c.m,{x:Math.cos(q)*innerWidth*.6,y:Math.sin(q)*500,r:(p.r||0)+(i%2?70:-70),s:1.4,o:0});c.m.paint();void c.m.to(p,{k:70,d:14,delay:(all.length-1-i)*.12});}else c.m.paint();});
  on(root,"pointerdown",e=>{moved=false;const c=order[0];if(g||e.button||order.length<2||!c.e.contains(e.target as Node))return;c.m.stop();g={c,id:e.pointerId,sx:e.clientX-c.m.x,sy:e.clientY-c.m.y,px:e.clientX,py:e.clientY,v:tracker()};g.v.add(e);if(e.pointerType==="mouse")e.preventDefault();});
  on(root,"pointermove",e=>{if(g?.id!==e.pointerId)return;g.v.add(e);if(!moved){if(Math.hypot(e.clientX-g.px,e.clientY-g.py)<6)return;moved=true;g.c.e.setPointerCapture(e.pointerId);}const m=g.c.m;m.x=e.clientX-g.sx;m.y=e.clientY-g.sy;m.r=(rest(0).r||0)+(m.x-(rest(0).x||0))*.06;m.paint();});
  const up=(e:PointerEvent)=>{if(g?.id!==e.pointerId)return;const{c,v}=g;g=null;const q=v.get(),x=c.m.x-(rest(0).x||0),far=Math.min(90,root.offsetWidth*.3),back=Math.sign(q.x)===-Math.sign(x)&&Math.abs(q.x)>200;
    if(e.type==="pointerup"&&moved&&!back&&(Math.abs(x)>far||Math.abs(q.x)>600&&Math.abs(x)>16))void next(Math.sign(x),q);else void c.m.to(rest(0),{k:320,d:26,v:q});};
  on(root,"pointerup",up);on(root,"pointercancel",up);on(root,"pointerleave",e=>{if(!moved)up(e);});
  on(root,"click",e=>{if(moved){moved=false;e.preventDefault();e.stopPropagation();}},{capture:true});
  if(keys)on(root,"keydown",e=>{const d=({ArrowRight:1,ArrowLeft:-1} as Record<string,number>)[e.key];if(d&&e.target===root){e.preventDefault();void next(d);}});
  return{next,destroy(){dead=true;off();all.forEach(c=>{c.m.stop();c.e.style.transform=c.e.style.opacity=c.e.style.zIndex="";});}};}

/* 全息卡片：card 內需有 .foil>i 與 .shine 兩層（樣式見 fx.css） */
export function holoCard(stage:HTMLElement,card:HTMLElement,home={x:0,y:0},turn=1){const{on,off}=bag(),foil=card.querySelector<HTMLElement>('.foil')!,band=foil.firstElementChild as HTMLElement,shine=card.querySelector<HTMLElement>('.shine')!,m=mover(document.createElement('i'),home);
  m.onpaint=()=>{card.style.transform=`rotateX(${-m.y*26*turn}deg) rotateY(${m.x*30*turn}deg)`;band.style.transform=`translate(${m.x*24}%,${m.y*24}%)`;shine.style.transform=`translate(${m.x*30}%,${m.y*30}%)`;foil.style.opacity=String(clamp(.16+Math.hypot(m.x,m.y)*.75,0,.6));};m.paint();
  const aim=(e:PointerEvent)=>{const b=stage.getBoundingClientRect();m.to({x:clamp((e.clientX-b.left-b.width/2)/card.offsetWidth,-.5,.5),y:clamp((e.clientY-b.top-b.height/2)/card.offsetHeight,-.5,.5)},{k:220,d:22})},rest=()=>m.to(home,{k:60,d:10});
  on(stage,'pointermove',aim);on(stage,'pointerdown',aim);on(stage,'pointerleave',rest);on(stage,'pointercancel',rest);return{destroy(){off();m.stop();card.style.transform='';}};}

/* 合併：放開時手上的照片縮進目標相簿；伺服器確認合併後，封面彈一下並迸出光點 */
const spot=(card:HTMLElement)=>card.querySelector<HTMLElement>(".entry-cover,.memory-photo-placeholder")||card;
export function swallowGhost(ghost:HTMLElement,target:HTMLElement){const a=ghost.getBoundingClientRect(),b=spot(target).getBoundingClientRect(),m=mover(ghost,{x:a.left,y:a.top});
  void Promise.race([m.to({x:b.left+b.width/2-a.width/2,y:b.top+b.height/2-a.height/2,s:.1,r:200,o:.2},{k:210,d:28}),wait(320)]).then(()=>{m.stop();ghost.remove();});}
export function celebrateMerge(card:HTMLElement|null){if(!card)return;const el=spot(card),b=el.getBoundingClientRect(),m=mover(el,{s:calm()?1:1.12});burst(b.left+b.width/2,b.top+b.height/2);void m.to({s:1},{k:380,d:12}).then(()=>{el.style.transform=el.style.opacity="";});}

/* 網站既有的相簿檢視器用：照片從縮圖長大、縮回縮圖、往下拖曳關閉 */
const fit=(img:HTMLElement,thumb:HTMLElement)=>{const a=img.getBoundingClientRect(),b=thumb.getBoundingClientRect();return{x:b.left+b.width/2-a.left-a.width/2,y:b.top+b.height/2-a.top-a.height/2,s:Math.max(b.width/a.width,b.height/a.height)};};
const clear=(el:HTMLElement)=>{el.style.transform=el.style.opacity="";};
export async function growFrom(img:HTMLImageElement,thumb:HTMLElement){if(calm())return;
  if(!img.complete)await Promise.race([img.decode().catch(()=>{}),wait(400)]);if(!img.isConnected||!img.offsetWidth)return;
  const m=mover(img,fit(img,thumb));await m.to({x:0,y:0,s:1},{k:230,d:25});if(img.isConnected)clear(img);}
export async function shrinkTo(img:HTMLElement|null,thumb:HTMLElement|null,viewer:HTMLElement){if(calm()||!img?.offsetWidth)return;
  const now=new DOMMatrix(getComputedStyle(img).transform);clear(img);viewer.animate([{backgroundColor:"transparent"}],{duration:220,fill:"forwards",easing:"ease-out"});
  viewer.querySelectorAll<HTMLElement>(".album-viewer-head,.album-filmstrip,.viewer-arrow").forEach(e=>e.animate([{opacity:0}],{duration:120,fill:"forwards"}));
  const goal=thumb?fit(img,thumb):{x:0,y:innerHeight*.4,s:.6},m=mover(img,{x:now.e,y:now.f,s:now.a||1});
  await Promise.race([m.to({...goal,...(thumb?{}:{o:0})},{k:300,d:32}),wait(420)]);m.stop();}
export function pullDown(stage:HTMLElement,image:()=>HTMLElement|null,close:()=>void){const{on,off}=bag();let g:{id:number;x:number;y:number;live:boolean;m:Mover|null;v:ReturnType<typeof tracker>}|null=null,fingers=0;
  /* 雙指放大後交還給瀏覽器平移，沒放大時才由我們接手直向拖曳 */
  const zoomed=()=>(window.visualViewport?.scale||1)>1.02,mode=()=>{stage.style.touchAction=zoomed()?"auto":"pinch-zoom";};mode();window.visualViewport?.addEventListener("resize",mode);
  on(stage,"pointerdown",e=>{fingers++;if(fingers>1){const m=g?.m;g=null;void m?.to({x:0,y:0,s:1});return;}if(e.button||zoomed()||(e.target as Element).closest("button"))return;g={id:e.pointerId,x:e.clientX,y:e.clientY,live:false,m:null,v:tracker()};g.v.add(e);if(e.pointerType==="mouse")e.preventDefault();});
  on(window,"pointermove",e=>{if(g?.id!==e.pointerId)return;g.v.add(e);const dx=e.clientX-g.x,dy=e.clientY-g.y;if(!g.live){if(Math.hypot(dx,dy)<10)return;const img=image();if(!img||dy<Math.abs(dx)){g=null;return;}g.live=true;g.m=mover(img);}
    const m=g.m!;m.x=dx;m.y=Math.max(dy,dy*.2);m.s=1-Math.min(.35,Math.max(0,dy)/1000);m.paint();});
  const up=(e:PointerEvent)=>{fingers=Math.max(0,fingers-1);if(g?.id!==e.pointerId)return;const{m,live,v,y}=g;g=null;if(!live||!m)return;const q=v.get();if(e.type==="pointerup"&&(e.clientY-y>110||q.y>700))close();else void m.to({x:0,y:0,s:1},{k:320,d:28,v:q}).then(()=>{const img=image();if(img&&!g)clear(img);});};
  on(window,"pointerup",up);on(window,"pointercancel",up);
  return{destroy(){off();window.visualViewport?.removeEventListener("resize",mode);stage.style.touchAction="";g?.m?.stop();}};}
