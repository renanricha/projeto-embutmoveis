{
const $=i=>document.getElementById(i), esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const R$=n=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), LETRA='ABCDEFGHIJKLMNOPQRSTUVWX', NOMEP=['A (fundo)','B (direita)','C (frente)','D (esquerda)'];
/* ---------- estado ----------
 item: {k:chave,id,w,c:cor,f:fundo,s:lado,r:parede 0-3,u:posição na parede,o:distância da parede,y:altura}
 abertura: {t:'p'|'j',r,u,w,h,y}
 S.pts: cantos do piso desenhado [[x,z],...]; sem pts o piso é o retângulo W x D */
const VAZIO=()=>({W:320,D:280,H:260,B:15,ab:[],it:[],ex:{}});
let S=VAZIO(), sel=null, vista='3d', passado=[], futuro=[], seq=1, ultima={}, wallAtual=0;
/* i.e = medidas especiais {h,d,n:descrição,l:'B' piso | 'T' aéreo}; sem preço publicado */
const prodE=(id,e,w)=>{const p=PROD[id];return e?{...p,h:e.h,d:e.d,y:e.l||p.y,ws:[w],P:{},esp:1,nome:p.cat=='pers'?'Módulo especial: '+p.nome.replace(' (descreva)','').toLowerCase():p.nome+' (medida especial)'}:p};
const P=i=>prodE(i.id,i.e,i.w);
const prof=p=>p.d+(/^(p1|p2|g2|g3|basc|forno|arm|p1i|p2i|g2n|cx)$/.test(p.t)?2:0);
const off0=p=>/^cor/.test(p.t)?58:0;
/* cada parede: origem p, direção t (esquerda para direita de quem olha de dentro), normal n para dentro, comprimento L */
const paredesDe=pts=>pts.map((p,k)=>{const q=pts[(k+1)%pts.length],L=Math.hypot(q[0]-p[0],q[1]-p[1])||1,t=[(q[0]-p[0])/L,(q[1]-p[1])/L];return{p,q,t,n:[-t[1],t[0]],L}});
const cantos=()=>S.pts||[[0,0],[S.W,0],[S.W,S.D],[0,S.D]];
let chP='',lsP=[]; const par=()=>{const c=S.pts?JSON.stringify(S.pts):S.W+'x'+S.D;if(c!=chP){chP=c;lsP=paredesDe(cantos())}return lsP};
const nPar=()=>par().length, comp=r=>par()[r].L;
const ptU=(r,x,z)=>{const{p,t,n}=par()[r],a=x-p[0],b=z-p[1];return[a*t[0]+b*t[1],a*n[0]+b*n[1]]};
const deU=(r,u,o)=>{const{p,t,n}=par()[r];return[p[0]+t[0]*u+n[0]*o,p[1]+t[1]*u+n[1]*o]};
const quad=(r,u0,u1,o0,o1)=>[deU(r,u0,o0),deU(r,u1,o0),deU(r,u1,o1),deU(r,u0,o1)];
/* trecho [u0,u1] que uma forma convexa ocupa na faixa de profundidade o0..o1 da parede r */
function trecho(r,forma,o0,o1){ const q=forma.map(p=>ptU(r,p[0],p[1])); let a=1/0,b=-1/0; const pon=u=>{if(u<a)a=u;if(u>b)b=u};
  q.forEach((p,k)=>{const s=q[(k+1)%q.length]; if(p[1]>o0&&p[1]<o1)pon(p[0]); for(const o of[o0,o1])if((p[1]-o)*(s[1]-o)<0)pon(p[0]+(s[0]-p[0])*(o-p[1])/(s[1]-p[1]))}); return a<=b?[a,b]:null; }
const dentroDe=(pts,x,z)=>{let d=false;pts.forEach((p,k)=>{const q=pts[(k+1)%pts.length];if((p[1]>z)!=(q[1]>z)&&x<(q[0]-p[0])*(z-p[1])/(q[1]-p[1])+p[0])d=!d});return d};
const distSeg=(w,x,z)=>{const u=clamp((x-w.p[0])*w.t[0]+(z-w.p[1])*w.t[1],0,w.L);return Math.hypot(x-w.p[0]-w.t[0]*u,z-w.p[1]-w.t[1]*u)};
const area=pts=>pts.reduce((s,p,k)=>{const q=pts[(k+1)%pts.length];return s+p[0]*q[1]-q[0]*p[1]},0)/2;
const yPad=p=>{const T=Math.min(S.H,S.B+210); return p.y=='B'?S.B:p.y=='T'?T-p.h:p.y=='M'?T-80:+p.y};
const caixa=i=>quad(i.r,i.u,i.u+i.w,i.o,i.o+prof(P(i))), centro=i=>deU(i.r,i.u+i.w/2,i.o+prof(P(i))/2), solto=i=>Math.abs(i.o-off0(P(i)))>1;
const E=.05;
/* trechos da parede r já ocupados na faixa de altura e profundidade pedida */
function ocupados(r,o0,o1,y0,y1,fora){
  const L=[],a=o0+E,b=o1-E,pon=f=>{const t=trecho(r,f,a,b);if(t)L.push(t)};
  for(const j of S.it){ if(j.k==fora) continue; const p=P(j); if(j.y>=y1-E||j.y+p.h<=y0+E) continue; pon(caixa(j)); }
  for(const v of S.ab){ if(v.y>=y1-E||v.y+v.h<=y0+E) continue; pon(quad(v.r,v.u,v.u+v.w,0,8)); }
  par().forEach((w,k)=>{if(k!=r)pon([w.p,w.q])});
  return L;
}
/* posição livre mais próxima da desejada, ou null */
function encaixar(p,w,r,u,o,y,fora,ima=7){
  const d=prof(p),preso=Math.abs(o-off0(p))<=1,u0=preso?0:-1e4,u1=preso?comp(r)-w:1e4; if(u1<u0-E||y<-E||y+p.h>S.H+E) return null;
  const oc=ocupados(r,o,o+d,y,y+p.h,fora),pts=cantos(), ok=v=>{if(v<u0-E||v>u1+E||!oc.every(b=>v+w<=b[0]+E||v>=b[1]-E))return false;const c=deU(r,v+w/2,o+d/2);return dentroDe(pts,c[0],c[1])};
  u=clamp(u,u0,Math.max(u0,u1));
  const cand=preso?[0,u1]:[]; oc.forEach(b=>cand.push(b[1],b[0]-w));
  const alinh=[]; S.it.forEach(j=>{if(j.k!=fora&&j.r==r)alinh.push(j.u,j.u+j.w,j.u-w,j.u+j.w-w)});
  const perto=l=>l.filter(ok).sort((a,b)=>Math.abs(a-u)-Math.abs(b-u))[0];
  const m=perto([...cand,...alinh]); if(m!=null&&Math.abs(m-u)<=ima) return m;
  if(ok(u)){const q=Math.round(u);return ok(q)?q:u} const n=perto(cand); return n==null?null:n;
}
/* ---------- histórico ---------- */
const foto=()=>JSON.stringify(S);
let antes=foto();
function gravar(){ const n=foto(); if(n==antes) return; passado.push(antes); if(passado.length>80)passado.shift(); futuro=[]; antes=n; salvar(); tudo(); }
function salvar(){ try{localStorage.setItem('embut-projeto',antes)}catch(e){} }
function volta(a,b){ if(!a.length) return; b.push(antes); antes=a.pop(); S=JSON.parse(antes); if(!S.it.some(i=>i.k==sel))sel=null; salvar(); tudo(); }
function carregar(o){ S=Object.assign(VAZIO(),o); seq=Math.max(0,...S.it.map(i=>i.k))+1; sel=null; }
let tT; function aviso(t){ (document.querySelector('dialog[open]')||document.body).append($('toast')); $('toast').textContent=t; $('toast').hidden=false; clearTimeout(tT); tT=setTimeout(()=>$('toast').hidden=true,4200); }
/* ---------- ações ---------- */
function corPadrao(p){ const c=ultima[p.cores==CORES.V?'v':'m']; return p.cores.includes(c)?c:(p.cores[0]||''); }
function adicionar(id,opt={}){
  const p=prodE(id,opt.e,opt.w);
  if(p.cat=='ace'){ S.ex[id]=(S.ex[id]||0)+1; if(!opt.mudo){gravar();aviso(p.nome+' entrou na lista.')} return true; }
  const w=opt.w||(p.ws.includes(60)?60:p.ws[Math.min(1,p.ws.length-1)]), y=opt.y??yPad(p), o=off0(p), s=S.it.find(i=>i.k==sel);
  if(p.h>S.H){ aviso(`Este módulo tem ${p.h} cm de altura e a parede tem ${S.H} cm.`); return false; }
  const r0=opt.r??(s?s.r:wallAtual); let ach=null;
  for(let n=0;n<nPar()&&!ach;n++){ const r=(r0+n)%nPar(); let u=0; if(n==0&&s&&s.r==r) u=Math.abs(s.y-y)<20?s.u+s.w:s.u; if(opt.u!=null)u=opt.u;
    for(const ww of opt.w?[w]:[w,...p.ws.filter(x=>x<w).reverse()]){ const v=encaixar(p,ww,r,u,o,y,null,0); if(v!=null){ach={r,u:v,w:ww};break} } }
  if(!ach){ aviso('Não há espaço livre nas paredes para este módulo.'); return false; }
  const i={k:seq++,id,w:ach.w,c:opt.c||corPadrao(p),f:opt.f||0,s:'E',r:ach.r,u:ach.u,o,y}; if(opt.e)i.e={...opt.e}; S.it.push(i);
  if(!opt.mudo){ sel=i.k; wallAtual=i.r; if(!isNaN(vista))vista=String(i.r); gravar(); } else sel=i.k; return true;
}
const remover=()=>{ S.it=S.it.filter(i=>i.k!=sel); sel=null; gravar(); };
function girar(){ const i=item(); if(!i)return; const p=P(i),[cx,cz]=centro(i),N=nPar();
  for(let n=1;n<N;n++){ const r=(i.r+n)%N; let u=i.u,o=off0(p); if(solto(i)){const t=ptU(r,cx,cz);u=t[0]-i.w/2;o=t[1]-prof(p)/2}
    const v=encaixar(p,i.w,r,u,o,i.y,i.k,0); if(v!=null){ i.r=r;i.u=v;i.o=o;wallAtual=r; if(!isNaN(vista))vista=String(r); gravar(); return; } }
  aviso('Não há espaço livre para girar aqui.'); }
