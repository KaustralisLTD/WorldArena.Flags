import React from 'react';
import {Easing, Interactive, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
export type GlobeProps = {index: number; atlas: string; style?: React.CSSProperties};
const GlobeInner: React.FC<GlobeProps> = ({index, atlas, style}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return <Interactive.Div name="Увеличение континента" style={{position:'absolute',inset:0,display:'grid',placeItems:'center',...style}}>
    <Interactive.Div name="Атмосфера" style={{position:'absolute',width:92,height:92,borderRadius:'50%',background:'radial-gradient(circle,#5bd5ff55,transparent 70%)',opacity:interpolate(frame,[0,.65*fps],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp',easing:Easing.bezier(.22,1,.36,1)})}} />
    <Interactive.Div name="Континент" style={{width:88,height:88,backgroundImage:`url("${atlas}")`,backgroundSize:'400% 200%',backgroundPosition:`${(index%4)*100/3}% ${index<4?0:100}%`,backgroundRepeat:'no-repeat',scale:interpolate(frame,[0,.65*fps],[.90,1.17],{extrapolateLeft:'clamp',extrapolateRight:'clamp',easing:Easing.bezier(.22,1,.36,1),output:'perceptual-scale'}),translate:interpolate(frame,[0,.65*fps],['0px 2px','0px -2px'],{extrapolateLeft:'clamp',extrapolateRight:'clamp',easing:Easing.bezier(.22,1,.36,1)}),filter:'drop-shadow(0 5px 8px #0004)'}} />
  </Interactive.Div>;
};
export const RegionGlobe = Interactive.withSchema({Component:GlobeInner,componentName:'<RegionGlobe>',wrapInSequence:true,schema:{index:{type:'number',default:1,description:'Континент (0–6)',min:0,max:6,integer:true,hiddenFromList:false},atlas:{type:'asset',assetType:'image',default:'earth-atlas.png',description:'Текстура Земли'}}});
