export function makeScene(g,d){
 const {c,images,io,tau,clamp,soft,wrap,alpha,rect,dot,grad,text,serif,mono,arrow}=g

 let yaw=.5,dragX=0,initial=0,dusk=false,switched=-10,manual=null
 const limit=p=>d.wrap?wrap(p,1):clamp(p,.32,.68)
 function act(k,t){if(k===2){manual=null;dusk=!dusk;switched=t}else yaw=limit(yaw+(k?1:-1)*.092)}
 function project(i){
  const a=images[i],width=a.width,h=a.height
  const span=d.wrap?Math.PI*2:Math.PI*1.27
  const lens=d.wrap?620:360
  for(let j=0;j<1600;j+=4){
   const angle=Math.atan((j-800)/lens),next=Math.atan((j+4-800)/lens)
   const u=yaw+angle/span,du=(next-angle)/span
   const w=Math.max(.03,du*width)
   let sx=(d.wrap?wrap(u,1):clamp(u,0,1-du))*width
   if(sx+w>width)sx=width-w
   const visible=Math.min(1,1/Math.sqrt(1+.15*((j-800)/lens)**2))*h
   c.drawImage(a,sx,(h-visible)/2,w,visible,j,0,4.5,900)
  }
 }
 return {act,drag:true,describe:()=>d.views[+dusk],tap(x,y,t){if(y>678)act(2,t);else if(x<187||x>1415)act(x<800?0:1,t)},
  point(x,y,type,held){if(type==='down'){initial=yaw;dragX=x}
   if(held&&type==='move')yaw=limit(initial+(dragX-x)/2900)},
  demo(t){yaw=.5+.11*Math.sin(t*tau);manual=soft((t-.4)/.17);dusk=t>.5},
  draw(t){
   const p=soft((t-switched)/.72),m=manual??(io.reduced?.()?+dusk:dusk?p:1-p)
   if(m<1)project(0)
   alpha(m,()=>project(1))
   rect(0,0,1600,900,0,grad(0,0,0,900,'#27140273','#39220900','#3c240900','#2614067a'))
   serif(d.title,59,89,70,'#fff8e5','left',810,'italic');mono(d.label,1532,82,24,'#fff8e5','right',463)
   for(let i=0;i<2;i++){dot(i?1518:82,466,43,'#ffffedf0');arrow(i?1518:82,466,i?0:Math.PI,'#523419',17)}
   text(d.note,60,829,26,'#fff9e9','500','left',468)
   rect(574,744,452,94,47,'#fff8e7')
   d.views.forEach((s,j)=>{if(j===+dusk)rect(582+218*j,752,218,78,42,'#662f12')
    text(s,691+218*j,792,27,j===+dusk?'#fff9eb':'#643b22','600','center',186)})
  }}

}
