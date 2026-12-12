#!/usr/bin/env node
import {writeFileSync,mkdirSync,existsSync} from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {parseArgs} from 'node:util'
import {openBrief} from './create.mjs'
import {studio} from './paint.mjs'
import {makeScene} from './scene.mjs'
const {positionals:[brief,out],values:options}=parseArgs({allowPositionals:true,options:{movie:{type:'boolean'},stills:{type:'boolean'},promo:{type:'boolean'},force:{type:'boolean'},fps:{type:'string'},poster:{type:'string'}}})
if(!brief||!out)throw Error('Usage: node scripts/render.mjs project/brief.json output-directory [--movie] [--fps 24]')
const d=openBrief(brief),fps=Number(options.fps||24)
if(![12,24,25,30].includes(fps))throw Error('Use 12, 24, 25 or 30 fps.')
const require=createRequire(path.resolve(brief))
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const assets=await Promise.all(d.images.map(x=>loadImage(Buffer.from(x.split(',')[1],'base64'))))
function setup(w=1600,h=900){
 const bitmap=createCanvas(w,h),ctx=bitmap.getContext('2d')
 const scene=makeScene(studio(ctx,assets),structuredClone(d))
 return {bitmap,ctx,scene}
}
function output(name){return path.resolve(out,name)}
function save(name,bytes){
 const file=output(name)
 mkdirSync(path.dirname(file),{recursive:true})
 writeFileSync(file,bytes,{flag:options.force?'w':'wx'})
}
function snapshot(target,n,f){const {bitmap,ctx}=target;ctx.save();ctx.clearRect(0,0,bitmap.width,bitmap.height);f();ctx.restore();save(n+'.png',bitmap.toBuffer('image/png'))}
const duration=d.duration||6
function paint(target,p,promo=false){
 const {ctx,scene}=target
 ctx.save()
 if(promo)scene.demo?.(p)
 if(!options.promo)scene.clean?.(true)
 scene.draw(duration*p)
 ctx.restore()
}
async function movie(file,w,h,portrait=false){
 const target=setup(w,h)
 const name=output(file+'.mp4')
 if(existsSync(name)&&!options.force)throw Error('Refusing to replace '+name)
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error',options.force?'-y':'-n','-f','rawvideo','-pix_fmt','rgba','-s',w+'x'+h,'-r',String(fps),'-i','pipe:0','-an','-c:v','libx264','-threads','3','-preset','fast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',name],{stdio:['pipe','ignore','inherit']})
 const done=once(ff,'close')
 const count=Math.round(duration*fps)
 for(let i=0;i<count;i++){
  const p=i/count
  if(portrait)target.scene.portrait(p)
  else paint(target,p,!!options.promo)
  const bytes=Buffer.from(target.ctx.getImageData(0,0,w,h).data.buffer)
  if(!ff.stdin.write(bytes))await once(ff.stdin,'drain')
 }
 ff.stdin.end()
 const [exit]=await done
 if(exit!==0)throw Error('Video encoding failed. Check FFmpeg and libx264 support.')
}
mkdirSync(out,{recursive:true})
const times=(options.poster||'0.15').split(',').map(Number)
if(times.some(t=>!Number.isFinite(t)||t<0||t>1))throw Error('Poster positions must be normalized.')
for(const [j,p] of times.entries()){
 const shot=setup()
 snapshot(shot,'poster-'+(j+1),()=>paint(shot,p,true))
}
const {bitmap,ctx,scene}=setup()
if(!options.stills){
 if(scene.renderFrame)for(let i=0;i<scene.frameCount;i++)snapshot({bitmap,ctx},'frames/'+String(i+1).padStart(2,'0'),()=>scene.renderFrame(i))
 if(scene.contact){const t=setup(900,900);snapshot(t,'contact-sheet',t.scene.contact)}
 if(scene.map)snapshot({bitmap,ctx},'print-mask',scene.map)
 if(scene.mesh)save('terrain.obj',scene.mesh())
 if(scene.heightData)save('heights.json',scene.heightData())
 if(scene.svg){save('map.svg',scene.svg());scene.clean?.(true);snapshot({bitmap,ctx},'map',()=>scene.draw(0))}
 if(scene.exportPanel){
  for(let i=0;i<4;i++){
   scene.exportPanel(i)
   const panel=createCanvas(900,900)
   panel.getContext('2d').drawImage(bitmap,350,0,900,900,0,0,900,900)
   save('panels/'+(i+1)+'.png',panel.toBuffer('image/png'))
  }
 }
 if(scene.sprite){
  const pack=setup(24*d.frames,24)
  for(let i=0;i<d.frames;i++)pack.scene.sprite(i,i*24,0,1)
  save('action.png',pack.bitmap.toBuffer('image/png'))
  const audio=d.tracks[0],ext={'wav':'wav','mpeg':'mp3','ogg':'ogg','mp4':'m4a'}[audio.split(';')[0].split('/')[1]]
  save('cue.'+ext,Buffer.from(audio.split(',')[1],'base64'))
  save('action.json',JSON.stringify({image:'action.png',frameSize:[24,24],frameCount:d.frames,fps:d.fps,sound:'cue.'+ext,triggerFrameZeroBased:d.cue,triggerSeconds:d.cue/d.fps},null,2))
 }
 {const t=setup();t.scene.draw(0);const grid=createCanvas(860,860);grid.getContext("2d").drawImage(t.bitmap,666,20,860,860,0,0,860,860);save("comic.png",grid.toBuffer("image/png"))}
}
if(options.movie){
 await movie('film',1600,900)
 if(scene.portrait&&!options.promo)await movie('portrait',900,1600,true)
}
console.log('Exported '+path.resolve(out))
