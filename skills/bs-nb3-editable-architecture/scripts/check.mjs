const check=(ok,msg)=>{if(!ok)throw new Error('Invalid brief. '+msg)}
export function validate(d,source){
 const count=d.images?.length
 const tracks=d.tracks?.length
 const within=(v,a,b)=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b
 const unit=x=>within(x,0,1)
 const list=(k,min,max=min)=>check(Array.isArray(d[k])&&d[k].length>=min&&d[k].length<=max,'Expected '+k+' count '+min+(max!==min?' to '+max:''))
 function url(s){if(s){const u=new URL(s);check(['https:','http:'].includes(u.protocol)&&!u.username&&!u.password,'Use an ordinary public URL without embedded credentials.')}}
 function validateTemplate(input,template,path){
  if(Array.isArray(template)){
   check(Array.isArray(input)&&input.length<=4096,path+' must be an array.')
   input.forEach((o,i)=>{if(template.length)validateTemplate(o,Array.isArray(template[0])?template[0]:template[i]??template[0],path+'['+i+']')})
  }else if(typeof template==='object'&&template!==null){
   check(input&&typeof input==='object',path+' must be an object.')
   for(const [key,v] of Object.entries(template))validateTemplate(input[key],v,key)
  }else{
   check(typeof input===typeof template&&(!(typeof input==='string')||input.length<=600),path+' has the wrong type or is too long.')
   if(typeof template==='number')check(Number.isFinite(input),path+' must be finite.')
  }
 }
 validateTemplate(d,source,'brief')
 list('buttons',source.buttons.length)
 check(d.buttons.every(v=>typeof v==='string'&&v.trim().length>0&&v.length<=72),'Buttons must have short, nonempty labels.')
 if(d.controls!=null)check(typeof d.controls==='object'&&!Array.isArray(d.controls)&&Object.values(d.controls).every(v=>typeof v==='string'&&v.trim()&&v.length<=120),'Controls must be short text labels.')
 if(d.primary!=null)check(Number.isInteger(d.primary)&&d.primary>=0&&d.primary<d.buttons.length,'Choose a primary action in the button list.')
 for(const k of ['paper','accent','ink','base','sun'])if(typeof d[k]==='string')check(/^#[0-9a-f]{6}$/i.test(d[k]),'Use a six-digit hex value for '+k+'.')
 list('tracks',source.tracks.length);list('images',0,24)
 check(d.title.trim().length>0&&d.title.length<=96,'Give the project a concise title.')
 if(d.duration!=null)check(within(d.duration,2,30),'Duration must be 2 to 30 seconds.')
 for(const [key,v] of Object.entries(d))if(['colors','tints','tone'].includes(key))check(v.every(x=>/^#[0-9a-f]{6}$/i.test(x)),key+' must use six-digit hex colors.')
 list("groups",1,4);list("colors",d.groups.length);list("images",0);list("nodes",1,12);list("edges",0,22);const ids=new Set(),slots=new Set();for(const [i,n,g,r] of d.nodes){const k=[g,r].join("/");check(/^[a-zA-Z][a-zA-Z0-9_-]{0,31}$/.test(i)&&!ids.has(i)&&n.trim()&&n.length<=38&&Number.isInteger(g)&&within(g,0,d.groups.length-1)&&Number.isInteger(r)&&within(r,0,2)&&!slots.has(k),"Check node identifiers, unique lane slots and labels.");ids.add(i);slots.add(k)}for(const [i,n,g,r] of d.nodes)if(r>0)check(slots.has(g+"/"+(r-1)),"Rows must start at zero without gaps.");for(const pair of d.edges)check(pair.length===2&&pair[0]!==pair[1]&&pair.every(id=>ids.has(id)),"Unknown or self-referencing edge.")
}
