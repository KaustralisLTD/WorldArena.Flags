import React from 'react';
import {AbsoluteFill,CanvasImage,Composition,Folder,interpolate,staticFile,useCurrentFrame,useVideoConfig} from 'remotion';
import {Audio} from '@remotion/media';
import words from './viral-lab-copy.json';
type Lang='ru'|'en'|'es'|'uk';
type Kind='repair'|'clues'|'mono';
type Props={lang:Lang;kind:Kind};
const clamp={extrapolateLeft:'clamp',extrapolateRight:'clamp'} as const;
export const ViralLab:React.FC<Props>=({lang,kind})=>{
 const f=useCurrentFrame();const {fps}=useVideoConfig();const t=f/fps;
 const c=words[lang],v=c[kind],revealAt=kind==='clues'?7:5,reveal=t>=revealAt,end=t>=10;
 const target=kind==='clues'?'capital.worldarena.games':'flags.worldarena.games';
 return <AbsoluteFill style={{background:'#526778',fontFamily:'Arial, sans-serif',color:'#f7f4e9',overflow:'hidden'}}>
 <Audio src={staticFile('viral-pilots/original-challenge-beat.wav')} premountFor={fps} volume={.7}/>
 <AbsoluteFill style={{background:'radial-gradient(ellipse at 0% 15%,#71899477,transparent 60%),linear-gradient(160deg,#526778,#253e4a)'}}/>
 <div style={{position:'absolute',right:-300,top:720,width:900,height:900,border:'2px solid #e5e8d31a',borderRadius:'50%',scale:interpolate(f,[0,12*fps],[1,1.2])}}/>
 <div style={{position:'absolute',left:90,top:140,fontSize:28,letterSpacing:4,color:'#d5ddd6'}}>WORLD ARENA / {kind==='repair'?'07':kind==='clues'?'08':'09'}</div>
 <div data-qa="headline" style={{position:'absolute',left:90,top:232,width:850,fontSize:84,fontWeight:800,letterSpacing:-2.4,lineHeight:1.04,whiteSpace:'pre-line'}}>{end?c.next:v[0]}</div>
 <div data-qa="prompt" style={{position:'absolute',left:90,top:460,width:850,fontSize:44,lineHeight:1.2,color:'#e4e4c9'}}>{reveal?c.check:kind==='repair'?v[1]:kind==='clues'?c.clue+' '+Math.min(3,Math.floor(t/2)+1)+' / 3':v[1]}</div>
 {kind==='repair'&&<>
 <div style={{position:'absolute',left:90,top:560,width:850,height:560,background:'#eef0e5',borderRadius:30,boxShadow:'0 24px 65px #182d3955'}}>
 <svg viewBox="0 0 850 560" width="850" height="560" style={{overflow:'visible'}}>
 <rect x="100" y="80" width="660" height="400" rx="8" fill="#fff"/>
 <rect x="100" y="80" width="660" height="133.333" fill="#21468b" style={{translate:`0 ${interpolate(f,[5*fps,5.65*fps],[0,266.667],clamp)}px`}}/>
 <rect x="100" y="213.333" width="660" height="133.334" fill="#fff"/>
 <rect x="100" y="346.667" width="660" height="133.333" fill="#ae1c28" style={{translate:`0 ${interpolate(f,[5*fps,5.65*fps],[0,-266.667],clamp)}px`}}/>
 {[1,2,3].map((n)=><text key={n} x="45" y={155+(n-1)*133.333} textAnchor="middle" fill="#526778" fontSize="38" fontWeight="700">{n}</text>)}
 </svg></div>
 <div data-qa="answer" style={{position:'absolute',left:90,top:1180,width:850,fontSize:reveal?100:48,fontWeight:800,lineHeight:1.1,color:reveal?'#e1e4bd':'#f7f4e9'}}>{reveal?v[3]:v[2]}</div>
 <div data-qa="detail" style={{position:'absolute',left:90,top:1320,width:850,fontSize:44,lineHeight:1.2}}>{reveal?v[4]:c.pick}</div>
 </>}
 {kind==='clues'&&<>
 <div style={{position:'absolute',left:90,top:550,width:850,height:580,borderRadius:30,overflow:'hidden'}}>
 <CanvasImage src={staticFile('capitals/capital-10.jpg')} premountFor={fps} style={{width:'100%',height:'100%',objectFit:'cover',filter:`blur(${interpolate(f,[0,2*fps,4*fps,7*fps],[24,16,5,0],clamp)}px)`,scale:interpolate(f,[0,12*fps],[1.17,1.02])}}/>
 <AbsoluteFill style={{background:'linear-gradient(transparent,#1a303fd9)'}}/>
 <div style={{position:'absolute',bottom:35,left:36,right:36,fontSize:reveal?84:64,fontWeight:800,lineHeight:1.08}}>{reveal?v[4]:v[Math.min(3,Math.floor(t/2)+1)]}</div>
 </div>
 <div style={{position:'absolute',left:90,top:1168,width:850,display:'flex',gap:16}}>{[1,2,3].map(n=><div key={n} style={{width:272,height:96,borderRadius:18,background:t>=(n-1)*2?'#e0e5cc':'#ffffff14',color:t>=(n-1)*2?'#2d4653':'#ccd5d4',display:'flex',alignItems:'center',justifyContent:'center',fontSize:32,whiteSpace:'nowrap',fontWeight:700}}>{c.clue} {n}</div>)}</div>
 <div data-qa="detail" style={{position:'absolute',left:90,top:1320,width:850,fontSize:44,lineHeight:1.2}}>{reveal?v[5]:c.pick}</div>
 <div style={{position:'absolute',left:90,top:1745,fontSize:23,color:'#b9c6c6'}}>Photo: Andrew Parlette · CC BY 4.0</div>
 </>}
 {kind==='mono'&&<>
 <div style={{position:'absolute',left:90,top:560,width:850,height:510,background:'#eef0e5',borderRadius:30,display:'flex',alignItems:'center',justifyContent:'center',boxShadow:'0 24px 65px #182d3955'}}>
 <CanvasImage src={staticFile('capital-fixes/cz.png')} premountFor={fps} style={{width:690,height:440,objectFit:'contain',filter:`grayscale(${interpolate(f,[5*fps,5.5*fps],[1,0],clamp)})`,scale:interpolate(f,[5*fps,5.3*fps],[1,1.025],clamp)}}/>
 </div>
 <div style={{position:'absolute',left:90,top:1120,width:850,display:'flex',gap:16}}>{v.slice(2,5).map((name,i)=><div key={name} style={{width:272,height:155,borderRadius:20,background:reveal&&i===1?'#e0e5cc':'#eef0e5',opacity:reveal&&i!==1?.35:1,color:'#2d4653',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:14,fontSize:40,fontWeight:700}}><span style={{fontSize:28}}>{reveal&&i===1?'✓':String.fromCharCode(65+i)}</span>{name}</div>)}</div>
 <div data-qa="detail" style={{position:'absolute',left:90,top:1320,width:850,fontSize:44,lineHeight:1.2}}>{reveal?v[6]:c.pick}</div>
 </>}
 <div style={{position:'absolute',left:90,top:1460,width:850,height:7,borderRadius:8,background:'#ffffff22'}}><div style={{height:7,borderRadius:8,background:'#dee3bc',width:`${Math.max(0,100-t/revealAt*100)}%`}}/></div>
 <div data-qa="cta" style={{position:'absolute',left:90,top:1515,width:850,fontSize:44,lineHeight:1.2,color:'#e3e5cc'}}>{end?c.play:reveal?(kind==='repair'?v[5]:c.next):`${Math.ceil(revealAt-t)} ${c.seconds}`}</div>
 <div data-qa="url" style={{position:'absolute',left:90,top:1650,width:850,fontSize:44,fontWeight:700}}>{target} ↗</div>
 </AbsoluteFill>;
};
export const ViralLabCompositions=()=> <Folder name="Viral-Series-03">
<Composition id="ViralRepairRU" component={ViralLab} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"repair",lang:"ru"}}/>
<Composition id="ViralRepairEN" component={ViralLab} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"repair",lang:"en"}}/>
<Composition id="ViralRepairES" component={ViralLab} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"repair",lang:"es"}}/>
<Composition id="ViralRepairUK" component={ViralLab} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"repair",lang:"uk"}}/>
<Composition id="ViralCluesRU" component={ViralLab} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"clues",lang:"ru"}}/>
<Composition id="ViralCluesEN" component={ViralLab} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"clues",lang:"en"}}/>
<Composition id="ViralCluesES" component={ViralLab} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"clues",lang:"es"}}/>
<Composition id="ViralCluesUK" component={ViralLab} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"clues",lang:"uk"}}/>
<Composition id="ViralMonoRU" component={ViralLab} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"mono",lang:"ru"}}/>
<Composition id="ViralMonoEN" component={ViralLab} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"mono",lang:"en"}}/>
<Composition id="ViralMonoES" component={ViralLab} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"mono",lang:"es"}}/>
<Composition id="ViralMonoUK" component={ViralLab} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"mono",lang:"uk"}}/>
</Folder>;
