const fs=require('fs'),path=require('path'),cp=require('child_process');
const root=path.resolve(__dirname,'..'),sharp=require('sharp');
const records=JSON.parse(fs.readFileSync(root+'/metadata.json'))
const dark='#10222e',white='#fff7e6',mint='#bcfa65',gold='#ffd263',red='#ff765d',marine='#49c8f2',blue='#2573e7';
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const R=(x,y,w,h,c,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>'
const C=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
const P=(d,c,s="none",w=1)=>'<path d="'+d+'" stroke="'+s+'" stroke-linecap="round" stroke-linejoin="round" stroke-width="'+w+'" fill="'+c+'"/>'
const T=(s,x,y,sz,c=white,anc='middle',wt=800)=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" font-family="Arial, Helvetica, sans-serif" font-weight="'+wt+'" text-anchor="'+anc+'" font-size="'+sz+'">'+esc(s)+'</text>';
const G=(x,y,s,k=1)=>'<g transform="translate('+x+','+y+') scale('+k+')">'+s+'</g>'
const times=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const stroke=(d,c,w)=>P(d,'none',c,w);
const width=s=>[...s].reduce((v,z)=>v+(' i!.,:;ліІ|’tfr'.includes(z)?.32:'mwWMЮЖЩШДФЫ'.includes(z)?.97:/[A-ZА-Я0-9]/.test(z)?.74:.612),0)
function fit(s,maxW,maxS){return Math.min(maxS,Math.floor(maxW/width(s)))}
function paragraph(s,y,maxS=78,limit=3,w=860,c=white){
 let z=maxS,L;
 for(;z>28;z-=2){L=[''];for(let word of s.split(' ')){let line=(L.at(-1)+' '+word).trim();if(width(line)*z>w)L.push(word);else L[L.length-1]=line}if(L.length<=limit && z*(1.07*(L.length-1)+1.08)<=295)break}
 return L.map((l,i)=>T(l,511,y+z*(.32+1.07*(i-(L.length-1)/2)),z,c)).join('')
}
function icon(r,phase,ans){
 const k=r.topic,j=r.lang==='ru',n=phase,ink=dark,D='#133747',p=['#43b9e2','#fca168','#bcb0ff','#81e3c2','#fbc345'][r.episode%5],bg=R(0,0,882,438,p,42)
 const rays=times(12,i=>'<g transform="rotate('+(i*30+n*10)+' 441 219)">'+R(431,32,20,45,white,10)+'</g>')
 const waves=(y,c)=>stroke('M-50 '+y+times(7,i=>' q35 -27 70 0 t70 0'),c,14)
 const sky=C(686-8*n,100,58,gold)+C(130,100,16,white)+R(109,93,110,24,white,12)
 const hills=P('M0 316L201 128L355 286L555 70L880 326V440H0Z',D)
 const boat=G(330+n*18,210,P('M0 70H185L150 113H35Z',ink)+R(44,23,92,47,white)+R(64,0,20,26,red)+times(3,i=>C(61+i*29,46,8,blue)))
 const sign=(t,x,y,c=white,size=86)=>G(x,y,R(-147,-84,294,168,c,26)+T(t,0,30,fit(t,260,size),ink))
 const house=(x,y,c)=>G(x,y,R(-40,0,80,74,c,4)+P('M-52 2L0 -47L52 2Z',red)+R(-10,36,22,38,ink)+C(0,14,9,ink))
 let a=''
 if(r.flag){
  const file=root+'/assets/flags/'+r.code+'.svg'
  const f=fs.readFileSync(file,'utf8').replace(/<svg[^>]*>/,'').replace('</svg>','')
  if(/<script|https?:\/\/(?!www.w3.org)/.test(f))throw Error(file)
  let mask=''
  if(!ans){
    if(k==='memory'&&n===0)mask=''
    else if(k==='zoom')mask=C(118,240,74,ink)+T('?',118,273,96)
    else if(k==='bird')mask=R(130,165,380,162,ink,28)+T('?',320,283,100)
    else if(k==='letter')mask=R(0,190,640,290,ink)+T('?',320,360,114)
    else if(k==='count'&&n<3)mask=R(0,260,640,220,ink)+T('?',320,400,120)
    else if(k==='count')mask=''
    else if(k==='memory')mask=R(0,125,640,230,ink)+T('?',320,277,100)
    else mask=C(320,240,k==='faces'?171:145,ink)+T('?',320,283,132)
  }
  a=R(157,7,568,424,white,17)+G(169,15,'<svg width="640" height="480" viewBox="0 0 640 480">'+f+mask+'</svg>',.85)
 }else switch(k){
 case 'flood':a=sky+P('M0 220Q211 154 422 237T882 205V440H0Z',gold)+times(5,i=>stroke('M435 150 Q440 235 446 251 T'+(90+i*170)+' '+(386+n*10),blue,18+n*4))+times(8,i=>G(59+i*110,240+i%3*72, R(-5,-44,10,49,ink)+R(-37,-67,74,32,D,18)));break
 case 'bridge':case 'span':a=sky+R(0,340,890,110,blue)+waves(390,marine)+times(2,i=>stroke('M'+(130+620*i)+' 345l30 -287 30 287',ink,18))+R(63,69,776,30,ink)+times(11,i=>stroke('M'+(75+68*i)+' 69l34 -42 34 42',ink,9))+(k==='span'?T(j?'541 м':'541 m',438,240,94,ink)+stroke('M200 292H683M229 266L200 292L229 318M654 266L683 292L654 318',ink,13):G(192+n*86,97,stroke('M0 0V168 M170 0V168',ink,6)+R(-8,164,188,19,ink)+R(21,117,127,42,red,16)+R(43,96,72,31,red,10)+C(48,158,13,ink)+C(125,158,13,ink)));break
 case 'tower':a=times(4,i=>G(441,303-i*63,R(-259,-35,518,80,gold,35)+times(12,l=>R(-226+40*l,-21,17,28,ink,5))))+'<ellipse cx="441" cy="96" rx="270" ry="78" fill="'+red+'"/><ellipse cx="441" cy="96" rx="151" ry="46" fill="'+ink+'"/>'+R(398,260,86,88,ink,34)+T('1',441,315,38);break
 case 'terrace':a=sky+times(5,i=>G(0,110+77*i,R(-50,0,410+i*125,106,white,36)+R(-50,-6,385+i*125,44,marine,22)+R(278+125*i,14,25,48+n*4,marine,10)));break
 case 'volcano':a=C(440,199,136,gold)+P('M91 354L361 151H521L805 363Z',ink)+P('M359 152H523L628 229L485 189L397 246L426 180L291 208Z',red)+times(14,i=>C(440+Math.sin(i*31)*i*13,130-(i*15+n*15)%126,6+i%4*3,i%2?white:red))+R(0,330,900,110,blue)+waves(362,marine)+waves(412,white);break
 case 'crater':a=times(5,i=>C(455,398,354-i*60,i%2?D:ink))+G(620-43*n,67+34*n,P('M-61 -24L172 -97L46 35Z',gold)+C(0,0,66,red)+C(-21,-18,16,ink)+C(29,14,11,ink))+stroke('M0 400L272 382L363 419L484 400L593 365L900 382',gold,12);break
 case 'stairs':a=sky+hills+times(7,i=>R(25+i*120,380-i*49,122,460,white,5)+house(76+i*120,301-i*49,i%2?mint:gold));break
 case 'sand':a=sky+R(0,275,890,200,gold)+times(ans?10:4,i=>G(68+i*(ans?80:218),323+(i%3)*25,R(-7,-118,14,116,ink)+C(0,-145,49+(i*11)%38,i%2?'#158268':D)+C(-9,-115,40,i%2?'#158268':D),ans?1.26:.23))+waves(423,blue);break
 case 'islands':a=R(0,0,882,438,blue)+times(ans?118:22+13*n,i=>C(36+i%15*57,42+Math.floor(i/15)*51+Math.sin(i*314)*9,12+i%9,(i%3===0?mint:gold)));break
 case 'tunnel':a=sky+R(0,102,890,370,'#994c32')+times(7,i=>R(61+i*120,100,39,62+i*30,ink,7))+stroke('M-25 156L890 386',ink,60)+stroke('M-25 166L890 396',marine,31)+times(7,i=>C(40+i*120+n*10,182+(i*120+n*10)*.251,7,white));break
 case 'peaks':a=sky+times(5,i=>G(102+i*169,208+(i%2)*77-i*18,R(-72,0,145,440,i%2?D:ink,42)+(ans?house(0,-72,gold):T('?',0,-16,66,ink))));break
 case 'caves':a=R(0,0,900,450,'#bc5a39')+times(24,i=>G(15+(i%8)*109,4+Math.floor(i/8)*149,R(0,0,88,183,gold,44)+R(7,8,74,175,i===n+9?white:ink,37)+C(44,55,14,red)+P('M16 123L44 72L72 123Z',red)));break
 case 'lagoon':a=R(0,0,890,450,blue)+'<ellipse cx="441" cy="219" rx="300" ry="164" fill="'+marine+'" stroke="'+gold+'" stroke-width="42" stroke-dasharray="310 56"/>'+(ans?G(398+n*13,219,C(98,0,28,D)+times(4,i=>C(i%2?-58:58,i>1?56:-56,22,D))+C(0,0,81,'#32804e')+C(0,0,54,mint)+C(0,0,39,D)):T('?',441,276,150,ink));break
 case 'dragon':a=G(416,226,P('M-373 59 Q-254 -6 -139 -50T123 -29L179 -76L321 -60L335 5L192 17L85 48L-110 21Z',ink)+C(257,-47,9,gold)+stroke('M-119 0l-43 73h56 M102 5l43 75h49',ink,32)+stroke('M332 0l54 6l24 -9 M386 6l22 16',red,7)+times(11,i=>C(-100+17*i,-24+Math.sin(i)*10,5,mint)));break
 case 'wall':a=times(24,i=>'<g transform="translate(440 220) scale(1.63 1) rotate('+(i*15+n*3)+')">'+R(-18,-192,36,52,D,4)+R(-18,-195,36,22,white,3)+'</g>')+T(ans?'360°':'?',440,262,123,ink);break
 case 'underground':a=sky+R(0,127,900,320,'#ae5335')+times(3,i=>G(126+i%2*238,156+i*97,R(0,0,383,66,ink,30)+R(i%2?36:294,21,34,ans?83:27,ink,9)+C(161+n*25,33,12,gold)));break
 case 'percent':a=times(3,i=>G(60,49+i*122,R(0,0,760,94,ink,32)+R(12,12,(ans?[273,660,693][i]:[338,338,338][i]+n*29),70,[gold,red,mint][i],24)+T(ans?['37%','90%','95%'][i]:['A','B','C'][i],54,66,52,ink,'start')));break
 case 'pair':a=sign('NO',167,218)+sign(ans?'SE':'?',441,218,mint)+sign('FI',715,218);break
 case 'tickets': a=G(56,44,R(0,0,770,350,white,30)+T('PL  →  SK',385,129,107,ink)+times(21,i=>R(17+i*36,165,17,5,ink))+times(3,i=>G(24+i*248,202,R(0,0,227,111,ans&&i===0?mint:ink,17)+T(ans?['A   SK','B   CZ','C   LT'][i]:'ABC'[i]+'   ?',113,74,52,ans&&i===0?ink:white))));break
 case 'route':case 'code':case 'divide':
  a=R(85,62,711,308,white,34)+C(612,66,30,p)+C(612,362,30,p)+times(12,i=>R(605,102+20*i,7,13,ink))+times(16,i=>R(658+i*6,117,2+i%3,196,ink))+T(({route:ans?'BRU → LUX':'BRU → ?',tickets:'SK',code:'.kh',divide:ans?'PE × PY':'PE × ?'})[k],346,258,94,ink);break
 default:throw Error(k)
 }
 if(!ans) {
 if(k==='bridge')a=sky+R(0,340,890,110,blue)+waves(390,marine)+times(2,i=>stroke('M'+(130+620*i)+' 345l30 -287 30 287',ink,18))+R(63,69,776,30,ink)+C(441,216,95,ink)+T('?',441,262,131)
 if(k==='volcano')a=sky+R(0,280,890,164,blue)+waves(322,marine)+waves(392,white)+T('1963',408,220,154,ink)
 if(k==='crater')a=times(5,i=>C(455,398,354-i*60,i%2?D:ink))+T('?',451,332,180,white)
 if(k==='stairs')a=sky+hills+times(7,i=>house(76+i*120,301-i*37,i%2?mint:gold))+R(0,330,900,110,ink)+T('?',441,405,72)
 if(k==='dragon')a=sky+hills+times(3,i=>C(336+i*76,181+(i%2)*30,33,gold))+C(414,286,62,gold)
 if(k==='wall')a=R(0,0,882,438,p)+times(6,i=>R(64+125*i,125,83,79,D,4))+R(64,196,708,180,D,4)+T('III',420,324,123)
 if(k==='underground')a=sky+house(380,84,white)+R(0,151,890,320,'#ae5335')+T('?',441,338,142,white)
 if(k==='tunnel')a=sky+R(0,150,890,300,'#ae5335')+R(88,190,694,125,ink,60)+times(5,i=>C(135+123*i+20*n,254,21,marine))
}
return '<defs><clipPath id="window"><rect width="882" height="438" rx="42"/></clipPath></defs><g clip-path="url(#window)">'+bg+a+'</g>'
}

function render(r,phase,section,timer){
 const ru=r.lang==='ru',acc=[mint,gold,'#a8cdff','#ffa99b'][r.episode%4],isAns=section>=2,cta=section===4
 const label=ru?['ВЫЗОВ','ТВОЙ ВЫБОР','ОТВЕТ','ПОЧЕМУ','ЕЩЁ РАУНД']:['QUICK QUIZ','YOUR PICK','ANSWER','WHY IT WORKS','NEXT ROUND']
 const title=section===0?r.segments[0]:section===1?r.segments[1]:section===2?r.segments[2]:section===3?r.segments[3]:r.segments[4]
 const opt=r.options
 let body=R(0,0,1080,1920,[dark,'#1d1b3d','#122e30','#291d32'][Math.floor(r.episode/3)%4])+C(970,1550,570,'#142d3c')+C(70,50,360,'#162f3d')
 body+=T('WORLD ARENA',78,179,35,acc,'start',900)+T(ru?'ОЗВУЧКА ИИ':'AI VOICE',936,179,26,'#bad0de','end',700)
 body+=R(78,215,865,3,'#48606c')+T('0'+Math.floor(r.episode/10)+r.episode%10+'   /   '+label[section],80,287,34,white,'start',900)
 body+=times(5,i=>R(736+i*43,264,34,12,i<=section?acc:'#476678',6))
 const swap=r.episode%3===0&&!cta; body+=paragraph(title,swap?948:473,section===0?105:section===1?71:section===3?61:84,section===3?4:3,858,section===0||section===2||cta?acc:white)
 body+=G(70,swap?325:656,icon(r,phase,isAns))
 const top=1133
 if(cta){
  body+=R(76,top+55,861,161,acc,70)+T(r.instagram_endcard,505,top+155,fit(r.instagram_endcard,759,62),dark)
  body+=T(r.game_url.split('/')[2],510,top+307,42,white)
 }else{
 for(let i=0;i<3;i++){
  const y=top+i*129,good=isAns&&i===r.correct_index
  body+=R(76,y,866,112,good?mint:'#234353',32)+C(141,y+56,36,good?dark:'#375b6c')+T('ABC'[i],141,y+71,41,good?mint:white)+T(opt[i],208,y+75,fit(opt[i],623,58),good?dark:white,'start')
  if(good)body+=stroke('M847 '+(y+58)+'l18 18 39 -44',dark,12)
 }
 }
 if(timer)body+=R(76,1556,866,17,'#3b5860',9)+R(76,1556,Math.round(866*timer/3),17,acc,9)+C(859,724,54,dark)+T(''+timer,859,745,60,white)
 else if(!cta)body+=T(isAns?(ru?'УГАДАЛИ?':'DID YOU GET IT?'):(ru?'ВЫБЕРИ A, B ИЛИ C':'PICK A, B OR C'),508,1571,36,acc)
 return '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1080" height="1920" viewBox="0 0 1080 1920">'+body+'</svg>'
}
async function run(r){
 if(!process.env.STILLS)fs.mkdirSync(path.dirname(path.join(root,r.video)),{recursive:true})
 const f=root+'/source/frames/'+r.id;fs.mkdirSync(f,{recursive:true})
 let [a,b]=r.pause_frames, [h,q,answer,why,cta]=r.beats;
 const frames=[[0,0,0],[q.from_frame,1,1],[Math.round((q.from_frame+a)/2),2,1],[a,3,1,3],[a+30,4,1,2],[a+60,5,1,1],[b,2,2],[why.from_frame,3,3],[Math.round((why.from_frame+cta.from_frame)/2),4,3],[cta.from_frame,2,4]]
 let durations=[]
 for(let i=0;i<frames.length;i++){
  const [start,phase,s,timer]=frames[i],d=(frames[i+1]?.[0]??r.duration_frames)-start
  if(d<1)throw Error(r.id);durations.push(d)
  const svg=render(r,phase,s,timer)
  await sharp(Buffer.from(svg)).png({compressionLevel:1}).toFile(f+'/'+i+'.png')
  if(i===7){
   fs.copyFileSync(f+'/'+i+'.png',root+'/'+r.answer_card)
   fs.writeFileSync(root+'/'+r.answer_card.replace('.png','.svg'),svg)
  }
 }
 const d=durations.reduceRight((s,d,i)=>'if(eq(in,'+i+'),'+d+','+s+')','1')
 const zoom="if(eq(in,0),1.065-0.065*min(1,on/14),1+0.026*min(1,(on-"+frames.reduceRight((s,v,i)=>'if(eq(in,'+i+'),'+v[0]+','+s+')','0')+")/40))"
 const filter="zoompan=z='"+zoom+"':d='"+d+"':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':s=1080x1920:fps=30,format=yuv420p"
 const args=['-v','error','-y','-threads','2','-framerate','30','-i',f+'/%d.png','-i',root+'/'+r.mixed_audio,'-vf',filter,'-c:v','libx264','-preset','veryfast','-threads','4','-crf','18','-af','loudnorm=I=-16:LRA=9:TP=-3.0,aresample=48000,alimiter=limit=0.69:attack=5:release=70:level=0:latency=1,apad,atrim=end_sample='+r.duration_frames*1600+',asetpts=N/SR/TB','-t',String(r.duration_frames/30),'-ar','48000','-c:a','aac','-b:a','160k','-movflags','+faststart',root+'/'+r.video]
 if(!process.env.STILLS)cp.execFileSync('ffmpeg',args,{stdio:['ignore','ignore','inherit']})
 console.log(r.id)
}
(async()=>{for(const r of records)if(r.episode>=+process.argv[2]&&r.episode<=+process.argv[3])await run(r)})().catch(e=>{console.error(e.message.slice(0,260));process.exitCode=1})
