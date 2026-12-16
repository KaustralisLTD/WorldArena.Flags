import React from 'react';
import {AbsoluteFill,Composition,Folder,interpolate,staticFile,useCurrentFrame,useVideoConfig} from 'remotion';
import {Audio} from '@remotion/media';
import words from './daily-boost-v3-copy.json';
type Props={lang:'en'|'ru'|'uk'|'es';kind:'pair'|'error'|'form'|'code'};
const clamp={extrapolateLeft:'clamp',extrapolateRight:'clamp'} as const;
export const DailyBoostV3:React.FC<Props>=({lang,kind})=>{
 const f=useCurrentFrame(),{fps}=useVideoConfig(),t=f/fps,w=(words as any)[lang],c=w[kind],reveal=t>=7,correct=c.correct;
 const accent=kind==='pair'?'#acdcff':kind==='error'?'#ffbcac':kind==='form'?'#e2f39d':'#e2c0ff';
 const letters=lang==='ru'||lang==='uk'?['А','Б','В']:['A','B','C'];
 const pathProgress=interpolate(t,[.4,2.8],[0,1],clamp);
 return <AbsoluteFill style={{background:'#191b2c',color:'#fff8ee',fontFamily:'Arial,sans-serif',overflow:'hidden'}}>
 <Audio src={staticFile('viral-six/original-discovery-beat.wav')} premountFor={fps} volume={n=>interpolate(n,[0,.2*fps,13.8*fps,15*fps],[0,.85,.85,0],clamp)}/>
 <div style={{position:'absolute',left:80,top:110,fontSize:30,fontWeight:800,letterSpacing:4,color:accent}}>WORLD ARENA / {lang==='uk'?'UA':lang.toUpperCase()}</div>
 <div style={{position:'absolute',left:80,top:220,width:870,fontSize:88,lineHeight:1.04,fontWeight:900,letterSpacing:-2.5,whiteSpace:'pre-line',translate:`0 ${interpolate(t,[0,.35],[24,0],clamp)}px`}}>{c.title}</div>
 <div style={{position:'absolute',left:80,top:435,width:870,fontSize:44,lineHeight:1.18,color:accent}}>{c.hint}</div>
 <svg style={{position:'absolute',left:80,top:530,width:870,height:205}} viewBox="0 0 870 205" aria-label="animated quiz illustration">
 {kind==='pair'&&<g><rect x="180" y="25" width="510" height="145" rx="24" fill={accent} fillOpacity=".12" stroke={accent} strokeWidth="3"/><text x="435" y="115" textAnchor="middle" fill={accent} fontSize="57" fontWeight="900">{c.label}</text><path d="M150 65 L110 100 L150 135 M720 65 L760 100 L720 135" fill="none" stroke={accent} strokeWidth="7" opacity={.4+.6*Math.abs(Math.sin(t*2))}/></g>}
 {kind==='error'&&<g transform="translate(435,100)"><circle r="77" fill="none" stroke={accent} strokeWidth="3" strokeDasharray="12 9" strokeDashoffset={-t*22}/><text x="0" y="31" textAnchor="middle" fill={accent} fontSize="100" fontWeight="900">{reveal?'!':'?'}</text><path d="M-190 80 L-110 -80 M110 80 L190 -80" stroke={accent} opacity=".2" strokeWidth="8"/></g>}
 {kind==='form'&&<g transform="translate(375,12)"><path d="M0 0 L155 83 L65 83 L175 175 L0 175 Z" fill={reveal?accent:'none'} stroke={accent} strokeWidth="6" strokeLinejoin="round" pathLength="1" strokeDasharray="1" strokeDashoffset={interpolate(t,[0,2],[1,0],clamp)}/></g>}
 {kind==='code'&&<g><rect x="275" y="15" width="320" height="165" rx="25" fill={accent} fillOpacity=".12" stroke={accent} strokeWidth="3"/><text x="435" y="135" textAnchor="middle" fill={accent} fontSize="125" fontWeight="900" opacity={interpolate(t,[0,.25],[0,1],clamp)}>CH</text></g>}
 </svg>
 {c.choices.map((choice:string,i:number)=><div key={choice} style={{position:'absolute',left:80,top:760+i*172,width:870,height:150,background:reveal&&i===correct?accent:'#fff8ee',color:'#191b2c',borderRadius:24,padding:'16px 30px',boxSizing:'border-box',display:'flex',alignItems:'center',gap:28,opacity:reveal&&i!==correct?.33:1,translate:`${interpolate(t,[i*.12,.35+i*.12],[45,0],clamp)}px 0`,scale:reveal&&i===correct?interpolate(t,[7,7.3],[1,1.025],clamp):1}}>
 <span style={{fontSize:48,fontWeight:900,width:52,flexShrink:0}}>{reveal&&i===correct?(kind==='error'?'×':'✓'):letters[i]}</span>
 <span style={{fontSize:kind==='error'?44:58,lineHeight:1.13,fontWeight:850,whiteSpace:'pre-line'}}>{choice}</span>
 </div>)}
 <div style={{position:'absolute',left:80,top:1290,width:870,height:8,background:'#ffffff18',borderRadius:4}}><div style={{height:8,background:accent,width:`${interpolate(t,[0,7],[100,0],clamp)}%`}}/></div>
 <div style={{position:'absolute',left:80,top:1330,width:870,fontSize:29,fontWeight:800,letterSpacing:2,color:accent}}>{reveal?w.answer:Math.max(1,Math.ceil(7-t))+' · '+w.pick}</div>
 <div style={{position:'absolute',left:80,top:1390,width:870,fontSize:70,fontWeight:900,lineHeight:1.08,opacity:reveal?1:0}}>{c.answer}</div>
 <div style={{position:'absolute',left:80,top:1500,width:870,fontSize:44,lineHeight:1.25,whiteSpace:'pre-line',opacity:reveal?1:0}}>{c.explain}</div>
 <div style={{position:'absolute',left:80,top:1680,width:870,fontSize:33,fontWeight:800,color:accent,opacity:t>=11?1:0}}>{w.cta}</div>
 <div style={{position:'absolute',left:80,top:1740,fontSize:36}}>{kind==='pair'?'capital':'flags'}.worldarena.games ↗</div>
 </AbsoluteFill>;
};
export const DailyBoostV3Root=()=> <Folder name="Daily-Boost-03">
<Composition id="BoostTwinEN" component={DailyBoostV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"pair",lang:"en"}}/>
<Composition id="BoostLabelEN" component={DailyBoostV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"error",lang:"en"}}/>
<Composition id="BoostOutlineEN" component={DailyBoostV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"form",lang:"en"}}/>
<Composition id="BoostTwinRU" component={DailyBoostV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"pair",lang:"ru"}}/>
<Composition id="BoostLabelRU" component={DailyBoostV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"error",lang:"ru"}}/>
<Composition id="BoostOutlineRU" component={DailyBoostV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"form",lang:"ru"}}/>
<Composition id="BoostCodeRU" component={DailyBoostV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"code",lang:"ru"}}/>
<Composition id="BoostTwinUK" component={DailyBoostV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"pair",lang:"uk"}}/>
<Composition id="BoostLabelUK" component={DailyBoostV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"error",lang:"uk"}}/>
<Composition id="BoostOutlineUK" component={DailyBoostV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"form",lang:"uk"}}/>
<Composition id="BoostCodeUK" component={DailyBoostV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"code",lang:"uk"}}/>
<Composition id="BoostCodeES" component={DailyBoostV3} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"code",lang:"es"}}/>
</Folder>;
