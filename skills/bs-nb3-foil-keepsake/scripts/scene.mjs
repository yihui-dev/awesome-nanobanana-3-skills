export function makeScene(g,d){
 const {c,images,tau,clamp,wave,wrap,seed,at,shadow,rect,dot,stroke,grad,bg,text,serif,mono,img,arrow,star}=g

 let i=0,fx=.4,fy=.35,foil=true
 const act=k=>{if(k===2)foil=!foil;else i=wrap(i+(k?1:-1),images.length)}
 return {act,drag:true,hover:true,describe:()=>d.names[i],
  demo(t){i=Math.min(images.length-1,Math.floor(t*images.length));fx=wave(t*2);fy=wave(t*1.4)},
  point(x,y,type){if(type==='move'||type==='down'){fx=clamp((x-480)/637);fy=clamp((y-30)/840)}},
  tap(x){if(x<468||x>1131)act(x<800?0:1);else foil=!foil},
  draw(){
   const ink=d.tone[i],tint=d.tints[i],u=2*fx-1,v=2*fy-1
   bg(grad(0,0,1600,900,d.paper,tint,d.paper))
   for(let j=0;j<34;j++){
    const x=seed(j)*1590,y=31+seed(j+44)*830
    if((x<420||x>1185)&&y>120&&y<732)star(x,y,6+18*seed(j+89),ink+'40')
   }
   mono(d.series,55,66,23,ink,'left',386)
   serif(d.caption,1541,837,39,ink,'right',387,'italic')
   for(let j=0;j<2;j++){const x=j?1336:265;dot(x,450,50,'#ffffffc0');arrow(x,450,j?0:Math.PI,ink,22)}
   at(796,450,.035*u-.055,()=>{
    c.transform(1-.035*Math.abs(u),.045*v,.045*u,1-.04*Math.abs(v),0,0)
    const sheen=foil?grad(-629+fx*569,-373+fy*137,43+fx*539,261+fy*123,'#a96d32','#ffedac','#e1c288','#cbf7ea','#ffa9ca','#fff9ef','#dfba5f','#8c6233'):ink
    shadow(()=>rect(-310,-413,620,826,40,'#fffbe8'),48,29,'#6b44235c',12)
    rect(-299,-402,598,804,34,sheen)
    rect(-285,-388,570,776,22,ink)
    rect(-269,-372,538,744,17,'#fff8e1')
    rect(-251,-294,502,485,172,tint)
    rect(-242,-284,484,466,164,null,sheen,7)
    text(d.traits[i].toUpperCase(),0,-335,24,ink,'bold','center',351)
    for(let k=0;k<16;k++)star(211*Math.cos(k*tau/16),-62+197*Math.sin(k*tau/16),12,sheen)
    shadow(()=>img(i,-280,-260,560,422,'contain'),9,7,'#62361f32')
    serif(d.names[i],0,256,56,ink,'center',463,'bold italic')
    star(0,329,29,sheen,8,.4);for(let s of [-1,1])stroke([[s*55,329],[s*181,329]],sheen,4)
    for(let a of [-1,1])for(let b of [-1,1])star(a*214,b*326,21,sheen)
   })
  }}

}