const item=()=>S.it.find(i=>i.k==sel);
function mudar(i,m){ const n={...i,...m},p=P(n),v=encaixar(p,n.w,n.r,n.u,n.o,n.y,i.k,0); if(v==null){aviso('Não cabe nesta posição.');desenhaInsp();return false} Object.assign(i,n,{u:v}); return true; }
/* ---------- desenho das frentes (compartilhado por SVG e 3D) ----------
 [tipo,x,y,w,h,puxador]; D porta, G gaveta, H prateleira, V divisória, R cabideiro, O forno, X vão, F frente fixa */
function frente(p,w,s){
  const h=p.h,a=[]; const n=p.t.replace(/[^a-z]/g,'');
  const portas=q=>{for(let i=0;i<q;i++)a.push(['D',i*w/q,0,w/q,h,q>1?(i?'e':'d'):(s=='D'?'e':'d')])};
  const gav=(q,x,y,ww,hh)=>{for(let i=0;i<q;i++)a.push(['G',x,y+i*hh/q,ww,hh/q])};
  const dentro=k=>{ a.push(['X',0,0,w,h]);
    if(k=='cab2'){a.push(['H',0,h/2,w,2],['R',4,h-9,w-8,2],['R',4,h/2-9,w-8,2])}
    if(k=='prat')for(let i=1;i<6;i++)a.push(['H',0,h*i/6,w,2]);
    if(k=='gcab'||k=='gnic')gav(4,2,2,w-4,78);
    if(k=='gcab')a.push(['H',0,80,w,2],['R',4,h-9,w-8,2]);
    if(k=='gnic'){a.push(['V',w/2,80,2,h-80]);for(let i=0;i<3;i++)a.push(['H',0,80+i*(h-80)/3,w,2])} };
  if(p.t=='p1'||p.t=='p1i')portas(1); else if(p.t=='p2'||p.t=='p2i'||p.t=='arm')portas(2);
  else if(p.t=='g2')gav(2,0,0,w,h); else if(p.t=='g3'){a.push(['G',0,0,w,h*.4],['G',0,h*.4,w,h*.34],['G',0,h*.74,w,h*.26])}
  else if(p.t=='g2n')gav(2,0,8,w,h-8); else if(p.t=='basc')a.push(['D',0,0,w,h,'b']);
  else if(p.t=='cx')a.push(['F',0,0,w,h]); else if(p.t=='forno')a.push(['F',0,0,w,h],['O',5,6,w-10,h-14]); else if(p.t=='micro')a.push(['X',0,0,w,h]);
  else if(p.t=='clo')dentro(p.sub); else if(n=='cant'||n=='cantv'){const q=+p.t[4];a.push(['X',0,0,w,h]);for(let i=1;i<=q;i++)a.push(['H',0,h*i/(q+1),w,2])}
  else if(p.t=='cor2'||p.t=='cor3'){const q=+p.t[3];for(let i=0;i<q;i++)a.push(['P',i*w/q,0,w/q,h,i])}
  return a;
}
const hex=c=>MDF[c]||VIDRO[c]||'#f3f1ec';
const ehVidro=c=>c in VIDRO;
function svgMod(p,w,c,s){ // y para cima convertido
  const h=p.h,Y=(y,hh)=>h-y-hh,cor=hex(c),L='#3b2d30';
  if(p.t=='esp')return `<rect width="${w}" height="${h}" fill="#8886" stroke="${L}" stroke-dasharray="5 4"/>`;
  if(p.t=='cama')return `<rect width="${w}" height="${h}" fill="#b98a5a" stroke="${L}"/><rect x="3" y="${h*.35}" width="${w-6}" height="${h*.35}" rx="5" fill="#fff" stroke="${L}" stroke-width=".6"/>`;
  if(p.t=='mesa'||p.t=='mesav')return `<rect width="${w}" height="6" fill="${p.t=='mesav'?'#bcd3d6':'#a86f3f'}" stroke="${L}"/><rect x="8" y="6" width="7" height="${h-6}" fill="#a86f3f"/><rect x="${w-15}" y="6" width="7" height="${h-6}" fill="#a86f3f"/><rect x="20" y="${h-43}" width="${w-40}" height="5" fill="#a86f3f"/>`;
  let o=`<rect width="${w}" height="${h}" fill="#fbfaf7" stroke="${L}"/>`;
  for(const [k,x,y,ww,hh,z] of frente(p,w,s)){ const r=(x,y,w,h,f,e='')=>`<rect x="${x}" y="${Y(y,h)}" width="${Math.max(0,w)}" height="${Math.max(0,h)}" fill="${f}" ${e}/>`;
    if(k=='D'){o+=r(x+.8,y+.8,ww-1.6,hh-1.6,/i$/.test(p.t)?'#cfe0e4':cor,`stroke="${L}" stroke-width=".7"`);const m='#9aa0a4';o+=z=='b'?r(x+ww*.3,y+2.5,ww*.4,1.8,m):r(z=='d'?x+ww-5:x+3.2,y+hh*.35,1.8,hh*.3,m)}
    if(k=='G')o+=r(x+.8,y+.8,ww-1.6,hh-1.6,p.cores.length?cor:'#f3f1ec',`stroke="${L}" stroke-width=".7"`)+r(x+ww*.3,y+hh-5,ww*.4,1.8,'#9aa0a4');
    if(k=='X')o+=r(1.6,1.6,w-3.2,h-3.2,'#d9d2ca'); if(k=='H'||k=='V')o+=r(x,y,ww,hh,/^cant/.test(p.t)?cor:'#fbfaf7',`stroke="${L}" stroke-width=".4"`);
    if(k=='R')o+=r(x,y,ww,hh,'#8b9196'); if(k=='F')o+=r(x+.8,y+.8,ww-1.6,hh-1.6,cor,`stroke="${L}" stroke-width=".7"`); if(k=='O')o+=r(x,y,ww,hh,'#2a2a2d')+r(x+5,y+hh-8,ww-10,2,'#b9bfc3');
    if(k=='P')o+=r(x+.8,y,ww-1.6,hh,'#e9e4dd',`stroke="${L}" stroke-width="1.4"`); }
  return o;
}
/* ---------- catálogo ---------- */
$('fCat').innerHTML='<option value="">Todas as categorias</option>'+CATEGORIAS.map(c=>`<option value="${c[0]}">${c[1]}</option>`).join('');
function catalogo(){
  const f=$('fCat').value,t=$('fTxt').value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const l=CAT.filter(p=>p.cat!='pers'&&(!f||p.cat==f)&&p.nome.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes(t));
  $('lista').innerHTML=l.map(p=>{ const w=p.ws[Math.floor(p.ws.length/2)]||50,m=Math.max(w,p.h,60),vs=Object.values(p.P).flat().filter(v=>v!=null),mn=Math.min(...vs);
    const des=p.cat=='ace'?'<svg viewBox="0 0 60 60" aria-hidden="true"><rect x="8" y="14" width="44" height="32" rx="4" fill="#c9ced1" stroke="#3b2d30"/><path d="M20 14v32M32 14v32M44 14v32" stroke="#3b2d30"/></svg>':`<svg viewBox="${-(m-w)/2-2} ${-(m-p.h)-2} ${m+4} ${m+4}" aria-hidden="true">${svgMod(p.t=='arm'?{...p,t:'clo'}:p,w,p.cores==CORES.V?'Vidro Cinza':'Branco','E')}</svg>`;
    const med=p.cat=='ace'?'Entra na lista, sem posição no ambiente':`L ${p.ws.length>1?p.ws[0]+' a '+p.ws.at(-1):p.ws[0]} · A ${p.h} · P ${p.d} cm`;
    return `<button class="prod" data-id="${p.id}">${des}<span><b>${esc(p.nome)}</b><small>${med}<br>${p.cat=='esp'?'Sem custo, só reserva o lugar':vs.length?(vs.length>1?'a partir de ':'')+R$(mn):'Preço a confirmar'}</small></span></button>`}).join('')||'<p>Nenhum módulo com esse nome.</p>';
}
$('lista').onclick=e=>{const b=e.target.closest('[data-id]');if(b)adicionar(b.dataset.id)};
$('fCat').onchange=()=>{catalogo();$('cat').scrollTop=0};$('fTxt').oninput=catalogo;
/* ---------- orçamento ---------- */
function linhas(){
  const g=new Map();
  for(const i of S.it){ const p=P(i); if(p.cat=='esp')continue; const k=[i.id,i.e?JSON.stringify(i.e):'',i.w,i.c,p.fundo?i.f:0,p.ab?i.s:''].join('|'); const l=g.get(k)||{p,q:0,un:preco(p,i.w,i.c,i.f),i}; l.q++; g.set(k,l); }
  const o=[...CATEGORIAS.map(c=>c[0]),'pers'], r=[...g.values()].sort((a,b)=>o.indexOf(a.p.cat)-o.indexOf(b.p.cat));
  for(const id in S.ex)if(S.ex[id])r.push({p:PROD[id],q:S.ex[id],un:preco(PROD[id],0,'',0)});
  return r.map(l=>({...l,det:l.i?[`${l.i.w}×${l.p.h}×${l.p.d} cm`,l.i.c,l.p.fundo?(l.i.f?'com fundo':'sem fundo'):'',l.p.ab?'abre p/ '+(l.i.s=='E'?'esquerda':'direita'):'',l.i.e?.n].filter(Boolean).join(', '):''}));
}
const nEsp=l=>l.reduce((a,x)=>a+(x.p.esp?x.q:0),0), txEsp=n=>n>1?`O valor dos ${n} módulos especiais deve ser consultado.`:'O valor do módulo especial deve ser consultado.';
const totTx=l=>{const t=total(l),e=nEsp(l);return e?(t?R$(t)+' + ?':'R$ ?'):R$(t)};
const total=l=>l.reduce((a,x)=>a+(x.un||0)*x.q,0);
function orcamento(){
  const l=linhas(), semp=l.filter(x=>x.un==null&&!x.p.esp).length, ne=nEsp(l);
  $('orc').innerHTML=l.length?`<div class="tot"><span>Total estimado</span><strong>${totTx(l)}</strong></div>${ne?`<div class="aviso" style="margin-top:10px"><b>${txEsp(ne)}</b>Ele aparece com “?” na lista e não está somado no total. A fábrica informa o preço depois de receber o pedido.</div>`:''}${semp?`<p style="font-size:14px;color:var(--mut)">Não inclui ${semp} ${semp>1?'itens':'item'} com preço a confirmar.</p>`:''}
   <div class="aviso" style="margin:10px 0"><b>Este não é um orçamento definitivo.</b>É uma estimativa, uma ordem de grandeza. O valor final depende de confirmação da fábrica.</div>
   <button class="pri" id="bEnv" style="width:100%;margin-bottom:8px">Pedir orçamento ao representante</button>`+
   l.map(x=>`<div class="lin"><span class="q">${x.q}×</span><span>${esc(x.p.nome)}</span><b>${x.p.esp?'R$ ?':x.un==null?'a confirmar':R$(x.un*x.q)}</b><small>${esc(x.det)}${x.i?'':`<button data-ex="${x.p.id}" style="min-height:32px;padding:2px 10px;font-size:13px">Tirar um</button>`}</small></div>`).join('')+
   `<p style="font-size:13px;color:var(--mut);margin-top:10px">Preços da loja em ${DATA_PRECOS}. Não inclui frete, instalação, bancada, cuba e eletrodomésticos. As medidas são da caixa do módulo; as portas somam 2 cm.</p>`
   :'<p style="color:var(--mut);margin-top:8px">Escolha um módulo na lista para colocar no ambiente. O valor aparece aqui.</p>';
  if($('bEnv'))$('bEnv').onclick=()=>{$('fEnv').hidden=false;$('ePronto').hidden=true;$('dEnv').showModal()};
  $('abas').children[1].textContent=l.length?'Orçamento: '+totTx(l):'Orçamento';
}
$('orc').onclick=e=>{const b=e.target.closest('[data-ex]');if(b){if(--S.ex[b.dataset.ex]<1)delete S.ex[b.dataset.ex];gravar()}};
/* ---------- painel do módulo ---------- */
function desenhaInsp(){
  const i=item(),el=$('ins'); el.hidden=!i; if(!i)return; const p=P(i),v=preco(p,i.w,i.c,i.f),ch=(n,at,t)=>`<button data-m="${n}" aria-pressed="${at}">${t}</button>`;
  el.innerHTML=`<div style="display:flex;justify-content:space-between;gap:10px"><h2>${esc(p.nome)}</h2>${p.cat=='esp'?'':`<b style="flex:none">${p.esp?'R$ ?':v==null?'a confirmar':R$(v)}</b>`}</div>${p.esp?'<div class="aviso"><b>Valor a consultar.</b>Módulos especiais são orçados pela fábrica.</div>':''}
  ${p.esp?`<div><h3>Medidas</h3><p style="margin:2px 0 8px">L ${i.w} × A ${p.h} × P ${p.d} cm${i.e.n?'<br>'+esc(i.e.n):''}</p><button data-m="esp">Alterar medidas</button></div>`:`<div><h3>Largura</h3><div class="chips">${p.ws.map(w=>ch('w:'+w,w==i.w,w+' cm')).join('')}</div>${p.cat=='esp'?'':'<button data-m="esp" style="margin-top:8px">Preciso de outra medida</button>'}</div>`}
  ${p.cores.length>1?`<div><h3>Cor da frente: ${esc(i.c)}</h3><div class="cor" style="margin-top:6px">${p.cores.map(c=>`<button data-m="c:${esc(c)}" aria-pressed="${c==i.c}" aria-label="${esc(c)}" title="${esc(c)}" style="background:${hex(c)}"></button>`).join('')}</div>${S.it.length>1?'<button data-m="todos" style="margin-top:10px">Usar esta cor em todos</button>':''}</div>`:''}
  ${p.fundo?`<div><h3>Fundo do módulo</h3><div class="chips">${ch('f:0',!i.f,'Sem fundo')}${ch('f:1',!!i.f,'Com fundo')}</div></div>`:''}
  ${p.ab?`<div><h3>Abertura da porta</h3><div class="chips">${ch('s:E',i.s=='E','Para esquerda')}${ch('s:D',i.s=='D','Para direita')}</div></div>`:''}
  <div class="par"><label>Distância do canto esquerdo<input id="iU" type="number" inputmode="numeric" value="${Math.round(i.u)}"></label><label>Altura a partir do piso<input id="iY" type="number" inputmode="numeric" value="${Math.round(i.y)}"></label></div>
  <div class="chips"><button data-m="dup">Duplicar</button><button data-m="gir">${solto(i)?'Girar':'Mudar de parede'}</button><button data-m="del">Remover</button><button data-m="ok">Concluir</button></div>`;
  $('iU').onchange=e=>{if(mudar(i,{u:+e.target.value}))gravar();else tudo()};$('iY').onchange=e=>{if(mudar(i,{y:+e.target.value}))gravar();else tudo()};
}
$('ins').onclick=e=>{ const b=e.target.closest('[data-m]'),i=item(); if(!b||!i)return; const [k,v]=b.dataset.m.split(':'),p=P(i);
  if(k=='w'){if(mudar(i,{w:+v}))gravar()} if(k=='c'){i.c=v;ultima[ehVidro(v)?'v':'m']=v;gravar()} if(k=='f'){i.f=+v;gravar()} if(k=='s'){i.s=v;gravar()}
  if(k=='todos'){let n=0;S.it.forEach(j=>{if(P(j).cores.includes(i.c)){j.c=i.c;n++}});gravar();aviso(`${i.c} aplicado em ${n} módulos.`)}
  if(k=='esp')abreEsp(i); if(k=='dup')adicionar(i.id,{w:i.w,c:i.c,f:i.f,y:i.y,e:i.e}); if(k=='gir')girar(); if(k=='del')remover(); if(k=='ok'){sel=null;tudo()} };
