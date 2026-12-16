import React from 'react';
import {AbsoluteFill, CanvasImage, Composition, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import data from './approved-capital-data.json';
type Props={id:string};
const text={
 ru:{question:'Какая столица?',answer:'Правильный ответ:',more:'Больше вопросов — в World Arena',comment:'Угадал? Напиши в комментариях!',play:'Играй и узнавай мир',count:'У тебя {n} секунд'},
 en:{question:'What’s the capital?',answer:'Correct answer:',more:'More geography quizzes on World Arena',comment:'Got it right? Tell us below!',play:'Play and explore the world',count:'{n} seconds to guess'},
 es:{question:'¿Cuál es la capital?',answer:'Respuesta correcta:',more:'Más preguntas en World Arena',comment:'¿Acertaste? ¡Cuéntanos abajo!',play:'Juega y descubre el mundo',count:'Tienes {n} segundos'},
 uk:{question:'Яка столиця?',answer:'Правильна відповідь:',more:'Більше запитань — у World Arena',comment:'Вгадав? Напиши в коментарях!',play:'Грай і пізнавай світ',count:'У тебе {n} секунд'}
};
export const ApprovedCapitalV3:React.FC<Props>=({id})=>{
 const frame=useCurrentFrame();const {fps}=useVideoConfig();const q=data.find(x=>x.id===id)!;const copy=text[q.lang as keyof typeof text];const name=q.country;const options=q.options;const answer=q.answer;const city=options[answer];const reveal=frame>=9*fps;const outro=frame>=13*fps;
 return <AbsoluteFill style={{background:'#526778',color:'#fff',fontFamily:'Arial, sans-serif',overflow:'hidden'}}>
  <div style={{position:'absolute',inset:0,background:'radial-gradient(ellipse at 100% 0%, #8194a055, transparent 65%)'}}/>
  <svg width="1080" height="1920" style={{position:'absolute',opacity:.12,translate:`${interpolate(frame,[0,15*fps],[0,-30])}px 0px`}}><g fill="none" stroke="#fff" strokeWidth="2"><circle cx="1000" cy="180" r="400"/><ellipse cx="1000" cy="180" rx="170" ry="400"/><path d="M600 180H1400M640 20H1360M640 340H1360"/></g></svg>
  <div style={{position:'absolute',left:84,top:140,fontSize:31,letterSpacing:6,color:'#e7edf0'}}>WORLD ARENA</div>
  <div style={{position:'absolute',left:84,top:228,width:860,fontSize:80,fontWeight:750,lineHeight:1.08,letterSpacing:-2,opacity:interpolate(frame,[0,.3*fps],[0,1],{extrapolateRight:'clamp'}),translate:`0 ${interpolate(frame,[0,.4*fps],[20,0],{extrapolateRight:'clamp'})}px`}}>{copy.question}</div>
  <div style={{position:'absolute',left:84,top:367,display:'flex',alignItems:'center',gap:28}}>
   <div style={{background:'#fff',padding:7,borderRadius:12,boxShadow:'0 8px 24px #172d3c30',display:'flex'}}><CanvasImage src={staticFile(`capital-fixes/${q.country_code}.png`)} style={{width:148,height:98,objectFit:'contain'}}/></div>
   <div style={{fontSize:44,fontWeight:700,letterSpacing:4}}>{name}</div>
  </div>
  <div style={{position:'absolute',left:84,top:520,width:860,height:538,overflow:'hidden',borderRadius:30,boxShadow:'0 24px 64px #172d3c35'}}>
   <CanvasImage src={staticFile(q.photo)} style={{width:'100%',height:'100%',objectFit:'cover',scale:interpolate(frame,[0,15*fps],[1,1.055])}}/>
   <div style={{position:'absolute',bottom:0,left:0,right:0,padding:'28px 24px 16px',background:'linear-gradient(transparent,#000b)',fontSize:23,color:'#fff'}}>{`Photo: ${q.credit.length>48?q.credit.slice(0,45)+'…':q.credit} · ${q.license}`}</div>
  </div>
  <div style={{position:'absolute',left:84,top:1100,width:860,display:'flex',flexDirection:'column',gap:18}}>
   {!reveal?options.map((v,i)=><div key={v} style={{height:105,padding:'22px 30px',display:'flex',alignItems:'center',gap:28,background:'#f5f5f0',borderRadius:20,color:'#263c4b',fontSize:45,fontWeight:650,opacity:interpolate(frame,[.4*fps+i*4,.8*fps+i*4],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp'})}}><span style={{color:'#647b88',fontSize:32}}>{String.fromCharCode(65+i)}</span>{v}</div>):<>
    <div style={{fontSize:86,fontWeight:750,color:'#e6edbe',lineHeight:1.1}}>✓ {options[answer]}</div>
    <div style={{fontSize:43,lineHeight:1.3,marginTop:18}}>{`${copy.answer} ${city}.`}</div>
    <div style={{fontSize:38,lineHeight:1.3,marginTop:36,color:'#e7edf0'}}>{outro?copy.more:copy.comment}</div>
   </>}
  </div>
  <div style={{position:'absolute',left:84,top:1535,fontSize:35,color:'#e6edbe'}}>{reveal?copy.play:copy.count.replace('{n}',String(Math.max(1,Math.ceil(9-frame/fps))))}</div>
  <div style={{position:'absolute',left:84,top:1612,width:860,padding:'25px 16px',textAlign:'center',background:'#344e5e',border:'1px solid #92a5af',borderRadius:18,fontSize:43,fontWeight:650,letterSpacing:-.3}}>capital.worldarena.games</div>
  <div style={{position:'absolute',left:84,top:1745,width:860,height:7,background:'#ffffff30',borderRadius:8}}><div style={{height:7,width:`${Math.min(100,frame/(9*fps)*100)}%`,background:'#dfe8c0',borderRadius:8}}/></div>
 </AbsoluteFill>;
};
export const ApprovedCapitalV3Compositions=()=> <>
<Composition id="CapitalV3Day06RU" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day06RU"}}/>
<Composition id="CapitalV3Day06EN" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day06EN"}}/>
<Composition id="CapitalV3Day06ES" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day06ES"}}/>
<Composition id="CapitalV3Day06UK" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day06UK"}}/>
<Composition id="CapitalV3Day07RU" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day07RU"}}/>
<Composition id="CapitalV3Day07EN" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day07EN"}}/>
<Composition id="CapitalV3Day07ES" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day07ES"}}/>
<Composition id="CapitalV3Day07UK" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day07UK"}}/>
<Composition id="CapitalV3Day08RU" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day08RU"}}/>
<Composition id="CapitalV3Day08EN" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day08EN"}}/>
<Composition id="CapitalV3Day08ES" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day08ES"}}/>
<Composition id="CapitalV3Day08UK" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day08UK"}}/>
<Composition id="CapitalV3Day09RU" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day09RU"}}/>
<Composition id="CapitalV3Day09EN" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day09EN"}}/>
<Composition id="CapitalV3Day09ES" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day09ES"}}/>
<Composition id="CapitalV3Day09UK" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day09UK"}}/>
<Composition id="CapitalV3Day10RU" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day10RU"}}/>
<Composition id="CapitalV3Day10EN" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day10EN"}}/>
<Composition id="CapitalV3Day10ES" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day10ES"}}/>
<Composition id="CapitalV3Day10UK" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day10UK"}}/>
<Composition id="CapitalV3Day11RU" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day11RU"}}/>
<Composition id="CapitalV3Day11EN" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day11EN"}}/>
<Composition id="CapitalV3Day11ES" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day11ES"}}/>
<Composition id="CapitalV3Day11UK" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day11UK"}}/>
<Composition id="CapitalV3Day12RU" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day12RU"}}/>
<Composition id="CapitalV3Day12EN" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day12EN"}}/>
<Composition id="CapitalV3Day12ES" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day12ES"}}/>
<Composition id="CapitalV3Day12UK" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day12UK"}}/>
<Composition id="CapitalV3Day13RU" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day13RU"}}/>
<Composition id="CapitalV3Day13EN" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day13EN"}}/>
<Composition id="CapitalV3Day13ES" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day13ES"}}/>
<Composition id="CapitalV3Day13UK" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day13UK"}}/>
<Composition id="CapitalV3Day14RU" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day14RU"}}/>
<Composition id="CapitalV3Day14EN" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day14EN"}}/>
<Composition id="CapitalV3Day14ES" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day14ES"}}/>
<Composition id="CapitalV3Day14UK" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day14UK"}}/>
<Composition id="CapitalV3Day15RU" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day15RU"}}/>
<Composition id="CapitalV3Day15EN" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day15EN"}}/>
<Composition id="CapitalV3Day15ES" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day15ES"}}/>
<Composition id="CapitalV3Day15UK" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day15UK"}}/>
<Composition id="CapitalV3Day16RU" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day16RU"}}/>
<Composition id="CapitalV3Day16EN" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day16EN"}}/>
<Composition id="CapitalV3Day16ES" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day16ES"}}/>
<Composition id="CapitalV3Day16UK" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day16UK"}}/>
<Composition id="CapitalV3Day17RU" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day17RU"}}/>
<Composition id="CapitalV3Day17EN" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day17EN"}}/>
<Composition id="CapitalV3Day17ES" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day17ES"}}/>
<Composition id="CapitalV3Day17UK" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day17UK"}}/>
<Composition id="CapitalV3Day18RU" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day18RU"}}/>
<Composition id="CapitalV3Day18EN" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day18EN"}}/>
<Composition id="CapitalV3Day18ES" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day18ES"}}/>
<Composition id="CapitalV3Day18UK" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day18UK"}}/>
<Composition id="CapitalV3Day19RU" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day19RU"}}/>
<Composition id="CapitalV3Day19EN" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day19EN"}}/>
<Composition id="CapitalV3Day19ES" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day19ES"}}/>
<Composition id="CapitalV3Day19UK" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day19UK"}}/>
<Composition id="CapitalV3Day20RU" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day20RU"}}/>
<Composition id="CapitalV3Day20EN" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day20EN"}}/>
<Composition id="CapitalV3Day20ES" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day20ES"}}/>
<Composition id="CapitalV3Day20UK" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day20UK"}}/>
<Composition id="CapitalV3Day21RU" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day21RU"}}/>
<Composition id="CapitalV3Day21EN" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day21EN"}}/>
<Composition id="CapitalV3Day21ES" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day21ES"}}/>
<Composition id="CapitalV3Day21UK" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day21UK"}}/>
<Composition id="CapitalV3Day22RU" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day22RU"}}/>
<Composition id="CapitalV3Day22EN" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day22EN"}}/>
<Composition id="CapitalV3Day22ES" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day22ES"}}/>
<Composition id="CapitalV3Day22UK" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day22UK"}}/>
<Composition id="CapitalV3Day23RU" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day23RU"}}/>
<Composition id="CapitalV3Day23EN" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day23EN"}}/>
<Composition id="CapitalV3Day23ES" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day23ES"}}/>
<Composition id="CapitalV3Day23UK" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day23UK"}}/>
<Composition id="CapitalV3Day24RU" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day24RU"}}/>
<Composition id="CapitalV3Day24EN" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day24EN"}}/>
<Composition id="CapitalV3Day24ES" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day24ES"}}/>
<Composition id="CapitalV3Day24UK" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day24UK"}}/>
<Composition id="CapitalV3Day25RU" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day25RU"}}/>
<Composition id="CapitalV3Day25EN" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day25EN"}}/>
<Composition id="CapitalV3Day25ES" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day25ES"}}/>
<Composition id="CapitalV3Day25UK" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day25UK"}}/>
<Composition id="CapitalV3Day26RU" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day26RU"}}/>
<Composition id="CapitalV3Day26EN" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day26EN"}}/>
<Composition id="CapitalV3Day26ES" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day26ES"}}/>
<Composition id="CapitalV3Day26UK" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day26UK"}}/>
<Composition id="CapitalV3Day27RU" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day27RU"}}/>
<Composition id="CapitalV3Day27EN" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day27EN"}}/>
<Composition id="CapitalV3Day27ES" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day27ES"}}/>
<Composition id="CapitalV3Day27UK" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day27UK"}}/>
<Composition id="CapitalV3Day28RU" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day28RU"}}/>
<Composition id="CapitalV3Day28EN" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day28EN"}}/>
<Composition id="CapitalV3Day28ES" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day28ES"}}/>
<Composition id="CapitalV3Day28UK" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day28UK"}}/>
<Composition id="CapitalV3Day29RU" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day29RU"}}/>
<Composition id="CapitalV3Day29EN" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day29EN"}}/>
<Composition id="CapitalV3Day29ES" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day29ES"}}/>
<Composition id="CapitalV3Day29UK" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day29UK"}}/>
<Composition id="CapitalV3Day30RU" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day30RU"}}/>
<Composition id="CapitalV3Day30EN" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day30EN"}}/>
<Composition id="CapitalV3Day30ES" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day30ES"}}/>
<Composition id="CapitalV3Day30UK" component={ApprovedCapitalV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{id:"CapitalV3Day30UK"}}/>
</>;
