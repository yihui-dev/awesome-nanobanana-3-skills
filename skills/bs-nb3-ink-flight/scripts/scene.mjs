export function makeScene(g,d){
 const {c,images,io,tau,soft,wrap,seed,layer,alpha,rect,clip,dot,stroke,grad,bg,serif,mono,img}=g

 let start=0,shot=0,manual=null
 function act(i,t){shot=i?wrap(shot+1,4):0;start=t-shot*d.duration/4}
 const layerAt=(i,depth,rise,px,py)=>{
  const a=images[i],focal=1000,s=focal/depth
  const w=(i===0?4290:i===1?3080:2025)*s,h=w*a.height/a.width
  const left=800-w/2-px*s,top=450+(rise-py)*s-h*.5
  img(i,left,top,w,h,'stretch')
 }
 return {act,motion:true,tap:(x,y,t)=>act(x>800?1:0,t),demo:p=>{manual=p},
  draw(t){
   const p=manual??(io.reduced?.()&&start===0?.88:wrap((t-start)/d.duration,1))
   bg(grad(0,0,1100,900,'#fcf6e8','#f2ecd9','#fffaf0'))
   const k=soft(p),z=k*805,px=186*Math.sin(k*Math.PI)*Math.sin(3.88*k),py=32*k
   const show=soft(p*3.47)
   dot(1396-29*k,179,80,d.sun)
   layer(()=>{
    if(show<1){c.beginPath();for(let j=0;j<=144;j++){const a=tau*j/144,R=(1+.045*Math.sin(a*13)+.027*Math.sin(a*29))*1160*Math.sqrt(show);c.lineTo(800+R*Math.cos(a),450+.85*R*Math.sin(a))}c.clip()}
    layerAt(0,2450-z,190,px,py)
    bg(grad(0,230,0,896,'#fff6e100','#fff7e9a4','#f5f2e4'))
    layerAt(1,1790-z,204,px,py)
    bg(grad(0,390,0,894,'#f6efde00','#fff8ece8'))
    layerAt(2,1585-z*.65,180,px,py)
   })
   for(let i=0;i<4100;i++)dot(1600*seed(i),900*seed(7300+i),.6+seed(581+i),'#7356350f')
   for(let j=0;j<5;j++){
    const x=1355-1141*k+j*38,y=137+42*Math.sin(j*2.44)+27*k
    const v=6*Math.sin(p*58+j);stroke([[x-10,y-v],[x,y+2],[x+10,y-v]],'#343d37',2)
   }
   const ink='#273c32'
   alpha(soft((p-.42)*4.8),()=>{
    mono(d.kicker,793,101,25,ink,'center',930)
    serif(d.title,800,236,145,ink,'center',1316,'italic')
    mono(d.author,782,364,24,ink,'center',424)
    rect(1010,336,54,54,4,d.sun);serif(d.mark,1036,364,28,'#fff1da','center',42)
   })
  }}

}
