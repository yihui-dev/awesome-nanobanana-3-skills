export function makeScene(g,d){
 const {c,images,clamp,wrap,layer,shadow,clip,dot,path,stroke,img}=g

 const pieces=[
  [[635,443],[884,443],[758,603]],
  [[635,443],[691,313],[898,443]],
  [[830,443],[994,272],[994,443]],
  [[996,272],[1127,341],[996,357]],
  [[635,443],[487,375],[552,486]],
  [[744,389],[630,181],[867,367]],
  [[746,390],[963,425],[759,557]]
 ]
 const n=images.length>1?images.length-1:pieces.length+1
 let hold=null,origin=0,demoAt=null
 function frame(t){
  if(hold!==null)return hold
  const phase=wrap(demoAt??((t-origin)/d.duration),1)
  return clamp(Math.floor((phase<.66?phase/.6:(1-phase)/.28)*n),0,n-1)
 }
 function act(i,t){if(i===2){hold=null;origin=t}else hold=wrap(frame(t)+(i?1:-1),n)}
 function render(f){
  img(0,0,0,1600,900)
  const [x,y,w,h]=d.bounds
  clip(x*1600,y*900,w*1600,h*900,0,()=>{
   if(images.length>1){img(f+1,x*1600,y*900,w*1600,h*900,'contain');return}
   layer(()=>{
    c.translate((x+w/2)*1600,(y+h/2)*900)
    c.scale(1600*w/850,900*h/555);c.translate(-800,-415)
    pieces.forEach((q,i)=>{
     const placed=f>i,dx=placed?0:Math.cos(2*Math.PI*i/7)*241,dy=placed?0:Math.sin(2*Math.PI*i/7)*102
     const points=q.map(([a,b])=>[a+dx,b+dy])
     shadow(()=>path(points,d.colors[i],'#93361436',2),8,6,'#65291344',4)
     if(i===2)dot(951+dx,364+dy,9,'#391f15')
    })
    if(f>=n-1){for(let i=0;i<2;i++){const x=742+i*62;stroke([[x,562],[x-22,634],[x+12,634]],'#a03d19',8)}}
   })
  })
 }
 return {motion:true,resume(t){if(hold!==null){origin=t-hold/n*.6*d.duration;hold=null}},act,tap:(x,y,t)=>act(x>800?1:0,t),frameCount:n,renderFrame:render,demo:t=>{demoAt=t},draw:t=>render(frame(t))}

}
