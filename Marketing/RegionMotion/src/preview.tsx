import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Player,PlayerRef} from '@remotion/player';
import {RegionGlobe} from './RegionGlobe';
const GlobePlayer:React.FC<{button:HTMLButtonElement;index:number}>=({button,index})=>{
 const ref=useRef<PlayerRef>(null); const[rate,setRate]=useState(button.getAttribute('aria-pressed')==='true'?1:-1); const first=useRef(true); const last=useRef(button.getAttribute('aria-pressed')==='true'); const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 useEffect(()=>{const observer=new MutationObserver(()=>{const active=button.getAttribute('aria-pressed')==='true';if(active===last.current)return;last.current=active;if(reduced.matches){ref.current?.pause();ref.current?.seekTo(active?39:0);return;}setRate(active?1:-1);});observer.observe(button,{attributes:true,attributeFilter:['aria-pressed']}); const replay=()=>{if(!last.current||reduced.matches)return;ref.current?.seekTo(0);ref.current?.play();};window.addEventListener('region-motion-replay',replay);return()=>{observer.disconnect();window.removeEventListener('region-motion-replay',replay)};},[button,reduced]);
 useEffect(()=>{if(first.current){first.current=false;return;}ref.current?.play();},[rate]);
 return <Player ref={ref} component={RegionGlobe} inputProps={{index,atlas:'earth-atlas.png'}} durationInFrames={40} fps={60} compositionWidth={120} compositionHeight={120} initialFrame={last.current?39:0} playbackRate={rate} moveToBeginningWhenEnded={false} controls={false} clickToPlay={false} doubleClickToFullscreen={false} spaceKeyToPlayOrPause={false} style={{width:108,height:108,pointerEvents:'none'}}/>;
};
const buttons=document.querySelectorAll<HTMLButtonElement>('.region');buttons.forEach((button,index)=>{const icon=button.querySelector<HTMLElement>('.globe');if(!icon)return;icon.className='motion-globe';icon.removeAttribute('style');createRoot(icon).render(<GlobePlayer button={button} index={index}/>);});
