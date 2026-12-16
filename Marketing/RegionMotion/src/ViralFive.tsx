import React from 'react';
import {AbsoluteFill,CanvasImage,Composition,Folder,interpolate,staticFile,useCurrentFrame,useVideoConfig} from 'remotion';
import {Audio} from '@remotion/media';
import words from './viral-five-copy.json';
type Props={lang:'ru'|'en'|'es'|'uk';kind:'count'|'scramble'|'sprint'};
const clamp={extrapolateLeft:'clamp',extrapolateRight:'clamp'} as const;
export const ViralFive:React.FC<Props>=({lang,kind})=>{
 const f=useCurrentFrame();const {fps}=useVideoConfig();const t=f/fps,c=words[lang],v=c[kind],end=t>=10;
 const reveal=t>=5,accent=kind==='count'?'#f45135':kind==='scramble'?'#007c73':'#6444cc';
 const round=Math.min(2,Math.floor(t/3)),local=t-round*3,showRoundAnswer=local>=2;
 const url=kind==='scramble'?'capital.worldarena.games':'flags.worldarena.games';
 const correct=c.scramble[2].split('');
 return <AbsoluteFill style={{background:'#f8f2e7',color:'#17212f',fontFamily:'Arial,sans-serif',overflow:'hidden'}}>
 <Audio src={staticFile('viral-pilots/original-challenge-beat.wav')} premountFor={fps} volume={frame=>.7*Math.max(0,Math.min(1,(12-frame/fps)/.6))}/>
 <div style={{position:'absolute',width:1100,height:1100,border:`2px solid ${accent}33`,borderRadius:'50%',left:400+Math.sin(t)*40,top:200+Math.cos(t)*25}}/>
 <div style={{position:'absolute',left:86,top:125,fontSize:28,letterSpacing:4,fontWeight:800}}>WORLD ARENA <span style={{color:accent}}> / {kind==='count'?'13':kind==='scramble'?'14':'15'}</span></div>
 <div data-qa="headline" style={{position:'absolute',left:86,top:235,width:870,fontSize:lang==='es'?84:88,lineHeight:1.04,fontWeight:900,letterSpacing:-3,whiteSpace:'pre-line',transform:`translateY(${interpolate(f,[0,.25*fps],[20,0],clamp)}px)`}}>{v[0]}</div>
 <div data-qa="subtitle" style={{position:'absolute',left:86,top:460,width:860,fontSize:44,color:accent,fontWeight:700}}>{kind==='scramble'&&t>=2&&!reveal?c.hint:v[1]}</div>
 {kind==='count'&&<>
 <div style={{position:'absolute',left:86,top:585,width:870,height:560,background:'#fff',borderRadius:30,boxShadow:'0 20px 60px #17212f18',transform:`rotate(${interpolate(f,[0,fps*.4,5*fps],[3,0,0],clamp)}deg)`,display:'flex',alignItems:'center',justifyContent:'center'}}><CanvasImage src={staticFile('social/br.png')} style={{width:790,height:470,objectFit:'contain'}}/></div>
 <div style={{position:'absolute',left:86,top:1180,width:870,display:'flex',gap:22}}>{[3,4,5].map(n=><div key={n} style={{flex:1,padding:'24px 0',textAlign:'center',fontSize:66,fontWeight:900,borderRadius:22,border:`3px solid ${reveal&&n===4?accent:'#17212f22'}`,background:reveal&&n===4?accent:'#fff',color:reveal&&n===4?'#fff':'#17212f',opacity:reveal&&n!==4?.28:1}}>{n}{reveal&&n===4?' ✓':''}</div>)}</div>
 </>}
 {kind==='scramble'&&<div style={{position:'absolute',left:86,top:620,width:870,display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:22}}>{c.letters.map((letter,i)=><div key={i} style={{height:210,background:reveal?accent:'#fff',color:reveal?'#fff':'#17212f',borderRadius:24,display:'flex',alignItems:'center',justifyContent:'center',fontSize:110,fontWeight:900,boxShadow:'0 12px 35px #17212f15',transform:`translateY(${reveal?interpolate(f,[(5+i*.05)*fps,(5.25+i*.05)*fps],[18,0],clamp):Math.sin(t*2+i)*7}px)`}}>{reveal?correct[i]:letter}</div>)}</div>}
 {kind==='sprint'&&<>
 <div style={{position:'absolute',left:86,top:560,width:870,display:'flex',gap:16}}>{[0,1,2].map(i=><div key={i} style={{flex:1,height:9,borderRadius:10,background:i<=round?accent:'#17212f20'}}/>)}</div>
 <div style={{position:'absolute',left:86,top:620,width:870,height:540,background:'#fff',borderRadius:30,boxShadow:'0 20px 60px #17212f18',display:'flex',alignItems:'center',justifyContent:'center',transform:`scale(${interpolate(local,[0,.18],[.94,1],clamp)})`}}><CanvasImage src={staticFile(['social/jp.png','capital-fixes/se.png','social/br.png'][round])} style={{width:760,height:440,objectFit:'contain'}}/></div>
 <div style={{position:'absolute',left:86,top:1200,width:870,display:'flex',alignItems:'center',justifyContent:'space-between',fontSize:58,fontWeight:900,color:accent}}><span>{showRoundAnswer?c.countries[round]:c.ready}</span><span style={{fontSize:68}}>{showRoundAnswer?'✓':Math.max(1,Math.ceil(2-local))}</span></div>
 </>}
 <div data-qa="answer" style={{position:'absolute',left:86,top:kind==='count'?1360:1300,width:870,fontSize:kind==='count'?42:50,fontWeight:800,lineHeight:1.16,color:accent}}>{kind==='sprint'?(t>=9?v[3]:`${round+1} / 3`):reveal?(kind==='count'?v[3]:v[2]):`${Math.max(1,Math.ceil(5-t))} ${c.sec}`}</div>
 <div data-qa="detail" style={{position:'absolute',left:86,top:1410,width:870,fontSize:44,lineHeight:1.15}}>{kind==='scramble'&&reveal?v[3]:''}</div>
 <div data-qa="cta" style={{position:'absolute',left:86,top:1500,width:870,fontSize:44,fontWeight:800,lineHeight:1.16}}>{end?c.play:v[4]}</div>
 <div style={{position:'absolute',left:86,top:1580,width:870,fontSize:32,color:'#536174'}}>{c.bio}</div>
 <div data-qa="url" style={{position:'absolute',left:86,top:1640,width:870,fontSize:40,fontWeight:800,color:accent}}>{url} ↗</div>
 </AbsoluteFill>;
};
export const ViralFiveCompositions=()=> <Folder name="Viral-Series-05">
<Composition id="ViralCountRU" component={ViralFive} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"count",lang:"ru"}}/>
<Composition id="ViralCountEN" component={ViralFive} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"count",lang:"en"}}/>
<Composition id="ViralCountES" component={ViralFive} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"count",lang:"es"}}/>
<Composition id="ViralCountUK" component={ViralFive} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"count",lang:"uk"}}/>
<Composition id="ViralScrambleRU" component={ViralFive} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"scramble",lang:"ru"}}/>
<Composition id="ViralScrambleEN" component={ViralFive} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"scramble",lang:"en"}}/>
<Composition id="ViralScrambleES" component={ViralFive} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"scramble",lang:"es"}}/>
<Composition id="ViralScrambleUK" component={ViralFive} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"scramble",lang:"uk"}}/>
<Composition id="ViralSprintRU" component={ViralFive} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"sprint",lang:"ru"}}/>
<Composition id="ViralSprintEN" component={ViralFive} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"sprint",lang:"en"}}/>
<Composition id="ViralSprintES" component={ViralFive} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"sprint",lang:"es"}}/>
<Composition id="ViralSprintUK" component={ViralFive} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"sprint",lang:"uk"}}/>
</Folder>;