/* ---------- vistas 2D ---------- */
const vistas=()=>[['3d','3D'],['pl','Planta'],...par().map((w,r)=>[String(r),(nPar()>4&&r?'':nPar()>4?'Paredes: ':'Parede ')+LETRA[r]])];
$('vistas').onclick=e=>{const b=e.target.closest('button');if(b){vista=b.dataset.v;if(!isNaN(vista))wallAtual=+vista;tudo()}};
const svg=$('svg'); let vb=[0,0,1,1];
const cota=(x1,x2,y,t)=>`<path d="M${x1} ${y}H${x2}M${x1} ${y-4}v8M${x2} ${y-4}v8" stroke="var(--ink)" stroke-width=".8"/><text x="${(x1+x2)/2}" y="${y-4}" text-anchor="middle">${t}</text>`;
function des2d(){
  let o='',w,h,bw,bh; const sl='stroke="#a3182f" stroke-width="3" fill="none"';
  if(vista=='pl'){ w=S.W;h=S.D;
    const pp=f=>f.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' '),cc=pp(cantos());
    o+=`<polygon points="${cc}" fill="#6b5a5e" stroke="#6b5a5e" stroke-width="16"/><polygon points="${cc}" fill="#f7f4f0"/>`;
    for(const a of S.ab)o+=`<polygon points="${pp(quad(a.r,a.u,a.u+a.w,-8,0))}" fill="${a.t=='p'?'#f7f4f0':'#a9d3e2'}"/>`;
    for(const i of [...S.it].sort((a,b)=>a.y-b.y)){const b=pp(caixa(i)),p=P(i),al=i.y>100;o+=`<g data-k="${i.k}" style="cursor:move"><polygon points="${b}" fill="${p.cat=='esp'?'#999':p.cores.length?hex(i.c):'#e5ddd3'}" fill-opacity="${al?.45:1}" stroke="#3b2d30" ${al?'stroke-dasharray="4 3"':''}/>${sel==i.k?`<polygon points="${b}" ${sl}/>`:''}</g>`}
    o+=par().map((q,r)=>`<text x="${(q.p[0]+q.t[0]*q.L/2-q.n[0]*32).toFixed(1)}" y="${(q.p[1]+q.t[1]*q.L/2-q.n[1]*22+5).toFixed(1)}" text-anchor="middle"><tspan style="font-size:14px;font-weight:700">${LETRA[r]}</tspan> ${Math.round(q.L)}</text>`).join(''); vb=[-65,-55,w+130,h+110];
  } else { const r=+vista;w=comp(r);h=S.H;
    o+=`<rect width="${w}" height="${h}" fill="#f7f4f0"/><path d="M-10 ${h}H${w+10}" stroke="#6b5a5e" stroke-width="4"/>`;
    for(const a of S.ab)if(a.r==r)o+=`<rect x="${a.u}" y="${h-a.y-a.h}" width="${a.w}" height="${a.h}" fill="${a.t=='p'?'#c9a98a':'#cfe6ee'}" stroke="#3b2d30"/>`;
    for(const i of S.it){const p=P(i),t=i.r!=r&&trecho(r,caixa(i),.5,65)?.map(v=>clamp(v,0,w));if(t&&t[1]-t[0]>1)o+=`<rect x="${t[0]}" y="${h-i.y-p.h}" width="${t[1]-t[0]}" height="${p.h}" fill="#8883" stroke="#8888" stroke-dasharray="4 3"/>`}
    for(const i of S.it.filter(i=>i.r==r&&!solto(i)).sort((a,b)=>a.o-b.o)){const p=P(i);o+=`<g data-k="${i.k}" transform="translate(${i.u} ${h-i.y-p.h})" style="cursor:move" ${/^cor/.test(p.t)?'opacity=".75"':''}>${svgMod(p,i.w,i.c,i.s)}${p.cat=='esp'?`<text x="${i.w/2}" y="${p.h/2}" text-anchor="middle" style="font-size:9px;fill:#241a1d">${esc(p.nome.split(' ')[0])}</text>`:''}${p.esp?`<circle cx="${i.w/2}" cy="${p.h/2}" r="9" fill="#fff" stroke="#a3182f"/><text x="${i.w/2}" y="${p.h/2+4.5}" text-anchor="middle" style="font-size:13px;fill:#a3182f">?</text>`:''}${sel==i.k?`<rect width="${i.w}" height="${p.h}" ${sl}/>`:''}</g>`}
    for(const base of [i=>i.y<=100,i=>i.y>100]){const y=base({y:0})?h+22:-12;S.it.filter(i=>i.r==r&&!solto(i)&&base(i)).forEach(i=>o+=cota(i.u,i.u+i.w,y,i.w))}
    o+=cota(0,w,h+44,Math.round(w)+' cm')+`<g transform="translate(-16 ${h}) rotate(-90)">${cota(0,h,0,h+' cm')}</g>`; vb=[-42,-34,w+64,h+90];
  }
  svg.setAttribute('viewBox',vb.join(' '));svg.innerHTML=o;
}
const pt=(e,v=svg)=>{const m=v.getScreenCTM().inverse(),q=v.createSVGPoint();q.x=e.clientX;q.y=e.clientY;return q.matrixTransform(m)};
let drag=null;
/* mover pelo piso: encosta na parede mais próxima ou fica solto (ilha) */
function moverPiso(i,x,z){ const p=P(i),d=prof(p),of=off0(p),fora=!dentroDe(cantos(),x,z); let best=null;
  par().forEach((w,r)=>{ if(w.L<i.w)return; const g=distSeg(w,x,z)-d/2-of-(r==i.r&&!solto(i)?8:0); if(!best||g<best.g)best={r,g} });
  let r=i.r,u,o; const alto=i.y>5+S.B,gruda=best&&(best.g<22||fora||alto); if(gruda){r=best.r;u=ptU(r,x,z)[0]-i.w/2;o=of}else{if(fora||alto)return;const t=ptU(r,x,z);u=t[0]-i.w/2;o=Math.round(t[1]-d/2)}
  const v=encaixar(p,i.w,r,u,o,i.y,i.k); if(v!=null&&(gruda||Math.abs(v-u)<40)){i.r=r;i.u=v;i.o=o} }
