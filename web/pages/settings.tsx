import {useRef,useState} from 'react';
import {useGameStore} from '../src/lib/gameStore';
import {useTranslation} from '../src/lib/translations';
import InteriorShell,{LanguageSelect,useInteriorPreferences} from '../src/components/InteriorShell';
import {getInteriorCopy} from '../src/lib/interiorCopy';
import s from '../styles/interior.module.css';
export default function Settings(){
 const {language,theme}=useInteriorPreferences();const {t}=useTranslation(language);const c=getInteriorCopy(language);
 const setTheme=useGameStore(x=>x.setTheme);const clearData=useGameStore(x=>x.clearData);
 const dialog=useRef<HTMLDialogElement>(null);const cancel=useRef<HTMLButtonElement>(null);const reset=useRef<HTMLButtonElement>(null);const [cleared,setCleared]=useState(false);
 const themes=[{value:'light',label:t.light},{value:'dark',label:t.dark},{value:'system',label:t.system}] as const;
 return <InteriorShell title={t.settings} language={language} current="settings">
 <div className={s.settingsGrid}><div className={s.intro}><h1>{c.settings}</h1><p>{c.intro}</p></div>
 <div className={s.controls}><section aria-labelledby="language-label"><h2 id="language-label">{t.language}</h2><LanguageSelect language={language}/><p className={s.hint}>{c.saved}</p></section>
 <section aria-labelledby="appearance-label"><h2 id="appearance-label">{c.appearance}</h2><div className={s.themes}>{themes.map(option=><button key={option.value} className={s.theme} aria-pressed={theme===option.value} onClick={()=>setTheme(option.value)}><span className={s.themePreview} data-theme={option.value} aria-hidden="true"><i/><b/><em/><small/></span><span>{option.label}</span>{theme===option.value&&<span className={s.check} aria-hidden="true">✓</span>}</button>)}</div></section>
 <section className={s.progress} aria-labelledby="progress-label"><div><h2 id="progress-label">{c.progress}</h2><p className={s.hint}>{c.progressDesc}</p></div><button ref={reset} className={s.danger} onClick={()=>{dialog.current?.showModal();cancel.current?.focus()}}>{t.clearData}</button></section>
 <p role="status" className={s.status}>{cleared?c.cleared:''}</p></div></div>
 <aside className={s.appStrip}><h2>{c.pocket}</h2><a className={s.appStore} href="https://apps.apple.com/app/id6744296834" target="_blank" rel="noopener noreferrer"><span>{c.download}</span><b>App Store ↗</b></a></aside>
 <dialog ref={dialog} className={s.dialog} aria-labelledby="reset-title" aria-describedby="reset-description" onClose={()=>reset.current?.focus()} onClick={e=>{if(e.target===dialog.current){const r=dialog.current.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.current.close()}}}><h2 id="reset-title">{t.confirmAction}</h2><p id="reset-description">{c.confirm}</p><div><button ref={cancel} className={s.secondary} onClick={()=>dialog.current?.close()}>{t.cancel}</button><button className={s.dangerFilled} onClick={()=>{clearData();setCleared(true);dialog.current?.close()}}>{t.clear}</button></div></dialog>
 </InteriorShell>;
}
