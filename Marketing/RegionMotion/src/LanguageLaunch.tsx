import React from 'react';
import {AbsoluteFill,Composition,Folder,interpolate,staticFile,useCurrentFrame,useVideoConfig} from 'remotion';
import {Audio} from '@remotion/media';
import words from './language-launch-copy.json';
type Props={lang:'en'|'ru'|'uk'|'es';kind:'shape'|'track'|'north'};
const clamp={extrapolateLeft:'clamp',extrapolateRight:'clamp'} as const;
export const LanguageLaunch:React.FC<Props>=({lang,kind})=>{
 const f=useCurrentFrame(),{fps}=useVideoConfig(),t=f/fps,w=words[lang],c=w[kind];
 const reveal=t>=8,finish=t>=12,accent=kind==='shape'?'#d3ff66':kind==='track'?'#ffb67e':'#a7c7ff';
 const letters=lang==='ru'||lang==='uk'?['А','Б','В']:['A','B','C'];
 return <AbsoluteFill style={{background:'#122823',color:'#f8f8ef',fontFamily:'Arial,sans-serif',overflow:'hidden'}}>
 <Audio src={staticFile('viral-six/original-discovery-beat.wav')} premountFor={fps} volume={f=>interpolate(f,[0,12,13.8*fps,15*fps],[0,.82,.82,0],clamp)}/>
 <div style={{position:'absolute',left:580,top:310,width:780,height:780,borderRadius:'50%',border:'2px solid #ffffff12',rotate:`${t*5}deg`}}/>
 <div style={{position:'absolute',left:80,top:110,fontSize:30,letterSpacing:4,fontWeight:800,color:accent}}>WORLD ARENA / {lang==='uk'?'UA':lang.toUpperCase()}</div>
 <div style={{position:'absolute',left:80,top:175,fontSize:27,letterSpacing:2,color:'#bbc9bf'}}>{w.label}</div>
 <div data-qa="headline" style={{position:'absolute',left:80,top:255,width:870,fontSize:kind==='north'?80:94,lineHeight:1.08,fontWeight:900,letterSpacing:-3,whiteSpace:'pre-line',translate:`0 ${interpolate(t,[0,.4],[25,0],clamp)}px`}}>{c.title}</div>
 {kind==='shape'&&<div style={{position:'absolute',left:80,top:565,width:870}}>{w.shape.clues.map((clue,i)=><div key={clue} style={{height:190,marginBottom:22,display:'flex',alignItems:'center',gap:26,padding:'28px',borderRadius:24,background:t>=i*2?'#f7f4e9':'#ffffff09',color:'#142823',opacity:interpolate(t,[i*2,i*2+.35],[.25,1],clamp),translate:`${interpolate(t,[i*2,i*2+.35],[35,0],clamp)}px 0`}}><span style={{fontSize:72,fontWeight:900,color:'#39705c'}}>{i+1}</span><span data-qa="clue" style={{fontSize:47,fontWeight:800,lineHeight:1.15}}>{t>=i*2?clue:'···'}</span></div>)}</div>}
 {kind==='track'&&<>
 <div style={{position:'absolute',left:80,top:520,width:870,fontSize:41,color:accent}}>{w.track.hint}</div>
 {[0,1,2].map(i=><div key={i} style={{position:'absolute',top:620+i*205,left:80,width:870,height:180,display:'flex',alignItems:'center',gap:65,padding:'12px 40px',borderRadius:25,background:reveal&&i===1?accent:'#ffffff0c',color:reveal&&i===1?'#142823':'#fff',opacity:reveal&&i!==1?.3:1,scale:reveal&&i===1?1.035:1}}><span style={{fontSize:64,fontWeight:900}}>{letters[i]}</span><svg width="225" height="150" viewBox="0 0 300 200"><rect width="300" height="200" fill={i===2?'#006a4e':'#fff'}/><circle cx="150" cy="100" r="60" fill={i===0?'#1763bb':'#bc002d'}/></svg><span style={{fontSize:70,fontWeight:900,marginLeft:35}}>{reveal?(i===1?'✓':'×'):'?'}</span></div>)}
 </>}
 {kind==='north'&&<>
 <div style={{position:'absolute',left:80,top:520,fontSize:42,color:accent}}>{w.north.hint}</div>
 <div style={{position:'absolute',left:91,top:635,bottom:700,width:3,background:'#ffffff33'}}/>
 {w.north.cities.map((city,i)=>{const rank=[1,0,2][i];return <div key={city} style={{position:'absolute',left:120,top:620+interpolate(t,[8,8.7],[i*205,rank*205],clamp),width:830,height:180,padding:'30px',borderRadius:24,background:reveal&&rank===0?accent:'#f7f4e9',color:'#142823',display:'flex',alignItems:'center',justifyContent:'space-between'}}><span style={{fontSize:30,color:'#39705c',fontWeight:900}}>{letters[i]}</span><span data-qa="city" style={{fontSize:lang==='ru'||lang==='uk'?48:52,fontWeight:900}}>{city}</span><span style={{fontSize:38,fontWeight:800}}>{reveal?['41.9° N','59.3° N','40.4° N'][i]:'?'}</span></div>})}
 </>}
 <div style={{position:'absolute',left:80,top:1295,width:870,height:8,background:'#ffffff18',borderRadius:4,overflow:'hidden'}}><div style={{height:8,background:accent,width:`${interpolate(t,[0,8],[100,0],clamp)}%`}}/></div>
 <div style={{position:'absolute',left:80,top:1335,width:870,color:accent,fontSize:30,fontWeight:800,letterSpacing:2}}>{reveal?w.answer:`${Math.max(1,Math.ceil(8-t))} · ${w.pick}`}</div>
 <div data-qa="answer" style={{position:'absolute',left:80,top:1385,width:870,fontSize:kind==='track'?86:96,fontWeight:900,lineHeight:1.08,opacity:reveal?1:0,scale:interpolate(t,[8,8.25],[.9,1],clamp),transformOrigin:'left center'}}>{c.result}</div>
 <div data-qa="explanation" style={{position:'absolute',left:80,top:1510,width:870,fontSize:kind==='north'?37:42,lineHeight:1.22,whiteSpace:'pre-line',opacity:reveal?1:0,color:'#ecede2'}}>{c.explain}</div>
 <div style={{position:'absolute',left:80,top:1660,width:870,fontSize:32,fontWeight:800,color:accent}}>{finish?w.cta:w.bio}</div>
 <div style={{position:'absolute',left:80,top:1720,width:870,fontSize:32,color:'#ecede2'}}>{kind==='north'?'capital':'flags'}.worldarena.games ↗</div>
 </AbsoluteFill>;
};
export const LanguageLaunchCompositions=()=> <Folder name="Language-Launch">
<Composition id="LaunchShapeEN" component={LanguageLaunch} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:'shape',lang:'en'}}/>
<Composition id="LaunchTrackEN" component={LanguageLaunch} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:'track',lang:'en'}}/>
<Composition id="LaunchNorthEN" component={LanguageLaunch} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:'north',lang:'en'}}/>
<Composition id="LaunchShapeRU" component={LanguageLaunch} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:'shape',lang:'ru'}}/>
<Composition id="LaunchTrackRU" component={LanguageLaunch} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:'track',lang:'ru'}}/>
<Composition id="LaunchNorthRU" component={LanguageLaunch} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:'north',lang:'ru'}}/>
<Composition id="LaunchShapeUK" component={LanguageLaunch} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:'shape',lang:'uk'}}/>
<Composition id="LaunchTrackUK" component={LanguageLaunch} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:'track',lang:'uk'}}/>
<Composition id="LaunchNorthUK" component={LanguageLaunch} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:'north',lang:'uk'}}/>
<Composition id="LaunchShapeES" component={LanguageLaunch} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:'shape',lang:'es'}}/>
<Composition id="LaunchTrackES" component={LanguageLaunch} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:'track',lang:'es'}}/>
<Composition id="LaunchNorthES" component={LanguageLaunch} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:'north',lang:'es'}}/>
</Folder>;