function moverParede(i,r,u,y){ const p=P(i); y=clamp(y,0,S.H-p.h); for(const c of [yPad(p),0,S.H-p.h,...S.it.filter(j=>j.k!=i.k&&j.r==r).flatMap(j=>[j.y,j.y+P(j).h,j.y-p.h,j.y+P(j).h-p.h])])if(Math.abs(c-y)<7){y=c;break}
  y=Math.round(y); const v=encaixar(p,i.w,r,u,off0(p),y,i.k); if(v!=null&&(Math.abs(v-u)<i.w))Object.assign(i,{r,u:v,o:off0(p),y}); }
svg.onpointerdown=e=>{const g=e.target.closest('[data-k]');if(!g){sel=null;tudo();return} sel=+g.dataset.k;const i=item(),q=pt(e),b=centro(i);wallAtual=i.r;
  drag=vista=='pl'?{dx:q.x-b[0],dy:q.y-b[1]}:{dx:q.x-i.u,dy:(S.H-q.y)-i.y};svg.setPointerCapture(e.pointerId);tudo()};
svg.onpointermove=e=>{if(!drag)return;const i=item(),q=pt(e);if(vista=='pl')moverPiso(i,q.x-drag.dx,q.y-drag.dy);else moverParede(i,+vista,q.x-drag.dx,S.H-q.y-drag.dy);des2d()};
svg.onpointerup=svg.onpointercancel=()=>{if(drag){drag=null;gravar();desenhaInsp();aba('lado')}};
/* ---------- 3D ---------- */
let tres=null;
function ini3d(){
  const T=window.THREE; if(!T)return; let rd; try{rd=new T.WebGLRenderer({antialias:true,alpha:true})}catch(e){return}
  rd.setPixelRatio(Math.min(2,devicePixelRatio));rd.outputEncoding=T.sRGBEncoding;rd.shadowMap.enabled=true;rd.shadowMap.type=T.PCFSoftShadowMap;
  $('palco').prepend(rd.domElement); const cv=rd.domElement,cena=new T.Scene(),cam=new T.PerspectiveCamera(38,1,10,6000);
  cena.add(new T.HemisphereLight(0xffffff,0xb9aaa0,.72)); const sol=new T.DirectionalLight(0xfff4e6,.55);sol.castShadow=true;sol.shadow.mapSize.set(2048,2048);sol.shadow.bias=-.0006;sol.shadow.radius=4;cena.add(sol,sol.target);
  const raiz=new T.Group();cena.add(raiz); const mats={},geo=new T.BoxGeometry(1,1,1);
  const madeira={'Carvalho':['#d3b48c','#b8966b',1],'Louro Freijó':['#94592f','#744220',0],'Ameixa Negra':['#6f5141','#523a2e',0],'Linho':['#c9b9aa','#b3a190',2],'Concreto':['#a4a9b3','#8d929d',3],'Corten':['#a9622f','#7f4421',3]};
  const rnd=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(7);
  const mat=(c,o={})=>mats[c+JSON.stringify(o)]??=(()=>{ let m; if(madeira[c]){const [a,b,k]=madeira[c],q=document.createElement('canvas');q.width=q.height=256;const x=q.getContext('2d');x.fillStyle=a;x.fillRect(0,0,256,256);x.fillStyle=x.strokeStyle=b;
      for(let i=0;i<(k==3?500:k==2?150:90);i++){x.globalAlpha=.08+rnd()*.25;const v=rnd()*256;if(k==3){x.beginPath();x.arc(v,rnd()*256,rnd()*9,0,7);x.globalAlpha*=.4;x.fill()}else if(k==1||(k==2&&i%2))x.fillRect(0,v,256,.6+rnd()*2);else x.fillRect(v,0,.6+rnd()*2,256)}
      const t=new T.CanvasTexture(q);t.encoding=T.sRGBEncoding;m=new T.MeshStandardMaterial({map:t,roughness:.65})}
    else m=new T.MeshStandardMaterial({color:new T.Color(MDF[c]||VIDRO[c]||c).convertSRGBToLinear(),roughness:ehVidro(c)?.12:.6,metalness:ehVidro(c)?.25:0,...o}); return m})();
  const cx=(g,x,y,z,w,h,d,m)=>{const b=new T.Mesh(geo,m);b.scale.set(Math.max(w,.1),Math.max(h,.1),Math.max(d,.1));b.position.set(x+w/2,y+h/2,z+d/2);b.castShadow=b.receiveShadow=true;g.add(b);return b};
  const texto=(t,k=1)=>{const q=document.createElement('canvas');q.width=512;q.height=96;const x=q.getContext('2d');x.font='600 52px Montserrat,sans-serif';x.textAlign='center';const l=x.measureText(t).width+40;x.fillStyle='#ffffffe6';x.beginPath();x.rect(256-l/2,8,l,80);x.fill();x.fillStyle='#5b1d2a';x.fillText(t,256,66);const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(q),depthTest:false}));s.scale.set(110*k,20.6*k,1);return s};
  function modulo(i){ const g=new T.Group(),p=P(i),w=i.w,h=p.h,d=p.d,br=mat('#f4f1ec'),esc_=mat('#4a4144'),al=mat('#a9afb3',{metalness:.5,roughness:.35}),cor=mat(i.c||'Branco');
    if(p.t=='esp'){const m=mat('#9a9296',{transparent:true,opacity:.55});cx(g,0,0,0,w,h,d,m);const s=texto(p.nome.split(' ')[0],.75);s.position.set(w/2,h*.6,d+4);g.add(s)}
    else if(p.t=='cama'){const m=mat('Louro Freijó');cx(g,0,8,0,w,20,d,m);cx(g,0,0,0,w,95,4,m);cx(g,3,28,5,w-6,22,d-8,mat('#fbfaf8'));const n=w>100?2:1;for(let k=0;k<n;k++)cx(g,8+k*(w-8)/n,50,10,(w-8)/n-8,9,38,mat('#e4dcd6'))}
    else if(/^mesa/.test(p.t)){const m=mat('Louro Freijó');cx(g,0,h-4,0,w,4,d,p.t=='mesav'?mat('#b9d6da',{transparent:true,opacity:.6,roughness:.1}):m);[[5,5],[w-12,5],[5,d-12],[w-12,d-12]].forEach(q=>cx(g,q[0],0,q[1],7,h-4,7,m));cx(g,14,42,d/2-14,w-28,4,28,m);cx(g,20,0,d/2-10,5,42,20,m);cx(g,w-25,0,d/2-10,5,42,20,m)}
    else if(/^cor/.test(p.t)){frente(p,w).forEach(f=>{const z=f[5]%2*3;cx(g,f[1]-1,0,z,f[3]+2,h,2.4,al);cx(g,f[1]+2,3,z+.4,f[3]-4,h-6,2.4,br)})}
    else if(/^cant/.test(p.t)){const q=+p.t[4],m=/v$/.test(p.t)?mat('#cfe3e6',{transparent:true,opacity:.65,roughness:.1}):cor;cx(g,0,0,0,w,h,1.6,cor);cx(g,0,0,0,1.6,h,d,cor);
      const sh=new T.Shape();sh.moveTo(0,0);sh.lineTo(w,0);sh.lineTo(w,d*.35);sh.lineTo(w*.45,d);sh.lineTo(0,d);const eg=new T.ExtrudeGeometry(sh,{depth:1.6,bevelEnabled:false});
      for(let k=0;k<=q+1;k++){const b=new T.Mesh(eg,k&&k<=q?m:cor);b.rotation.x=Math.PI/2;b.position.y=Math.min(h,Math.max(1.6,h*k/(q+1)));b.castShadow=b.receiveShadow=true;g.add(b)}}
    else { const fr=frente(p,w,i.s),aberto=fr.some(f=>f[0]=='X');
      if(aberto){cx(g,0,0,0,1.6,h,d,br);cx(g,w-1.6,0,0,1.6,h,d,br);cx(g,0,0,0,w,p.t=='micro'?2.6:1.6,d,p.t=='micro'?cor:br);cx(g,0,h-1.6,0,w,1.6,d,br);cx(g,1,1,0,w-2,h-2,1,br)}
      else{cx(g,0,0,0,w,h,d-.6,br);cx(g,.6,.6,d-.8,w-1.2,h-1.2,.6,esc_)}
      for(const [k,x,y,ww,hh,z] of fr){ const m=/i$/.test(p.t)?mat('#cfe3e6',{roughness:.1,metalness:.2}):cor;
        if(k=='D'){if(ehVidro(i.c)||/i$/.test(p.t)){cx(g,x+.3,y+.3,d,ww-.6,hh-.6,1.7,/i$/.test(p.t)?cor:al);cx(g,x+3,y+3,d+.2,ww-6,hh-6,1.8,m)}else cx(g,x+.3,y+.3,d,ww-.6,hh-.6,2,m);
          const hv=Math.min(26,hh*.4),yp=i.y>100?y+4:y+hh-hv-4;z=='b'?cx(g,x+ww*.3,y+3,d+2,ww*.4,1.4,2,al):cx(g,z=='d'?x+ww-5:x+3.6,hh>150?y+hh/2-15:yp,d+2,1.4,hh>150?30:hv,2,al)}
        if(k=='G'){const zz=aberto?d-3:d;if(ehVidro(i.c)){cx(g,x+.3,y+.3,zz,ww-.6,hh-.6,1.7,al);cx(g,x+2.5,y+2.5,zz+.2,ww-5,hh-5,1.8,cor)}else cx(g,x+.3,y+.3,zz,ww-.6,hh-.6,2,p.cores.length?cor:br);cx(g,x+ww*.3,y+hh-5,zz+2,ww*.4,1.4,2,al)}
        if(k=='F')cx(g,x+.3,y+.3,d,ww-.6,hh-.6,2,cor); if(k=='O'){cx(g,x,y,d+1,ww,hh,1.6,mat('#26262a',{roughness:.2}));cx(g,x+5,y+hh-9,d+2.6,ww-10,1.5,2,al)}
        if(k=='H')cx(g,x+1.6,y,1,ww-3.2,1.6,d-3,br); if(k=='V')cx(g,x-.8,y,1,1.6,hh,d-3,br); if(k=='R')cx(g,x,y,d/2,ww,2,2,al); } }
    if(p.y=='B'&&i.y>0&&i.y<=30)cx(g,0,-i.y,2,w,i.y,d-7,mat('#3d3437'));
    if(p.y=='B'&&p.h==67)cx(g,0,h,0,w,3,d+3,mat('#dedbd8',{roughness:.25}));
    if(p.esp){const s=texto('?',.9);s.position.set(w/2,h/2,d+6);g.add(s)}
    g.traverse(o=>o.userData.k=i.k); g.rotation.y=Math.atan2(-par()[i.r].t[1],par()[i.r].t[0]);
    const q=deU(i.r,i.u,i.o); g.position.set(q[0],i.y,q[1]); return g; }
  const org={th:-.55,ph:1.12,ra:0,al:null}; let paredes=[],mods=[],tamanho='';
  const piso=(()=>{const q=document.createElement('canvas');q.width=q.height=256;const x=q.getContext('2d');x.fillStyle='#d9cfc5';x.fillRect(0,0,256,256);x.strokeStyle='#c2b5a9';x.lineWidth=3;x.strokeRect(0,0,256,256);const t=new T.CanvasTexture(q);t.encoding=T.sRGBEncoding;t.wrapS=t.wrapT=T.RepeatWrapping;return t})();
  function montar(){ for(const c of [...raiz.children])raiz.remove(c); paredes=[];mods=[]; const {W,D,H}=S;
    if(tamanho!=W+','+D+','+H){tamanho=W+','+D+','+H;enquadrar()}
    piso.repeat.set(1/60,1/60); const fs=new T.Shape(cantos().map(p=>new T.Vector2(p[0],-p[1]))),pf=new T.Mesh(new T.ShapeGeometry(fs),new T.MeshStandardMaterial({map:piso,roughness:.8}));pf.rotation.x=-Math.PI/2;pf.receiveShadow=true;raiz.add(pf);
    for(let r=0;r<nPar();r++){ const L=comp(r),g=new T.Group(),sh=new T.Shape();sh.moveTo(0,0);sh.lineTo(L,0);sh.lineTo(L,H);sh.lineTo(0,H);
      for(const a of S.ab)if(a.r==r){const b=new T.Path(),y0=Math.max(.5,a.y),y1=Math.min(H-.5,a.y+a.h);b.moveTo(a.u,y0);b.lineTo(a.u+a.w,y0);b.lineTo(a.u+a.w,y1);b.lineTo(a.u,y1);sh.holes.push(b);
        const v=cx(g,a.u,y0,-6,a.w,y1-y0,2,a.t=='p'?mat('#b58f6c'):mat('#bfe0ec',{transparent:true,opacity:.55,roughness:.1}));v.castShadow=false}
      const m=new T.Mesh(new T.ShapeGeometry(sh),mat(r%2?'#ece6e0':'#f5f0ea',{roughness:.95}));m.receiveShadow=true;g.add(m);
      const pr=par()[r];g.rotation.y=Math.atan2(-pr.t[1],pr.t[0]);g.position.set(pr.p[0],0,pr.p[1]);
      const t=texto(`${LETRA[r]}: ${Math.round(L)} cm`);t.position.set(L/2,H+14,0);g.add(t);raiz.add(g);paredes.push(g); }
    for(const i of S.it){const g=modulo(i);raiz.add(g);mods.push([i,g]);if(i.k==sel){const p=P(i),b=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(i.w+2,p.h+2,prof(p)+2)),new T.LineBasicMaterial({color:0xd3203f,depthTest:false}));b.position.set(i.w/2,p.h/2,prof(p)/2);b.renderOrder=9;g.add(b)}}
    sol.position.set(W*.75,H*2.1,D*1.25);sol.target.position.set(W*.45,0,D*.4);const m=Math.max(W,D,H);Object.assign(sol.shadow.camera,{left:-m,right:m,top:m,bottom:-m,near:10,far:m*5});sol.shadow.camera.updateProjectionMatrix(); render(); }
  function enquadrar(){const {W,D,H}=S,as=cam.aspect||1;org.al=new T.Vector3(W/2,H*.42,D/2);org.ra=Math.max(Math.hypot(W,D)*.62/Math.min(1,as),H*.75)/Math.tan(cam.fov*Math.PI/360)}
  function render(){ const {th,ph,ra,al}=org;cam.position.set(al.x+ra*Math.sin(ph)*Math.sin(th),al.y+ra*Math.cos(ph),al.z+ra*Math.sin(ph)*Math.cos(th));cam.lookAt(al);cam.updateMatrixWorld();
    const c=cam.position,vis=par().map((w,r)=>ptU(r,c.x,c.z)[1]>0);paredes.forEach((g,r)=>g.visible=vis[r]);
    for(const [i,g] of mods)g.visible=vis[i.r]||i.k==sel||i.y+P(i).h<100; rd.render(cena,cam); }
  function tam(){const r=$('palco').getBoundingClientRect();if(!r.width||!r.height)return;const a=cam.aspect;cam.aspect=r.width/r.height;cam.updateProjectionMatrix();rd.setSize(r.width,r.height,false);if(Math.abs(a-cam.aspect)>.05)enquadrar();if(vista=='3d')montar()}
  const raio=new T.Raycaster(),mira=e=>{const r=cv.getBoundingClientRect();raio.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:1-(e.clientY-r.top)/r.height*2},cam);return raio.ray};
  const noPlano=(ray,y)=>{const t=(y-ray.origin.y)/ray.direction.y;return t>0?ray.at(t,new T.Vector3()):null};
  const naParede=(ray,atual)=>{const o=ray.origin,v=ray.direction,h=[];par().forEach((w,r)=>{const f=v.x*w.n[0]+v.z*w.n[1];if(f>-1e-4)return;const t=-ptU(r,o.x,o.z)[1]/f;if(t>0){const q=ray.at(t,new T.Vector3());h.push({r,t,u:ptU(r,q.x,q.z)[0],y:q.y})}});
    return h.filter(q=>q.u>=0&&q.u<=comp(q.r)&&q.y>-20&&q.y<S.H+60).sort((a,b)=>a.t-b.t)[0]||h.find(q=>q.r==atual)||null};
  const pts=new Map();let d3=null,pin=0,mexeu=false;
  cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);mexeu=false;if(pts.size>1){if(d3&&d3.k){d3=null;gravar()}return}
    const ray=mira(e),h=raio.intersectObjects(mods.filter(m=>m[1].visible).map(m=>m[1]),true).find(h=>h.object.type=='Mesh');
    if(h){sel=h.object.userData.k;const i=item(),b=centro(i);wallAtual=i.r;if(i.y>60){const q=naParede(ray,i.r);d3={k:sel,al:1,r:q?.r,du:q?q.u-i.u:0}}else{const y=h.point.y,q=h.point;d3={k:sel,y,dx:q.x-b[0],dz:q.z-b[1]}}tudo()}else d3={g:1}};
  cv.onpointermove=e=>{const a=pts.get(e.pointerId);if(!a)return;const dx=e.clientX-a[0],dy=e.clientY-a[1];if(pts.size==2){pts.set(e.pointerId,[e.clientX,e.clientY]);const [p,q]=[...pts.values()],n=Math.hypot(p[0]-q[0],p[1]-q[1]);if(pin)zoom(pin/n);pin=n;return}
    if(!mexeu&&Math.hypot(dx,dy)<4)return;mexeu=true;pts.set(e.pointerId,[e.clientX,e.clientY]);if(!d3)return;
    if(d3.g){org.th-=dx*.007;org.ph=clamp(org.ph-dy*.006,.12,1.52);render();return}
    const i=item();if(!i)return;const ray=mira(e);if(d3.al){const q=naParede(ray,i.r);if(q){if(q.r!=d3.r){d3.r=q.r;d3.du=i.w/2}const v=encaixar(P(i),i.w,q.r,q.u-d3.du,off0(P(i)),i.y,i.k);if(v!=null){i.r=q.r;i.u=v;i.o=off0(P(i))}}}else{const q=noPlano(ray,d3.y);if(q)moverPiso(i,q.x-d3.dx,q.z-d3.dz)}montar()};
  cv.onpointerup=cv.onpointercancel=e=>{pts.delete(e.pointerId);pin=0;if(d3?.g&&!mexeu&&sel){sel=null;tudo()}else if(d3?.k){gravar();desenhaInsp();aba('lado')}d3=null};
  const zoom=f=>{org.ra=clamp(org.ra*f,150,4000);render()};cv.onwheel=e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.001))};
  tres={montar,tam,cv,org,render,cam};
}
/* ---------- geral ---------- */
function tudo(){
  if(+vista>=nPar())vista='pl'; if(wallAtual>=nPar())wallAtual=0;
  const t=vista=='3d'; $('vistas').innerHTML=vistas().map(v=>`<button data-v="${v[0]}" aria-pressed="${v[0]==vista}">${v[1]}</button>`).join('');
  svg.toggleAttribute('hidden',t); if(tres)tres.cv.style.visibility=t?'':'hidden';
  if(t&&tres)tres.montar(); else des2d();
  $('dica').textContent=t?'Arraste um módulo para mover. Arraste o fundo para girar.':vista=='pl'?'Arraste perto de uma parede para encostar.':'Arraste para os lados ou para cima e para baixo.';
  $('bDes').disabled=!passado.length;$('bRef').disabled=!futuro.length; orcamento();desenhaInsp();
}
$('bDes').onclick=()=>volta(passado,futuro);$('bRef').onclick=()=>volta(futuro,passado);
const aba=a=>{document.body.dataset.aba=a;[...$('abas').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.a==a))};$('abas').onclick=e=>{if(e.target.dataset.a)aba(e.target.dataset.a)};aba('cat');
addEventListener('keydown',e=>{ if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||document.querySelector('dialog[open]'))return; const i=item(),k=e.key;
  if((e.ctrlKey||e.metaKey)&&k.toLowerCase()=='z'){e.preventDefault();e.shiftKey?volta(futuro,passado):volta(passado,futuro);return} if(!i)return;
  if(k=='Delete'||k=='Backspace'){e.preventDefault();remover()} if(k=='Escape'){sel=null;tudo()} if(k=='r'||k=='R')girar();
  const n=e.shiftKey?1:5,m={ArrowLeft:[-n,0],ArrowRight:[n,0],ArrowUp:[0,n],ArrowDown:[0,-n]}[k]; if(m){e.preventDefault();const v=encaixar(P(i),i.w,i.r,i.u+m[0],i.o,i.y+m[1],i.k,0);if(v!=null&&Math.abs(v-i.u-m[0])<.1){i.u=v;i.y+=m[1];gravar()}} });
