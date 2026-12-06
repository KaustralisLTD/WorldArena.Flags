import bundles from '../../../shared/site-locales.json';
import languages from '../../../shared/languages.json';
import type {Translations} from './translations';
import type {previewCopy} from '../components/landing/previewCopy';
import type {landingCopy} from './landingCopy';
type About={title:string;intro:string;people:string;roles:string;link:string;chapters:{title:string;body:string}[]};
type Bundle={ui:Translations;landing:typeof previewCopy.en;about:About;facts:string[];explore:typeof landingCopy.en;exit:{size:string;title:string;prompt:string;stay:string;leave:string}};
export function normalizeLanguage(value:string){const code=value.replace(/_/g,'-').toLowerCase();if(code==='pt'||code.startsWith('pt-'))return 'pt-BR';if(code==='zh-hant'||code.startsWith('zh-hant-')||['zh-tw','zh-hk','zh-mo'].includes(code))return 'zh-Hant';return languages.find(l=>l.code.toLowerCase()===code)?.code||languages.find(l=>l.code===code.split('-')[0])?.code||'en'}
export const siteLocales=bundles as Record<string,Bundle>;
export function getSiteCopy(language:string){return siteLocales[normalizeLanguage(language)]}
