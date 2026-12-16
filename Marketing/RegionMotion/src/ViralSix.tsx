import React from 'react';
import {AbsoluteFill,CanvasImage,Composition,Folder,interpolate,staticFile,useCurrentFrame,useVideoConfig} from 'remotion';
import {Audio} from '@remotion/media';
import words from './viral-six-copy.json';
import outline from './italy-outline.json';
type Props={lang:'ru'|'en'|'es'|'uk';kind:'shape'|'track'|'north'};
const clamp={extrapolateLeft:'clamp',extrapolateRight:'clamp'} as const;
// Physical card identities remain stable during every swap; Japan ends in slot B.
export const trackPosition=(card:number,t:number)=>{
 const states=[[0,1,2],[2,1,0],[2,0,1],[1,0,2]],starts=[2.2,3.55,4.9];
 let slot=states[0][card],y=0;
 for(let k=0;k<3;k++){
  if(t>=starts[k]+.95)slot=states[k+1][card];
  else if(t>=starts[k]){const a=states[k][card],b=states[k+1][card],p=(t-starts[k])/.95,q=(1-Math.cos(Math.PI*p))/2;slot=a+(b-a)*q;y=a===b?0:Math.sin(Math.PI*p)*(a<b?-115:115);break;}
 }
 return {x:slot*296,y};
};
export const ViralSix:React.FC<Props>=({lang,kind})=>{
 const frame=useCurrentFrame(),{fps}=useVideoConfig(),t=frame/fps,c=words[lang],v=c[kind];
 const reveal=t>=8.5,cta=t>=12.5,accent=kind==='shape'?'#006e65':kind==='track'?'#b34c24':'#5b46b6';
 const url=kind==='north'?'capital.worldarena.games':'flags.worldarena.games';
 const letters=lang==='ru'||lang==='uk'?['А','Б','В']:['A','B','C'];
 return <AbsoluteFill style={{background:'#f7f1e6',fontFamily:'Arial,sans-serif',color:'#142638',overflow:'hidden'}}>
 <Audio src={staticFile('viral-six/original-discovery-beat.wav')} premountFor={fps} volume={.82}/>
 <div style={{position:'absolute',left:620,top:390,width:760,height:760,borderRadius:'50%',border:`2px solid ${accent}24`,translate:`${Math.sin(t*.8)*22}px ${Math.cos(t*.6)*18}px`}}/>
 <div style={{position:'absolute',left:80,top:120,fontSize:28,letterSpacing:4,fontWeight:800}}>WORLD ARENA <span style={{color:accent}}> / {kind==='shape'?'16':kind==='track'?'17':'18'}</span></div>
 <div data-qa="headline" style={{position:'absolute',left:80,top:220,width:860,height:225,fontSize:kind==='track'&&lang==='en'?84:88,fontWeight:900,lineHeight:1.04,letterSpacing:-3,whiteSpace:'pre-line',translate:`0 ${interpolate(frame,[0,.3*fps],[20,0],clamp)}px`}}>{v[0]}</div>
 <div data-qa="subtitle" style={{position:'absolute',left:80,top:465,width:850,fontSize:42,fontWeight:700,lineHeight:1.15,color:accent}}>{kind==='track'&&t>=6?v[2]:v[1]}</div>
 {kind==='shape'&&<>
 <div style={{position:'absolute',left:80,top:575,width:870,height:640,borderRadius:36,background:'#e4eee6',overflow:'hidden'}}>
 <svg viewBox="0 0 800 680" style={{position:'absolute',left:35,top:15,width:800,height:610,rotate:`${interpolate(t,[0,1,8.5,9.25],[52,52,52,0],clamp)}deg`,scale:reveal?1:.84}} aria-label="Italy silhouette">
 {outline.map((d,i)=><path key={i} d={d} fill={reveal?accent:'#142638'} stroke="#f7f1e6" strokeWidth={3}/>)}</svg>
 <div style={{position:'absolute',left:28,bottom:20,fontSize:24,letterSpacing:2,color:accent}}>WORLD ARENA / SHAPE LAB</div>
 </div>
 <div style={{position:'absolute',left:80,top:1245,width:870,display:'flex',gap:16}}>{[4,5,6].map((n,i)=><div key={n} style={{flex:1,padding:'22px 6px',borderRadius:22,textAlign:'center',background:reveal&&i===0?accent:'#fff',color:reveal&&i===0?'#fff':'#142638',fontSize:40,fontWeight:800,opacity:reveal&&i!==0?.3:1}}>{v[n]}{reveal&&i===0?' ✓':''}</div>)}</div>
 </>}
 {kind==='track'&&<>
 <div style={{position:'absolute',left:80,top:575,width:870,height:650,background:'#eae2d5',borderRadius:36}}>
 <div style={{position:'absolute',left:30,top:30,fontSize:26,letterSpacing:3,color:accent,fontWeight:800}}>{t<2?({ru:'ЯПОНИЯ',en:'JAPAN',es:'JAPÓN',uk:'ЯПОНІЯ'}[lang]):t<6?'● ● ●':c.choose}</div>
 {[0,1,2].map(i=>{const pos=trackPosition(i,t),front=t<1.85||reveal;return <div key={i} data-card={i} style={{position:'absolute',left:20+pos.x,top:200+pos.y,width:238,height:260,background:front?'#fff':'#142638',borderRadius:25,boxShadow:'0 16px 25px #14263826',border:reveal&&i===0?`7px solid ${accent}`:'7px solid transparent',display:'flex',alignItems:'center',justifyContent:'center',scale:reveal&&i===0?1.06:1}}>{front?<CanvasImage src={staticFile(['social/jp.png','social/fr.png','social/br.png'][i])} style={{width:204,height:150,objectFit:'contain'}}/>:<span style={{color:'#dcebab',fontSize:90,fontWeight:900}}>?</span>}</div>})}
 {letters.map((l,i)=><div key={l} style={{position:'absolute',left:20+i*296,top:520,width:238,textAlign:'center',fontSize:58,fontWeight:900,color:reveal&&i===1?accent:'#142638'}}>{l}{reveal&&i===1?' ✓':''}</div>)}
 </div>
 <div data-qa="trackstatus" style={{position:'absolute',left:80,top:1270,width:870,fontSize:44,fontWeight:900,color:accent}}>{reveal?v[3]:t<6?c.track[1]:c.choose}</div>
 </>}
 {kind==='north'&&<div style={{position:'absolute',left:80,top:580,width:870,height:730,background:'#ebe7f4',borderRadius:36,padding:30}}>
 <div style={{fontSize:28,fontWeight:800,letterSpacing:3,color:accent}}>N ↑</div>
 <div style={{position:'absolute',left:50,top:120,bottom:65,width:3,background:'#5b46b622'}}/>
 {[0,1,2].map(i=>{const before=[0,1,2],after=[1,0,2],y=(t<8.7?before[i]:after[i])*178;return <div key={i} style={{position:'absolute',left:80,top:130+y,opacity:interpolate(t,[8.5,8.7,8.9],[1,0,1],clamp),width:735,height:140,borderRadius:23,background:reveal&&i===1?accent:'#fff',color:reveal&&i===1?'#fff':'#142638',padding:'25px 30px',display:'flex',alignItems:'center',justifyContent:'space-between',boxShadow:'0 12px 24px #1426380b'}}><span style={{fontSize:54,fontWeight:900}}>{[c.north[3],c.north[2],c.north[4]][i]}</span><span style={{fontSize:40,fontWeight:700}}>{reveal?['40.4° N','41.9° N','38.0° N'][i]:letters[i]}</span></div>})}
 </div>}
 <div style={{position:'absolute',left:80,top:1380,width:870,height:8,borderRadius:9,background:'#14263818',overflow:'hidden'}}><div style={{height:'100%',width:`${interpolate(t,[0,8.5],[100,0],clamp)}%`,background:accent}}/></div>
 <div data-qa="answer" style={{position:'absolute',left:80,top:1420,width:870,fontSize:44,fontWeight:800,lineHeight:1.14,color:accent}}>{reveal?(kind==='shape'?v[3]:kind==='track'?v[4]:v[5]):`${Math.max(1,Math.ceil(8.5-t))} ${c.sec} · ${c.choose}`}</div>
 <div data-qa="cta" style={{position:'absolute',left:80,top:1530,width:870,fontSize:44,fontWeight:800,lineHeight:1.15}}>{cta?c.play:kind==='north'?v[6]:c.bio}</div>
 <div data-qa="url" style={{position:'absolute',left:80,top:1640,width:870,fontSize:40,fontWeight:800,color:accent}}>{url} ↗</div>
 </AbsoluteFill>;
};
export const ViralSixCompositions=()=> <Folder name="Viral-Series-06">
<Composition id="ViralShapeRU" component={ViralSix} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"shape",lang:"ru"}}/>
<Composition id="ViralShapeEN" component={ViralSix} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"shape",lang:"en"}}/>
<Composition id="ViralShapeES" component={ViralSix} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"shape",lang:"es"}}/>
<Composition id="ViralShapeUK" component={ViralSix} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"shape",lang:"uk"}}/>
<Composition id="ViralTrackRU" component={ViralSix} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"track",lang:"ru"}}/>
<Composition id="ViralTrackEN" component={ViralSix} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"track",lang:"en"}}/>
<Composition id="ViralTrackES" component={ViralSix} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"track",lang:"es"}}/>
<Composition id="ViralTrackUK" component={ViralSix} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"track",lang:"uk"}}/>
<Composition id="ViralNorthRU" component={ViralSix} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"north",lang:"ru"}}/>
<Composition id="ViralNorthEN" component={ViralSix} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"north",lang:"en"}}/>
<Composition id="ViralNorthES" component={ViralSix} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"north",lang:"es"}}/>
<Composition id="ViralNorthUK" component={ViralSix} width={1080} height={1920} fps={30} durationInFrames={450} defaultProps={{kind:"north",lang:"uk"}}/>
</Folder>;