/* ---------- ambiente: retangular ou desenhado ---------- */
let ab=[], novo=false, modo='ret', dp=[], fech=false, guia=null, puxa=-1, vd=[0,0,600,420];
const dv=$('dSvg'), fmt=n=>Math.round(n*10)/10, esq=()=>Math.max(vd[2]/(dv.clientWidth||600),vd[3]/(dv.clientHeight||420));
const ptsAmb=()=>{ if(modo=='des')return fech?dp:null; const w=+$('aW').value||0,d=+$('aD').value||0; return [[0,0],[w,0],[w,d],[0,d]] };
const linhaAb=()=>{ const q=ptsAmb(); $('aPJ').hidden=!q; if(!q)return; const l=paredesDe(q); ab.forEach(a=>{if(a.r>=l.length)a.r=0});
  $('aAb').innerHTML=ab.map((a,n)=>`<div class="abert" data-n="${n}"><label>${a.t=='p'?'Porta na parede':'Janela na parede'}<select data-c="r" id="ab${n}r">${l.map((w,r)=>`<option value="${r}" ${a.r==r?'selected':''}>${modo=='ret'?NOMEP[r]:LETRA[r]+' ('+Math.round(w.L)+' cm)'}</option>`).join('')}</select></label><label>Distância<input id="ab${n}u" data-c="u" type="number" value="${a.u}"></label><label>Largura<input id="ab${n}w" data-c="w" type="number" value="${a.w}"></label><label>${a.t=='p'?'Altura':'Altura do peitoril'}<input id="ab${n}h" data-c="${a.t=='p'?'h':'y'}" type="number" value="${a.t=='p'?a.h:a.y}"></label><button type="button" data-x aria-label="Remover">Tirar</button></div>`).join('')};
