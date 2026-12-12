export function makeScene(g,d){
 const {images,clamp,wrap,at,shadow,rect,clip,dot,stroke,bg,text,serif,mono,img,arrow,star}=g

 let current=-1
 const act=i=>{current=i===2?-1:current===-1?(i?0:3):wrap(current+(i?1:-1),4)}
 function panel(i,x,y,size){
  const r=size*.038
  clip(x,y,size,size,r,()=>img(i,x,y,size,size))
  rect(x,y,size,size,r,null,'#4c2918',size*.01)
  const b=size*.14
  rect(x+size*.064,y+size*.795,size*.872,b,b/2,'#fffceb','#4c2918',size*.006)
  text(d.lines[i],x+size*.5,y+size*.867,size*.059,'#3f2317','bold','center',size*.77)
 }
 return {act,describe:()=>current<0?d.sub:d.lines[current],tap(x,y){if(current<0&&x>665)current=(x>1090?1:0)+(y>450?2:0);else act(x<585?2:1)},
  demo(t){current=t<.235||t>.868?-1:clamp(Math.floor((t-.235)*6.3),0,3)},
  exportPanel(i){bg(d.paper);panel(i,356,6,888);if(i===2&&images[4]){rect(1022,115,179,301,17,'#39281d');img(4,1029,122,165,287,'contain')}},
  draw(){
   bg(d.paper)
   mono(d.kicker,65,93,24,d.accent,'left',557)
   const ink='#412214'
   at(311,246,-.066,()=>{
    star(-159,-24,87,d.accent,13,.83)
    text(d.title,-158,-23,37,'#fff4dd','bold','center',140)
    stroke([[-36,-25],[281,-25]],ink,3)
    arrow(276,-25,0,ink,12)
   })
   serif(d.head[0],58,398,116,ink,'left',553,'bold')
   serif(d.head[1],58,522,139,d.accent,'left',564,'bold italic')
   text(d.sub,68,682,32,ink,'500','left',533)
   for(let i=0;i<4;i++){dot(94+i*53,793,16,current===i||current===-1?d.accent:null,d.accent,3)}
   if(current<0){for(let i=0;i<4;i++)panel(i,677+(i%2)*427,31+(i>>1)*426,410)}
   else panel(current,683,32,834)
   if(images[4]&&(current===2||current===-1)){
    const x=current===2?603:574,y=current===2?613:654
    at(x,y,-.11,()=>{shadow(()=>rect(-78,-137,156,274,24,'#362413'),24,15);clip(-71,-128,142,256,18,()=>img(4,-71,-128,142,256,'contain'))})
   }
  }}

}
