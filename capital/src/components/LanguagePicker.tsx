import {createElement,useEffect,useRef} from 'react';
import Script from 'next/script';
import {useGameStore} from '../lib/gameStore';
import {useTranslation} from '../lib/translations';
export default function LanguagePicker(){
 const {language,setLanguage,theme}=useGameStore();const {t}=useTranslation(language);const ref=useRef<HTMLElement>(null);
 useEffect(()=>{const node=ref.current;const change=(event:Event)=>setLanguage((event as CustomEvent<string>).detail);node?.addEventListener('languagechange',change);return()=>node?.removeEventListener('languagechange',change)},[setLanguage]);
 return <><Script src="/language-menu.js?v=32" strategy="afterInteractive"/>{createElement('wa-language-menu',{ref,value:language,label:t.language,theme,'close-label':t.cancel})}</>;
}
