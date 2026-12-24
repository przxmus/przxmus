// Draws the arcade profile card as adjacent SVG slices in images/. Run: GH_TOKEN=... node scripts/card.mjs
import fs from 'node:fs';
import { collect } from './stats.mjs';

const at=p=>new URL(p,import.meta.url),font=f=>fs.readFileSync(at(`fonts/${f}.woff2`)).toString('base64');
const S=await collect('Europe/Warsaw');
console.log(`${S.repos} repositories, ${S.commits} commits, ${S.year} contributions in the last year`);
const LP=fs.readFileSync(at('../images/logo-dark.svg'),'utf8').match(/ d="([^"]+)"/)[1];
const f1=x=>+x.toFixed(1),num=x=>x.toLocaleString('en-US');
const T=(x,y,s,z,c,o='')=>`<text x="${x}" y="${y}" font-size="${z}" fill="${c}" ${o}>${s}</text>`,end='text-anchor="end"',mid='text-anchor="middle"';
const Y0='#fff05a',CY='#5ef2ff',OR='#ff9f1c',PK='#ff2e88',LI='#e8dcff',VI='#b79cff',PU='#8b2fc9',OFF='#1f1338';
const W=840,H=1192,Lx=43,Rx=797,Mx=446;
// only exact model names; a bare tool name (Codex, Copilot, opencode) says nothing about the model
// commits from 2026-12-12/13 proven by local Codex session logs, but missing a trailer
const EXTRA={'GPT-6.3 Astra':69};
const cnt={...S.models};for(const[k,v]of Object.entries(EXTRA))cnt[k]=(cnt[k]||0)+v;
const exact=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).filter(([m])=>/\d/.test(m)),sum=exact.reduce((a,m)=>a+m[1],0),top=exact.slice(0,5).map(([m,v])=>[m,v/sum*100]),L=S.langs.slice(0,5);
const pal=['#1a1030','#4a1d8c',PU,PK,OR,Y0],lv=c=>c==0?0:c<5?1:c<20?2:c<50?3:c<110?4:5;
const first=new Date(S.days[0].date+'T00:00Z').getUTCDay(),X=w=>Lx+w*14,Y=r=>116+r*14,stops=[50,44,33,47,21,38],cyc=9,low={};
const cells=S.days.map((d,i)=>({w:Math.floor((i+first)/7),r:(i+first)%7,c:lv(d.contributionCount)}));
for(const{w,r,c}of cells)if(c&&stops.includes(w))low[w]=Math.max(low[w]??0,r);
let b=`<defs><pattern id="sl" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1.4" fill="#000" opacity=".3"/></pattern><radialGradient id="v" r=".75"><stop offset=".65" stop-opacity="0"/><stop offset="1" stop-opacity=".5"/></radialGradient><clipPath id="c"><rect width="${W}" height="${H}" rx="22"/></clipPath></defs><g clip-path="url(#c)"><rect width="${W}" height="${H}" fill="#0d0620"/>`;
const NAMEY=75;
b+=`<path transform="translate(${Lx} 32) scale(${54/1052.1})" d="${LP}" fill="${Y0}"/>`+T(98,NAMEY,'PRZXMUS',28,'#fff')+T(Rx,50,'HITS LAST YEAR',10,VI,end)+T(Rx,82,num(S.year),20,Y0,end);
b+=T(Lx,121,'FULL-STACK DEV WITH A FLEET OF AI AGENTS',12,'#fff')+T(Lx,147,'PRZEMYSŁAW, 19, LUBLIN, POLAND',12,VI);
b+=`<g class="ow"><rect x="601" y="105" width="196" height="42" fill="${Y0}"/><path d="M601 105h4v4h-4zM793 105h4v4h-4zM601 143h4v4h-4zM793 143h4v4h-4z" fill="#0d0620"/>${T(700,133,'OPEN FOR WORK',12,'#0d0620',mid)}</g><g transform="translate(0 66)">`;
for(const{w,r,c}of cells){const h=low[w]===r;b+=`<rect ${h?`class="hit" style="animation-delay:${(stops.indexOf(w)*cyc/6+.62).toFixed(2)}s;--f:${pal[c]}"`:''} x="${X(w)}" y="${Y(r)}" width="12" height="12" fill="${pal[c]}"/>`}
let kf='';stops.forEach((w,i)=>{const p=i/6*100;kf+=`${p.toFixed(1)}%,${(p+9).toFixed(1)}%{transform:translateX(${X(w)+6}px)}`;b+=`<rect class="ls" style="animation-delay:${(i*cyc/6+.35).toFixed(2)}s;--e:${Y(low[w]??6)+14-262}px" x="${X(w)+4}" y="248" width="4" height="14" fill="${CY}"/>`});kf+=`100%{transform:translateX(${X(stops[0])+6}px)}`;
b+=`<g class="sh" style="transform:translateX(${X(50)+6}px)">`;['....#....','....#....','...###...','.#.###.#.','#########','##.###.##','#...#...#'].forEach((r,j)=>[...r].forEach((c,i)=>{if(c=='#')b+=`<rect x="${(i-4.5)*4}" y="${264+j*4}" width="4.1" height="4.1" fill="${j<3?'#fff':CY}"/>`}));b+='</g>';
const head=(x,y,s)=>T(x,y,s,16,PK);
b+=head(Lx,344,'HIGH SCORES')+T(394,342,'AI MODELS',10,VI,end)+head(Mx,344,'WEAPONS')+T(Rx,342,'LANGUAGES',10,VI,end);
const rc=[Y0,CY,OR,LI,LI];top.forEach(([m,p],i)=>{const y=378+i*30;b+=`<g class="${i?'':'bl'}">`+T(Lx,y,i+1,12,rc[i])+T(Lx+28,y,m.replace(/^Claude /i,'').toUpperCase().slice(0,20),12,rc[i])+T(394,y,p.toFixed(1)+'%',12,rc[i],end)+'</g>'});
L.forEach((l,i)=>{const y=378+i*30,N=Math.max(1,Math.round(l.pct/L[0].pct*12));b+=T(Mx,y,l.name.toUpperCase().slice(0,11),12,LI);for(let j=0;j<12;j++)b+=(j<N?`<rect x="${590+j*12}" y="${y-13}" width="10" height="14" fill="${OFF}"/>`:'')+`<rect ${j<N?`class="px" style="animation-delay:${f1(.5+i*.15+j*.06)}s"`:''} x="${590+j*12}" y="${y-13}" width="10" height="14" fill="${j<N?PU:OFF}"/>`;b+=T(Rx,y,Math.round(l.pct)+'%',12,'#fff',end)});
// hours
b+=head(Lx,560,'PLAYING HOURS')+head(Mx,560,'PLAYER STATS');
const mh=Math.max(...S.hours);S.hours.forEach((v,h)=>{const N=Math.max(1,Math.round(v/mh*12)),pk=v===mh;for(let j=0;j<N;j++)b+=`<rect class="px" style="animation-delay:${f1(.8+h*.04+j*.03)}s" x="${f1(Lx+h*14.7)}" y="${708-j*11}" width="12" height="9" fill="${pk?Y0:j>8?PK:PU}"/>`});
[0,6,12,18].forEach(h=>b+=T(f1(Lx+h*14.7),740,String(h).padStart(2,'0'),10,VI));b+=T(394,740,'24',10,VI,end);
const days=['MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY','SUNDAY'];
[['PLAYING SINCE',String(S.since)],['TOTAL HITS',num(S.commits)],['LONGEST COMBO',S.best+' DAYS'],['CURRENT COMBO',S.current+' DAYS'],['ACTIVE DAYS',S.active+'/365'],['BEST DAY',S.bestDay+' HITS'],['FAVORITE DAY',days[S.weekdays.indexOf(Math.max(...S.weekdays))]]].forEach(([k,v],i)=>{const y=594+i*24.3;b+=T(Mx,y,k,12,LI)+T(Rx,y,v,12,CY,end);const a=Mx+k.length*12+8,z=Rx-v.length*12-8;for(let x=a;x<z;x+=12)b+=`<rect x="${x}" y="${y-4}" width="3" height="3" fill="#4a3570"/>`});
// months
const ms=[];for(let i=11,now=new Date(S.days.at(-1).date);i>=0;i--)ms.push(new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-i,1)));
const mv=ms.map(d=>S.months[d.toISOString().slice(0,7)]||0),mm=Math.max(...mv);b+=head(Lx,790,'HITS PER MONTH')+T(Rx,788,'COMMITS',10,VI,end);
ms.forEach((d,i)=>{const x=Lx+i*63.5,N=Math.max(1,Math.round(mv[i]/mm*14));for(let j=0;j<N;j++)b+=`<rect class="px" style="animation-delay:${f1(1.2+i*.07+j*.05)}s" x="${f1(x)}" y="${892-j*5}" width="55" height="4" fill="${mv[i]===mm?Y0:N>7?PK:PU}"/>`;b+=T(f1(x+27.5),892-N*5,mv[i],10,'#fff',mid)+T(f1(x+27.5),914,d.toLocaleString('en',{month:'short',timeZone:'UTC'}).toUpperCase(),10,VI,mid)});
b+=head(Lx,966,'SELECT GAME');
const G=[['VERSEDESK','WRITE LYRICS','WITH RHYMES',PK,['..###...','..###...','..###...','#.###.#.','#.###.#.','.#####..','...#....','..###...']],['ŚLADOWO','GUESS THE','POLISH SONG',Y0,['..######','..######','..#....#','..#....#','..#....#','###..###','###..###','.#....#.']],['DEEJ UI','LIGHTWEIGHT','VOLUME MIXER',CY,['.#..#..#','.#..#..#','###.#..#','.#..#.##','.#.###.#','.#..#..#','.#..#..#','.#..#..#']]];
G.forEach(([t,a,z,c,ic],i)=>{const x=Lx+i*256.5,y=984;b+='<!--cut-->';b+=`<rect x="${x}" y="${y}" width="241" height="82" fill="#160b30"/><rect class="sel" style="animation-delay:${i*1.5}s" x="${x+1.5}" y="${y+1.5}" width="238" height="79" fill="none" stroke="${c}" stroke-width="3"/>`;// center the icon + text group by its visible pixels (glyph ink spans 1em above to .125em above the baseline)
const c0=Math.min(...ic.map(q=>q.indexOf('#')).filter(k=>k>=0)),c1=Math.max(...ic.map(q=>q.lastIndexOf('#')))+1,iw=(c1-c0)*4,tw=Math.max(t.length*12-1.5,a.length*10-1.25,z.length*10-1.25),gx=x+(241-iw-16-tw)/2,tx=gx+iw+16;
ic.forEach((q,j)=>[...q].forEach((p,k)=>{if(p=='#')b+=`<rect x="${f1(gx+(k-c0)*4)}" y="${y+25+j*4}" width="4.1" height="4.1" fill="${c}"/>`}));b+=T(f1(tx),y+31,t,12,'#fff')+T(f1(tx),y+48.5,a,10,VI)+T(f1(tx),y+64.2,z,10,VI)});
b+='<!--cut-->'+T(Lx,1101,'MAIL',12,PK)+T(Lx+60,1101,'PRZXMUS@ICLOUD.COM',12,'#fff')+T(Rx,1101,'@PRZXMUS',12,'#fff',end)+T(Rx-108,1101,'DISCORD',12,PK,end)+'</g>';
const css=`@font-face{font-family:P;src:url(data:font/woff2;base64,${font('press-start-2p')}) format('woff2')}@font-face{font-family:PX;src:url(data:font/woff2;base64,${font('press-start-2p-ext')}) format('woff2')}text{font-family:P,PX,monospace}.ow{animation:ow 1.4s steps(1) infinite}@keyframes ow{65%{opacity:.3}}.sel{stroke-opacity:.25;animation:sel 4.5s steps(1) infinite}@keyframes sel{0%{stroke-opacity:1}33.3%,100%{stroke-opacity:.25}}.sh{animation:sh ${cyc}s cubic-bezier(.5,0,.5,1) infinite}@keyframes sh{${kf}}.ls{opacity:0;animation:ls ${cyc}s linear infinite}@keyframes ls{0%{opacity:1;transform:none}3%{opacity:1;transform:translateY(var(--e))}3.1%,100%{opacity:0;transform:translateY(var(--e))}}.hit{animation:hit ${cyc}s steps(1) infinite}@keyframes hit{0%{fill:#fff}2%{fill:${CY}}4%{fill:#fff}6%{fill:#1a1030}14%{fill:#fff}15%,100%{fill:var(--f)}}.bl{animation:bl 1.6s steps(1) infinite}@keyframes bl{70%{opacity:.55}}.px{animation:px .01s both}@keyframes px{from{opacity:0}}@media (prefers-reduced-motion:reduce){*{animation:none!important}}`;
// GitHub ignores links inside an SVG, so the card ships as adjacent slices and README links each one.
const inner=b.slice(b.indexOf('</defs>')+7),defs=b.slice(0,b.indexOf('</defs>')+7);
const [top0,g1,g2,g3,foot]=inner.split('<!--cut-->');
const bg=`<rect width="${W}" height="${H}" fill="#0d0620"/>`,over=`<rect width="${W}" height="${H}" fill="url(#sl)"/><rect width="${W}" height="${H}" fill="url(#v)"/>`,open='<g clip-path="url(#c)">'+bg+'<g transform="translate(0 66)">';
const slice=(name,x,y,w,h,body,label)=>fs.writeFileSync(at(`../images/${name}.svg`),`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}" role="img" aria-label="${label}"><style>${css}</style>${defs}${body}</svg>`);
// Keep every slice but the last row taller than ~70 units: on phones a row shorter than the 24px text line leaves a gap.
const [head0,stats0]=top0.split('<g transform="translate(0 66)">');
slice('card-header',0,0,W,88,head0+over+'</g>',`przxmus. ${num(S.year)} contributions in the last year.`);
slice('card-bio',0,88,592,92,head0+over+'</g>','Full-stack dev with a fleet of AI agents. Przemysław, 19, Lublin, Poland.');
slice('open-for-work',592,88,248,92,head0+over+'</g>','Open for work');
slice('card-stats',0,180,W,860,open+stats0+'</g>'+over+'</g>',`${num(S.commits)} commits since ${S.since}. AI models: ${top.map(m=>m[0]+' '+m[1].toFixed(1)+'%').join(', ')}. Languages: ${L.map(l=>l.name+' '+Math.round(l.pct)+'%').join(', ')}.`);
[['game-versedesk',0,292,g1,'VerseDesk'],['game-sladowo',292,256,g2,'Śladowo'],['game-deejui',548,292,g3,'Deej UI']].forEach(([n,x,w,g,l])=>slice(n,x,1040,w,100,open+g+'</g>'+over+'</g>',l));
const F2=foot.slice(0,foot.indexOf('</g>'));
slice('contact-mail',0,1140,420,52,open+F2+'</g>'+over+'</g>','Mail przxmus@icloud.com');slice('contact-discord',420,1140,420,52,open+F2+'</g>'+over+'</g>','Discord @przxmus');
