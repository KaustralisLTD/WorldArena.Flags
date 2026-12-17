import React from 'react';
import {Easing, Img, Interactive, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
export type GlobeProps = {index: number; atlas: string; style?: React.CSSProperties};
// The sprite atlas contains two rows of four equally sized cells.
export const AtlasCell: React.FC<Pick<GlobeProps, 'index' | 'atlas'>> = ({index, atlas}) => (
  <div style={{position: 'relative', width: 88, height: 88, overflow: 'hidden'}}>
    <Img src={atlas} style={{
      position: 'absolute', width: '400%', height: '200%', maxWidth: 'none',
      left: -(index % 4) * 88, top: index < 4 ? 0 : -88,
    }} />
  </div>
);

const GlobeInner: React.FC<GlobeProps> = ({index, atlas, style}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return <Interactive.Div name="Увеличение континента" style={{position:'absolute',inset:0,display:'grid',placeItems:'center',...style}}>
    <Interactive.Div name="Атмосфера" style={{position:'absolute',width:92,height:92,borderRadius:'50%',background:'radial-gradient(circle,#5bd5ff55,transparent 70%)',opacity:interpolate(frame,[0,.65*fps],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp',easing:Easing.bezier(.22,1,.36,1)})}} />
    <Interactive.Div name="Континент" style={{width:88,height:88,scale:interpolate(frame,[0,.65*fps],[.90,1.17],{extrapolateLeft:'clamp',extrapolateRight:'clamp',easing:Easing.bezier(.22,1,.36,1),output:'perceptual-scale'}),translate:interpolate(frame,[0,.65*fps],['0px 2px','0px -2px'],{extrapolateLeft:'clamp',extrapolateRight:'clamp',easing:Easing.bezier(.22,1,.36,1)}),filter:'drop-shadow(0 5px 8px #0004)'}}>
      <AtlasCell atlas={atlas} index={index} />
    </Interactive.Div>
  </Interactive.Div>;
};
export const RegionGlobe = Interactive.withSchema({Component:GlobeInner,componentName:'<RegionGlobe>',wrapInSequence:true,schema:{index:{type:'number',default:1,description:'Континент (0–6)',min:0,max:6,integer:true,hiddenFromList:false},atlas:{type:'asset',assetType:'image',default:'earth-atlas.png',description:'Текстура Земли'}}});
