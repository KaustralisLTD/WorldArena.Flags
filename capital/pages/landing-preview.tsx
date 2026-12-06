import SocialLinks from '../src/components/SocialLinks';
import {capitalCopy} from '../src/lib/capitalCopy';
import {capitalName,capitalQuestion} from '../src/lib/capitals';
import {getSiteCopy,normalizeLanguage} from '../src/lib/siteLocales';
import LanguagePicker from '../src/components/LanguagePicker';
import { useEffect, useRef, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { useRouter } from 'next/router';
import { Country, GameSettings, useGameStore } from '../src/lib/gameStore';
import { useTranslation } from '../src/lib/translations';
import { destinations, previewCopy } from '../src/components/landing/previewCopy';
import s from '../styles/landing-preview.module.css';
import AboutProject from '../src/components/landing/AboutProject';


type Photo={imageURL:string;sourceURL:string;description:string;title:string;localizedTitles?:Record<string,string>};
function Arrow(){return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14"/></svg>}
function Globe(){return <svg width="38" height="38" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><circle cx="16" cy="16" r="14"/><ellipse cx="16" cy="16" rx="6" ry="14"/><path d="M2 16h28M5 8h22M5 24h22"/></svg>}
function Apple(){return <svg width="30" height="34" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.76 3.08.82 1.18-.24 2.31-.95 3.57-.86 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09ZM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.57-2.33 4.5-3.74 4.25Z"/></svg>}
export default function LandingPreview(){
 const router=useRouter();
 const language=useGameStore(x=>x.language); const setLanguage=useGameStore(x=>x.setLanguage);
 const lang=normalizeLanguage(language);const bundle=getSiteCopy(lang);const c={...bundle.landing,...(capitalCopy[lang]||capitalCopy.en),question:capitalQuestion(lang)};const {t}=useTranslation(language);
 const [catalog,setCatalog]=useState<Country[]>([]);const [photos,setPhotos]=useState<Record<string,Photo[]>>({});
 const [curtain,setCurtain]=useState<number|null>(null);
 const [index,setIndex]=useState(0);const [answer,setAnswer]=useState<string|null>(null);const [paused,setPaused]=useState(false);
 const [motion,setMotion]=useState(true);const [reduced,setReduced]=useState(false);const [error,setError]=useState(false);const [starting,setStarting]=useState(false);
 const [region,setRegion]=useState('all');const [level,setLevel]=useState<GameSettings['difficulty']>('medium');const [mode,setMode]=useState<GameSettings['gameMode']>('classic');
 const curtainInput=useRef<HTMLInputElement>(null);
 const root=useRef<HTMLDivElement>(null);const hero=useRef<HTMLElement>(null);const discovery=useRef<HTMLElement>(null);const hovering=useRef(false);
 const current=destinations[index];const flag=`https://flagcdn.com/w1280/${current.code.toLowerCase()}.png`;
 const photo=photos[current.code]?.find(p=>p.imageURL.includes(current.photo));
 function moveCurtain(position:number){const reveal=Number(root.current?.style.getPropertyValue('--reveal')||0);const value=Math.max(0,Math.min(100,position));setCurtain(value-(100-reveal*78));if(curtainInput.current)curtainInput.current.value=String(value);setPaused(true)}
 function name(code:string){try{return new Intl.DisplayNames([lang],{type:'region'}).of(code)||code}catch{return code}}
 function capital(code:string){const country=catalog.find(x=>x.code===code);return country?capitalName(country,lang):'…'}
 function changeCountry(delta:number){setIndex(i=>(i+delta+destinations.length)%destinations.length);setAnswer(null);setCurtain(null)}
 useEffect(()=>{const saved=useGameStore.getState().settings;setRegion(saved.region);setLevel(saved.difficulty);setMode(saved.gameMode);setIndex(Math.floor(Math.random()*destinations.length));const controller=new AbortController();
  fetch('/data/countries.json',{signal:controller.signal}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(setCatalog).catch(e=>{if(e.name!=='AbortError')setError(true)});
  fetch('/data/learning-gallery.json',{signal:controller.signal}).then(r=>r.ok?r.json():{}).then(setPhotos).catch(()=>{});
  return()=>controller.abort();
 },[]);
 useEffect(()=>{const media=window.matchMedia('(prefers-reduced-motion: reduce)');const update=()=>setReduced(media.matches);update();media.addEventListener('change',update);return()=>media.removeEventListener('change',update)},[]);
 useEffect(()=>{if(paused||answer||reduced||!motion)return;const timer=window.setInterval(()=>{if(document.hidden||hovering.current||!hero.current)return;const r=hero.current.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;changeCountry(1)},9000);return()=>clearInterval(timer)},[paused,answer,reduced,motion]);
 // Scroll writes only local CSS variables, without rerendering the React tree.
 useEffect(()=>{if(!motion||reduced){root.current?.style.setProperty('--travel','0');root.current?.style.setProperty('--reveal','1');return}
  let frame=0;const update=()=>{frame=0;if(!root.current||!hero.current||!discovery.current)return;const h=hero.current.getBoundingClientRect();const d=discovery.current.getBoundingClientRect();root.current.style.setProperty('--travel',String(Math.min(1,Math.max(0,-h.top/h.height))));root.current.style.setProperty('--bridge',String(Math.min(1,Math.max(0,(innerHeight-h.bottom)/200))));root.current.style.setProperty('--reveal',String(Math.min(1,Math.max(0,(innerHeight*.9-d.top)/(innerHeight*.65)))))};
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(()=>{update();if(curtainInput.current){const reveal=Number(root.current?.style.getPropertyValue('--reveal')||0);curtainInput.current.value=String(Math.max(0,Math.min(100,100-reveal*78+(curtain??0))))}})};schedule();addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);return()=>{removeEventListener('scroll',schedule);removeEventListener('resize',schedule);cancelAnimationFrame(frame)};
 },[motion,reduced,curtain]);
 async function play(){if(!catalog.length||starting)return;setStarting(true);setError(false);try{const store=useGameStore.getState();store.setCountries(catalog.map(x=>({...x,name:name(x.code)})));if(mode==='mistakes'&&!store.getMistakeCountries().length){toast.error(t.noMistakesToReview);return}const config:GameSettings={region,difficulty:level,gameMode:mode,questionCount:{easy:10,medium:15,hard:20,expert:25,erudite:30}[level],timeLimit:{easy:45,medium:30,hard:15,expert:10,erudite:5}[level],questionTypes:['capital']};store.updateSettings(config);store.startGame(config);if(!useGameStore.getState().currentSession?.questions.length)throw Error();await router.push('/game/')}catch{setError(true)}finally{setStarting(false)}}
 const regions=[['all',t.allRegions],['Europe',t.europe],['Asia',t.asia],['Africa',t.africa],['Americas',t.americas],['Oceania',t.oceania]];
 const levels:Array<[GameSettings['difficulty'],string]>=[['easy',t.easy],['medium',t.medium],['hard',t.hard],['expert',t.expert],['erudite',t.erudite]];
 const modes:Array<[GameSettings['gameMode'],string]>=[['classic',t.classic],['survival',t.survival],['time-attack',t.timeAttack],['mistakes',t.mistakes]];
 return <div ref={root} className={s.page} data-motion={motion&&!reduced?'on':'off'} lang={lang}>
 <Head><title>World Arena Capitals · {c.hero.join(' ')}</title>{router.pathname==='/landing-preview'?<meta name="robots" content="noindex,nofollow"/>:<link rel="canonical" href="https://capital.worldarena.games/"/>}<meta name="description" content={c.intro}/><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap"/></Head>
 <a className={s.skip} href="#new-play">{c.skip}</a>
 <header className={s.nav}><Link href="/" className={s.brand}><Globe/><span>WORLD ARENA</span></Link><nav><a href="#new-discover">{c.discover}</a><a href="#our-project">{bundle.ui.about}</a><a href="#new-play">{c.play}</a></nav><LanguagePicker/></header>
 <main>
 <section className={s.hero} ref={hero}>
 <div className={s.lead}><h1>{c.hero.map(line=><span key={line}>{line}</span>)}</h1><p>{c.intro}</p><div className={s.actions}><button className={s.primary} onClick={play} disabled={!catalog.length||starting}>{starting?c.loading:c.play}<Arrow/></button><Link href="/explore/#explore">{c.explore}</Link></div></div>
 <div className={s.stage} onMouseEnter={()=>hovering.current=true} onMouseLeave={()=>hovering.current=false} onFocusCapture={()=>hovering.current=true} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))hovering.current=false}}>
 <div className={s.orbit} aria-hidden="true"/><div className={s.backFlag} aria-hidden="true"><img src={`https://flagcdn.com/w640/${destinations[(index+1)%3].code.toLowerCase()}.png`} alt="" width="300" height="200"/></div>
 <div className={s.frontFlag} key={current.code}><img src={flag} alt={name(current.code)} width="600" height="400"/></div>
 <div className={s.countryControl}><span>{name(current.code)} · {capital(current.code)}</span><button aria-label={paused?c.resume:c.pause} onClick={()=>setPaused(p=>!p)} aria-pressed={paused}>{paused?'▶':'Ⅱ'}</button><button aria-label={c.next} onClick={()=>changeCountry(1)}><Arrow/></button></div>
 </div>
 </section>
 <div className={s.bridge}><p>{c.bridge}</p></div>
 <section className={s.discovery} id="new-discover" ref={discovery}>
 <div className={s.sectionHeading}><div><h2>{c.beyond}</h2><p>{c.one}</p></div><div className={s.controls}><button aria-label={c.previous} onClick={()=>changeCountry(-1)}>←</button><button aria-label={c.next} onClick={()=>changeCountry(1)}>→</button></div></div>
 <div className={s.discoverGrid}>
 <figure className={s.window} style={{'--curtain':curtain===null?'calc(100% - var(--reveal) * 78%)':`clamp(0%, calc(100% - var(--reveal) * 78% + ${curtain}%), 100%)`} as React.CSSProperties}>
 {photo&&<img className={s.photo} src={photo.imageURL} alt={photo.localizedTitles?.[lang]||photo.title} width="1000" height="800" loading="lazy"/>}
 <div className={s.flagCurtain} aria-hidden="true"><img src={flag} alt="" width="900" height="600"/></div>
 <div className={s.curtainHandle} aria-hidden="true"><span>‹ ›</span></div>
 <input ref={curtainInput} className={s.curtainInput} type="range" min="0" max="100" step="1" defaultValue={50}
 aria-label={`${c.source} / ${c.question}`}
 onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);const r=e.currentTarget.getBoundingClientRect();moveCurtain((e.clientX-r.left)/r.width*100)}}
 onPointerMove={e=>{if(!e.currentTarget.hasPointerCapture(e.pointerId))return;const r=e.currentTarget.getBoundingClientRect();moveCurtain((e.clientX-r.left)/r.width*100)}}
 onPointerUp={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId)}}
 onChange={e=>{moveCurtain(Number(e.target.value))}}/>
 </figure>
 <div className={s.quiz}><h3>{c.question}</h3><p className="capital-country-label">{name(current.code)}</p><div className={s.answers}>{current.options.map(code=><button key={code} disabled={Boolean(answer)||!catalog.length} data-correct={answer&&code===current.code} data-wrong={answer===code&&code!==current.code} onClick={()=>{setAnswer(code);moveCurtain(0);setPaused(true)}}>{capital(code)}<span>{answer&&code===current.code?'✓':answer===code?'×':''}</span></button>)}</div>
 <div className={s.story}><p className={s.feedback} role="status">{answer?(answer===current.code?c.correct:c.wrong):''}</p><h3>{name(current.code)}{answer?` · ${capital(current.code)}`:''}</h3><p>{bundle.facts[index]}</p>{photo&&<a href={photo.sourceURL} target="_blank" rel="noopener noreferrer">{c.source} ↗</a>}</div>
 </div></div>
 </section>
 <section className={s.countryLibrary} aria-labelledby="country-library-title">
 <div className={s.libraryFlags} aria-hidden="true">{['UA','BR','CA','IN','KE','GR','MX','AU','KR','CH','MA','NZ'].map(code=><img key={code} src={`https://flagcdn.com/w160/${code.toLowerCase()}.png`} alt="" width="160" height="106" loading="lazy"/>)}</div>
 <div className={s.libraryCopy}><span className={s.libraryEyebrow}><Globe/>{bundle.explore.every}</span><h2 id="country-library-title">{bundle.explore.story}</h2><p>{bundle.explore.storyBody}</p><Link className={s.primary} href="/explore/#explore">{bundle.explore.explore}<Arrow/></Link></div>
 </section>
 <AboutProject lang={lang}/>
 <section className={s.close} id="new-play"><div className={s.closeGrid}><div><h2>{c.close}</h2><a className={s.appStore} href="https://apps.apple.com/app/id6744296834" target="_blank" rel="noopener noreferrer"><Apple/><span><small>Download on the</small><b>App Store</b></span></a><p>{c.intro}</p></div>
 <form onSubmit={e=>{e.preventDefault();play()}}><label>{c.region}<select value={region} onChange={e=>setRegion(e.target.value)}>{regions.map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label><label>{c.level}<select value={level} onChange={e=>setLevel(e.target.value as typeof level)}>{levels.map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label><fieldset><legend>{c.mode}</legend>{modes.map(([v,n])=><button type="button" key={v} aria-pressed={mode===v} onClick={()=>setMode(v)}>{n}</button>)}</fieldset><button className={s.launch} type="submit" disabled={!catalog.length||starting}>{starting||(!catalog.length&&!error)?c.loading:c.play}<Arrow/></button>{error&&<button type="button" onClick={()=>location.reload()}>{c.retry}</button>}</form></div>
 <footer><span>WORLD ARENA CAPITALS</span><div><Link href="/explore/#explore">{bundle.ui.allRegions}</Link><Link href="/about/">{t.about}</Link><Link href="/settings/">{t.settings}</Link><SocialLinks/><button aria-pressed={motion&&!reduced} onClick={()=>setMotion(x=>!x)} disabled={reduced}>{c.motion} {motion&&!reduced?'✓':'○'}</button></div></footer>
 </section>
 </main></div>
}
