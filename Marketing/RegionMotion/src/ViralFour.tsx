import React from 'react';
import {AbsoluteFill,CanvasImage,Composition,Folder,interpolate,staticFile,useCurrentFrame,useVideoConfig} from 'remotion';
import {Audio} from '@remotion/media';
import words from './viral-four-copy.json';
type Props={lang:'ru'|'en'|'es'|'uk';kind:'odd'|'scan'|'match'};
const clamp={extrapolateLeft:'clamp',extrapolateRight:'clamp'} as const;
export const ViralFour:React.FC<Props>=({lang,kind})=>{
 const f=useCurrentFrame();const {fps}=useVideoConfig();const t=f/fps;const c=words[lang],v=c[kind];const reveal=t>=5;const end=t>=10;
 const accent=kind==='odd'?'#ffc66d':kind==='scan'?'#7ce1c6':'#c6adff';
 const target=kind==='match'?'capital.worldarena.games':'flags.worldarena.games';
 const scanX=interpolate(f,[0,2*fps,4*fps,6*fps],[40,630,60,540],clamp);
 return <AbsoluteFill style={{background:'#191c24',fontFamily:'Arial, sans-serif',color:'#fff9ec',overflow:'hidden'}}>
 <Audio src={staticFile('viral-pilots/original-challenge-beat.wav')} premountFor={fps} volume={(frame)=>.7*Math.min(1,(12-frame/fps)/.5)}/>
 <div style={{position:'absolute',width:1300,height:1300,borderRadius:'50%',left:-360,top:360,background:`radial-gradient(circle,${accent}21,transparent 67%)`,translate:`${Math.sin(t)*30}px ${Math.cos(t)*30}px`}}/>
 <div style={{position:'absolute',left:86,top:125,display:'flex',alignItems:'center',gap:20,fontSize:28,letterSpacing:4}}><span style={{background:accent,color:'#191c24',padding:'10px 16px',fontWeight:800}}>WA</span> WORLD ARENA <span style={{color:accent}}> / {kind==='odd'?'10':kind==='scan'?'11':'12'}</span></div>
 <div data-qa="headline" style={{position:'absolute',left:86,top:248,width:880,fontSize:88,fontWeight:900,lineHeight:1.05,letterSpacing:-3,whiteSpace:'pre-line',translate:`0 ${interpolate(f,[0,.3*fps],[22,0],clamp)}px`}}>{v[0]}</div>
 <div data-qa="subtitle" style={{position:'absolute',left:86,top:470,width:870,fontSize:42,color:accent}}>{reveal?c.reveal:v[1]}</div>
 {kind==='odd'&&<div style={{position:'absolute',left:86,top:580,width:870,display:'grid',gridTemplateColumns:'repeat(3, 1fr)',gap:20}}>{Array.from({length:9},(_,i)=><div key={i} style={{height:196,background:reveal&&i===7?accent:'#f3eee4',borderRadius:22,position:'relative',boxShadow:reveal&&i===7?`0 0 0 6px ${accent},0 0 40px ${accent}66`:'0 10px 18px #0003',opacity:reveal&&i!==7?.28:1,scale:interpolate(f,[i*.025*fps,(i*.025+.3)*fps],[.9,1],clamp)}}><div style={{position:'absolute',left:17,top:11,fontSize:27,fontWeight:800,color:'#373944'}}>{i+1}{reveal&&i===7?' ✓':''}</div><CanvasImage src={staticFile(`capital-fixes/${i===7?'at':'pl'}.png`)} style={{position:'absolute',left:26,top:54,width:224,height:116,objectFit:'contain'}}/></div>)}</div>}
 {kind==='scan'&&<div style={{position:'absolute',left:86,top:590,width:870,height:590,borderRadius:32,background:'#303b40',overflow:'hidden',border:'2px solid #ffffff22'}}>
 <div style={{position:'absolute',inset:38,display:'flex',alignItems:'center',justifyContent:'center',clipPath:reveal?'none':`inset(0 ${794-scanX-130}px 0 ${scanX}px)`}}><CanvasImage src={staticFile('capital-fixes/gr.png')} style={{width:794,height:500,objectFit:'contain'}}/></div>
 {!reveal&&<><div style={{position:'absolute',left:scanX+38,top:38,width:130,height:514,border:`3px solid ${accent}`,boxShadow:`0 0 35px ${accent}66`,borderRadius:12}}/><div style={{position:'absolute',bottom:18,left:32,fontSize:23,letterSpacing:5,color:accent}}>SCAN / {String(Math.floor(t*10)).padStart(2,'0')}</div></>}
 </div>}
 {kind==='match'&&<div style={{position:'absolute',left:86,top:590,width:870,height:590}}>
 <svg width="870" height="590" style={{position:'absolute',inset:0}}>{[1,2,0].map((j,i)=><path key={i} d={`M 370 ${82+i*178} C 420 ${82+i*178},450 ${82+j*178},500 ${82+j*178}`} fill="none" stroke={accent} strokeWidth="8" pathLength="1" strokeDasharray="1" strokeDashoffset={reveal?1-interpolate(f,[(5+i*.35)*fps,(5.6+i*.35)*fps],[0,1],clamp):1}/>)}</svg>
 {['it','pt','no'].map((code,i)=><div key={code} style={{position:'absolute',left:0,top:i*178,width:370,height:145,background:'#f3eee4',color:'#232633',borderRadius:22,padding:22,boxSizing:'border-box',display:'flex',alignItems:'center',gap:15}}><span style={{fontSize:28,fontWeight:800}}>{i+1}</span><CanvasImage src={staticFile(`capital-fixes/${code}.png`)} style={{width:80,height:60,objectFit:'contain'}}/><span style={{fontSize:lang==='ru'||lang==='uk'?30:34,fontWeight:800}}>{c.countries[i]}</span></div>)}
 {c.cities.map((city,i)=><div key={city} style={{position:'absolute',left:500,top:i*178,width:370,height:145,background:reveal?accent:'#333843',border:'2px solid #ffffff25',color:reveal?'#232633':'#fff9ec',borderRadius:22,display:'flex',alignItems:'center',justifyContent:'center',gap:24,fontSize:40,fontWeight:800}}><span style={{opacity:.55,fontSize:28}}>{'ABC'[i]}</span>{city}</div>)}
 </div>}
 <div data-qa="answer" style={{position:'absolute',left:86,top:1245,width:870,fontSize:kind==='match'?46:60,fontWeight:900,color:accent,opacity:reveal?1:0,translate:`0 ${interpolate(f,[5*fps,5.3*fps],[16,0],clamp)}px`}}>{v[2]}</div>
 <div data-qa="detail" style={{position:'absolute',left:86,top:1332,width:870,fontSize:43,lineHeight:1.2,color:'#fff9ec'}}>{reveal?v[3]:`${Math.max(1,Math.ceil(5-t))} ${c.seconds}`}</div>
 <div style={{position:'absolute',left:86,top:1434,width:870,height:8,background:'#ffffff20',borderRadius:8}}><div style={{height:8,borderRadius:8,background:accent,width:`${Math.min(t/5,1)*100}%`}}/></div>
 <div data-qa="cta" style={{position:'absolute',left:86,top:1488,width:870,fontSize:43,lineHeight:1.15,fontWeight:700}}>{end?c.play:v[4]}</div>
 <div data-qa="url" style={{position:'absolute',left:86,top:1620,width:870,fontSize:42,fontWeight:700,color:accent}}>{target} ↗</div>
 </AbsoluteFill>;
};
export const ViralFourCompositions=()=> <Folder name="Viral-Series-04">
<Composition id="ViralOddRU" component={ViralFour} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"odd",lang:"ru"}}/>
<Composition id="ViralOddEN" component={ViralFour} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"odd",lang:"en"}}/>
<Composition id="ViralOddES" component={ViralFour} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"odd",lang:"es"}}/>
<Composition id="ViralOddUK" component={ViralFour} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"odd",lang:"uk"}}/>
<Composition id="ViralScanRU" component={ViralFour} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"scan",lang:"ru"}}/>
<Composition id="ViralScanEN" component={ViralFour} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"scan",lang:"en"}}/>
<Composition id="ViralScanES" component={ViralFour} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"scan",lang:"es"}}/>
<Composition id="ViralScanUK" component={ViralFour} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"scan",lang:"uk"}}/>
<Composition id="ViralMatchRU" component={ViralFour} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"match",lang:"ru"}}/>
<Composition id="ViralMatchEN" component={ViralFour} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"match",lang:"en"}}/>
<Composition id="ViralMatchES" component={ViralFour} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"match",lang:"es"}}/>
<Composition id="ViralMatchUK" component={ViralFour} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"match",lang:"uk"}}/>
</Folder>;
