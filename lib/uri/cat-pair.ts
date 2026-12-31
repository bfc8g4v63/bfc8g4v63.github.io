/* 兩隻貓一起追同一個游標又不重疊。第一隻永遠在右、第二隻永遠在左，所以不會交叉。
   先移動各自追的目標，讓貓自己走開；跑太快來不及時，再把畫面位置推開，保證任何一格都不重疊。 */
export type Point=[number,number];
export type Reach={left:number;right:number};
/* 引擎裡會用到的部分 */
export type Runner={pointer:number[];anchor:number[];camp:number[];pressedAt:number[];goesHome:boolean;scale:number;position:number[];chase:{spot:number[];home:number[]};step:(seconds:number,at:Point)=>void;jump:(at:Point)=>void};
const GAP=8;
/** 畫面上的位置：推到剛好不重疊，並留在畫面內。 */
export function settle(xs:Point,reach:[Reach,Reach],width:number):Point{
  const needs=reach[0].left+reach[1].right+GAP;let [a,b]=xs;const missing=needs-(a-b);
  if(missing>0){a+=missing/2;b-=missing/2;}
  const over=a+reach[0].right-width;if(over>0){a-=over;b=Math.min(b,a-needs);}
  const under=reach[1].left-b;if(under>0){b+=under;a=Math.max(a,b+needs);}
  return [a,b];
}
export class Pair {
  shift:Point=[0,0];private way=0;private widest=0;private last:Point|null=null;private cats:[Runner,Runner];private reachOf:(cat:Runner)=>Reach;
  constructor(cats:[Runner,Runner],reachOf:(cat:Runner)=>Reach){this.cats=cats;this.reachOf=reachOf;}
  jump(at:Point,width:number){
    this.shift=[0,0];this.way=0;this.widest=0;this.last=at;
    for(let i=0;i<3;i++){this.cats.forEach((cat,j)=>cat.jump([at[0]+this.shift[j],at[1]]));this.shift=this.goal(at,this.reach(),width);}
    this.cats.forEach((cat,j)=>cat.jump([at[0]+this.shift[j],at[1]]));
  }
  step(seconds:number,at:Point,width:number){
    const dx=this.last?at[0]-this.last[0]:0,far=this.last?Math.hypot(dx,at[1]-this.last[1]):0;this.last=at;
    if(far>1)this.way+=(dx/far-this.way)*(1-Math.exp(-seconds*10));
    this.cats.forEach((cat,i)=>cat.step(seconds,[at[0]+this.shift[i],at[1]]));
    const goal=this.goal(at,this.reach(),width),k=1-Math.exp(-seconds*12);
    this.shift=this.shift.map((old,i)=>{const by=goal[i]-old;if(Math.abs(by)<(this.home?9:4))return old;this.nudge(this.cats[i],by*k);return old+by*k;}) as Point;
  }
  /** 畫面上的位置 */
  places(width:number){const reach=this.reach();return{reach,xs:settle(this.cats.map(cat=>cat.position[0]) as Point,reach,width)};}
  private reach(){return this.cats.map(this.reachOf) as [Reach,Reach];}
  /** 目標移動了，但不是游標在動：貓照樣可以坐下和睡著。 */
  private nudge(cat:Runner,by:number){
    for(const key of ["pointer","anchor","camp","pressedAt"] as const)cat[key]=[cat[key][0]+by,cat[key][1]];
    cat.chase.spot=[cat.chase.spot[0]-by/cat.scale,cat.chase.spot[1]];
  }
  private get home(){return this.cats.every(cat=>cat.goesHome);}
  /** 兩隻各自要讓開多少。靠近畫面邊緣時由裡面那隻讓，奔跑時由後面那隻讓，休息時各讓一半。 */
  private goal(at:Point,reach:[Reach,Reach],width:number):Point{
    const {home}=this,free=this.cats.map((cat,i)=>home?cat.chase.home[0]*cat.scale:cat.position[0]-at[0]-this.shift[i]);
    /* 休息時記住最寬的姿勢，才不會一坐下就又站起來挪位子 */
    const needs=reach[0].left+reach[1].right+GAP+2;this.widest=home?Math.max(this.widest,needs):needs;
    const room=this.widest+24,side=at[0]>width-room?1:at[0]<room?-1:home?0:this.way;
    const missing=Math.max(0,this.widest-(free[0]-free[1]));
    return [missing*(1-side)/2,-missing*(1+side)/2];
  }
}
