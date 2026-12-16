import React from 'react';
import {AbsoluteFill,Composition,interpolate,staticFile,useCurrentFrame,useVideoConfig} from 'remotion';
import {Audio} from '@remotion/media';
const clamp={extrapolateLeft:'clamp',extrapolateRight:'clamp'} as const;
export const AdaptRepairEN:React.FC=()=>{
 const f=useCurrentFrame(),{fps}=useVideoConfig(),t=f/fps,reveal=t>=6,explain=t>=9;
 return <AbsoluteFill style={{background:'#122823',color:'#f7f4e9',fontFamily:'Arial,sans-serif',overflow:'hidden'}}>
 <Audio src={staticFile('viral-six/original-discovery-beat.wav')} premountFor={fps} volume={n=>interpolate(n,[0,.2*fps,13.8*fps,15*fps],[0,.8,.8,0],clamp)}/>
 <div style={{position:'absolute',left:80,top:110,fontSize:30,letterSpacing:4,fontWeight:800,color:'#d3ff66'}}>WORLD ARENA / EN</div>
 <div style={{position:'absolute',left:80,top:230,width:860,fontSize:88,lineHeight:1.08,fontWeight:900,letterSpacing:-2,whiteSpace:'pre-line',translate:`0 ${interpolate(t,[0,.4],[25,0],clamp)}px`}}>{'Same colours.\nDifferent countries.'}</div>
 <div style={{position:'absolute',left:80,top:460,width:870,fontSize:46,fontWeight:700,color:'#d3ff66'}}>{reveal?'A: Netherlands. B: France.':'Which one is the Netherlands?'}</div>
 {[0,1].map(i=><div key={i} style={{position:'absolute',left:80,top:570+i*345,width:870,height:310,borderRadius:28,background:reveal&&i===0?'#d3ff66':'#f7f4e9',color:'#122823',padding:'35px',display:'flex',gap:35,alignItems:'center',translate:`${interpolate(t,[i*.18,.4+i*.18],[45,0],clamp)}px 0`}}>
 <div style={{fontSize:68,fontWeight:900,width:65}}>{i===0?'A':'B'}</div>
 <svg width="360" height="240" viewBox="0 0 300 200" style={{flexShrink:0}}>{i===0?<><rect width="300" height="67" fill="#ae1c28"/><rect y="67" width="300" height="66" fill="#fff"/><rect y="133" width="300" height="67" fill="#21468b"/></>:<><rect width="100" height="200" fill="#002654"/><rect x="100" width="100" height="200" fill="#fff"/><rect x="200" width="100" height="200" fill="#ed2939"/></>}
 {explain&&(i===0?<rect x="3" y="70" width="294" height="60" fill="none" stroke="#122823" strokeWidth="5" strokeDasharray="12 8"/>:<rect x="103" y="3" width="94" height="194" fill="none" stroke="#122823" strokeWidth="5" strokeDasharray="12 8"/>)}</svg>
 <div style={{fontSize:40,lineHeight:1.2,fontWeight:800,width:270}}>{reveal?(i===0?'Horizontal stripes':'Vertical stripes'):(i===0?'Across?':'Down?')}</div></div>)}
 <div style={{position:'absolute',left:80,top:1270,width:870,height:8,background:'#ffffff18'}}><div style={{height:8,background:'#d3ff66',width:`${interpolate(t,[0,6],[100,0],clamp)}%`}}/></div>
 <div style={{position:'absolute',left:80,top:1320,width:870,fontSize:explain?68:50,lineHeight:1.1,fontWeight:900,color:'#d3ff66'}}>{explain?'White stays in the middle.':reveal?'Direction is the clue.':`${Math.max(1,Math.ceil(6-t))} seconds. Lock in A or B.`}</div>
 <div style={{position:'absolute',left:80,top:1500,width:870,fontSize:46,lineHeight:1.22}}>{explain?'Same three colours. Different order and direction.':reveal?'Dutch: red, white, blue from top to bottom.':'Look beyond the colours.'}</div>
 <div style={{position:'absolute',left:80,top:1680,fontSize:36,fontWeight:800,color:'#d3ff66'}}>{t>=12?'Play the next round — channel links':'Can you explain your answer?'}</div>
 <div style={{position:'absolute',left:80,top:1740,fontSize:36}}>flags.worldarena.games ↗</div>
 </AbsoluteFill>;
};
export const AdaptationsRoot=()=> <Composition id="AdaptRepairENv1" component={AdaptRepairEN} width={1080} height={1920} fps={30} durationInFrames={450}/>;
