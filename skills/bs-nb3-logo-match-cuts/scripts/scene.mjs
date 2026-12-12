export function makeScene(g,d){
 const {images,wrap,shadow,stroke,bg,text,mono,img}=g

 let choice=null,sheet=false
 const cell=(i,x,y,w,h)=>{
  img(i,x,y,w,h);const s=Math.min(w,h)*.59
  shadow(()=>img(d.dark[i]&&images[10]?10:9,x+(w-s)/2,y+h/2-s*.38,s,s*.76,'contain'),3,3,'#351b1022')
 }
 function nine(x,y,s){for(let i=0;i<9;i++)cell(i,x+i%3*s/3,y+Math.floor(i/3)*s/3,s/3,s/3)}
 return {motion:true,resume(){choice=null;sheet=false},act(i,t){if(i===2){sheet=!sheet;return}sheet=false;choice=wrap((choice??Math.floor(wrap(t/d.duration,1)*9))+(i?1:-1),9)},tap(){choice=null;sheet=!sheet},
  demo(t){choice=null;sheet=t>.82},
  contact(){nine(0,0,900)},portrait(t){cell(Math.min(8,Math.floor(t*9)),0,0,900,1600)},
  draw(t){
   const i=choice??Math.floor(wrap(t/d.duration,1)*9)
   bg(d.paper)
   if(sheet){
    for(let j=0;j<9;j++)cell(j,(j%3)*534,Math.floor(j/3)*300,534,300)
   }else{
    cell(i,0,0,1600,900)
    const ink=d.dark[i]?'#341d13':'#fffbf0'
    for(let j=0;j<4;j++){
     const x=j%2?1530:70,y=j>1?828:72,u=j%2?-1:1,v=j>1?-1:1
     stroke([[x+u*39,y],[x,y],[x,y+v*39]],ink,3)
    }
    mono(d.title.toUpperCase(),106,104,30,ink,'left',592)
    mono(String(i+1).padStart(2,'0')+' / 09',1480,104,26,ink,'right',379)
    text(d.labels[i],112,784,31,ink,'bold','left',704)
   }
  }}

}
