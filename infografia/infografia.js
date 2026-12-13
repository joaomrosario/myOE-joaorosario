/* Infografia animada: despesa pública por residente (dados de data/per-capita-2027.js, copiados) */
{
const NB=' ';
const fmt=(n,c=0)=>{const p=Math.abs(n).toFixed(c).split('.');return (n<0?'−':'')+p[0].replace(/\B(?=(\d{3})+(?!\d))/g,NB)+(p[1]?','+p[1]:'')};
const eur=(n,c)=>fmt(n,c)+' €';
const esc=s=>String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));

/* COFOG 2024 (M€) e população média (milhares) — INE via PORDATA */
const FN=[['soc','Proteção social','--c1'],['sau','Saúde','--c2'],['gps','Serviços gerais','--c3'],['edu','Educação','--c4'],['eco','Assuntos económicos','--c5'],['seg','Segurança e ordem pública','--c6'],['def','Defesa','--c7'],['cul','Cultura, desporto e religião','--c8'],['amb','Ambiente','--c8'],['hab','Habitação','--c8']];
const M24={soc:49649.4,sau:19811.3,gps:16871.8,edu:12587.7,eco:10497.4,seg:4777.6,def:2525.8,cul:2398.4,amb:2001.0,hab:1684.9};
const TOT24=122805.3,POP24=11295.8;
const PIB={soc:[17.1,19.6],sau:[6.8,7.4],gps:[5.8,6.1],edu:[4.3,4.8],eco:[3.6,5.3],seg:[1.6,1.7],def:[0.9,1.5],cul:[0.8,1.2],amb:[0.7,0.8],hab:[0.6,0.7]};
const UE_PC=8855000e6/449850e3, UE_PIB=49.1;
const pc=id=>M24[id]*1e6/(POP24*1e3), ue=id=>UE_PC*PIB[id][1]/UE_PIB;

/* Capa: fatia */
const share=FN.map(f=>({f,v:M24[f[0]]/TOT24}));
document.getElementById('fatiaB').innerHTML=share.map(s=>`<span data-w="${(s.v*100).toFixed(2)}" style="background:var(${s.f[2]})${s.f[2]==='--c8'?';opacity:'+(s.f[0]==='cul'?1:s.f[0]==='amb'?.75:.5):''}" title="${esc(s.f[1])}"></span>`).join('');
document.getElementById('fatiaL').innerHTML=share.slice(0,6).map(s=>`<div><span><i style="background:var(${s.f[2]})"></i>${esc(s.f[1])}</span><b class="num">${eur(pc(s.f[0]))}</b></div>`).join('')+`<div><span><i style="background:var(--c8)"></i>Outras (cultura, ambiente, habitação)</span><b class="num">${eur(pc('cul')+pc('amb')+pc('hab'))}</b></div>`;

/* Quadrícula: maiores restos */
const raw=share.map(s=>s.v*100),base=raw.map(Math.floor);let falta=100-base.reduce((a,b)=>a+b,0);
raw.map((r,i)=>[r-base[i],i]).sort((a,b)=>b[0]-a[0]).slice(0,falta).forEach(([,i])=>base[i]++);
let cells='',k=0;base.forEach((n,i)=>{const f=FN[i];const op=f[2]==='--c8'?(f[0]==='cul'?1:f[0]==='amb'?.75:.5):1;for(let j=0;j<n;j++){cells+=`<i style="background:var(${f[2]});opacity:0;--o:${op};transition-delay:${(k*12)}ms" title="${esc(f[1])}"></i>`;k++}});
document.getElementById('waffle').innerHTML=cells;
document.getElementById('leg').innerHTML=FN.map((f,i)=>`<div><i style="background:var(${f[2]});opacity:${f[2]==='--c8'?(f[0]==='cul'?1:f[0]==='amb'?.75:.5):1}"></i><span>${esc(f[1])}</span><b class="num">${eur(pc(f[0]))}</b><small class="num">${base[i]} em 100</small></div>`).join('');

/* Programas OE 2027 */
const POP=11424031;
const PR=[['Trabalho, Solidariedade e Segurança Social',31023.9,'tr','sobretudo pensões e prestações'],['Saúde',17858.4],['Infraestruturas e Habitação',8115.8],['Educação',7787.9],['Ensino Superior, Ciência e Inovação',3855.4],['Defesa',3798.8],['Segurança Interna',3164.0],['Ambiente e Energia',2264.6],['Justiça',2128.4],['Juros da dívida',8217,'ju','à parte · contas nacionais']].map(p=>({n:p[0],m:p[1],c:p[2]||'',s:p[3]||'',v:p[1]*1e6/POP}));
const pmax=Math.max(...PR.map(p=>p.v));
document.getElementById('prog').innerHTML=PR.map(p=>`<div class="bar ${p.c}"><span class="r">${esc(p.n)}<small>${esc(p.s||fmt(p.m,0)+' M€')}</small></span><span class="t"><span data-w="${(p.v/pmax*100).toFixed(1)}"></span></span><b class="num" data-n="${p.v.toFixed(0)}" data-s=" €">${eur(p.v)}</b></div>`).join('');

