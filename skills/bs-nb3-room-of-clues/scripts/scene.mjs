export function makeScene(g,d){
 const {io,wrap,at,shadow,rect,dot,stroke,bg,text,serif,mono,img,pill,star}=g

 let selected=0,found=new Set(),hint=false
 const reset=()=>{found.clear();selected=0;hint=false}
 function next(dir=1){for(let i=0;i<d.items.length;i++){selected=wrap(selected+dir,d.items.length);if(!found.has(selected))return}}
 function find(i){if(found.has(i))return;found.add(i);hint=false;next();io.announce?.(d.items[i][1])}
 function act(i){if(i===3){reset();return}if(i===1)hint=!hint;else {hint=false;next(i===0?-1:1)}}
 return {act,describe:()=>found.size===d.items.length?d.end:d.items[selected][0],key(k){if(k.toLowerCase()==='f'&&hint){find(selected);return true}},
  setup({button,update}){button(d.controls?.find||'Find hinted object',()=>{if(hint)find(selected);else hint=true;update()})},
  tap(x,y){
   if(found.size===d.items.length){reset();return}
   if(y>761){if(x>1180){if(hint)find(selected);else act(1)}else if(x<900)act(2);return}
   for(const [i,[,,a,b,r]] of d.items.entries())if(Math.hypot(x-a*1600,y-b*758)<r*1600){find(i);return}
  },
  demo(t){reset();for(let i=0;i<Math.min(d.items.length,Math.floor(t*4));i++)find(i);hint=t>.12&&t<.24},
  draw(){
   const ink='#442812',accent='#b24117'
   bg(d.paper);img(0,0,0,1600,758,'stretch')
   shadow(()=>rect(40,39,510,131,18,'#fff7dfef'),21,9)
   serif(d.title,65,84,43,ink,'left',454,'bold italic')
   text(d.intro,66,134,25,ink,'500','left',448)
   for(const [i,[,s,x,y,r]] of d.items.entries()){
    const a=x*1600,b=y*758
    if(found.has(i)){
     dot(a,b,46,'#ffd857','#fff4c3',5)
     stroke([[a-21,b-1],[a-4,b+14],[a+22,b-17]],ink,8)
    }else if(i===selected&&hint){dot(a,b,r*1290,'#ffe08944','#fff3ac',7);dot(a,b,r*1150,null,'#a83409',3)}
   }
   mono(found.size+' / '+d.items.length,55,830,36,accent)
   text(d.items[selected][0],276,829,38,ink,'600','left',840)
   pill(hint?d.items[selected][1]:d.hintLabel,1191,788,352,ink,d.paper,28,80)
   if(found.size===d.items.length){
    bg('#401c0e7d')
    at(800,450,-.042,()=>{
     shadow(()=>rect(-482,-262,964,524,15,'#fff8da'),29,22)
     rect(-453,-232,906,465,4,null,accent,3)
     star(0,-155,51,'#f6ad29',12,.59)
     serif(d.end,0,-37,62,accent,'center',835,'bold italic')
     text(d.story,0,47,30,ink,'400','center',801)
     pill(d.again,-154,115,308,ink,d.paper)
    })
   }
  }}

}
