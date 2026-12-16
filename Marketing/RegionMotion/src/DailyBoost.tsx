import React from 'react';
import {AbsoluteFill,CanvasImage,Composition,Folder,interpolate,staticFile,useCurrentFrame,useVideoConfig} from 'remotion';
import {Audio} from '@remotion/media';
import words from './daily-boost-copy.json';
type Props={lang:'en'|'ru'|'uk'|'es';kind:'red'|'capital'|'coast'};
const clamp={extrapolateLeft:'clamp',extrapolateRight:'clamp'} as const;
export const DailyBoost:React.FC<Props>=({lang,kind})=>{
 const f=useCurrentFrame(),{fps}=useVideoConfig(),t=f/fps,w=words[lang],c=w[kind],reveal=t>=6.5,correct=kind==='capital'?2:1,accent=kind==='red'?'#ffb67e':kind==='capital'?'#d3ff66':'#a7c7ff';
 const letters=lang==='ru'||lang==='uk'?['А','Б','В']:['A','B','C'];
 return <AbsoluteFill style={{background:'#122823',color:'#f8f6ec',fontFamily:'Arial,sans-serif',overflow:'hidden'}}>
 <Audio src={staticFile('viral-six/original-discovery-beat.wav')} premountFor={fps} volume={n=>interpolate(n,[0,.2*fps,13.8*fps,15*fps],[0,.85,.85,0],clamp)}/>
 <div style={{position:'absolute',right:-350,top:400,width:900,height:900,borderRadius:'50%',border:'3px solid #ffffff0b',scale:interpolate(t,[0,15],[.9,1.2],clamp)}}/>
 <div style={{position:'absolute',left:80,top:110,fontSize:30,fontWeight:800,letterSpacing:4,color:accent}}>WORLD ARENA / {lang==='uk'?'UA':lang.toUpperCase()}</div>
 <div data-qa="headline" style={{position:'absolute',left:80,top:230,width:870,fontSize:lang==='es'?84:90,lineHeight:1.06,fontWeight:900,letterSpacing:-2.5,whiteSpace:'pre-line',translate:`0 ${interpolate(t,[0,.35],[28,0],clamp)}px`}}>{c.title}</div>
 <div style={{position:'absolute',left:80,top:465,width:870,fontSize:42,lineHeight:1.18,color:accent}}>{c.hint}</div>
 {c.choices.map((choice,i)=><div key={choice} style={{position:'absolute',left:80,top:600+i*215,width:870,height:185,background:reveal&&i===correct?accent:'#f7f4e9',color:'#122823',borderRadius:26,padding:'22px 30px',display:'flex',alignItems:'center',gap:24,opacity:reveal&&i!==correct?.4:1,translate:`${interpolate(t,[i*.12,.35+i*.12],[50,0],clamp)}px 0`,scale:reveal&&i===correct?interpolate(t,[6.5,6.8],[1,1.025],clamp):1}}>
 <span style={{fontSize:48,fontWeight:900,width:46,flexShrink:0}}>{reveal&&i===correct?'✓':letters[i]}</span>
 {kind==='red'&&(i<2?<CanvasImage src={staticFile('capital-fixes/'+(i===0?'no':'se')+'.png')} premountFor={fps} style={{width:190,height:125,objectFit:'contain'}}/>:<svg width="190" height="125" viewBox="0 0 300 200" style={{flexShrink:0}}><rect width="100" height="200" fill="#002654"/><rect x="100" width="100" height="200" fill="#fff"/><rect x="200" width="100" height="200" fill="#ed2939"/></svg>)}
 <span data-qa="choice" style={{fontSize:kind==='red'?49:56,lineHeight:1.12,fontWeight:850}}>{choice}</span>
 {kind==='coast'&&reveal&&i===correct&&<span style={{fontSize:70,marginLeft:'auto',color:'#24577d'}}>≈</span>}
 </div>)}
 <div style={{position:'absolute',left:80,top:1285,width:870,height:8,background:'#ffffff18',borderRadius:4}}><div style={{height:8,background:accent,width:`${interpolate(t,[0,6.5],[100,0],clamp)}%`}}/></div>
 <div style={{position:'absolute',left:80,top:1330,width:870,fontSize:30,fontWeight:800,letterSpacing:2,color:accent}}>{reveal?w.answer:Math.max(1,Math.ceil(6.5-t))+' · '+w.pick}</div>
 <div data-qa="answer" style={{position:'absolute',left:80,top:1385,width:870,fontSize:72,fontWeight:900,lineHeight:1.08,opacity:reveal?1:0}}>{c.answer}</div>
 <div data-qa="explanation" style={{position:'absolute',left:80,top:1500,width:870,fontSize:42,lineHeight:1.22,whiteSpace:'pre-line',opacity:reveal?1:0}}>{c.explain}</div>
 <div style={{position:'absolute',left:80,top:1680,width:870,fontSize:33,fontWeight:800,color:accent,opacity:t>=11?1:0}}>{w.cta}</div>
 <div style={{position:'absolute',left:80,top:1740,fontSize:36}}>{kind==='capital'?'capital':'flags'}.worldarena.games ↗</div>
 </AbsoluteFill>;
};
export const DailyBoostRoot=()=> <Folder name="Daily-Boost-01">
<Composition id="BoostNoRedEN" component={DailyBoost} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"red",lang:"en"}}/>
<Composition id="BoostCanberraEN" component={DailyBoost} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"capital",lang:"en"}}/>
<Composition id="BoostCoastEN" component={DailyBoost} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"coast",lang:"en"}}/>
<Composition id="BoostNoRedRU" component={DailyBoost} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"red",lang:"ru"}}/>
<Composition id="BoostCanberraRU" component={DailyBoost} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"capital",lang:"ru"}}/>
<Composition id="BoostCoastRU" component={DailyBoost} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"coast",lang:"ru"}}/>
<Composition id="BoostNoRedUK" component={DailyBoost} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"red",lang:"uk"}}/>
<Composition id="BoostCanberraUK" component={DailyBoost} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"capital",lang:"uk"}}/>
<Composition id="BoostCoastUK" component={DailyBoost} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"coast",lang:"uk"}}/>
<Composition id="BoostNoRedES" component={DailyBoost} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"red",lang:"es"}}/>
<Composition id="BoostCanberraES" component={DailyBoost} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"capital",lang:"es"}}/>
<Composition id="BoostCoastES" component={DailyBoost} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"coast",lang:"es"}}/>
</Folder>;
