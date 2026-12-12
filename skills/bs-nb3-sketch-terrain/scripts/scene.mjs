export function makeScene(g,d){
 const {images,io,clamp,soft,wave,seed,shadow,rect,path,stroke,grad,bg,text,serif,mono,pill,hit}=g

 const N=d.width,M=d.height;
 // Convert an optional color-key sketch to a compact height grid in either renderer.
 if(images[0]){g.c.save();g.c.drawImage(images[0],0,0,N,M);const pix=g.c.getImageData(0,0,N,M).data;g.c.restore();g.c.clearRect(0,0,N,M);d.land=Array.from({length:N*M},(_,i)=>{const [r,green,b]=pix.slice(i*4,i*4+3);return b>green*1.1&&b>r*1.24?0:green>r*1.1?.18:r>green*1.07?.68:.26});for(let pass=0;pass<2;pass++){d.land=d.land.map((v,i)=>v===0?0:(v*3+(i%N?d.land[i-1]:v)+(i%N<N-1?d.land[i+1]:v)+(d.land[i+N]??v)+(d.land[i-N]??v))/7)}}
 const source=d.land.length?d.land.slice():Array.from({length:N*M},(_,i)=>{
  const x=(i%N)/(N-1),y=Math.floor(i/N)/(M-1),creek=Math.abs(.48+.15*Math.sin(y*6.7)-x)
  function hill(a,b,r){return Math.exp(-((x-a)**2+(y-b)**2)/r)}
  const peak=.88*hill(.24,.26,.032)+.53*hill(.1,.73,.033)+.72*hill(.82,.7,.017)+.56*hill(.83,.4,.035)+.53*hill(.55,.08,.029)
  return creek<.063?0:clamp((.13+peak*(.88+.28*seed(i)))*soft((creek-.04)*16))
 })
 let land=source.slice(),sun=.8,angle=-.54,start=0,old=0,tool=0,snow=.66,painting=false
 const idx=(x,y)=>clamp(x,0,N-1)+clamp(y,0,M-1)*N
 const level=(x,y)=>land[idx(x,y)]
 function color(z,l=1){
  const tone=z<.047?[84,181,193]:z<.087?[238,213,144]:z<snow*.5?[148,188,103]:z<snow*.78?[74,144,98]:z<snow?[119,125,99]:[246,246,224]
  return 'rgb('+tone.map(k=>Math.round(clamp(k*l,0,255))).join(',')+')'
 }
 function act(i){if(i<2)angle+=(i?1:-1)*.37;else if(i<4)tool=i-2;else if(i===4)snow=snow<.53?.82:snow-.16;else if(i===5)sun+=1.2;else{land=source.slice();angle=-.54;snow=.66;sun=.8}}
 const map=(x,y)=>hit(x,y,63,242,412,412)
 function brush(x,y){
  const a=Math.floor((x-63)*N/412),b=Math.floor((y-242)*M/412)
  for(let v=-3;v<=3;v++)for(let u=-3;u<=3;u++){const k=idx(a+u,b+v),f=Math.hypot(u,v);if(tool)land[k]=clamp(land[k]+Math.max(0,1-f/3.5)*.14);else if(f<=1.68)land[k]=0}
 }

 // Sample the edited grid at export time. Interpolate between cell centers,
 // shade the slopes with the same sun as the interactive view, and keep water flat.
 function overhead(ctx,size=1600){
  const pixels=ctx.createImageData(size,size)
  const palette=[[77,174,186],[239,217,157],[159,192,111],[70,144,100],[115,123,94],[244,244,222]]
  const cs=Math.cos(sun),sn=Math.sin(sun)
  for(let py=0;py<size;py++){
   const y=(py+.5)*M/size-.5,j=Math.floor(y),v=y-j
   for(let px=0;px<size;px++){
    const x=(px+.5)*N/size-.5,i=Math.floor(x),u=x-i
    const a=level(i,j),b=level(i+1,j),c=level(i,j+1),e=level(i+1,j+1)
    const dx=(b-a)*(1-v)+(e-c)*v,dy=(c-a)*(1-u)+(e-b)*u
    const z=(1-u)*((1-v)*a+v*c)+u*((1-v)*b+v*e)
    const n=z<.047?0:z<.087?1:z<snow*.5?2:z<snow*.78?3:z<snow?4:5
    const line=Math.min(.008,.62*(Math.abs(dx)*N+Math.abs(dy)*M)/size)
    const contour=n>1&&Math.abs(z-Math.round(z/.085)*.085)<line
    const light=n===0?1:clamp(1-1.35*(dx*cs+dy*sn),.67,1.23)*(contour?.78:1)
    const offset=(py*size+px)*4
    for(let channel=0;channel<3;channel++)pixels.data[offset+channel]=palette[n][channel]*light
    pixels.data[offset+3]=255
   }
  }
  ctx.putImageData(pixels,0,0)
 }
 function mesh(){
  const data=['# Concept terrain']
  for(let j=0;j<M;j++)for(let i=0;i<N;i++){
   data.push('v '+(i/(N-1))+' '+(level(i,j)*.35)+' '+(j/(M-1)))
   const k=j*N+i+1
   if(j&&i)data.push('f '+[k-N-1,k-1,k,k-N].join(' '))
  }
  return data.join('\n')
 }
 return {act,drag:true,mesh,overhead,heightData:()=>JSON.stringify({...d,land,images:[]},null,2),setup({button,standalone}){if(!standalone)return;button(d.controls?.plan||'Save top view',()=>{const sheet=document.createElement('canvas');sheet.width=sheet.height=1600;overhead(sheet.getContext('2d'));io.download('overhead.png',sheet.toDataURL('image/png'))});button(d.controls?.obj||'Save OBJ',()=>io.download('valley.obj',mesh(),'text/plain'));button(d.controls?.map||'Save map',()=>io.download('heights.json',JSON.stringify({...d,land,images:[]}),'application/json'))},
  demo(t){angle=-.8+t*2.45;sun=.4+t;snow=.58+wave(t)*.15;if(t>.58)brush(235,420)},
  point(x,y,type,held){
   if(type==='down'){start=x;old=angle;painting=map(x,y)}
   if(held&&painting&&map(x,y))brush(x,y)
   else if(held&&!painting)angle=old+(x-start)*.006
  },
  tap(x,y){if(y>684&&x<490)act(x<273?2:3)},
  draw(){
   const ink='#204735'
   bg(grad(0,0,1000,800,'#fbf6e7','#f0f4e8'))
   serif(d.title,58,94,77,ink,'left',780,'bold italic');mono(d.label,68,192,22,ink,'left',434)
   shadow(()=>rect(48,227,442,442,14,'#fffdf4'),24,12)
   const cells=[]
   for(let y=0;y<M;y++)for(let x=0;x<N;x++){
    const h=level(x,y)
    rect(63+x*412/N,242+y*412/M,412/N+.55,412/M+.55,0,color(h))
    const a=(x-(N-1)/2)*723/N,b=(y-(M-1)/2)*723/M
    const u=a*Math.cos(angle)-b*Math.sin(angle),v=b*Math.cos(angle)+a*Math.sin(angle)
    cells.push([v,u,x,y,h])
   }
   for(let i=0;i<2;i++)pill(d.tools[i],55+220*i,707,205,tool===i?ink:'#e0e7d6',tool===i?'#fff8da':ink,27,66)
   mono(d.legend,67,838,22,'#60705c')
   mono(d.action,1528,87,24,ink,'right',584)
   const proj=(x,y,h)=>{const a=(x-(N-1)/2)*723/N,b=(y-(M-1)/2)*723/M;return [1049+a*Math.cos(angle)-b*Math.sin(angle),526+.513*(a*Math.sin(angle)+b*Math.cos(angle))-251*h]}
   shadow(()=>{path([proj(-.5,-.5,-.12),proj(N-.5,-.5,-.12),proj(N-.5,M-.5,-.12),proj(-.5,M-.5,-.12)],'#6e7955')},38,22,'#3f391438')
   cells.sort((a,b)=>a[0]-b[0])
   const vertex=(x,y)=>proj(x+.5,y+.5,(level(x,y)+level(x+1,y)+level(x,y+1)+level(x+1,y+1))*.25)
   for(const [v,u,x,y,h] of cells){
    const a=vertex(x-1,y-1),b=vertex(x,y-1),e=vertex(x,y),f=vertex(x-1,y)
    const lum=clamp(.99+.74*((level(x-1,y)-level(x+1,y))*Math.cos(sun)+(level(x,y-1)-level(x,y+1))*Math.sin(sun)),.57,1.22)
    for(const [on,p,q,i,j,s,r] of [[x===0,a,f,-.5,y-.5,-.5,y+.5],[x===N-1,b,e,N-.5,y-.5,N-.5,y+.5],[y===0,a,b,x-.5,-.5,x+.5,-.5],[y===M-1,f,e,x-.5,M-.5,x+.5,M-.5]]){
     if(on)path([p,q,proj(s,r,-.12),proj(i,j,-.12)],h<.05?'#348195':'#b78a59','#98744a',.7)
    }
    const lead=color(h,lum),tail=color(h,lum*.963)
    path([a,b,e],lead,lead,1.2);path([a,e,f],tail,tail,1.1)
    if(h>.14&&h<.29&&seed(x+73*y)>.79){
     const [sx,sy]=proj(x,y,h);stroke([[sx,sy],[sx,sy-16]],'#744e29',3)
     path([[sx-9,sy-8],[sx,sy-39],[sx+9,sy-8]],'#2b7147');path([[sx,sy-8],[sx,sy-39],[sx+9,sy-8]],'#1e5034')
    }
   }
  }}

}
