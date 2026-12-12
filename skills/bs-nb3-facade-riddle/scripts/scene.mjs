export function makeScene(g,d){
 const {c,io,W,H,soft,seed,at,alpha,rect,dot,path,stroke,grad,bg,serif,mono,pill}=g

 const glyphs={
  A:'09 40 89|26 66',B:'09 00 50 81 83 54 04|54 86 88 59 09',C:'81 60 20 02 07 29 69 88',D:'09 00 40 82 87 49 09',E:'80 00 09 89|04 64',F:'80 00 09|04 64',G:'81 60 20 02 07 29 69 87 85 55',H:'00 09|80 89|04 84',I:'00 80|40 49|09 89',J:'00 80|60 67 49 29 07',K:'00 09|80 04 89',L:'00 09 89',M:'09 00 45 80 89',N:'09 00 89 80',O:'30 50 71 82 87 78 59 39 18 07 02 11 30',P:'09 00 60 81 84 65 05',Q:'30 50 71 82 87 78 59 39 18 07 02 11 30|56 89',R:'09 00 60 81 84 65 05|45 89',S:'81 60 20 02 23 75 87 69 29 08',T:'00 80|40 49',U:'00 07 29 69 87 80',V:'00 49 80',W:'00 29 44 69 80',X:'00 89|80 09',Y:'00 44 80|44 49',Z:'00 80 09 89'
 }
 const word=d.word.toUpperCase(),n=word.length,span=1250/n
 let show=false,hint=false,level=0,when=-2
 const act=(i,t)=>{if(i===0){hint=true;show=false}else{show=i===1&&!show;hint=false}level=show?1:0;when=t}
 const [sky,limestone,clay,deep]=d.colors
 function outline(letter,x,y,w,h,color,weight,offset=0){
  for(const part of glyphs[letter].split('|'))stroke(part.split(' ').map(p=>[x+w*(+p[0])/8+offset,y+h*(+p[1])/9+offset]),color,weight)
 }
 return {act,tap:(x,y,t)=>act(1,t),demo(t){level=soft((t-.4)*2.5);show=t>.5},describe:()=>show?word:hint?d.explain:d.challenge,
  draw(t){
   bg(grad(0,0,0,640,sky,'#fcf4dc'))
   dot(1350,160,97,'#f6b336')
   const h=Math.min(264,span*1.16),y=621-h
   c.lineCap='square';c.lineJoin='round'
   serif(show?word:d.challenge,89,83,show?90:74,'#343b2a','left',1138,show?'bold':'normal')
   mono(hint?d.explain:d.title.toUpperCase(),93,161,24,deep,'left',1080)
   for(let i=-2;i<n+2;i++){
    const x=175+i*span,top=y-63-67*seed(i)
    rect(x,top,span+2,706-top,0,i%2?'#efb87d':'#f6d399')
    path([[x,top],[x+span,top],[x+span,top+45],[x+34,top+18]],'#b45e3c77')
    rect(x-5,top-8,span+10,18,0,limestone)
    for(let j=0;j<4;j++)rect(x+.09*span+j*span*.223,top+23,span*.127,22,2,deep)
    const left=x+span*.15,w=span*.67
    rect(x+span*.12,y-12,span*.74,h+25,Math.min(55,span*.2),i%2?'#b16045':'#b25734')
    rect(x+span*.19,y+9,span*.64,h-4,Math.min(46,span*.19),i%2?'#813e2d':'#8c4936')
    for(let j=0;j<5;j++)stroke([[left,y+32+j*h*.19],[left+w,y+32+j*h*.19]],'#96482e',3)
    if(i>=0&&i<n){
     rect(left+w*.39,y+19,w*.082,h-15,1,clay);rect(left,y+h*.61,w*.96,h*.04,1,clay);
     // Recessed sandstone, alternating shutters and lintels disguise the stroke.
     for(let k=0;k<4;k++){
      const xx=left+w*k/3
      stroke([[xx,y-2],[xx,y+h]],'#bd6a44',span*.047)
      rect(xx-span*.037,y-h*.045,span*.074,h*.075,2,clay)
     }
     for(const j of [0,.53,1]){
      stroke([[left-22,y+j*h],[left+w+22,y+j*h]],'#d08458',span*.061)
      stroke([[left-22,y+j*h-7],[left+w+22,y+j*h-7]],'#efac71',span*.019)
     }
     outline(word[i],left,y,w,h,deep,span*.117,11)
     outline(word[i],left,y,w,h,'#e79860',span*.113)
     outline(word[i],left,y,w,h,'#facb8a',span*.048,-5)
     // Cast edges, flower boxes and leaves break the continuous outline.
     for(const j of [0,1]){
      const sx=left+(j?.71:.04)*w,sy=y+h*(j?.54:.98)
      rect(sx-w*.06,sy,w*.42,h*.058,3,limestone)
      for(let k=0;k<13;k++){
        const u=sx+seed(k+33*i+4*j)*w*.31,v=sy-5-seed(k*9+7*i+j)*h*.09
        dot(u,v,Math.min(span*.04,9),k%3===0?'#496d43':'#73925b')
        if(k%4===0)dot(u,v-6,4,'#ffdc96')
      }
     }
    }
    rect(x-5,640,span+10,15,1,deep);rect(x-5,631,span+10,14,1,limestone)
    for(let k=0;k<5;k++)rect(x+k*span/5,646,span*.069,66,2,limestone)
   }
   bgUnder()
   for(let i=0;i<n;i++){
    const a=io.reduced?.()?level:level*soft((t-when)*4-i*.16)
    alpha(hint&&i===0?.8:a,()=>outline(word[i],175+i*span+span*.15,y,span*.67,h,'#d23716',span*.067))
   }
   function bgUnder(){
    rect(0,706,1600,194,0,limestone)
    for(let k=0;k<3;k++){rect(0,706+25*k,1600,8,0,'#de995e');rect(0,714+25*k,1600,7,0,'#edba79')}
    for(let j=0;j<2;j++)at(j?1510:89,695,0,()=>{
     rect(-9,-277,18,280,0,'#6d4223')
     for(let i=0;i<23;i++)dot(52*(seed(i)-.5),-102-308*seed(i+45),27+16*seed(i+160),i%2?'#4e7146':'#36604a')
     path([[-60,-62],[60,-62],[43,36],[-43,36]],clay);rect(-67,-64,134,20,4,deep)
    })
    for(let i=0;i<n;i++)rect(94+i*79,827,58,6,3,show?'#d23716':deep)
    pill(show?d.reset:d.reveal,1189,788,324,deep,'#fff3dc',28,78)
   }
  }}

}
