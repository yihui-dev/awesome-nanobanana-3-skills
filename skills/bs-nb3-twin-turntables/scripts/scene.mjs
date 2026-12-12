export function makeScene(g,d){
 const {io,tau,clamp,wave,wrap,at,shadow,rect,clip,dot,path,grad,bg,text,serif,mono,img}=g

 let balance=.46,active=false,grip=-1,angle=0,position=[0,0],sim=false
 const aud=io.audio||[]
 const volume=()=>aud.forEach((a,j)=>{a.volume=.82*(j?Math.sin(balance*Math.PI/2):Math.cos(balance*Math.PI/2))})
 function pause(){active=false;aud.forEach(a=>a.pause())}
 function play(){volume();active=true;Promise.all(aud.map(a=>a.play())).catch(()=>{pause();io.announce?.('Playback unavailable. Check both local audio files.')})}
 function act(i){if(i===2){active?pause():play();return}balance=clamp(balance+(i?.16:-.16));volume()}
 const centers=[382,1218]
 function dragAngle(x,y){return Math.atan2(y-426,x-centers[grip])}
 return {act,drag:true,hide:pause,running:()=>active,describe:()=>Math.round(balance*100)+'% right',
  point(x,y,type,held){
   if(type==='down'){
    grip=y>730?2:centers.findIndex(a=>Math.hypot(x-a,y-426)<335)
    if(grip>=0&&grip<2){angle=dragAngle(x,y);aud[grip]?.pause()}
   }
   if(held&&grip===2){balance=clamp((x-566)/466);volume()}
   if(type==='move'&&held&&grip>=0&&grip<2){
    const r=dragAngle(x,y),diff=Math.atan2(Math.sin(r-angle),Math.cos(r-angle))
    angle=r;const a=aud[grip]
    if(a&&Number.isFinite(a.duration)&&a.duration>0)a.currentTime=wrap(a.currentTime+diff/tau*1.8,a.duration)
   }
   if(type==='up'||type==='cancel'){
    if(active&&grip>=0&&grip<2)aud[grip]?.play().catch(pause)
    grip=-1
   }
  },
  tap(x,y){if(x>=701&&x<=901&&y>302&&y<616)act(2)},
  demo(t){balance=wave(t);sim=true;active=t>.05;position=[t*8,t*8+(t>.61?1.38:0)]},
  draw(t){
   const ink='#392a21',red='#e85226'
   bg(grad(0,0,1600,900,'#fcf3db','#e8d3b2','#f9ecd0'))
   serif(d.title,800,71,55,ink,'center',773,'bold italic')
   mono(d.label,50,69,18,ink,'left',475)
   for(let j=0;j<2;j++){
    const x=centers[j],sec=sim?position[j]:aud[j]?.currentTime||0
    shadow(()=>dot(x,426,305,'#201b1b'),21,14,'#5639195c')
    dot(x,426,295,grad(x-282,165,x+277,690,'#514946','#24201e','#574f47','#201c1b','#423b36'))
    for(let i=0;i<48;i++)dot(x,426,125+3.4*i,null,i%6?'#ffffff24':'#170e0c',1.5)
    at(x,426,sec/1.8*tau,()=>{
     dot(0,0,128,j?'#ffe8aa':'#fc6836');clip(-111,-111,222,222,111,()=>img(j,-111,-111,222,222));dot(0,0,14,'#edd4af',ink,4)
    })
    text(d.labels[j],x,796,31,ink,'bold','center',342)
    mono('0'+(j+1)+'    /    '+Math.floor(sec/60)+':'+String(Math.floor(sec%60)).padStart(2,'0'),x,842,22,ink,'center',356)
   }
   for(let j=0;j<6;j++){const w=(active?25+31*wave(t*(1+j*.13)):8);rect(738+j*22,283-w,12,w,3,j===5?red:ink)}
   shadow(()=>dot(800,425,80,red),8,4)
   if(active){for(const x of [771,808])rect(x,391,19,68,4,'#fff8da')}else path([[780,388],[780,462],[841,425]],'#fff8da')
   text(d.action[+active],800,555,23,ink,'bold','center',186)
   rect(566,791,466,15,8,ink)
   for(let i=0;i<=20;i++)rect(568+23*i,753,2,i%5?13:24,0,ink)
   shadow(()=>rect(545+466*balance,758,46,79,8,'#fff7d8',ink,2),6,5)
   rect(552+466*balance,791,33,7,0,red)
  }}

}
