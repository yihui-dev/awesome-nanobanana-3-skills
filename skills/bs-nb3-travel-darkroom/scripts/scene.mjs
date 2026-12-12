export function makeScene(g,d){
 const {c,images,io,tau,soft,wrap,seed,layer,at,alpha,shadow,rect,dot,stroke,grad,bg,text,serif,mono,img,pill}=g

 let selected=0,stage=0,atTime=0,manual=null,focus=[.5,.5]
 function act(i,t){
  manual=null
  if(i===2){const mime=d.images[selected].match(/^data:image\/(\w+)/)?.[1];if(mime)io.download?.('photo-'+(selected+1)+'.'+mime,d.images[selected]);return}
  if(i===0){selected=wrap(selected+1,images.length);stage=0}else stage=wrap(stage+1,3)
  atTime=t
 }
 function corner(x,y,k,h){stroke([[x+k*65,y],[x,y],[x,y+h*65]],'#fffbe7',5)}
 return {act,standaloneActions:[2],tap(x,y,t){if(stage===0&&x>=54&&x<1150&&y<800){focus=[x/1600,y/900];return}act(1,t)},running:t=>stage===1&&t-atTime<2.8,describe:()=>d.labels[selected]+', '+d.action[stage],
  demo(t){stage=t<.3?0:t<.69?1:2;manual=soft((t-.3)/.36)},
  draw(t){
   const ink='#47301b',cream='#fff5df',v=manual??(io.reduced?.()?1:soft((t-atTime)/2.44))
   if(stage===0){
    img(selected,0,0,1600,900)
    rect(0,0,1600,900,0,grad(0,0,0,900,'#38200c3d','#ffffff00','#3b25076f'))
    corner(55,53,1,1);corner(1544,53,-1,1);corner(55,848,1,-1);corner(1544,848,-1,-1)
    mono(d.roll,94,101,26,cream,'left',989)
    const a=focus[0]*1600,b=focus[1]*900
    dot(a,b,79,null,cream,3);dot(a,b,7,cream)
    for(let i=0;i<4;i++)at(a,b,i*tau/4,()=>stroke([[53,0],[101,0]],cream,2))
    dot(1384,740,76,null,cream,5);dot(1384,740,60,cream)
    text(d.action[stage],96,777,34,cream,'bold','left',511)
   }else if(stage===1){
    bg(grad(0,0,1600,900,'#c33417','#a31c13','#dd4223'))
    shadow(()=>rect(264,65,1072,765,69,'#ef6042','#ffbc90',10),28,16,'#58070587')
    rect(296,96,1008,701,47,'#851407','#c21f0d',14)
    at(791,444,-.06,()=>{
     shadow(()=>rect(-432,-295,864,590,5,'#ffc699'),22,13)
     alpha(v,()=>img(selected,-407,-271,814,542))
     layer(()=>{c.globalCompositeOperation='multiply';rect(-431,-294,862,588,3,'#ff734c')})
    })
    for(let i=0;i<29;i++)dot(331+seed(i)*924,150+seed(i+100)*631,5+seed(i+77)*12,null,'#fff9cd4d',2)
    pill(d.action[1],1149,744,394,cream,'#9b160d',28,82)
   }else{
    bg(grad(0,0,1320,870,'#ffdf9b','#f0bc74','#fff1d1'))
    stroke([[0,83],[800,112],[1600,68]],'#986238',7)
    at(775,474,-.058,()=>{
     shadow(()=>rect(-479,-359,958,718,4,'#fffbee'),31,21,'#6031186a',9)
     img(selected,-454,-333,908,605)
     serif(d.labels[selected],-418,315,38,ink,'left',696,'italic')
     mono('0'+(selected+1),384,318,25,ink)
     for(let x of [-289,285]){shadow(()=>rect(x,-408,49,104,7,'#c98b49'),8,7);rect(x+8,-409,29,102,4,'#edb675');rect(x,-371,48,12,1,'#876e52')}
    })
   }
  }}

}
