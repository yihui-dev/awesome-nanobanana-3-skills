async function play(d){
 const surface=document.querySelector('canvas'), status=document.getElementById('status'), tools=document.getElementById('tools')
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const audio=(d.tracks||[]).map(url=>{const a=new Audio(url);a.preload='metadata';a.loop=true;return a})
 const images=await Promise.all(d.images.map(src=>new Promise((resolve,reject)=>{
  const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error('Could not read one of the images.'));i.src=src
 })))
 const download=(name,data,mime)=>{
  const a=document.createElement('a');a.download=name
  a.href=typeof data==='string'&&data.startsWith('data:')?data:URL.createObjectURL(new Blob([data],{type:mime}))
  document.body.append(a);a.click();a.remove()
  if(a.href.startsWith('blob:'))setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }
 document.documentElement.lang=d.lang||'en'
 document.title=d.title
 surface.setAttribute('aria-label',d.title+'. '+d.hint)
 surface.textContent=d.hint
 document.body.style.backgroundColor=d.paper||'#fffaf2'
 const ctx=surface.getContext('2d')
 const standalone=window.top===window,playLabel=d.controls?.play||'Play',pauseLabel=d.controls?.pause||'Pause'
 tools.setAttribute('aria-label',d.controls?.group||d.title)
 let playRequested=false
 const io={audio,download,reset:()=>location.reload(),link:url=>window.open(url,'_blank','noopener,noreferrer'),reduced:()=>reduce.matches&&!playRequested,announce:msg=>{status.textContent=msg}}
 const scene=makeScene(studio(ctx,images,io),d)
 let time=0,last=0,held=false,dirty=true,paused=false,deadline=0
 function draw(){ctx.save();try{scene.draw(time)}finally{ctx.restore()}}
 function update(){dirty=true;deadline=time+(reduce.matches?.07:1.3)}
 function fire(i){scene.act?.(i,time);update();io.announce(scene.describe?.()||d.buttons[i]||d.title)}
 const buttons=[]
 function button(label,f){
  const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',f);tools.append(b);return b
 }
 d.buttons.forEach((s,i)=>{if(standalone||!scene.standaloneActions?.includes(i))buttons.push(button(s,()=>fire(i)))})
 if(scene.motion){
  paused=reduce.matches
  const p=button(paused?playLabel:pauseLabel,()=>{paused=!paused;playRequested=!paused;if(playRequested)scene.resume?.(time);p.textContent=paused?playLabel:pauseLabel;update()})
  reduce.addEventListener('change',()=>{playRequested=false;paused=reduce.matches;p.textContent=paused?playLabel:pauseLabel;update()})
 }
 if(standalone)button(d.controls?.png||'Save PNG',()=>{scene.clean?.(true);draw();download('frame.png',surface.toDataURL('image/png'));scene.clean?.(false);update()})
 scene.setup?.({button,update,fire,tools,standalone})
 if(scene.scroll){
  document.body.classList.add('story')
  const follow=()=>{scene.scroll(window.scrollY/Math.max(1,document.body.offsetHeight-innerHeight),time);update()}
  addEventListener('scroll',follow,{passive:true});addEventListener('resize',follow,{passive:true});follow();io.goto=p=>scrollTo({top:p*(document.body.offsetHeight-innerHeight),behavior:'instant'})
 }
 if(scene.drag)surface.style.touchAction='none'
 let startX=0,startY=0,dist=0
 function input(e,type){
  if(e.isPrimary===false)return
  const r=surface.getBoundingClientRect(),x=(e.clientX-r.left)*1600/r.width,y=(e.clientY-r.top)*900/r.height
  if(type==='down'){startX=x;startY=y;dist=0;held=true;surface.setPointerCapture(e.pointerId);surface.focus({preventScroll:true})}
  if(held)dist=Math.max(dist,Math.hypot(x-startX,y-startY))
  if(type==='move'&&!held&&!scene.hover)return
  scene.point?.(x,y,type,held,time)
  if(type==='up'||type==='cancel'){
   if(held&&type==='up'&&dist<22)scene.tap?.(x,y,time)
   held=false;if(surface.hasPointerCapture(e.pointerId))surface.releasePointerCapture(e.pointerId)
   io.announce(scene.describe?.()||d.title)
  }
  update()
 }
 for(const event of ['down','move','up','cancel'])surface.addEventListener('pointer'+event,e=>input(e,event))
 surface.addEventListener('keydown',e=>{
  if(e.repeat&&e.key===' ')return
  const i={ArrowLeft:0,ArrowRight:1,Enter:d.primary??1,' ':d.primary??1}[e.key]
  if(i!=null&&i<d.buttons.length){e.preventDefault();fire(i)}
  else if(scene.key?.(e.key,time)){e.preventDefault();update()}
 })
 const halt=()=>{for(const a of audio){a.pause()}scene.hide?.();update()}
 document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden)halt()})
 addEventListener('pagehide',halt)
 function raf(ms){
  if(!document.hidden){
   if(!paused)time+=last?Math.min((ms-last)/1000,.067):0
   if(dirty||(!paused&&(scene.motion||scene.running?.(time)||time<deadline))){draw();dirty=false}
   last=ms
  }
  requestAnimationFrame(raf)
 }
 draw();surface.removeAttribute('aria-busy');requestAnimationFrame(raf)
}
