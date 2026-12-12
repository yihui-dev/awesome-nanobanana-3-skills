#!/usr/bin/env node
// One reference-directed image step. Dry plan unless explicitly quoted or submitted.
import {readFileSync,existsSync,realpathSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash,randomUUID} from 'node:crypto'
import {resolve,dirname} from 'node:path'
import {parseArgs} from 'node:util'
import {skillryQuote,skillryGenerate} from './lib/skillry-media.mjs'
const opts=Object.fromEntries(['step','run-id','approved-points','output','subject','ratio'].map(k=>[k,{type:'string'}]))
const {values:v}=parseArgs({options:{...opts,reference:{type:'string',multiple:true},'quote-only':{type:'boolean'},submit:{type:'boolean'}}})
const preset=JSON.parse(readFileSync(new URL('../references/art-direction.json',import.meta.url),'utf8'))
if(!v.subject?.trim())throw Error('Pass --subject with just the approved scene or the requested change.')
if(!/^[a-zA-Z0-9_-]{1,70}$/.test(v.step||''))throw Error('Use a distinct --step label with letters, numbers, underscores or hyphens.')
if(v.submit&&v['quote-only'])throw Error('Quote and submit are distinct operations.')
if((v.reference||[]).length>14)throw Error('At most fourteen input images per step.')
const references=(v.reference||[]).map(file=>{
 const src=realpathSync(file)
 if(!/\.(png|jpg|jpeg|webp)$/i.test(src))throw Error('Expected a local PNG, JPEG or WebP reference.')
 return src
})
const spec={model:'nano-banana-3',resolution:preset.resolution,aspectRatio:v.ratio||preset.ratio,background:preset.background,outputFormat:'png',prompt:v.subject.trim()+'\n'+preset.direction,references,stepLabel:v.step,runId:v['run-id']}
if(!['1:1','16:9','3:2','4:3','9:16','4:1','21:9','3:4','4:5','8:1','auto'].includes(spec.aspectRatio))throw Error('Unsupported ratio.')
if(!v.submit&&!v['quote-only']){
 console.log(JSON.stringify({...spec,references:references.length,mode:'no network'},null,2))
}else{
 let outputPath
 if(v.submit){
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v['run-id']||''))throw Error('Use an approved Skillry run UUID.')
  if(!Number.isFinite(Number(v['approved-points']))||Number(v['approved-points'])<=0)throw Error('Confirm the exact quote first.')
  if(!v.output||!/\.png$/i.test(v.output))throw Error('Choose a new .png output path.')
  outputPath=resolve(v.output)
  mkdirSync(dirname(outputPath),{recursive:true})
  if(existsSync(outputPath)||existsSync(outputPath+'.receipt.json'))throw Error('Check the existing file or receipt before starting any new request.')
 }
 const quote=await skillryQuote(spec)
 console.log(quote.display.userMessage)
 if(v.submit){
  if(quote.points!==Number(v['approved-points']))throw Error('Quote changed. Stop and obtain renewed approval.')
  const requestId=randomUUID(),step=v.step
  const digest=b=>createHash('sha256').update(b).digest('hex')
  const receipt={requestId,step,runId:spec.runId,points:quote.points,outputPath,prompt:spec.prompt,ratio:spec.aspectRatio,resolution:spec.resolution,references:references.map(file=>digest(readFileSync(file)))}
  writeFileSync(outputPath+'.receipt.json',JSON.stringify(receipt,null,2),{flag:'wx',mode:0o600})
  console.log('Saved request',requestId)
  // Reuse the uploaded IDs bound to the HTTP quote. The CLI reads the local paths.
  const submitted=quote.mode==='http'?quote.referenceIds:references
  const result=await skillryGenerate({...spec,references:submitted,requestId,approvedPoints:quote.points,quoteToken:quote.quoteToken,outputPath,targetFormat:'png'})
  console.log(JSON.stringify({outputPath,requestId,jobId:result.jobId,settled:result.charged??null,settlementBasis:result.settlement_basis??null}))
 }
}
