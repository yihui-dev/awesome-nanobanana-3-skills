export function makeScene(g,d){
 const {c,images,tau,clamp,wrap,layer,at,shadow,rect,clip,dot,path,stroke,bg,text,serif,mono,img,pill,arrow}=g

 let split=.5,mask=false
 const [l,t,w,h]=d.box,[x,y,W,H]=[l*1600,t*900,w*1600,h*900]
 const act=k=>{if(k===3)mask=!mask;else{mask=false;split=[1,0,.5][k]}}
 function print(){
  clip(x,y,W,H,5,()=>{
   c.globalCompositeOperation='multiply'
   if(images[1]){
    // Narrow columns approximate a paper wrap, keeping the center text undistorted.
    const b=images[1],slices=140
    for(let j=0;j<slices;j++){
     const u=j/slices,v=(j+1)/slices,p=.5+.5*Math.sin((u-.5)*Math.PI),q=.5+.5*Math.sin((v-.5)*Math.PI)
     c.drawImage(b,u*b.width,0,b.width/slices,b.height,x+W*p,y,W*(q-p)+.7,H)
    }
   }else{
    rect(x,y,W,H,0,d.base);c.globalCompositeOperation='source-over'
    layer(()=>{
     c.translate(x+W/2,y);c.scale(W/355,H/650)
     for(let i=0;i<19;i++)at(5,385,i*tau/19,()=>path([[0,0],[250,-13],[250,13]],d.accent))
     dot(5,385,116,d.accent);dot(5,385,96,'#fce497')
     for(let i=0;i<9;i++)at(5,385,i*tau/9,()=>{c.beginPath();c.moveTo(7,0);c.arc(0,0,86,-.32,.32);c.fillStyle=d.accent;c.fill()})
     mono(d.subtitle,0,53,19,d.ink,'center',294)
     serif(d.title,0,150,135,d.ink,'center',322,'bold italic')
     rect(-190,554,380,107,0,d.accent)
     text(d.flavor,0,585,23,'#fff3bb','bold','center',302)
     mono(d.amount,0,621,18,'#fff3bb','center',253)
    })
   }
  })
 }
 return {act,drag:true,demo:t=>{split=.5+.49*Math.cos(t*tau*1.3);mask=t>.94},
  map(){bg('#000');rect(x,y,W,H,4,'#fff')},
  point(a,b,type,held){if(held&&type!=='cancel'){mask=false;split=clamp(a/1600)}},
  draw(){
   img(0,0,0,1600,900,'stretch')
   if(mask){bg('#28201888');clip(x,y,W,H,4,()=>img(0,0,0,1600,900,'stretch'));rect(x,y,W,H,5,'#eb4f183d','#fff',5);return}
   if(split<1)clip(split*1600,0,1600*(1-split),900,0,print)
   if(split>0)pill(d.before,60,55,232,'#fffae7f5',d.ink,26,65)
   if(split<1)pill(d.after,1242,55,303,d.ink,'#fff7d6',26,65)
   if(split>.001&&split<.999){
    const a=1600*split
    shadow(()=>{stroke([[a,0],[a,900]],'#fff',5);dot(a,450,50,'#fff')},17,4)
    arrow(a-18,450,Math.PI,d.ink,10);arrow(a+18,450,0,d.ink,10)
   }
  }}

}
