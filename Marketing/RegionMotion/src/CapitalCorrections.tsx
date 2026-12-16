import React from 'react';
import {AbsoluteFill, CanvasImage, Composition, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

type Props = {country:'es'|'it'; lang:'ru'|'en'};
export const CapitalCorrection:React.FC<Props>=({country,lang})=>{
 const frame=useCurrentFrame(); const {fps}=useVideoConfig(); const ru=lang==='ru'; const es=country==='es'; const reveal=frame>=9*fps; const outro=frame>=13*fps;
 const name=es?(ru?'ИСПАНИЯ':'SPAIN'):(ru?'ИТАЛИЯ':'ITALY');
 const city=es?(ru?'Мадрид':'Madrid'):(ru?'Рим':'Rome');
 const options=es?(ru?['Барселона','Валенсия','Мадрид']:['Barcelona','Valencia','Madrid']):(ru?['Рим','Милан','Неаполь']:['Rome','Milan','Naples']);
 const answer=es?2:0;
 return <AbsoluteFill style={{background:'#526778',color:'#fff',fontFamily:'Arial, sans-serif',overflow:'hidden'}}>
  <div style={{position:'absolute',inset:0,background:'radial-gradient(ellipse at 100% 0%, #8194a055, transparent 65%)'}}/>
  <svg width="1080" height="1920" style={{position:'absolute',opacity:.12,translate:`${interpolate(frame,[0,15*fps],[0,-30])}px 0px`}}><g fill="none" stroke="#fff" strokeWidth="2"><circle cx="1000" cy="180" r="400"/><ellipse cx="1000" cy="180" rx="170" ry="400"/><path d="M600 180H1400M640 20H1360M640 340H1360"/></g></svg>
  <div style={{position:'absolute',left:84,top:140,fontSize:31,letterSpacing:6,color:'#e7edf0'}}>WORLD ARENA</div>
  <div style={{position:'absolute',left:84,top:228,width:860,fontSize:80,fontWeight:750,lineHeight:1.08,letterSpacing:-2,opacity:interpolate(frame,[0,.3*fps],[0,1],{extrapolateRight:'clamp'}),translate:`0 ${interpolate(frame,[0,.4*fps],[20,0],{extrapolateRight:'clamp'})}px`}}>{ru?'Какая столица?':'What’s the capital?'}</div>
  <div style={{position:'absolute',left:84,top:367,display:'flex',alignItems:'center',gap:28}}>
   <div style={{background:'#fff',padding:7,borderRadius:12,boxShadow:'0 8px 24px #172d3c30',display:'flex'}}><CanvasImage src={staticFile(`capital-fixes/${country}.png`)} style={{width:148,height:98,objectFit:'contain'}}/></div>
   <div style={{fontSize:44,fontWeight:700,letterSpacing:4}}>{name}</div>
  </div>
  <div style={{position:'absolute',left:84,top:520,width:860,height:538,overflow:'hidden',borderRadius:30,boxShadow:'0 24px 64px #172d3c35'}}>
   <CanvasImage src={staticFile(`capital-fixes/${es?'madrid':'rome'}.jpg`)} style={{width:'100%',height:'100%',objectFit:'cover',scale:interpolate(frame,[0,15*fps],[1,1.055])}}/>
   <div style={{position:'absolute',bottom:0,left:0,right:0,padding:'28px 24px 16px',background:'linear-gradient(transparent,#000b)',fontSize:23,color:'#fff'}}>{es?'Photo: Imaginepascal · CC BY-SA 4.0':'Photo: DAVID ILIFF · CC BY-SA 3.0'}</div>
  </div>
  <div style={{position:'absolute',left:84,top:1100,width:860,display:'flex',flexDirection:'column',gap:18}}>
   {!reveal?options.map((v,i)=><div key={v} style={{height:105,padding:'22px 30px',display:'flex',alignItems:'center',gap:28,background:'#f5f5f0',borderRadius:20,color:'#263c4b',fontSize:45,fontWeight:650,opacity:interpolate(frame,[.4*fps+i*4,.8*fps+i*4],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp'})}}><span style={{color:'#647b88',fontSize:32}}>{String.fromCharCode(65+i)}</span>{v}</div>):<>
    <div style={{fontSize:86,fontWeight:750,color:'#e6edbe',lineHeight:1.1}}>✓ {options[answer]}</div>
    <div style={{fontSize:43,lineHeight:1.3,marginTop:18}}>{ru?`${city} — столица ${es?'Испании':'Италии'}.`:`${city} is ${es?'Spain':'Italy'}’s capital.`}</div>
    <div style={{fontSize:38,lineHeight:1.3,marginTop:36,color:'#e7edf0'}}>{outro?(ru?'Больше вопросов — в World Arena':'More geography quizzes on World Arena'):(ru?'Угадал? Напиши в комментариях!':'Got it right? Tell us below!')}</div>
   </>}
  </div>
  <div style={{position:'absolute',left:84,top:1535,fontSize:35,color:'#e6edbe'}}>{reveal?(ru?'Играй и узнавай мир':'Play and explore the world'):(ru?`У тебя ${Math.max(1,Math.ceil(9-frame/fps))} секунд`:`${Math.max(1,Math.ceil(9-frame/fps))} seconds to guess`)}</div>
  <div style={{position:'absolute',left:84,top:1612,width:860,padding:'25px 16px',textAlign:'center',background:'#344e5e',border:'1px solid #92a5af',borderRadius:18,fontSize:43,fontWeight:650,letterSpacing:-.3}}>capital.worldarena.games</div>
  <div style={{position:'absolute',left:84,top:1745,width:860,height:7,background:'#ffffff30',borderRadius:8}}><div style={{height:7,width:`${Math.min(100,frame/(9*fps)*100)}%`,background:'#dfe8c0',borderRadius:8}}/></div>
 </AbsoluteFill>;
};
export const CapitalCorrectionCompositions=()=> <>
 <Composition id="SpainCorrectedRU" component={CapitalCorrection} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{country:'es',lang:'ru'}}/>
 <Composition id="SpainCorrectedEN" component={CapitalCorrection} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{country:'es',lang:'en'}}/>
 <Composition id="ItalyCorrectedRU" component={CapitalCorrection} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{country:'it',lang:'ru'}}/>
 <Composition id="ItalyCorrectedEN" component={CapitalCorrection} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{country:'it',lang:'en'}}/>
</>;
