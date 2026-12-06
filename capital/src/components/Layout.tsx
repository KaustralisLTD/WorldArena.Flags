import SocialLinks from './SocialLinks';
import LanguagePicker from './LanguagePicker';
import Link from 'next/link';
import { useTranslation } from '../lib/translations';
import { useGameStore } from '../lib/gameStore';
interface LayoutProps {children:React.ReactNode;title?:string;showBackButton?:boolean;hideLanguageSelector?:boolean}
export default function Layout({children,title,showBackButton=false,hideLanguageSelector=false}:LayoutProps){
 const {language,setLanguage}=useGameStore();const {t}=useTranslation(language);
 return <div className="arena arena-interior"><header className="arena-nav arena-wrap"><Link href="/" className="arena-brand"><svg width="30" height="30" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><circle cx="16" cy="16" r="14"/><ellipse cx="16" cy="16" rx="6" ry="14"/><path d="M2 16h28M5 8h22M5 24h22"/></svg><span><b>WORLD</b> ARENA</span></Link><nav aria-label="Main"><Link href="/">{t.home}</Link><Link href="/statistics/">{t.statistics}</Link><Link href="/settings/">{t.settings}</Link></nav>{!hideLanguageSelector&&<LanguagePicker/>}</header><main className="arena-interior-main">{showBackButton&&<Link href="/" className="arena-back">← {t.home}</Link>}{children}</main><footer className="arena-interior-footer"><Link href="/">World Arena Capitals</Link><Link href="/about/">{t.about}</Link><SocialLinks/></footer></div>
}
