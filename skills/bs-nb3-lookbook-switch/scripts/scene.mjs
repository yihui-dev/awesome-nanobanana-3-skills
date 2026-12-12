export function makeScene(g,d){
 const {images,clamp,wrap,rect,clip,dot,stroke,bg,text,serif,mono,img,pill,arrow}=g

 let index=0,other=1,compare=false
 function act(i){if(i===2){compare=!compare;return}const old=index;index=wrap(index+(i?1:-1),images.length);if(index===other)other=old}
 const n=images.length
 function portrait(i,x,y,w,h){clip(x,y,w,h,0,()=>img(i,x,y,w,h,'cover',.5,0))}
 return {act,describe:()=>d.looks[index]+(compare?' / '+d.looks[other]:''),
  tap(x,y){if(compare){act(x>1200&&y<200?2:x<800?0:1);return}if(x<606&&y>=524&&y<=667){let j=clamp(Math.floor((x-57)/(490/n)),0,n-1);if(j===other)other=index;index=j}
   else if((x<600&&y>678)||x>1460&&y<162)act(2);else act(x<800?0:1)},
  demo(t){index=Math.floor(t*n)%n;compare=t>.51;other=wrap(index-1,n)},
  draw(){
   bg(d.paper)
   if(compare){
    for(let j=0;j<2;j++){
     const i=j?index:other,x=802*j
     portrait(i,x,0,798,900)
     rect(x+45,786,397,67,0,'#fffcf1eb')
     text(d.looks[i],x+69,820,30,'#382b20','500','left',334)
    }
    pill(d.single,1263,45,284,'#fffaf1','#221d17')
    return
   }
   portrait(index,628,0,972,900)
   const ink='#362c22'
   serif(d.title,65,92,52,ink,'left',493,'italic')
   mono(d.eyebrow,70,272,22,'#946442','left',475)
   serif(d.looks[index],62,373,91,ink,'left',521)
   stroke([[69,452],[550,452]],'#bfae95',2)
   mono((index+1).toString().padStart(2,'0')+'   /   '+String(n).padStart(2,'0'),69,506,23,ink)
   d.colors.forEach((col,i)=>{
    const x=55+(i+.5)*(490/n),r=Math.min(39,182/n)
    dot(x,597,r,col,'#87654340',1);if(i===index)dot(x,597,r+9,null,ink,3)
    if(d.striped?.includes(i))clip(x-r,597-r,2*r,2*r,r,()=>{for(let y=-35;y<38;y+=16)stroke([[x-r,597+y],[x+r,597+y]],ink,4)})
   })
   pill(d.compare,70,702,312,ink,d.paper,27,75)
   text(d.disclaimer,70,845,21,'#5b5245','400','left',495)
   dot(1514,450,47,'#fff9eeed');arrow(1514,450,0,ink,19)
  }}

}
