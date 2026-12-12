export function makeScene(g,d){
 const {c,images,io,clamp,wrap,seed,rect,dot,bg,serif,mono,pill}=g

 let index=0,begin=-5,manual=false,played=false
 function sprite(i,x,y,k){
  if(images[0]){const a=images[0],w=a.width/d.frames;c.imageSmoothingEnabled=false;c.drawImage(a,w*i,0,w,a.height,x,y,24*k,24*k);return}
  const [edge,body,cream,beak,wing]=d.colors
  const sq=(a,b,w,h,col)=>rect(x+k*a,y+k*b,w*k,h*k,0,col)
  const outline=(a,b,w,h,col)=>{sq(a-1,b,w+2,h,edge);sq(a,b-1,w,h+2,edge);sq(a,b,w,h,col)}
  const up=[0,0,1,2,2,1,0,0][i%8]
  for(let s of [9,14]){sq(s,17,1,4,edge);sq(s,20,3,1,edge)}
  sq(1,12-up,7,5,edge);sq(1,12-up,6,3,body)
  outline(6,10-up,12,8,body);outline(9,5-up,10,9,body)
  sq(8,9-up,9,6,body);sq(9,14-up,8,4,cream);sq(14,11-up,5,4,cream)
  outline(5,11-up*2,7,4,wing);sq(6,11-up*2,5,2,body)
  sq(16,7-up,2,i===7?1:3,edge);if(i!==7)sq(16,7-up,1,1,'#fff')
  sq(13,10-up,2,1,'#fc6443')
  const gap=i===d.cue||i===d.cue+1?2:0
  sq(19,10-up,4,1+gap,edge);sq(19,9-up,4,1,beak);sq(19,11+gap-up,3,1,beak)
  if(gap){sq(20,10-up,3,1,beak);sq(21,6-up,1,2,beak);sq(23,5-up,1,1,beak)}
 }
 function act(i,t){
  const a=io.audio?.[0];manual=false
  if(a){a.loop=false;a.pause();a.currentTime=0}
  if(i===1){begin=t;played=false;index=0;if(a){a.muted=true;a.play().then(()=>{if(!played){a.pause();a.currentTime=0}}).catch(()=>{})}}else{index=wrap(index+(i===2?1:-1),d.frames);begin=-5}
 }
 return {act,running:t=>t-begin<(d.frames+1)/d.fps,tap:(x,y,t)=>act(1,t),sprite,demo(t){manual=true;index=Math.floor(t*d.frames)%d.frames},
  draw(t){
   const delta=t-begin
   if(!manual&&begin>=0&&delta>=0){
    index=clamp(Math.floor(delta*d.fps),0,d.frames-1)
    if(!played&&index>=d.cue){played=true;const a=io.audio?.[0];if(a){a.currentTime=0;a.muted=false;a.play().catch(()=>io.announce('Tap Play again to enable audio.'))}}
   }
   const ink=d.colors[0],red=d.colors[3]
   bg(d.paper)
   for(let i=0;i<16;i++)for(let j=0;j<13;j++)rect(47+i*46,54+j*46,3,3,0,'#8e623d40')
   sprite(index,81,38,27)
   mono(d.label+'   /   '+d.fps+' FPS',852,112,25,red,'left',619)
   serif(d.title,845,224,91,ink,'left',677,'bold')
   for(let i=0;i<68;i++){
    const x=i/68,h=8+Math.max(0,1-Math.abs(x-d.cue/d.frames-.129)*4)*(40+97*seed(i))
    rect(852+i*9.5,434-h/2,6,h,2,i<=(index+1)/d.frames*68?red:'#d7b76e')
   }
   mono('F'+String(index+1).padStart(2,'0')+'   /   '+Math.round(index*1000/d.fps)+' ms',854,567,25,ink)
   pill(d.action,1234,531,270,red,'#fff9db',26,68)
   const cell=1456/d.frames
   for(let i=0;i<d.frames;i++){
    const x=72+i*cell
    rect(x,669,cell-8,182,13,i===index?'#ffce43':'#fff9e2',i===index?ink:'#ecdb9a',i===index?4:2)
    const s=Math.min(cell-17,160)
    sprite(i,x+(cell-8-s)/2,678,s/24)
    if(i===d.cue)dot(x+19,689,9,red)
   }
  }}

}
