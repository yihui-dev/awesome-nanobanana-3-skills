export function makeScene(g,d){
 const {c,tau,wave,wrap,seed,at,shadow,rect,stroke,bg,text,serif,mono,img,arrow}=g

 let offset=0,beat=0,reference=null
 const act=(i,t)=>{beat=i?wrap(beat+1,4):0;offset=beat/4-t/d.duration}
 function art(t){
  const p=reference??wrap(t/d.duration+offset,1),x=wave(p),s=Math.sin(tau*p),red=d.accent
  bg(d.paper)
  for(let j=0;j<17;j++)rect(1050+j*45-104*x,0,2,900,0,'#ec621d18')
  at(760,389,-.14,()=>{
   c.scale(1,1.48);text(d.headline,-90+203*x,0,579,red,'italic 900','center',1559,'Arial Black, Arial, sans-serif')
  })
  at(801,479,-.24+.032*s,()=>{
   shadow(()=>img(0,-502,-338,1030,691,'contain'),41,39,'#70240552',6)
  })
  for(let j=0;j<3;j++)stroke([[163+72*j,591-16*j],[277+121*j+59*x,565-33*j]],red,10-2*j)
  text(d.sub,92+44*s,667,97,'#332118','italic 900','left',704,'Arial Black, Arial, sans-serif')
  text(d.brand,61,67,44,'#291d16','italic 900','left',627)
  rect(1080,40,472,62,8,d.paper);mono(d.label,1532,73,24,'#291d16','right',429)
  stroke([[65,777],[1533,777]],'#362417',2)
  serif(d.signature,66,836,43,'#2c1d17','left',815,'italic')
  for(let i=0;i<41;i++)rect(1168+i*9,804,2+4*seed(i),52,0,'#32231a')
  arrow(1074+12*s,829,0,'#32231a',25)
 }
 return {motion:true,act,demo:t=>{reference=t},tap:(x,y,t)=>act(1,t),draw:art}

}
