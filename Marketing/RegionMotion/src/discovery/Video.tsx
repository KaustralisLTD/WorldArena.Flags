import {beatAt, captionAt, language} from '../campaign';
import type batch from './cedar-batch.json';
import React from 'react';
import {AbsoluteFill, CanvasImage, Sequence, staticFile, useCurrentFrame, useVideoConfig, interpolate, spring} from 'remotion';
import {Audio} from '@remotion/media';
import paths from './map.json';
import data from './data.json';

const ink='#17252b',lime='#d4f46b',blue='#275cdb',cream='#f4f1e8';
const clamp={extrapolateLeft:'clamp',extrapolateRight:'clamp'} as const;
type Voice = (typeof data)[number];
type Cedar = (typeof batch)[number];
type Beat = Voice['beats'][number] | Cedar['beats'][number];
const labels={
 en:{answer:'THE REVEAL',think:'LOOK CLOSER',end:'YOUR TURN',slovenia:'SLOVENIA',hungary:'HUNGARY',jamaica:'JAMAICA',rome:'ROME',ny:'NEW YORK',france:'FRANCE',brazil:'BRAZIL',guiana:'FRENCH GUIANA',next:'Play more · links on the channel',options:['HUNGARY','FINLAND','POLAND'],bled:['SWITZERLAND','SLOVENIA','AUSTRIA']},
 ru:{answer:'РАЗГАДКА',think:'ПРИСМОТРИСЬ',end:'ТВОЯ ОЧЕРЕДЬ',slovenia:'СЛОВЕНИЯ',hungary:'ВЕНГРИЯ',jamaica:'ЯМАЙКА',rome:'РИМ',ny:'НЬЮ-ЙОРК',france:'ФРАНЦИЯ',brazil:'БРАЗИЛИЯ',guiana:'ФРАНЦУЗСКАЯ ГВИАНА',next:'Играть дальше · ссылки на канале',options:['ВЕНГРИЯ','ФИНЛЯНДИЯ','ПОЛЬША'],bled:['ШВЕЙЦАРИЯ','СЛОВЕНИЯ','АВСТРИЯ']},
 uk:{answer:'РОЗГАДКА',think:'ПРИДИВИСЬ',end:'ТВОЯ ЧЕРГА',slovenia:'СЛОВЕНІЯ',hungary:'УГОРЩИНА',jamaica:'ЯМАЙКА',rome:'РИМ',ny:'НЬЮ-ЙОРК',france:'ФРАНЦІЯ',brazil:'БРАЗИЛІЯ',guiana:'ФРАНЦУЗЬКА ГВІАНА',next:'Грати далі · посилання на каналі',options:['УГОРЩИНА','ФІНЛЯНДІЯ','ПОЛЬЩА'],bled:['ШВЕЙЦАРІЯ','СЛОВЕНІЯ','АВСТРІЯ']},
 es:{answer:'LA RESPUESTA',think:'MIRA BIEN',end:'TE TOCA',slovenia:'ESLOVENIA',hungary:'HUNGRÍA',jamaica:'JAMAICA',rome:'ROMA',ny:'NUEVA YORK',france:'FRANCIA',brazil:'BRASIL',guiana:'GUAYANA FRANCESA',next:'Juega más · enlaces en el canal',options:['HUNGRÍA','FINLANDIA','POLONIA'],bled:['SUIZA','ESLOVENIA','AUSTRIA']}
};
const Flag=({country}:{country:string})=> country==='Jamaica'?<svg viewBox="0 0 600 300" width="100%"><rect width="600" height="300" fill="#009b3a"/><path d="M0 0L300 150L0 300Z M600 0L300 150L600 300Z" fill="#111"/><path d="M0 0L600 300M0 300L600 0" stroke="#fed100" strokeWidth="40"/></svg>:country==='France'?<svg viewBox="0 0 300 200" width="100%"><path fill="#002395" d="M0 0H100V200H0Z"/><path fill="white" d="M100 0H200V200H100Z"/><path fill="#ed2939" d="M200 0H300V200H200Z"/></svg>:<svg viewBox="0 0 300 200" width="100%"><path fill="#ce2939" d="M0 0H300V67H0Z"/><path fill="white" d="M0 67H300V133H0Z"/><path fill="#477050" d="M0 133H300V200H0Z"/></svg>;

const Caption=({beat,frame}:{beat:Beat;frame:number})=>{
 const page='captions' in beat ? captionAt(beat.captions,frame) : undefined;
 if(page){return <div style={{fontSize:58,lineHeight:1.17,fontWeight:750,maxWidth:865,letterSpacing:-1.5}}>{page.text}</div>;}
 const words=beat.text.split(/\s+/);const chunks:string[]=[];
 for(let i=0;i<words.length;i+=7)chunks.push(words.slice(i,i+7).join(' '));
 const elapsed=frame-beat.from_frame;const ix=Math.min(chunks.length-1,Math.floor(elapsed/beat.duration_frames*chunks.length));
 return <div style={{fontSize:58,lineHeight:1.17,fontWeight:750,maxWidth:865,letterSpacing:-1.5}}>{chunks[ix]}</div>;
};