$('aAb').oninput=e=>{const c=e.target.dataset.c;if(c){ab[e.target.closest('[data-n]').dataset.n][c]=+e.target.value;desDes()}};
$('aAb').onclick=e=>{if(e.target.hasAttribute('data-x')){ab.splice(e.target.closest('[data-n]').dataset.n,1);linhaAb();desDes()}};
$('aP').onclick=()=>{ab.push({t:'p',r:modo=='ret'?2:0,u:20,w:80,h:210,y:0});linhaAb();desDes()};$('aJ').onclick=()=>{ab.push({t:'j',r:0,u:100,w:100,h:100,y:110});linhaAb();desDes()};
/* o quadro cresce junto com o desenho */
function quadro(){ let x0=0,z0=0,x1=600,z1=420; if(dp.length){const X=dp.map(p=>p[0]),Z=dp.map(p=>p[1]);x0=Math.min(...X)-90;x1=Math.max(...X)+90;z0=Math.min(...Z)-80;z1=Math.max(...Z)+80;const fx=Math.max(0,600-x1+x0),fz=Math.max(0,420-z1+z0),g=fech?.5:.25;x0-=fx*g;x1+=fx*(1-g);z0-=fz*g;z1+=fz*(1-g)} vd=[x0,z0,x1-x0,z1-z0].map(Math.round); }
function desDes(){ if(modo!='des')return; const [x,z,w,h]=vd,k=esq(),pp=dp.map(p=>p.join(',')).join(' '),V='#a3182f'; dv.setAttribute('viewBox',vd.join(' '));
  let o=`<defs><pattern id="gr" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0H0V50" fill="none" stroke="#cfc4c0" stroke-width="${.8*k}"/></pattern></defs><rect x="${x-2000}" y="${z-2000}" width="${w+4000}" height="${h+4000}" fill="url(#gr)"/>`;
  const tx=(X,Y,t,n=13)=>`<text x="${X}" y="${Y}" text-anchor="middle" style="font:600 ${n*k}px Montserrat,sans-serif;fill:#241a1d;paint-order:stroke;stroke:#fbf9f7;stroke-width:${4*k}px">${t}</text>`;
  if(fech){ const l=paredesDe(dp); o+=`<polygon points="${pp}" fill="#ead9c8" stroke="#5b1d2a" stroke-width="${7*k}" stroke-linejoin="round"/>`;
    for(const a of ab){const q=l[a.r];if(q&&a.w>0)o+=`<path d="M${q.p[0]+q.t[0]*a.u} ${q.p[1]+q.t[1]*a.u}L${q.p[0]+q.t[0]*(a.u+a.w)} ${q.p[1]+q.t[1]*(a.u+a.w)}" stroke="${a.t=='p'?'#fff':'#7cc4dd'}" stroke-width="${4*k}"/>`}
    l.forEach((q,r)=>o+=tx(q.p[0]+q.t[0]*q.L/2-q.n[0]*32*k,q.p[1]+q.t[1]*q.L/2-q.n[1]*20*k+5*k,LETRA[r]+' '+Math.round(q.L)));
  } else if(dp.length){ o+=`<polyline points="${pp}" fill="none" stroke="#5b1d2a" stroke-width="${7*k}" stroke-linejoin="round" stroke-linecap="round"/>`;
    dp.slice(1).forEach((q,i)=>{const p=dp[i],L=Math.hypot(q[0]-p[0],q[1]-p[1]);o+=tx((p[0]+q[0])/2+(q[1]-p[1])/L*24*k,(p[1]+q[1])/2-(q[0]-p[0])/L*18*k+5*k,Math.round(L))});
    if(guia){const p=dp.at(-1),L=Math.hypot(guia[0]-p[0],guia[1]-p[1]);o+=`<path d="M${p}L${guia}" stroke="${V}" stroke-width="${4*k}" stroke-dasharray="${10*k} ${7*k}"/>`+(L>9?tx((p[0]+guia[0])/2,(p[1]+guia[1])/2-10*k,Math.round(L)+' cm',15):'')} }
  dp.forEach((p,i)=>o+=`<circle cx="${p[0]}" cy="${p[1]}" r="${(i||fech?7:11)*k}" fill="${!fech&&!i?V:'#fff'}" stroke="${V}" stroke-width="${2.5*k}"/>`);
  if(!dp.length)o+=tx(x+w/2,z+h/2,'Toque para marcar o primeiro canto',18);
  dv.innerHTML=o;
  $('dMsg').textContent=fech?`Piso de ${(Math.abs(area(dp))/1e4).toLocaleString('pt-BR',{maximumFractionDigits:1})} m². Arraste um canto ou corrija as medidas abaixo.`:dp.length<3?'Marque os cantos em sequência, contornando o ambiente. Cada quadrado tem 50 cm.':'Para fechar, toque no primeiro canto (vermelho) ou no botão Fechar contorno.';
  $('dFe').hidden=fech||dp.length<3; $('dVo').disabled=!dp.length; $('dVo').textContent=fech?'Reabrir desenho':'Apagar última linha'; $('dPasso').hidden=fech||!dp.length; $('dMed').hidden=!fech; }
const medidas=()=>{ if(fech)$('dMed').innerHTML='<h3>Medida de cada parede (cm)</h3><div class="tres">'+paredesDe(dp).map((w,r)=>`<label>Parede ${LETRA[r]}<input id="dL${r}" data-r="${r}" type="number" inputmode="decimal" step="any" value="${fmt(w.L)}"></label>`).join('')+'</div>' };
const atuDes=()=>{quadro();desDes();medidas();linhaAb()};
/* esquadro: endireita linhas quase retas e alinha com os cantos já marcados */
function ima2(x,z,ref,todos){ const k=esq(); let X=Math.round(x/5)*5,Z=Math.round(z/5)*5,fx=false,fz=false;
  for(const p of ref){const dx=Math.abs(x-p[0]),dz=Math.abs(z-p[1]);if(dx<dz*.16||dx<7*k){X=p[0];fx=true}else if(dz<dx*.16||dz<7*k){Z=p[1];fz=true}}
  for(const p of todos){if(!fx&&Math.abs(x-p[0])<9*k)X=p[0];if(!fz&&Math.abs(z-p[1])<9*k)Z=p[1]} return [X,Z]; }
