#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {parseArgs} from 'node:util'
import {studio} from './paint.mjs'
import {makeScene} from './scene.mjs'
import {validate} from './check.mjs'
const here=path.dirname(fileURLToPath(import.meta.url))
const read=k=>fs.readFileSync(path.join(here,k),'utf8')
const example=JSON.parse(read('../references/brief.json'))
const mime={'.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.png':'image/png','.wav':'audio/wav','.mp3':'audio/mpeg','.m4a':'audio/mp4','.ogg':'audio/ogg'}
export function openBrief(filename){
 const abs=fs.realpathSync(filename),folder=path.dirname(abs)
 if(fs.statSync(abs).size>1024*1024)throw Error('Brief is too large.')
 const d=JSON.parse(fs.readFileSync(abs,'utf8'))
 validate(d,example)
 let total=0
 function get(name,kind){
  if(!name||typeof name!=='string'||path.isAbsolute(name))throw Error('Use a media filename in the project folder.')
  const target=fs.realpathSync(path.resolve(folder,name))
  const m=mime[path.extname(target).toLowerCase()]
  if(!target.startsWith(folder+path.sep)||!m?.startsWith(kind+'/'))throw Error('Asset must be a supported local '+kind+' inside the brief folder.')
  const stat=fs.statSync(target)
  if(!stat.isFile()||stat.size<12||(total+=stat.size)>96*1024*1024)throw Error('Invalid asset or project larger than 96 MiB.')
  const b=fs.readFileSync(target)
  const ok={'image/webp':b.toString('ascii',8,12)==='WEBP','image/png':b.readUInt32BE(0)===0x89504e47,'image/jpeg':b.readUInt16BE(0)===65496,'audio/wav':b.toString('ascii',8,12)==='WAVE','audio/mpeg':b.toString('ascii',0,3)==='ID3'||b[0]===255,'audio/ogg':b.toString('ascii',0,4)==='OggS','audio/mp4':b.toString('ascii',4,8)==='ftyp'}
  if(!ok[m])throw Error('Check file type and extension of '+name)
  return 'data:'+m+';base64,'+b.toString('base64')
 }
 return {...d,images:d.images.map(i=>get(i,'image')),tracks:d.tracks.map(i=>get(i,'audio'))}
}
export function packagePage(d){
 const json=JSON.stringify(d).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026')
 const code=['"use strict"',studio.toString(),makeScene.toString(),read('player.mjs'),'play('+json+').catch(error=>{const a=document.createElement("p");a.textContent=error.message;document.body.replaceChildren(a)})'].join('\n')
 return read('frame.html').replace('/* CODE */',()=>code)
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===path.resolve(process.argv[1])){
 const {positionals,values}=parseArgs({options:{check:{type:'boolean'},init:{type:'string'},force:{type:'boolean'}},allowPositionals:true})
 if(values.init){
  const dir=path.resolve(values.init);fs.mkdirSync(dir,{recursive:true})
  fs.writeFileSync(path.join(dir,'brief.json'),JSON.stringify(example,null,2)+'\n',{flag:'wx'})
  console.log('Edit brief.json and place these media files inside '+dir+':',...example.images,...example.tracks)
 }else{
  const [input,output]=positionals
  if(!input||(!values.check&&!output))throw Error('Usage: node scripts/create.mjs --init project OR node scripts/create.mjs project/brief.json project/result.html')
  const d=openBrief(input)
  if(values.check)console.log('Brief checked.',d.images.length,'images,',d.tracks.length,'audio tracks.')
  else{
   if(!output.toLowerCase().endsWith('.html'))throw Error('Choose an .html output file.')
   const html=packagePage(d);fs.mkdirSync(path.dirname(output),{recursive:true})
   fs.writeFileSync(output,html,{flag:values.force?'w':'wx'});console.log(path.resolve(output),Buffer.byteLength(html),'bytes')
  }
 }
}
