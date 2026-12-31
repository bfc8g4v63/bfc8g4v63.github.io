export function orderAlbumPhotos(photos:string[],cover:string|null):string[] {
 const chosen=cover&&photos.includes(cover)?cover:photos[0];
 return chosen?[chosen,...photos.filter(id=>id!==chosen)]:[];
}
export function stepAlbumIndex(index:number,direction:number,count:number):number {
 if(count<=0)return 0;
 return ((index+direction)%count+count)%count;
}
export function albumSwipe(dx:number,dy:number):number {
 return Math.abs(dx)>=50&&Math.abs(dx)>Math.abs(dy)*1.3?(dx<0?1:-1):0;
}
export const ALBUM_TEXT_LIMIT=2000;
// The target keeps its own words first; null means the joined text would be cut off.
export function mergeAlbumText(target:string,source:string):string|null {
 const text=[target.trim(),source.trim()].filter(Boolean).join("\n\n");
 return text.length<=ALBUM_TEXT_LIMIT?text:null;
}
// Speed for scrolling the page while an album is held near the top or bottom edge.
export function edgeScroll(y:number,height:number):number {
 const zone=Math.min(90,height*.15);
 return y<zone?-(zone-y)/6:y>height-zone?(y-height+zone)/6:0;
}