const cruza=(a,b,c,d)=>{const f=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]),s=(p,q,r)=>Math.abs(f(p,q,r))<1e-6&&Math.min(p[0],q[0])-1e-6<=r[0]&&r[0]<=Math.max(p[0],q[0])+1e-6&&Math.min(p[1],q[1])-1e-6<=r[1]&&r[1]<=Math.max(p[1],q[1])+1e-6;
  return (f(a,b,c)*f(a,b,d)<0&&f(c,d,a)*f(c,d,b)<0)||s(a,b,c)||s(a,b,d)||s(c,d,a)||s(c,d,b)};
function problema(q){ const n=q.length,X=q.map(p=>p[0]),Z=q.map(p=>p[1]),W=Math.max(...X)-Math.min(...X),D=Math.max(...Z)-Math.min(...Z);
  if(n<3)return 'Marque pelo menos três cantos.'; if(n>24)return 'O desenho aceita até 24 paredes.'; if(paredesDe(q).some(w=>w.L<10))return 'Cada parede precisa ter pelo menos 10 cm.';
  for(let i=0;i<n;i++)for(let j=i+2;j<n;j++)if(!(i==0&&j==n-1)&&cruza(q[i],q[i+1],q[j],q[(j+1)%n]))return 'As paredes estão se cruzando. Ajuste os cantos.';
  if(W<100||D<100||Math.abs(area(q))<1e4)return 'O ambiente ficou pequeno demais. Confira as medidas.'; if(W>1200||D>1200)return 'O ambiente pode ter até 12 metros de lado.'; return ''; }
/* tira cantos repetidos ou no meio de uma linha reta e deixa o contorno no sentido certo */
function limpar(q){ q=q.filter((p,i)=>{const a=q[(i+q.length-1)%q.length];return Math.hypot(p[0]-a[0],p[1]-a[1])>1}); q=q.filter((p,i)=>{const a=q[(i+q.length-1)%q.length],b=q[(i+1)%q.length];return Math.abs((p[0]-a[0])*(b[1]-p[1])-(p[1]-a[1])*(b[0]-p[0]))>.01*Math.hypot(p[0]-a[0],p[1]-a[1])*Math.hypot(b[0]-p[0],b[1]-p[1])}); return area(q)<0?[q[0],...q.slice(1).reverse()]:q; }
function fechar(){ const q=limpar(dp),e=problema(q); if(e){aviso(e);return} dp=q;fech=true;guia=null;atuDes(); }
function marcar(p){ if(dp.length){const u=dp.at(-1);if(Math.hypot(p[0]-u[0],p[1]-u[1])<5)return; for(let i=0;i<dp.length-2;i++)if(cruza(dp[i],dp[i+1],u,p)){aviso('Essa linha cruza outra parede.');guia=null;desDes();return}} if(dp.length>23){aviso('O desenho aceita até 24 paredes.');return} dp.push(p);guia=null;atuDes(); }
const noInicio=q=>dp.length>2&&Math.hypot(q.x-dp[0][0],q.y-dp[0][1])<20*esq();
const alvo=q=>noInicio(q)?[...dp[0]]:ima2(q.x,q.y,dp.slice(-1),dp.slice(0,-1));
dv.onpointerdown=e=>{ e.preventDefault(); dv.setPointerCapture(e.pointerId); const q=pt(e,dv); if(fech){puxa=dp.findIndex(p=>Math.hypot(p[0]-q.x,p[1]-q.y)<24*esq());return} puxa=-2; guia=dp.length?alvo(q):null; desDes(); };
dv.onpointermove=e=>{ const q=pt(e,dv); if(fech){ if(puxa<0)return; const n=dp.length,p=ima2(q.x,q.y,[dp[(puxa+n-1)%n],dp[(puxa+1)%n]],[]),t=dp.map((v,i)=>i==puxa?p:v); if(!problema(t)&&area(t)>0){dp=t;desDes()} return } if(dp.length&&(puxa==-2||e.pointerType=='mouse')){guia=alvo(q);desDes()} };
dv.onpointerup=e=>{ const q=pt(e,dv),a=puxa; puxa=-1; if(fech){if(a>=0)atuDes();return} if(a!=-2)return; if(noInicio(q)){fechar();return} marcar(dp.length?alvo(q):[Math.round(q.x/5)*5,Math.round(q.y/5)*5]); };
dv.onpointercancel=()=>{puxa=-1;guia=null;desDes()}; dv.onpointerleave=()=>{if(puxa==-1&&guia){guia=null;desDes()}};
$('dVo').onclick=()=>{if(fech)fech=false;else dp.pop();guia=null;atuDes()};$('dLi').onclick=()=>{dp=[];fech=false;guia=null;atuDes()};$('dFe').onclick=fechar;
$('dElle').onclick=()=>{dp=[[0,0],[400,0],[400,180],[220,180],[220,340],[0,340]];fech=true;guia=null;atuDes()};
$('dPasso').onclick=e=>{const d=e.target.dataset.d;if(!d)return;const L=+$('dCm').value;if(!(L>=10&&L<=1200)){aviso('Digite o comprimento da parede em centímetros.');$('dCm').focus();return}const u=dp.at(-1),[x,z]=d.split(',').map(Number),p=[fmt(u[0]+x*L),fmt(u[1]+z*L)];if(dp.length>2&&Math.hypot(p[0]-dp[0][0],p[1]-dp[0][1])<3)fechar();else marcar(p)};
/* corrigir a medida de uma parede: a próxima parede paralela absorve a diferença */
$('dMed').onchange=e=>{ const r=+e.target.dataset.r,n=dp.length,l=paredesDe(dp),w=l[r],novoL=+e.target.value; if(!(novoL>=10)){aviso('Cada parede precisa ter pelo menos 10 cm.');medidas();return} const dx=w.t[0]*(novoL-w.L),dz=w.t[1]*(novoL-w.L); let ate=1; for(let j=1;j<n;j++){const t=l[(r+j)%n].t;if(Math.abs(t[0]*w.t[1]-t[1]*w.t[0])<.01){ate=j;break}}
  const q=dp.map(p=>[...p]); for(let j=1;j<=ate;j++){const p=q[(r+j)%n];p[0]=fmt(p[0]+dx);p[1]=fmt(p[1]+dz)} const er=problema(q)||(area(q)<0?'Essa medida inverte o desenho.':''); if(er){aviso(er);medidas();return} dp=q; atuDes(); };
function setModo(m){ modo=m; [...$('aModo').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.o==m)); $('aRet').hidden=m!='ret'; $('aDes').hidden=m!='des'; if(m=='des')atuDes(); else linhaAb(); }
$('aModo').onclick=e=>{if(e.target.dataset.o)setModo(e.target.dataset.o)};
function abreAmb(){ ['W','D','H','B'].forEach(k=>$('a'+k).value=Math.round(S[k])); ab=novo?[]:S.ab.map(a=>({...a})); const q=novo?null:S.pts; dp=q?q.map(p=>[...p]):[]; fech=!!q; guia=null; $('dAmb').showModal(); setModo(q?'des':'ret'); }
$('bAmb').onclick=abreAmb;$('aX').onclick=()=>$('dAmb').close();$('dAmb').onclose=()=>novo=false;
$('aOk').onclick=()=>{ const v={};for(const k of modo=='ret'?['W','D','H','B']:['H','B']){const e=$('a'+k);if(!e.value||!e.checkValidity()){e.reportValidity();e.focus();return}v[k]=Math.round(+e.value)}
  if(modo=='des'){ if(!fech){aviso('Termine o contorno: volte ao primeiro canto ou toque em Fechar contorno.');return} const er=problema(dp); if(er){aviso(er);return} const x=Math.min(...dp.map(p=>p[0])),z=Math.min(...dp.map(p=>p[1])); v.pts=dp.map(p=>[fmt(p[0]-x),fmt(p[1]-z)]); v.W=Math.max(...v.pts.map(p=>p[0]));v.D=Math.max(...v.pts.map(p=>p[1])); } else v.pts=undefined;
  const l=paredesDe(v.pts||[[0,0],[v.W,0],[v.W,v.D],[0,v.D]]), ruim=ab.find(a=>!l[a.r]||!(a.w>0)||a.u<0||a.u+a.w>l[a.r].L+.5||a.y<0||a.y+a.h>v.H); if(ruim){aviso(`${ruim.t=='p'?'A porta':'A janela'} da parede ${LETRA[ruim.r]} não cabe nas medidas informadas.`);return}
  const velho=S,lista=novo?[]:S.it; if(novo)velho.ex={}; novo=false; wallAtual=0; S={...velho,...v,ab:ab.map(a=>({...a})),it:[]}; let fora=0;
  for(const i of lista){const p=P(i),N=nPar();if(p.y=='B'&&i.y==velho.B)i.y=S.B;else if(/[TM]/.test(p.y)){const T=Math.min(velho.H,velho.B+210);if(i.y==(p.y=='T'?T-p.h:T-80))i.y=yPad(p)}
    let ach=null; for(let n=0;n<N&&!ach;n++){const r=(Math.min(i.r,N-1)+n)%N,o=n||i.r>=N?off0(p):i.o,u=encaixar(p,i.w,r,i.u,o,i.y,i.k,0);if(u!=null)ach={r,u,o}} if(ach)S.it.push({...i,...ach});else fora++}
  if(sel&&!item())sel=null; $('dAmb').close(); gravar(); if(fora)aviso(`${fora} ${fora>1?'módulos não couberam e foram retirados':'módulo não coube e foi retirado'}. Use Desfazer para voltar.`) };
