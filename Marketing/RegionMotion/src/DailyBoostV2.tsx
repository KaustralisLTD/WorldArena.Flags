import React from 'react';
import {AbsoluteFill,Composition,Folder,interpolate,staticFile,useCurrentFrame,useVideoConfig} from 'remotion';
import {Audio} from '@remotion/media';
import words from './daily-boost-v2-copy.json';
type Props={lang:'en'|'ru'|'uk'|'es';kind:'island'|'south'|'route'};
const clamp={extrapolateLeft:'clamp',extrapolateRight:'clamp'} as const;
export const DailyBoostV2:React.FC<Props>=({lang,kind})=>{
 const f=useCurrentFrame(),{fps}=useVideoConfig(),t=f/fps,w=words[lang],c=w[kind],reveal=t>=7,correct=kind==='island'?1:kind==='south'?2:0;
 const accent=kind==='island'?'#a9eddf':kind==='south'?'#ffc389':'#d8c5ff';
 const letters=lang==='ru'||lang==='uk'?['А','Б','В']:['A','B','C'];
 const pathProgress=interpolate(t,[.4,2.8],[0,1],clamp);
 return <AbsoluteFill style={{background:'#191b2c',color:'#fff8ee',fontFamily:'Arial,sans-serif',overflow:'hidden'}}>
 <Audio src={staticFile('viral-six/original-discovery-beat.wav')} premountFor={fps} volume={n=>interpolate(n,[0,.2*fps,13.8*fps,15*fps],[0,.85,.85,0],clamp)}/>
 <div style={{position:'absolute',left:80,top:110,fontSize:30,fontWeight:800,letterSpacing:4,color:accent}}>WORLD ARENA / {lang==='uk'?'UA':lang.toUpperCase()}</div>
 <div style={{position:'absolute',left:80,top:220,width:870,fontSize:88,lineHeight:1.04,fontWeight:900,letterSpacing:-2.5,whiteSpace:'pre-line',translate:`0 ${interpolate(t,[0,.35],[24,0],clamp)}px`}}>{c.title}</div>
 <div style={{position:'absolute',left:80,top:435,width:870,fontSize:40,lineHeight:1.18,color:accent}}>{c.hint}</div>
 <svg style={{position:'absolute',left:80,top:515,width:870,height:205}} viewBox="0 0 870 205" aria-label="animated quiz illustration">
 {kind==='island'&&<g transform="translate(435,105)">
 {[0,1,2].map(i=><ellipse key={i} rx={95+i*42+Math.sin(t*2-i)*8} ry={33+i*18} fill="none" stroke={accent} strokeOpacity={.5-i*.12} strokeWidth="3"/>)}
 <path d="M-80 0 L-48 -35 L-10 -15 L28 -52 L63 -22 L82 0 L35 20 L-28 23 Z" fill={accent}/><path d="M-10 -15 L28 -52 L42 -36 L25 -41 L9 -24 Z" fill="#fff8ee"/>
 </g>}
 {kind==='south'&&<g transform="translate(435,102)">
 <circle r="88" fill="#ffc3890c" stroke={accent} strokeWidth="3"/><ellipse rx="38" ry="88" fill="none" stroke={accent} strokeOpacity=".4" strokeWidth="2"/><ellipse rx="88" ry="32" fill="none" stroke={accent} strokeOpacity=".4" strokeWidth="2"/>
 <path d="M-114 0 H114" stroke={accent} strokeDasharray="9 7" strokeWidth="4"/><text x="125" y="12" fill={accent} fontSize="35">0°</text>
 <circle cx="18" cy={reveal?48:Math.sin(t*2)*52} r="11" fill={accent}/>
 </g>}
 {kind==='route'&&<g><path d="M175 102 H695" stroke={accent} strokeWidth="4" strokeOpacity=".25"/><path d="M175 102 H695" stroke={accent} strokeWidth="7" strokeDasharray="520" strokeDashoffset={520*(1-pathProgress)}/>{[175,435,695].map((x,i)=><g key={x}><circle cx={x} cy="102" r="43" fill={accent}/><text x={x} y="116" textAnchor="middle" fill="#191b2c" fontSize="40" fontWeight="800">{i+1}</text></g>)}</g>}
 </svg>
 {c.choices.map((choice,i)=><div key={choice} style={{position:'absolute',left:80,top:760+i*172,width:870,height:150,background:reveal&&i===correct?accent:'#fff8ee',color:'#191b2c',borderRadius:24,padding:'16px 30px',boxSizing:'border-box',display:'flex',alignItems:'center',gap:28,opacity:reveal&&i!==correct?.33:1,translate:`${interpolate(t,[i*.12,.35+i*.12],[45,0],clamp)}px 0`,scale:reveal&&i===correct?interpolate(t,[7,7.3],[1,1.025],clamp):1}}>
 <span style={{fontSize:48,fontWeight:900,width:52,flexShrink:0}}>{reveal&&i===correct?'✓':letters[i]}</span>
 <span style={{fontSize:kind==='route'?44:58,lineHeight:1.13,fontWeight:850,whiteSpace:'pre-line'}}>{choice}</span>
 </div>)}
 <div style={{position:'absolute',left:80,top:1290,width:870,height:8,background:'#ffffff18',borderRadius:4}}><div style={{height:8,background:accent,width:`${interpolate(t,[0,7],[100,0],clamp)}%`}}/></div>
 <div style={{position:'absolute',left:80,top:1330,width:870,fontSize:29,fontWeight:800,letterSpacing:2,color:accent}}>{reveal?w.answer:Math.max(1,Math.ceil(7-t))+' · '+w.pick}</div>
 <div style={{position:'absolute',left:80,top:1390,width:870,fontSize:kind==='route'?63:70,fontWeight:900,lineHeight:1.08,opacity:reveal?1:0}}>{c.answer}</div>
 <div style={{position:'absolute',left:80,top:1500,width:870,fontSize:40,lineHeight:1.25,whiteSpace:'pre-line',opacity:reveal?1:0}}>{c.explain}</div>
 <div style={{position:'absolute',left:80,top:1680,width:870,fontSize:33,fontWeight:800,color:accent,opacity:t>=11?1:0}}>{w.cta}</div>
 <div style={{position:'absolute',left:80,top:1740,fontSize:36}}>{kind==='south'?'capital':'flags'}.worldarena.games ↗</div>
 </AbsoluteFill>;
};
export const DailyBoostV2Root=()=> <Folder name="Daily-Boost-02">
<Composition id="BoostIslandEN" component={DailyBoostV2} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"island",lang:"en"}}/>
<Composition id="BoostEquatorEN" component={DailyBoostV2} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"south",lang:"en"}}/>
<Composition id="BoostRouteEN" component={DailyBoostV2} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"route",lang:"en"}}/>
<Composition id="BoostIslandRU" component={DailyBoostV2} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"island",lang:"ru"}}/>
<Composition id="BoostEquatorRU" component={DailyBoostV2} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"south",lang:"ru"}}/>
<Composition id="BoostRouteRU" component={DailyBoostV2} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"route",lang:"ru"}}/>
<Composition id="BoostIslandUK" component={DailyBoostV2} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"island",lang:"uk"}}/>
<Composition id="BoostEquatorUK" component={DailyBoostV2} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"south",lang:"uk"}}/>
<Composition id="BoostRouteUK" component={DailyBoostV2} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"route",lang:"uk"}}/>
<Composition id="BoostIslandES" component={DailyBoostV2} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"island",lang:"es"}}/>
<Composition id="BoostEquatorES" component={DailyBoostV2} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"south",lang:"es"}}/>
<Composition id="BoostRouteES" component={DailyBoostV2} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"route",lang:"es"}}/>
</Folder>;
