export function makeScene(g,d){
 const {images,io,tau,clamp,soft,at,alpha,shadow,rect,dot,stroke,bg,text,serif,mono,img,pill,arrow,star,link}=g

 let p=0,open=false
 const max=images.length-1
 const act=(i)=>{
  if(i===2){if(d.url)link(d.url);else open=!open;return}
  open=false;p=clamp(Math.round(p*max)+(i?1:-1),0,max)/max;io.goto?.(p)
 }
 return {act,scroll:r=>{p=clamp(r);open=false},demo:t=>{p=soft(t);open=t>.91},describe:()=>open?d.dish:d.steps[Math.round(p*max)],
  tap(x,y){if(open&&x>730&&y>235&&y<655){open=false;return}if(x<675&&y>690)act(2);else if(y>787&&x>795){p=clamp((x-848)/645);io.goto?.(p)}else act(x<650?0:1)},
  draw(){
   const f=p*max,i=Math.round(f),a=Math.floor(f),b=Math.min(max,a+1)
   bg(d.paper)
   img(a,660,0,940,900)
   alpha(soft(f-a),()=>img(b,660,0,940,900))
   const red=d.accent
   rect(0,0,670,900,0,d.paper)
   for(let j=0;j<30;j++)dot(667,30*j+9,16,d.paper)
   dot(96,91,34,red)
   for(let j=0;j<8;j++)at(96,91,j*tau/8,()=>stroke([[7,0],[26,0]],d.paper,3))
   serif(d.title,150,94,47,red,'left',450,'bold italic')
   mono(d.eyebrow,68,232,22,red,'left',520)
   serif(d.headline[0],59,330,102,red,'left',562,'bold')
   serif(d.headline[1],59,432,105,red,'left',570,'italic')
   stroke([[67,532],[593,532]],red+'55',2)
   text(d.steps[i],68,596,42,'#491e11','700','left',520)
   text(d.notes[i],68,656,28,'#69351e','400','left',536)
   pill(d.action,67,738,322,red,d.paper,29,84)
   arrow(442,779,.5*Math.PI,red,21)
   at(1436,146,-.1,()=>{star(0,0,110,red,17,.9);mono(d.stepLabel,0,-31,21,d.paper,'center',144);serif(String(i+1).padStart(2,'0'),0,23,71,d.paper,'center',142,'bold')})
   shadow(()=>rect(799,784,743,69,36,'#fff9efeb'),20,2)
   stroke([[850,819],[1491,819]],'#d3bd9d',4)
   if(p>0)stroke([[850,819],[850+p*641,819]],red,5)
   images.forEach((_,j)=>dot(850+641*j/max,819,j===i?15:8,j<=i?red:'#cfb99e'))
   if(open)at(1128,461,-.065,()=>{shadow(()=>rect(-347,-169,694,338,6,'#fff9e7'),38,18);rect(-330,-152,660,304,3,null,red,3);serif(d.dish,0,-49,71,red,'center',610,'bold italic');text(d.details,0,30,28,'#562615','500','center',579);text(d.price,0,93,32,red,'bold','center',550);text('×',288,-110,48,red,'normal','center')})
  }
 }

}
