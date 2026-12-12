export function studio(c,images,io={}){
 const tau=2*Math.PI, W=1600,H=900
 const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n))
 const mix=(a,b,p)=>a+(b-a)*p
 function soft(p){p=clamp(p);return p*p*(3-2*p)}
 function wave(x){return .5-.5*Math.cos(x*tau)}
 function seed(i){const n=Math.sin(121.364*i+172.347)*72861.309;return n-Math.floor(n)}
 function wrap(i,n){return ((i%n)+n)%n}
 function layer(f){c.save();try{f()}finally{c.restore()}}
 function at(x,y,angle,f){layer(()=>{c.translate(x,y);c.rotate(angle);f()})}
 function alpha(n,f){if(n>0)layer(()=>{c.globalAlpha*=clamp(n);f()})}
 function shadow(f,b=28,y=14,color='#54250832',x=0){layer(()=>{c.shadowColor=color;c.shadowBlur=b;c.shadowOffsetX=x;c.shadowOffsetY=y;f()})}
 function paint(fill,line,w=1){if(fill){c.fillStyle=fill;c.fill()}if(line){c.lineWidth=w;c.strokeStyle=line;c.stroke()}}
 function rect(x,y,w,h,r,fill,line,lw){c.beginPath();c.roundRect(x,y,w,h,r);paint(fill,line,lw)}
 function clip(x,y,w,h,r,f){layer(()=>{rect(x,y,w,h,r);c.clip();f()})}
 function dot(x,y,r,fill,line,lw){c.beginPath();c.arc(x,y,r,0,tau);paint(fill,line,lw)}
 function path(points,fill,line,lw,close=true){c.beginPath();for(const [i,p] of points.entries())i?c.lineTo(...p):c.moveTo(...p);if(close)c.closePath();paint(fill,line,lw)}
 function stroke(points,color,width=2){path(points,null,color,width,false)}
 function grad(x,y,u,v,...colors){const g=c.createLinearGradient(x,y,u,v);colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g}
 function bg(fill){c.fillStyle=fill;c.fillRect(0,0,W,H)}
 function text(s,x,y,size,color='#24201c',font='600',align='left',max=1550,face='Arial, sans-serif'){
  if(!s&&s!==0)return
  // Font selection must work in a browser and the offline renderer.
  if(/[^\u0000-\u02ff]/u.test(String(s))){
   const extra='"Heiti SC","Hiragino Sans","Apple SD Gothic Neo","Songti SC","Hiragino Sans GB","Noto Sans CJK SC","Noto Sans CJK JP","Noto Sans CJK KR","Noto Sans Arabic","Geeza Pro","Arial Unicode MS","Microsoft YaHei","WenQuanYi Zen Hei"'
   face=face.split(',')[0]+','+extra+',sans-serif'
  }
  layer(()=>{c.font=font+' '+size+'px '+face;c.textBaseline='middle';c.textAlign=align;c.fillStyle=color
   const m=c.measureText(String(s)).width
   if(m>max)c.font=font+' '+Math.floor(size*max/m)+'px '+face
   c.fillText(String(s),x,y,max)
  })
 }
 const serif=(s,x,y,size,color,align='left',max=1500,weight='normal')=>text(s,x,y,size,color,weight,align,max,'Georgia, serif')
 const mono=(s,x,y,size,color,align='left',max=1500)=>text(s,x,y,size,color,'600',align,max,'"Courier New",monospace')
 function img(i,x,y,w,h,fit='cover',sx=.5,sy=.5){
  const a=typeof i==='number'?images[i]:i
  if(!a)throw new Error('Missing image '+i)
  const sw=a.width,sh=a.height
  if(fit==='stretch')return c.drawImage(a,x,y,w,h)
  const scale=(fit==='contain'?Math.min:Math.max)(w/sw,h/sh)
  if(fit==='contain'){c.drawImage(a,x+(w-sw*scale)*sx,y+(h-sh*scale)*sy,sw*scale,sh*scale);return}
  c.drawImage(a,Math.max(0,(sw-w/scale)*sx),Math.max(0,(sh-h/scale)*sy),Math.min(sw,w/scale),Math.min(sh,h/scale),x,y,w,h)
 }
 function pill(s,x,y,w,fill='#25201b',color='#fff',size=27,h=68){
  rect(x,y,w,h,h/2,fill);text(s,x+w/2,y+h/2+1,size,color,'600','center',w-34)
 }
 function arrow(x,y,angle,color,size=16){at(x,y,angle,()=>{c.lineCap='round';c.lineJoin='round';stroke([[-size,0],[size,0]],color,3.5);stroke([[0,-size],[size,0],[0,size]],color,3.5)})}
 function star(x,y,r,color,n=4,a=.25,phase=0){path(Array.from({length:2*n},(_,i)=>[x+r*(i%2?a:1)*Math.cos(phase+i*Math.PI/n),y+r*(i%2?a:1)*Math.sin(phase+i*Math.PI/n)]),color)}
 function link(url){if(url&&/^https?:\/\//i.test(url))io.link?.(url)}
 function hit(x,y,l,t,w,h){return x>=l&&x<=l+w&&y>=t&&y<=t+h}
 function snap(s){return String(s).replace(/[<>&"']/g,v=>'&#'+v.charCodeAt(0)+';')}
 c.lineJoin='round';c.lineCap='round'
 return {c,images,io,tau,W,H,clamp,mix,soft,wave,wrap,seed,layer,at,alpha,shadow,paint,rect,clip,dot,path,stroke,grad,bg,text,serif,mono,img,pill,arrow,star,link,hit,snap}
}