export const DiscoveryVideo:React.FC<{id:string;metadata?:Cedar}>=({id,metadata})=>{
 const m=metadata??data.find(x=>x.id===id);
 if(!m) throw new Error(`Unknown discovery video: ${id}`);
 const f=useCurrentFrame();const {fps,durationInFrames}=useVideoConfig();const l=labels[language(m.lang)];
 const beat=beatAt<Beat>(m.beats,f);
 const reveal=f>=m.beats[2].from_frame;const end=beat.index===4;const revealAt=m.beats[2].from_frame;
 const pop=spring({frame:Math.max(0,f-revealAt),fps,config:{damping:17}});
 const title=reveal?(m.topic==='Border'?l.france+' × '+l.brazil:m.topic==='Bled'?l.slovenia:m.topic==='Name'?l.hungary:m.topic==='Jamaica'?l.jamaica:l.rome+' ↑'):m.segments[0];
 const colors=m.topic==='Bled'?['#e5f1ea','#143c35']:m.topic==='Jamaica'?['#122a23','#f4f1e8']:[cream,ink];
 const fg=colors[1];
 return <AbsoluteFill style={{background:colors[0],color:fg,fontFamily:'Arial, sans-serif',overflow:'hidden'}}>
  <div style={{position:'absolute',inset:0,opacity:.055,backgroundImage:'linear-gradient(#556 1px,transparent 1px),linear-gradient(90deg,#556 1px,transparent 1px)',backgroundSize:'90px 90px',transform:`translateY(${f*.06}px)`}}/>
  <div style={{position:'absolute',left:82,right:100,top:100,display:'flex',justifyContent:'space-between',alignItems:'center',fontSize:27,letterSpacing:4,fontWeight:700}}><span>WORLD ARENA</span><span style={{background:fg,color:colors[0],padding:'12px 18px',borderRadius:30}}>{m.lang==='uk'?'UA':m.lang.toUpperCase()} · {String(Object.keys(labels).indexOf(m.lang)+1).padStart(2,'0')}</span></div>
  <div style={{position:'absolute',left:82,top:200,right:110}}>
   <div style={{fontSize:25,letterSpacing:4,fontWeight:700,color:m.topic==='Jamaica'?lime:blue,marginBottom:20}}>{end?l.end:reveal?l.answer:l.think}</div>
   <div style={{fontSize:m.topic==='Border'&&reveal?76:90,lineHeight:1.01,letterSpacing:-4,fontWeight:900,transform:reveal?`translateY(${(1-pop)*20}px)`:'none'}}>{title}</div>
  </div>
  <div style={{position:'absolute',left:72,right:92,top:490,height:680}}>
  {m.topic==='Border'&&<div style={{position:'relative',height:'100%',borderRadius:35,overflow:'hidden',background:'#17353e'}}>
   <svg viewBox={reveal?'283 222 210 175':'0 40 1080 460'} style={{width:'100%',height:'100%'}}>
    {paths.map((p,i)=><path key={i} d={p.d} fill={p.name==='France'?lime:p.name==='Brazil'?'#44bfa2':'#45636a'} stroke="#17353e" strokeWidth={reveal?.35:1}/>)}
    {reveal&&<><circle cx={380.1} cy={258.3} r={3+Math.sin(f*.1)*.6} fill={lime}/><path d="M380 258L420 237" stroke={lime} strokeWidth=".7"/></>}
   </svg>
   <div style={{position:'absolute',left:30,top:30,width:105}}><Flag country="France"/></div>
   <div style={{position:'absolute',left:30,right:30,bottom:30,color:'white',fontSize:reveal?32:40,fontWeight:800}}>{reveal?l.guiana:l.france+'  ↔  '+l.brazil}</div>
   {reveal&&<div style={{position:'absolute',right:35,top:45,background:lime,color:ink,padding:16,borderRadius:20,fontSize:30,fontWeight:800}}>✓ {l.france}</div>}
  </div>}
  {m.topic==='Bled'&&<><div style={{height:520,overflow:'hidden',borderRadius:34,position:'relative'}}><CanvasImage src={staticFile('discovery-voice/bled.jpg')} style={{width:'100%',height:'100%',objectFit:'cover',transform:`scale(${interpolate(f,[0,revealAt,revealAt+40,durationInFrames],[1.65,1.65,1,1.05],clamp)})`}}/><div style={{position:'absolute',bottom:18,left:24,color:'white',fontSize:20,textShadow:'0 1px 3px black'}}>James Southorn · CC BY 2.0</div></div><div style={{display:'flex',gap:10,marginTop:25}}>{l.bled.map((s:string,i:number)=><div key={s} style={{flex:1,padding:'23px 10px',textAlign:'center',fontWeight:800,fontSize:27,borderRadius:20,background:reveal&&i===1?lime:'#ffffff',opacity:reveal&&i!==1?.35:1}}>{reveal&&i===1?'✓ ':''}{s}</div>)}</div></>}
  {m.topic==='Name'&&<><div style={{background:ink,color:cream,borderRadius:34,padding:'65px 30px',height:340,display:'flex',flexDirection:'column',justifyContent:'center',gap:40,textAlign:'center',position:'relative'}}><div style={{fontSize:62,letterSpacing:0,color:lime}}>MAGYARORSZÁG</div><div style={{fontSize:reveal?80:160,fontWeight:900,letterSpacing:-4}}>{reveal?l.hungary:'?'}</div><div style={{position:'absolute',right:30,top:25,width:80,opacity:reveal?1:0}}><Flag country="Hungary"/></div></div><div style={{display:'flex',flexDirection:'column',gap:15,marginTop:26}}>{l.options.map((s:string,i:number)=><div key={s} style={{display:'flex',justifyContent:'space-between',fontSize:40,padding:'19px 28px',fontWeight:800,borderRadius:18,background:reveal&&i===0?lime:'white',opacity:reveal&&i>0?.3:1}}><span>{String.fromCharCode(65+i)} · {s}</span>{reveal&&i===0?'✓':''}</div>)}</div></>}
  {m.topic==='Jamaica'&&<><div style={{display:'flex',justifyContent:'center',gap:35,marginTop:35}}>{['#f34a48','white','#4a7bff'].map((c,i)=><div key={c} style={{width:175,height:175,borderRadius:'50%',background:c,position:'relative',transform:`scale(${1+Math.sin(f*.06+i)*.03})`}}><div style={{position:'absolute',height:14,width:190,background:colors[0],left:-7,top:80,transform:'rotate(-40deg)',boxShadow:'0 0 0 7px #d4f46b'}}/></div>)}</div><div style={{marginTop:60,width:600,marginLeft:'auto',marginRight:'auto',borderRadius:20,overflow:'hidden',opacity:reveal?1:.18,transform:`scale(${reveal?.9+pop*.1:1})`}}>{reveal?<Flag country="Jamaica"/>:<div style={{height:300,display:'flex',alignItems:'center',justifyContent:'center',fontSize:200,fontWeight:900}}>?</div>}</div><div style={{display:'flex',justifyContent:'center',gap:25,marginTop:35}}>{['#009b3a','#111','#fed100'].map(c=><div key={c} style={{width:90,height:25,borderRadius:20,background:c,border:'2px solid #ccc'}}/>)}</div></>}
  {m.topic==='Latitude'&&<div style={{height:'100%',background:ink,color:'white',borderRadius:34,padding:40,position:'relative',overflow:'hidden'}}>
   <div style={{position:'absolute',right:-120,top:40,width:500,height:500,border:'2px solid #507080',borderRadius:'50%',opacity:.45}}/>
   {reveal&&[42,41,40].map((n,i)=><div key={n} style={{position:'absolute',left:35,right:35,top:110+i*200,borderTop:'2px dashed #567078',fontSize:24,color:'#9ab9c7',paddingTop:8}}>{n}° N</div>)}
   <div style={{position:'absolute',left:60,top:reveal?130:260,color:lime,fontWeight:900,fontSize:62}}>{l.rome}<div style={{fontSize:90}}>{reveal?'41.9° N':'?'}</div></div>
   <div style={{position:'absolute',right:50,top:reveal?370:260,fontWeight:900,fontSize:48}}>{l.ny}<div style={{fontSize:80}}>{reveal?'40.7° N':'?'}</div></div>
   <div style={{position:'absolute',bottom:28,left:40,fontSize:23,color:'#9ab9c7'}}>↑ N · {m.lang==='ru'?'СЕВЕР':m.lang==='uk'?'ПІВНІЧ':m.lang==='es'?'NORTE':'NORTH'}</div>
  </div>}
  </div>
  <div style={{position:'absolute',left:82,right:110,top:1240,minHeight:210}}><Caption beat={beat} frame={f}/></div>
  <div style={{position:'absolute',left:82,right:110,top:1535,borderTop:`2px solid ${fg}30`,paddingTop:25}}><div style={{fontSize:30,fontWeight:700,marginBottom:17}}>{l.next}</div><div style={{fontSize:30,color:m.topic==='Jamaica'?lime:blue}}>{m.game_url.replace('https://','')} ↗</div></div>
  <div style={{position:'absolute',left:82,right:110,bottom:160,height:5,background:fg+'22'}}><div style={{height:5,background:m.topic==='Jamaica'?lime:blue,width:`${f/durationInFrames*100}%`}}/></div>
  {'mixed_audio' in m?<Audio src={staticFile(m.mixed_audio)} premountFor={fps}/>:<>
   {m.beats.map((b)=><Sequence key={b.index} from={b.from_frame} durationInFrames={b.duration_frames} premountFor={fps} name={`Voice ${b.index+1}`}><Audio src={staticFile('discovery-voice/'+b.audio)}/></Sequence>)}
   <Audio src={staticFile('viral-six/original-discovery-beat.wav')} loop volume={interpolate(f,[0,12,durationInFrames-25,durationInFrames],[.04,.075,.075,0],clamp)}/>
  </>}
 </AbsoluteFill>;
};
