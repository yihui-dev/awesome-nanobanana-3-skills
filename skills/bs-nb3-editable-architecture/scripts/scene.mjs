export function makeScene(g,d){
 const {io,clamp,wrap,at,shadow,rect,path,stroke,bg,text,serif,mono,arrow,hit,snap}=g

 const pos=d.nodes.map((n,i)=>{
  const siblings=d.nodes.filter(v=>v[2]===n[2]).length
  return [89+(n[2]+.5)*1420/d.groups.length,487+(n[3]-(siblings-1)/2)*415/siblings]
 })
 const width=Math.min(354,1140/d.groups.length),height=Math.min(126,413/Math.max(...d.groups.map((_,i)=>d.nodes.filter(v=>v[2]===i).length)))
 const edges=d.edges.map(pair=>pair.map(id=>d.nodes.findIndex(n=>n[0]===id)))
 let selected=0,drag=-1,editor,clean=false
 const choose=i=>{selected=wrap(i,d.nodes.length);if(editor)editor.value=d.nodes[selected][1]}
 const act=(i)=>{if(i===2){editor?.focus();editor?.select()}else choose(selected+(i?1:-1))}
 function routes(i,j){
  const [x,y]=pos[i],[a,b]=pos[j]
  if(Math.abs(x-a)<width){const v=y<b?1:-1;return [[x,y+v*height/2],[a,b-v*(height/2+17)]]}
  const m=(x+a)/2,u=x<a?1:-1
  return [[x+u*width/2,y],[m,y],[m,b],[a-u*(width/2+17),b]]
 }
 function svg(){
  const e=['<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900" fill="#203633" font-family="Arial,Heiti SC,Hiragino Sans,Apple SD Gothic Neo,Noto Sans CJK SC,sans-serif"><title>'+snap(d.title)+'</title>','<rect width="1600" height="900" fill="'+snap(d.paper)+'"/><text x="75" y="117" font-size="58">'+snap(d.title)+'</text>']
  d.groups.forEach((label,i)=>{const w=1420/d.groups.length;e.push('<g id="lane-'+i+'"><rect x="'+(100+i*w)+'" y="197" width="'+(w-22)+'" height="578" rx="25" fill="'+snap(d.colors[i])+'" fill-opacity=".42"/><text x="'+(89+(i+.5)*w)+'" y="261" font-size="29" text-anchor="middle">'+snap(label)+'</text></g>')})
  edges.forEach(([i,j],k)=>{
   const r=routes(i,j),[x,y]=r.at(-1),[a,b]=r.at(-2),angle=Math.atan2(y-b,x-a)*180/Math.PI
   e.push('<g id="edge-'+k+'" data-source="'+snap(d.nodes[i][0])+'" data-target="'+snap(d.nodes[j][0])+'"><polyline points="'+r.map(p=>p.join(',')).join(' ')+'" stroke="#294b43" stroke-width="3" fill="none"/><path d="M-6 -8 L6 0 -6 8" fill="none" stroke="#294b43" stroke-width="3" transform="translate('+x+' '+y+') rotate('+angle+')"/></g>')
  })
  d.nodes.forEach(([id,name,l],i)=>{const [x,y]=pos[i];e.push('<g id="node-'+snap(id)+'" transform="translate('+x+' '+y+')"><rect x="'+(-width/2)+'" y="'+(-height/2)+'" width="'+width+'" height="'+height+'" rx="14" fill="'+snap(d.colors[l])+'" stroke="#274338" stroke-width="2"/><text font-size="'+Math.min(34,(width-32)/(name.length*(/[^\x00-\x7F]/.test(name)?1:.72)))+'" font-weight="600" text-anchor="middle" y="10">'+snap(name)+'</text></g>')})
  return e.join('')+'</svg>'
 }
 return {act,svg,clean(value){clean=value},drag:true,describe:()=>d.nodes[selected][1],demo(t){choose(Math.min(d.nodes.length-1,Math.floor(t*d.nodes.length)))},
  setup({button,tools,update,standalone}){editor=document.createElement('input');editor.maxLength=38;editor.value=d.nodes[0][1];editor.setAttribute('aria-label',d.controls?.node||d.buttons[2]);tools.append(editor);editor.oninput=()=>{if(editor.value.trim())d.nodes[selected][1]=editor.value.trim();update()};if(standalone)button(d.controls?.svg||'Save SVG',()=>io.download('map.svg',svg(),'image/svg+xml'))},
  point(x,y,type,held){if(type==='down'){drag=pos.findIndex(([a,b])=>hit(x,y,a-width/2,b-height/2,width,height));if(drag>=0)choose(drag)}
   if(type==='move'&&held&&drag>=0)pos[drag]=[clamp(x,width/2+15,1585-width/2),clamp(y,245+height/2,776-height/2)]
   if(type==='up'||type==='cancel')drag=-1},
  draw(){
   bg(d.paper);const ink='#1d3f35'
   mono(d.eyebrow,81,66,21,'#437363','left',1134)
   serif(d.title,78,138,63,ink,'left',1400)
   const cell=1420/d.groups.length
   d.groups.forEach((name,i)=>{
    rect(99+i*cell,204,cell-20,553,27,d.colors[i]+'66')
    text(name,89+(i+.5)*cell,257,31,ink,'600','center',cell-62)
   })
   edges.forEach(([i,j])=>{
    const points=routes(i,j),[a,b]=points.at(-1),[x,y]=points.at(-2)
    stroke(points,ink,4);arrow(a,b,Math.atan2(b-y,a-x),ink,10)
   })
   d.nodes.forEach(([,s,l],i)=>{
    const [x,y]=pos[i]
    shadow(()=>rect(x-width/2,y-height/2,width,height,13,d.colors[l],ink,2),0,6,'#173225')
    text(s,x,y,35,ink,'bold','center',width-36)
    if(!clean&&selected===i){rect(x-width/2-8,y-height/2-8,width+16,height+21,20,null,'#346d64',2);for(const h of [-1,1])for(const v of [-1,1])rect(x+h*(width/2+6)-6,y+v*(height/2+10)-4,13,13,2,'#fff',ink,2)}
   })
   if(!clean)text(d.hint,89,833,25,ink,'500','left',1370)
  }}

}
