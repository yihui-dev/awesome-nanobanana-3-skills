export function makeScene(g,d){
 const {c,clamp,mix,wave,wrap,seed,alpha,shadow,rect,dot,stroke,grad,bg,text,serif,mono,img}=g

 let weather=.05
 const act=k=>{weather=k*.5}
 const [vx,vy]=d.vanish
 function sky(x){const j=d.skyline.findIndex(q=>q[0]>=x);if(j<=0)return 0
  const [a,b]=d.skyline[j-1],[u,v]=d.skyline[j];return mix(b,v,(x-a)/(u-a))}
 return {act,motion:true,drag:true,demo:t=>{weather=wave(t)},describe:()=>d.labels[Math.round(weather*2)],
  point(x,y,type,held){if(held&&y>595)weather=clamp((x-388)/816)},
  draw(t){
   bg('#f3e1ad');img(0,0,0,1600,900)
   const rain=clamp((weather-.52)*2.1),mist=clamp(weather*2)*(.94-.31*rain)
   alpha(mist,()=>{
    const fog=c.createRadialGradient(1600*vx,900*vy,25,1600*vx,900*vy,923)
    fog.addColorStop(0,'#fff7e8ea');fog.addColorStop(.46,'#eeeada88');fog.addColorStop(1,'#dfd9ca36');bg(fog)
   })
   alpha(rain,()=>{
    bg(grad(0,0,0,900,'#5764688b','#64645367','#654c3635'))
    for(let i=0;i<305*rain;i++){
     const z=.12+.88*seed(73+i),x=seed(i)*1640-20
     const h=900*sky(clamp(x/1600)),speed=180+750*z,shift=(t%6)/6*Math.round(6*speed/960)
     const a=wrap(seed(777+i)+shift,1),y=a*970-57
     if(z<.64&&(y<h||y>h+(900-h)*z))continue
     const px=x+43*(1-a);stroke([[px,y],[px-7*z,y+z*39]],'rgba(255,248,223,'+(.11+.49*z)+')',.5+2*z)
    }
   })
   rect(0,0,1600,301,0,grad(0,0,0,300,'#3119068a','#331e0700'))
   mono(d.kicker,67,66,24,'#fffced','left',1185)
   serif(d.title,63,151,76,'#fffbed','left',1160,'italic')
   shadow(()=>rect(289,678,1018,157,36,'#fff9e9f0'),21,9)
   const ink='#533019'
   d.labels.forEach((s,i)=>text(s,389+i*407,728,31,Math.round(weather*2)===i?ink:'#7a7469','600','center',197))
   stroke([[388,785],[1204,785]],'#d3cabb',8)
   stroke([[388,785],[388+816*weather,785]],'#b24a19',8)
   dot(388+816*weather,785,24,'#d45019','#fff',5)
  }}

}
