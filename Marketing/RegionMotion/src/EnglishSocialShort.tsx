import React from 'react';
import {AbsoluteFill, CanvasImage, Composition, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

type Quiz = {question:string; options:string[]; answer:number; flag?:string; country?:string; fact:string};
export const quizzes: Quiz[] = [
 {question:'Whose flag is this?',options:['Japan','Canada','Bangladesh'],answer:0,flag:'jp.png',fact:'White field. Red circle. This is Japan.'},
 {question:'Australia’s capital?',options:['Sydney','Canberra','Melbourne'],answer:1,country:'AUSTRALIA',fact:'Not Sydney! Australia’s capital is Canberra.'},
 {question:'Whose flag is this?',options:['Netherlands','Italy','France'],answer:2,flag:'fr.png',fact:'Blue at the hoist, then white and red.'},
 {question:'Canada’s capital?',options:['Toronto','Ottawa','Vancouver'],answer:1,country:'CANADA',fact:'Canada’s capital is Ottawa.'},
 {question:'Whose flag is this?',options:['Brazil','Argentina','Portugal'],answer:0,flag:'br.png',fact:'Green field. Yellow diamond. Blue circle.'},
 {question:'Spain’s capital?',options:['Barcelona','Valencia','Madrid'],answer:2,country:'SPAIN',fact:'Spain’s capital is Madrid.'},
 {question:'Italy’s capital?',options:['Rome','Milan','Naples'],answer:0,country:'ITALY',fact:'Rome is Italy’s capital. Got it right?'}
];
export const EnglishSocialShort: React.FC<{quizIndex:number}> = ({quizIndex}) => {
 const frame=useCurrentFrame(); const {fps}=useVideoConfig(); const q=quizzes[quizIndex]; const reveal=frame>=9*fps; const outro=frame>=13*fps;
 return <AbsoluteFill style={{background:'#0649ed',fontFamily:'Arial, sans-serif',color:'white',overflow:'hidden'}}>
  <svg width="1080" height="1920" style={{position:'absolute',opacity:.22,translate:`${interpolate(frame,[0,450],[0,-35])}px 0px`}}><g fill="none" stroke="#b8d7ff" strokeWidth="2"><circle cx="1000" cy="230" r="430"/><ellipse cx="1000" cy="230" rx="180" ry="430"/><path d="M570 230H1430M610 60H1390M610 400H1390"/></g></svg>
  <div style={{position:'absolute',left:86,top:135,fontSize:34,letterSpacing:6}}>WORLD ARENA</div>
  <div style={{position:'absolute',left:86,top:220,color:'#e7ff82',fontSize:30,letterSpacing:4}}>QUIZ {String(quizIndex+1).padStart(2,'0')} / 07</div>
  <div style={{position:'absolute',top:340,left:86,right:110,opacity:interpolate(frame,[0,.35*fps],[0,1],{extrapolateRight:'clamp'}),translate:`0 ${interpolate(frame,[0,.5*fps],[28,0],{extrapolateRight:'clamp'})}px`}}>
   <div style={{fontWeight:750,fontSize:94,lineHeight:1.06,letterSpacing:-4}}>{outro?'One more question?':q.question}</div>
  </div>
  <div style={{position:'absolute',top:605,left:86,width:820,height:450,display:'flex',justifyContent:'center',alignItems:'center',borderRadius:30,background:'#fff',boxShadow:'0 35px 70px #002c9e60',scale:interpolate(frame,[0,fps],[.94,1],{extrapolateRight:'clamp'})}}>
   {q.flag ? <CanvasImage src={staticFile('social/'+q.flag)} style={{width:690,height:400,objectFit:'contain'}}/> : <div style={{color:'#0649ed',fontSize:64,fontWeight:750,letterSpacing:2}}>{q.country}</div>}
  </div>
  <div style={{position:'absolute',top:1110,left:86,width:820,display:'flex',flexDirection:'column',gap:18}}>
   {outro ? <div style={{fontSize:64,lineHeight:1.2,fontWeight:700,color:'#e7ff82'}}>Test yourself<br/>with World Arena</div> : reveal ? <><div style={{fontSize:82,fontWeight:750,color:'#e7ff82'}}>✓ {q.options[q.answer]}</div><div style={{fontSize:44,lineHeight:1.3,marginTop:12}}>{q.fact}</div></> : q.options.map((v,i)=><div key={v} style={{padding:'22px 30px',background:'#fff',borderRadius:20,color:'#15315d',fontSize:47,fontWeight:650,opacity:interpolate(frame,[.5*fps+i*5,fps+i*5],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp'})}}><span style={{color:'#0649ed',marginRight:30}}>{String.fromCharCode(65+i)}</span>{v}</div>)}
  </div>
  <div style={{position:'absolute',left:86,top:1580,fontSize:40,color:'#e7ff82'}}>{outro?'Play — link in bio':reveal?'Got it right? Tell us below!':`${Math.max(1,Math.ceil(9-frame/fps))} seconds to guess`}</div>
  <div style={{position:'absolute',left:86,top:1685,fontSize:32,opacity:.85}}>{q.flag?'flags.worldarena.games':'capital.worldarena.games'}</div>
  <div style={{position:'absolute',left:86,top:1770,width:820,height:8,background:'#ffffff35',borderRadius:10}}><div style={{height:8,width:`${Math.min(100,frame/(9*fps)*100)}%`,background:'#e7ff82',borderRadius:10}}/></div>
 </AbsoluteFill>;
};
export const EnglishSocialCompositions=()=> <>
 <Composition id="EnglishSocialShort01" component={EnglishSocialShort} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{quizIndex:0}}/>
 <Composition id="EnglishSocialShort02" component={EnglishSocialShort} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{quizIndex:1}}/>
 <Composition id="EnglishSocialShort03" component={EnglishSocialShort} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{quizIndex:2}}/>
 <Composition id="EnglishSocialShort04" component={EnglishSocialShort} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{quizIndex:3}}/>
 <Composition id="EnglishSocialShort05" component={EnglishSocialShort} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{quizIndex:4}}/>
 <Composition id="EnglishSocialShort06" component={EnglishSocialShort} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{quizIndex:5}}/>
 <Composition id="EnglishSocialShort07" component={EnglishSocialShort} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{quizIndex:6}}/>
</>;
