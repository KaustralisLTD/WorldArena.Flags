export const socialLinks = [
 {name:'Instagram',url:'https://www.instagram.com/worldarena.games/'},
 {name:'TikTok',url:'https://www.tiktok.com/@worldarena.games'},
 {name:'YouTube',url:'https://www.youtube.com/channel/UC73vz9oSUwvYRJhVLmru7IA'},
 {name:'Facebook',url:'https://www.facebook.com/1385454061316219'}
];
export default function SocialLinks(){return <div className="wa-social-links" style={{display:'flex',alignItems:'center',gap:'16px 24px',flexWrap:'wrap'}}>{socialLinks.map(({name,url})=><a key={name} href={url} target="_blank" rel="noopener noreferrer" aria-label={`World Arena Games on ${name}`} style={{display:'inline-flex',alignItems:'center',gap:7,minHeight:44,whiteSpace:'nowrap'}}>{name}<span aria-hidden="true">↗</span></a>)}</div>}
