import Head from 'next/head';
import {useSyncExternalStore} from 'react';
import {useGameStore} from '../lib/gameStore';
import {useTranslation} from '../lib/translations';
import languages from '../../../shared/languages.json';
import SocialLinks from './SocialLinks';
import s from '../../styles/interior.module.css';
const subscribe=()=>()=>{};
export function useInteriorPreferences(){
 const mounted=useSyncExternalStore(subscribe,()=>true,()=>false);
 const language=useGameStore(x=>x.language);const theme=useGameStore(x=>x.theme);
 return {language:mounted?language:'ru',theme:mounted?theme:'system',ready:mounted};
}
export function LanguageSelect({language,compact=false}:{language:string;compact?:boolean}){
 const setLanguage=useGameStore(x=>x.setLanguage);const {t}=useTranslation(language);
 return <select className={compact?s.languageCompact:s.language} aria-label={t.language} value={language} onChange={e=>setLanguage(e.target.value)}>{languages.map(l=><option key={l.code} value={l.code}>{compact?l.code.toUpperCase():l.name}</option>)}</select>;
}
export default function InteriorShell({children,title,language,current}:{children:React.ReactNode;title:string;language:string;current:'settings'|'about'|'statistics'}){
 const {t}=useTranslation(language);
 return <div className={s.page} lang={language} dir={language==='ar'?'rtl':'ltr'}>
 <Head><title>{title} · World Arena Capitals</title><meta name="description" content={title+' · World Arena Capitals'}/></Head>
 <header className={s.nav}><a href="/" className={s.brand} aria-label="World Arena — Home"><svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><circle cx="16" cy="16" r="14"/><ellipse cx="16" cy="16" rx="6" ry="14"/><path d="M2 16h28M5 8h22M5 24h22"/></svg><span><b>WORLD</b> ARENA</span></a><nav aria-label="World Arena"><a href="/">{t.home}</a><a href="/statistics/" aria-current={current==='statistics'?'page':undefined}>{t.statistics}</a><a href="/settings/" aria-current={current==='settings'?'page':undefined}>{t.settings}</a></nav><LanguageSelect language={language} compact/></header>
 <main id="main-content">{children}</main>
 <footer className={s.footer}><a className={s.footerBrand} href="/">WORLD ARENA</a><a href="/about/" aria-current={current==='about'?'page':undefined}>{t.about}</a><a href="/statistics/" aria-current={current==='statistics'?'page':undefined}>{t.statistics}</a><a href="/settings/" aria-current={current==='settings'?'page':undefined}>{t.settings}</a><SocialLinks/></footer>
 </div>;
}
