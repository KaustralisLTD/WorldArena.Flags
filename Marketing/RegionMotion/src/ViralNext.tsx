import React from 'react';
import {AbsoluteFill,CanvasImage,Composition,Folder,interpolate,staticFile,useCurrentFrame,useVideoConfig} from 'remotion';
import {Audio} from '@remotion/media';
import words from './viral-next-copy.json';
import capitals from './approved-capital-data.json';
type Lang='ru'|'en'|'es'|'uk';
type Kind='twin'|'memory'|'myth';
type Props={lang:Lang;kind:Kind};
const clamp={extrapolateLeft:'clamp',extrapolateRight:'clamp'} as const;
export const ViralNext:React.FC<Props>=({lang,kind})=>{
 const frame=useCurrentFrame();const {fps}=useVideoConfig();const t=frame/fps;
 const c=words[lang];const v=c[kind];const reveal=t>=(kind==='memory'?6:5);const end=t>=9.5;
 const target=kind==='myth'?'capital.worldarena.games':'flags.worldarena.games';
 const photo=capitals.find(x=>x.country_code===(kind==='myth'?'ma':kind==='memory'?'gr':'it')&&x.lang===lang)!.photo;
 return <AbsoluteFill style={{background:'#526778',fontFamily:'Arial, sans-serif',color:'#f5f3e9',overflow:'hidden'}}>
 <Audio src={staticFile('viral-pilots/original-challenge-beat.wav')} premountFor={fps} volume={.7}/>
 <CanvasImage src={staticFile(photo)} style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover',opacity:.12,scale:interpolate(frame,[0,12*fps],[1.12,1.03])}}/>
 <AbsoluteFill style={{background:'linear-gradient(170deg,#52677866,#253d49ee)'}}/>
 <div style={{position:'absolute',left:90,top:140,fontSize:28,letterSpacing:4,color:'#d2ded7'}}>WORLD ARENA / {kind==='twin'?'04':kind==='memory'?'05':'06'}</div>
 <div data-qa="headline" style={{position:'absolute',left:90,top:230,width:870,fontSize:lang==='es'?84:90,fontWeight:800,lineHeight:1.04,letterSpacing:-3,whiteSpace:'pre-line',translate:`0 ${interpolate(frame,[0,.3*fps],[18,0],clamp)}px`}}>{end?c.next:kind==='memory'&&t>=2?v[1]:v[0]}</div>
 <div data-qa="question" style={{position:'absolute',left:90,top:466,width:870,fontSize:43,color:'#e6e4c8',lineHeight:1.2}}>{reveal?c.reveal:kind==='memory'?(t<2?c.memory_label:c.pick):v[1]}</div>
 {kind==='twin'&&<>
 <div style={{position:'absolute',left:90,top:580,width:870,display:'flex',gap:26}}>
 {['ie','it'].map((code,i)=><div key={code} style={{width:422,height:492,borderRadius:30,background:reveal&&i===1?'#d7e1c8':'#edf0e7',color:'#273e49',position:'relative',overflow:'hidden',scale:reveal&&i===1?interpolate(frame,[5*fps,5.3*fps],[.96,1],clamp):1,opacity:reveal&&i===0?.75:1}}>
 <div style={{position:'absolute',left:28,top:22,fontSize:54,fontWeight:800}}>{i===0?'A':'B'}{reveal&&i===1?' ✓':''}</div>
 <CanvasImage src={staticFile(`capital-fixes/${code}.png`)} style={{position:'absolute',left:28,top:i===0?156:126,width:366,height:i===0?183:244,objectFit:'contain',borderRadius:4}}/>
 {reveal&&<div style={{position:'absolute',left:272,top:i===0?152:122,width:126,height:i===0?191:252,boxSizing:'border-box',border:'7px solid #263e4c',borderRadius:6}}/>}
 <div style={{position:'absolute',left:28,right:28,bottom:38,fontSize:47,fontWeight:700,textAlign:'center',opacity:reveal?1:0}}>{v[i+2]}</div>
 </div>)}
 </div>
 <div data-qa="explanation" style={{position:'absolute',left:90,top:1130,width:870,fontSize:52,lineHeight:1.2,fontWeight:700}}>{reveal?v[6]:c.pick}</div>
 {reveal&&<div style={{position:'absolute',left:90,top:1235,width:870,display:'flex',gap:26}}>{['#e6a358','#c94545'].map((color,i)=><div key={color} style={{width:422,display:'flex',gap:18,alignItems:'center',fontSize:42}}><span style={{width:26,height:26,background:color,borderRadius:13}}/>{v[i+4]}</div>)}</div>}
 </>}
 {kind==='memory'&&<>
 <div style={{position:'absolute',left:90,top:580,width:870,display:'flex',gap:18}}>{['se','gr','pt'].map((code,i)=><div key={code} style={{width:278,height:300,borderRadius:25,background:reveal&&i===1?'#d7e1c8':'#edf0e7',color:'#273e49',display:'flex',alignItems:'center',justifyContent:'center',position:'relative',overflow:'hidden',translate:`0 ${interpolate(frame,[i*.08*fps,(i*.08+.25)*fps],[20,0],clamp)}px`}}>
 {(t<2||reveal)?<CanvasImage src={staticFile(`capital-fixes/${code}.png`)} style={{width:238,height:160,objectFit:'contain',opacity:reveal&&i!==1?.4:1}}/>:<div style={{fontSize:118,fontWeight:700,color:'#526778'}}>?</div>}
 <div style={{position:'absolute',bottom:20,fontSize:28}}>{reveal&&i===1?'✓':i+1}</div>
 </div>)}</div>
 <div data-qa="explanation" style={{position:'absolute',left:90,top:947,width:870,fontSize:49,fontWeight:700,lineHeight:1.2}}>{reveal?v[5]:t<2?'':c.choice}</div>
 <div style={{position:'absolute',left:90,top:1100,width:870,display:'flex',flexDirection:'column',gap:14,opacity:t<2?0:1}}>{v.slice(2,5).map((name,i)=><div key={name} style={{height:86,padding:'0 28px',display:'flex',gap:25,alignItems:'center',borderRadius:16,background:reveal&&i===1?'#d7e1c8':'#e9ede8',color:'#273e49',fontSize:43,fontWeight:700,opacity:reveal&&i!==1?.35:1}}><span style={{fontSize:30}}>{reveal&&i===1?'✓':String.fromCharCode(65+i)}</span>{name}</div>)}</div>
 </>}
 {kind==='myth'&&<>
 <div style={{position:'absolute',left:90,top:580,width:870,height:580,borderRadius:30,overflow:'hidden'}}>
 <CanvasImage src={staticFile(photo)} style={{width:'100%',height:'100%',objectFit:'cover',filter:reveal?'none':'blur(12px)',scale:interpolate(frame,[0,12*fps],[1.13,1.02])}}/>
 <AbsoluteFill style={{background:'linear-gradient(transparent 25%,#203843dd)'}}/>
 <CanvasImage src={staticFile('capital-fixes/ma.png')} style={{position:'absolute',left:30,top:30,width:150,height:100,objectFit:'contain'}}/>
 <div style={{position:'absolute',left:36,bottom:38,fontSize:reveal?88:150,lineHeight:1,fontWeight:800,color:'#f0efce'}}>{reveal?v[4]:'?'}</div>
 </div>
 <div data-qa="explanation" style={{position:'absolute',left:90,top:1220,width:870,fontSize:64,fontWeight:800,lineHeight:1.1}}>{reveal?v[5]:''}</div>
 {!reveal&&<div style={{position:'absolute',left:90,top:1210,width:870,display:'flex',gap:24}}>{v.slice(2,4).map((text,i)=><div key={text} style={{width:423,height:108,borderRadius:22,background:'#edf0e7',color:'#273e49',display:'flex',alignItems:'center',justifyContent:'center',fontSize:48,fontWeight:700}}>{i===0?'A':'B'} · {text}</div>)}</div>}
 </>}
 <div style={{position:'absolute',left:90,top:1410,width:870,height:6,background:'#ffffff22',borderRadius:5}}><div style={{height:6,borderRadius:5,background:'#e5e3bd',width:`${Math.min(100,t/(kind==='memory'?6:5)*100)}%`}}/></div>
 <div data-qa="cta" style={{position:'absolute',left:90,top:1460,width:870,fontSize:42,lineHeight:1.2,color:'#e5e4ca'}}>{end?c.play:reveal?v[kind==='twin'?7:6]:`${c.countdown} ${Math.ceil((kind==='memory'?6:5)-t)} ${c.seconds}`}</div>
 <div data-qa="url" style={{position:'absolute',left:90,top:1600,width:870,fontSize:44,fontWeight:700}}>{target} ↗</div>
 </AbsoluteFill>;
};
export const ViralNextCompositions=()=> <Folder name="Viral-Series-02">
<Composition id="ViralTwinsRU" component={ViralNext} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"twin",lang:"ru"}}/>
<Composition id="ViralTwinsEN" component={ViralNext} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"twin",lang:"en"}}/>
<Composition id="ViralTwinsES" component={ViralNext} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"twin",lang:"es"}}/>
<Composition id="ViralTwinsUK" component={ViralNext} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"twin",lang:"uk"}}/>
<Composition id="ViralMemoryRU" component={ViralNext} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"memory",lang:"ru"}}/>
<Composition id="ViralMemoryEN" component={ViralNext} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"memory",lang:"en"}}/>
<Composition id="ViralMemoryES" component={ViralNext} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"memory",lang:"es"}}/>
<Composition id="ViralMemoryUK" component={ViralNext} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"memory",lang:"uk"}}/>
<Composition id="ViralMythRU" component={ViralNext} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"myth",lang:"ru"}}/>
<Composition id="ViralMythEN" component={ViralNext} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"myth",lang:"en"}}/>
<Composition id="ViralMythES" component={ViralNext} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"myth",lang:"es"}}/>
<Composition id="ViralMythUK" component={ViralNext} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"myth",lang:"uk"}}/>
</Folder>;
