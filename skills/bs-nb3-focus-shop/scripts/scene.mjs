export function makeScene(g,d){
 const {c,tau,clamp,wrap,layer,alpha,shadow,rect,clip,dot,stroke,bg,text,serif,mono,img,pill,link}=g

 let selected=0,open=false
 const n=d.products.length
 const choose=i=>{selected=wrap(i,n);open=false}
 function act(i){if(i===2){const url=d.products[selected][3];if(url)link(url);else open=!open}else choose(selected+(i?1:-1))}
 return {act,describe:()=>d.products[selected][0],
  demo(t){selected=Math.min(n-1,Math.floor(t*n));open=t>.9},
  tap(x,y){if(open&&x>1080&&x<1245&&y>460&&y<592){open=false;return}if(y>710){if(x>1130)act(2);else act(x<600?0:1);return}
   const pin=d.products.findIndex(([,,,,a,b,,height])=>Math.hypot(x-a*1600,y-clamp((b-height)*1062-206,66,625))<64)
   const scores=d.products.map(([,,,,cx,cy,rx,ry])=>Math.hypot((x/1600-cx)/rx,((y+174)/1062-cy)/ry))
   const idx=pin>=0?pin:scores.indexOf(Math.min(...scores))
   if(selected===idx)open=!open;else choose(idx)
  },
  draw(){
   const [name,note,price,,cx,cy,rx,ry]=d.products[selected],x=cx*1600,y=cy*1062-174
   bg(d.paper)
   // One fixed photo with a locally sharp selection. The optical depth is illustrative.
   const photo=()=>img(0,0,-174,1600,1062,'stretch')
   clip(0,0,1600,710,0,()=>{
    layer(()=>{c.filter='blur(9px)';img(0,-12,-181,1624,1076,'stretch')})
    for(let j=4;j>=0;j--)alpha(j===0?1:.3,()=>layer(()=>{
     c.beginPath();c.ellipse(x,y,1600*rx+j*15,1062*ry+j*15,0,0,tau);c.clip();photo()
    }))
    d.products.forEach(([,,,,a,b,,height],i)=>{
     const tx=a*1600,ty=clamp((b-height)*1062-206,66,625)
     shadow(()=>dot(tx,ty,31,i===selected?'#fbe68d':'#fffcf4','#fff',3),15,2)
     text(String(i+1).padStart(2,'0'),tx,ty,23,'#211c13','bold','center')
     if(i===selected)dot(tx,ty,42,null,'#fff',2)
    })
   })
   rect(0,710,1600,190,0,d.paper)
   serif(d.title,60,787,48,'#4f3825','left',340,'italic')
   mono(d.eyebrow,61,840,20,'#76583b','left',344)
   stroke([[453,752],[453,858]],'#c8b9a6',2)
   serif(name,508,781,56,'#30221a','left',497)
   text(price,509,841,26,'#725a40','400','left',470)
   pill(d.action,1170,761,350,'#34261d','#fff7ee',28,85)
   if(open){shadow(()=>rect(382,468,847,196,23,d.paper),45,9);serif(name,430,534,48,'#392417','left',675);text(note,430,602,29,'#533e2d','400','left',716);text('×',1164,522,43,'#38271c')}
  }}

}
