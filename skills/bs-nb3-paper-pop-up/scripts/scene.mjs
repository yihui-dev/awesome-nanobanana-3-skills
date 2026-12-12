export function makeScene(g,d){
 const {c,images,io,soft,wrap,seed,layer,shadow,dot,path,stroke,grad,bg,text,serif,mono,img,arrow}=g

 let page=0,from=0,start=-4,flat=false,manual=null
 const act=(i,t)=>{manual=null;from=page;if(i===2)flat=!flat;else{page=wrap(page+(i?1:-1),images.length);flat=false}start=t}
 function card(idx,opening){
  const foot=616,theta=opening*Math.PI/2
  const project=(x,h)=>{
   const z=h*Math.cos(theta)*.72
   const k=1840/(1840+z)
   return [800+x*k,foot-(h*Math.sin(theta)+z*.36)*k]
  }
  const a=images[idx],w=Math.min(855,541*a.width/a.height),h=w*a.height/a.width
  // A rigid sheet rotates about its foot. Project thin horizontal strips from the same hinge.
  
  layer(()=>{c.translate(801,foot);c.scale(1,.085+.19*(1-opening));c.filter='blur(13px)';dot(0,0,w*.455,'#5c391d43')})
  if(opening>.997){shadow(()=>img(idx,800-w/2,foot-h,w,h,'contain'),14,9,'#40200c33',8);return}
  const slices=100
  for(let j=0;j<slices;j++){
   const [x,y]=project(-w/2,h*(1-j/slices)),[,end]=project(-w/2,h*(1-(j+1)/slices))
   c.drawImage(a,0,j*a.height/slices,a.width,a.height/slices,x,y,(800-x)*2,Math.max(.1,end-y+.6))
  }
 }
 return {act,describe:()=>d.chapters[page],tap(x,y,t){act(x>685?1:0,t)},
  demo(t){const v=Math.min(.999999,t)*images.length;page=Math.min(images.length-1,Math.floor(v));from=page;manual= .1+.9*soft(Math.min(1,(v%1)*4,(1-v%1)*5))},
  draw(t){
   bg(grad(0,0,1390,875,'#fae7b5','#ffd790','#e8ac70'))
   for(let i=0;i<160;i++){let x=seed(i)*1600,y=seed(i+230)*900;dot(x,y,1.3,'#86582022')}
   const r=io.reduced?.()?1:soft((t-start)/.95)
   let rise=manual??(from===page?(flat?1-r:r):Math.abs(2*r-1))
   const idx=r<.5?from:page
   const book=(dy,color)=>{path([[157,399+dy],[799,431+dy],[1443,399+dy],[1545,777+dy],[827,810+dy],[800,820+dy],[770,810+dy],[55,777+dy]],color)}
   shadow(()=>book(30,'#bd4623'),38,24,'#702c1560')
   for(let i=21;i>=0;i-=3)book(i,i%2?'#d6ac7b':'#fff4dc')
   path([[157,398],[800,429],[800,818],[55,777]],grad(420,400,800,457,'#fff9df','#fff4d6','#e2c392'))
   path([[800,429],[1443,398],[1545,777],[800,818]],grad(800,455,1163,463,'#cfa775','#fff5d8','#fff9df'))
   stroke([[800,431],[800,811]],'#b69264',2)
   if(r>0&&r<1&&page!==from){const x=800+700*Math.cos(r*Math.PI);path([[800,430],[x,425-244*Math.sin(r*Math.PI)],[x,774-145*Math.sin(r*Math.PI)],[800,814]],'#fff4d2')}
   card(idx,rise)
   const rust='#863821'
   mono(d.pageLabel,65,68,23,rust,'left',395)
   serif(d.title,1532,71,38,rust,'right',520,'italic')
   serif(d.chapters[idx],223,687,48,rust,'left',500,'bold italic')
   text(d.lines[idx],898,688,31,'#643921','500','left',504)
   mono(String(idx+1).padStart(2,'0'),795,755,20,'#744028','center')
   for(let i=0;i<2;i++){const x=i?1507:93;dot(x,455,49,'#fff9e8');arrow(x,455,i?0:Math.PI,rust,20)}
  }}

}