function exemplo(){ carregar({W:340,D:280,H:260,B:15,ab:[{t:'j',r:0,u:130,w:80,h:85,y:112},{t:'p',r:2,u:20,w:80,h:210,y:0}]});
  const F='Louro Freijó',a=(id,r,u,w,c)=>adicionar(id,{r,u,w,c,mudo:1});
  a('E36126A',0,0,60,F);a('AB153C8',0,60,60,'Branco');a('F08263D',0,120,90,'Branco');a('FOGAO',0,210,60);
  a('5B2F960',3,240,40,F);a('533FD99',0,75,50,F);a('ACF9A07',0,215,60,F);a('B4F367E',1,72,50,'Branco');a('C1B67D0',1,122,60,'Branco');a('IHQQ4YWX',1,60,90,F);a('F9BFA6A',1,60,60,'Branco'); sel=null; }
$('aEx').onclick=()=>{exemplo();$('dAmb').close();gravar()};
/* módulo especial */
const limpa=s=>[...String(s)].filter(c=>c.length==1&&c>=' ').join('').trim().slice(0,160);
let espItem=null;
$('sM').innerHTML=CAT.filter(p=>p.cat=='pers').map(p=>`<option value="${p.id}">${p.nome}</option>`).join('');
const espPadrao=()=>{const p=PROD[$('sM').value];$('sW').value=p.ws[0];$('sH').value=p.h;$('sD').value=p.d;$('sL').value=p.y=='T'?'T':'B'};
$('sM').onchange=espPadrao;
function abreEsp(i){ espItem=i?i.k:null; const p=i&&P(i),cat=i&&PROD[i.id].cat!='pers';
  $('sBase').hidden=!cat; $('sModelo').hidden=!!i; $('sLug').hidden=!!i; if(cat)$('sBase').textContent='Modelo de referência: '+PROD[i.id].nome;
  if(i){$('sW').value=i.w;$('sH').value=p.h;$('sD').value=p.d;$('sN').value=i.e?.n||''}else{$('sN').value='';espPadrao()}
  $('sOk').textContent=i?'Usar estas medidas':'Colocar no ambiente'; $('dEsp').showModal(); }
$('bEsp').onclick=()=>abreEsp();$('sX').onclick=()=>$('dEsp').close();
$('fEsp').onsubmit=ev=>{ ev.preventDefault(); const w=Math.round(+$('sW').value),h=Math.round(+$('sH').value),d=Math.round(+$('sD').value),n=limpa($('sN').value);
  if(h>S.H){aviso(`A parede tem ${S.H} cm de altura. Reduza a altura do módulo.`);return}
  if($('sM').value=='ESPOU'&&!espItem&&!n){aviso('Descreva como é o módulo para a fábrica entender.');$('sN').focus();return}
  if(!espItem){ const id=$('sM').value,l=$('sL').value=='T'?'T':PROD[id].y=='0'?'':'B'; if(adicionar(id,{w,e:{h,d,l,n}})){$('dEsp').close();aba('lado')} return }
  const i=S.it.find(x=>x.k==espItem); if(!i){$('dEsp').close();return} const y0=yPad(P(i)),e={h,d,l:i.e?.l||'',n},np=prodE(i.id,e,w); let y=i.y==y0?yPad(np):i.y; y=clamp(y,0,S.H-h);
  const v=encaixar(np,w,i.r,i.u,i.o,y,i.k,0); if(v==null){aviso('Não há espaço livre nesta parede para essas medidas.');return}
  Object.assign(i,{w,e,u:v,y}); $('dEsp').close(); gravar(); desenhaInsp(); };
/* código do projeto */
const b64=s=>btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
function codigo(){ const n=x=>Math.round(x*10)/10; return 'EMB1.'+b64([[S.W,S.D,S.H,S.B,...(S.pts||[]).flat()].join(','),S.ab.map(a=>[a.t,a.r,a.u,a.w,a.h,a.y].join(',')).join(';'),S.it.map(i=>[i.id,i.w,P(i).cores.indexOf(i.c),i.f,i.s,i.r,n(i.u),n(i.o),n(i.y),...(i.e?[i.e.h,i.e.d,i.e.l||'',encodeURIComponent(i.e.n||'')]:[])].join(',')).join(';'),Object.entries(S.ex).join(';')].join('|')); }
function decod(t){ const m=t.match(/EMB1\.([\w-]+)/); if(!m)return null; try{ const [a,b,c,d]=atob(m[1].replace(/-/g,'+').replace(/_/g,'/')).split('|'),N=x=>{const v=+x;if(!isFinite(v))throw 0;return v},[W,D,H,B,...xy]=a.split(',').map(N),L=(v,x,y)=>{if(v<x||v>y)throw 0;return v}; L(W,100,1200);L(D,100,1200);L(H,200,500);L(B,0,30); let k=1,pts; if(xy.length){if(xy.length%2)throw 0;pts=[];for(let i=0;i<xy.length;i+=2)pts.push([L(xy[i],0,1200),L(xy[i+1],0,1200)]);if(problema(pts)||area(pts)<0)throw 0} const R=(pts?.length||4)-1;
  return {W,D,H,B,...(pts?{pts}:{}),ab:b?b.split(';').map(x=>{const q=x.split(',');return{t:q[0]=='p'?'p':'j',r:L(N(q[1]),0,R)|0,u:N(q[2]),w:N(q[3]),h:N(q[4]),y:N(q[5])}}):[],
   it:c?c.split(';').map(x=>{const q=x.split(','),p=PROD[q[0]];const e=q[9]?{h:L(N(q[9]),5,400),d:L(N(q[10]),5,250),l:/^[BT]$/.test(q[11])?q[11]:'',n:limpa(decodeURIComponent(q[12]||''))}:null;if(!p||(e?!L(N(q[1]),5,400):!p.ws.includes(+q[1])))throw 0;return{...(e?{e}:{}),k:k++,id:p.id,w:+q[1],c:p.cores[+q[2]]||'',f:+q[3]?1:0,s:q[4]=='D'?'D':'E',r:L(N(q[5]),0,R)|0,u:N(q[6]),o:N(q[7]),y:N(q[8])}}):[],
   ex:d?Object.fromEntries(d.split(';').map(x=>x.split(',')).filter(q=>PROD[q[0]]).map(q=>[q[0],L(N(q[1]),1,99)|0])):{}} }catch(e){return null} }
const copiar=async(t,b)=>{try{await navigator.clipboard.writeText(t);const o=b.textContent;b.textContent='Copiado';setTimeout(()=>b.textContent=o,1800)}catch(e){aviso('Não foi possível copiar. Selecione o texto e copie.')}};
$('bCod').onclick=()=>{$('kC').value=codigo();$('kA').value='';$('dCod').showModal()};$('kX').onclick=()=>$('dCod').close();$('kCp').onclick=e=>copiar($('kC').value,e.target);
$('kAb').onclick=()=>{const o=decod($('kA').value);if(!o){aviso('Código não reconhecido. Copie o código inteiro, começando por EMB1.');return}carregar(o);$('dCod').close();gravar();aviso('Projeto aberto.')};
$('kNv').onclick=()=>{carregar({});$('dCod').close();gravar();abreAmb()};
/* envio */
let ped='';
$('eX').onclick=()=>$('dEnv').close();$('eV').onclick=()=>{$('fEnv').hidden=false;$('ePronto').hidden=true};
$('fEnv').onsubmit=e=>{ e.preventDefault(); const l=linhas(),falta=l.some(x=>x.un==null&&!x.p.esp),ne=nEsp(l);
  ped=[`*PEDIDO DE ORÇAMENTO EMBUTMÓVEIS*`,`Estimativa, não é orçamento definitivo`,``,`Cliente: ${$('cN').value.trim()}`,`Telefone: ${$('cT').value.trim()}`,`Entrega: ${$('cC').value.trim()}`,...($('cO').value.trim()?[`Obs.: ${$('cO').value.trim()}`]:[]),``,
   S.pts?`Ambiente desenhado: ${(area(S.pts)/1e4).toLocaleString('pt-BR',{maximumFractionDigits:1})} m², altura ${S.H} cm\nParedes (cm): ${par().map((w,r)=>LETRA[r]+' '+Math.round(w.L)).join(', ')}`:`Ambiente: ${S.W} x ${S.D} cm, altura ${S.H} cm`,``,...l.map(x=>`${x.q}x ${x.p.nome} [${x.p.esp?(x.p.cat=='pers'?'ESPECIAL':'ESPECIAL, ref. '+x.p.id):x.p.id}]${x.det?'\n   '+x.det:''}\n   ${x.p.esp?'R$ ? (valor a consultar)':x.un==null?'preço a confirmar':(x.q>1?R$(x.un)+' cada, ':'')+R$(x.un*x.q)}`),``,`*Total estimado: ${totTx(l)}*${falta?' + itens a confirmar':''}`,...(ne?[txEsp(ne)]:[]),`Sem frete e instalação. Preços da loja em ${DATA_PRECOS}.`,``,`Código do projeto:`,codigo()].join('\n').replace(/\u00a0/g,' ');
  $('previa').textContent=ped; $('eW').href=`https://wa.me/${WHATS_REPRESENTANTE}?text=${encodeURIComponent(ped)}`; $('eG').hidden=$('eW').href.length<6000; $('fEnv').hidden=true;$('ePronto').hidden=false; };
$('eC').onclick=e=>copiar(ped,e.target);$('eN').textContent=WHATS_REPRESENTANTE.replace(/^55(\d\d)(\d{5})(\d{4})$/,'($1) $2-$3');
/* início */
function iniciar(d){ let g=d&&d.S; if(!g)try{g=JSON.parse(localStorage.getItem('embut-projeto'))}catch(e){}
  if(g&&g.it&&g.it.every(i=>PROD[i.id])){carregar(g)}else{exemplo()} antes=foto(); if(d?.campos)for(const i in d.campos)if($(i))$(i).value=d.campos[i];
  ini3d(); if(!tres)vista='0'; catalogo(); if(tres){tres.tam();const ro=new ResizeObserver(()=>tres.tam());ro.observe($('palco'))} tudo(); if(!g){novo=true;abreAmb()} }
const hot=window.claude?.hot; hot?.snapshot?.(()=>({S,campos:Object.fromEntries(['cN','cT','cC','cO'].map(i=>[i,$(i).value]))}));
hot?.ready?hot.ready(iniciar):iniciar(hot?.data);
}