/* Assembleia */
const AR=[['Assembleia',141.333916,'--c1'],['Entidades independentes',27.796563,'--c3'],['Subvenções aos partidos',21.966746,'--coral']],ART=AR.reduce((a,b)=>a+b[1],0);
document.getElementById('arSeg').innerHTML=AR.map(a=>`<span data-w="${(a[1]/ART*100).toFixed(2)}" style="background:var(${a[2]})"></span>`).join('');
document.getElementById('arLeg').innerHTML=AR.map(a=>`<span style="white-space:nowrap"><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:var(${a[2]});margin-right:5px"></i>${esc(a[0])} ${fmt(a[1],1)} M€ (${eur(a[1]*1e6/POP,2)})</span>`).join(' · ');

/* UE */
const um=Math.max(...FN.map(f=>Math.max(pc(f[0]),ue(f[0]))));
document.getElementById('ue').innerHTML=FN.map(f=>`<div class="cf"><span>${esc(f[1])}</span><span class="bb"><div><span data-w="${(pc(f[0])/um*100).toFixed(1)}" style="background:var(--at)"></span><b class="num">${eur(pc(f[0]))}</b></div><div><span data-w="${(ue(f[0])/um*100).toFixed(1)}" style="background:var(--ue)"></span><b class="num">${eur(ue(f[0]))}</b></div></span><span class="p num">${fmt(PIB[f[0]][0],1)}%<small>UE ${fmt(PIB[f[0]][1],1)}%</small></span></div>`).join('');

/* Evolução 2015–2024 */
const AN=[2015,2016,2017,2018,2019,2020,2021,2022,2023,2024],POPS=[10381.8,10356.5,10340.1,10334.6,10354.4,10384.8,10496.7,10764.4,11067.0,11295.8];
const S={'Proteção social':[33357.8,33801.6,33854.5,34891.6,36347.5,38131.7,39267.6,42615.9,44333.3,49649.4],'Saúde':[11059.9,11390.7,12244.2,13256.5,13920.4,14930.5,16423.9,17315.8,18045.3,19811.3],'Educação':[9134.4,8897.3,8980.6,9102.8,9580.4,9486.3,10160.9,10813.0,11549.1,12587.7],'Serviços gerais':[15649.8,15242.3,14793.9,14550.1,13960.9,13914.1,14105.5,13554.1,15750.1,16871.8],'Segurança e ordem pública':[3334.6,3327.5,3341.5,3508.4,3546.4,3817.7,3800.5,3973.6,4341.4,4777.6],'Defesa':[1820.5,1592.7,1700.6,1771.3,1753.0,1661.3,1783.2,1841.0,2075.5,2525.8]};
document.getElementById('ev').innerHTML=Object.entries(S).map(([n,a])=>{
  const v=a.map((m,i)=>m*1e6/(POPS[i]*1e3)),mn=Math.min(...v),mx=Math.max(...v),W=240,H=64,d=mx-mn||1;
  const pt=v.map((x,i)=>[i/(v.length-1)*W,H-4-(x-mn)/d*(H-8)]);
  let len=0;for(let i=1;i<pt.length;i++)len+=Math.hypot(pt[i][0]-pt[i-1][0],pt[i][1]-pt[i-1][1]);
  const ch=(v[v.length-1]/v[0]-1)*100;
  return `<div><h3>${esc(n)}</h3><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(n)}: de ${eur(v[0])} em 2015 para ${eur(v[v.length-1])} em 2024"><polyline style="--len:${Math.ceil(len)+2}" points="${pt.map(p=>p.map(x=>x.toFixed(1)).join(',')).join(' ')}"/><circle r="4" cx="${pt[pt.length-1][0].toFixed(1)}" cy="${pt[pt.length-1][1].toFixed(1)}"/></svg><p class="num"><span class="mut">2015</span> ${eur(v[0])} → <span class="mut">2024</span> <b>${eur(v[v.length-1])}</b> <span class="mut">(${ch>=0?'+':'−'}${fmt(Math.abs(ch),0)}%)</span></p></div>`;}).join('');

/* Animação ao entrar no ecrã */
const reduz=matchMedia('(prefers-reduced-motion: reduce)').matches;
function contar(el){const n=+el.dataset.n,c=+(el.dataset.c||0),s=el.dataset.s||'';if(reduz){el.textContent=fmt(n,c)+s;return}const t0=performance.now(),D=1100;
  const f=t=>{const p=Math.min(1,(t-t0)/D),e=1-Math.pow(1-p,3);el.textContent=fmt(n*e,c)+s;if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
function mostrar(root){root.classList.add('vis');root.querySelectorAll('[data-w]').forEach((e,i)=>{e.style.transitionDelay=(i*60)+'ms';e.style.width=e.dataset.w+'%'});root.querySelectorAll('[data-n]').forEach(contar);root.querySelectorAll('.waffle i').forEach(e=>e.style.opacity=e.style.getPropertyValue('--o'))}
function esconder(root){root.classList.remove('vis');root.querySelectorAll('[data-w]').forEach(e=>{e.style.transitionDelay='0ms';e.style.width='0'});root.querySelectorAll('.waffle i').forEach(e=>e.style.opacity=0)}
const blocos=[document.querySelector('.capa'),...document.querySelectorAll('main section')];
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){mostrar(e.target);io.unobserve(e.target)}}),{threshold:.2});
blocos.forEach(b=>io.observe(b));
document.getElementById('rep').addEventListener('click',()=>{blocos.forEach(esconder);requestAnimationFrame(()=>requestAnimationFrame(()=>{scrollTo({top:0,behavior:reduz?'auto':'smooth'});blocos.forEach(b=>io.observe(b))}))});
}
