'use strict';
(() => {
 const mods=Array.isArray(window.OFICINA_MODULOS)?window.OFICINA_MODULOS:[];
 const config=window.OFICINA_LINKS||{};
 const plans=window.OFICINA_PLANOS||{};
 const labs=window.OFICINA_CASOS||{};
 const groups=[...new Set(mods.map(m=>m.eixo))];
 const $=s=>document.querySelector(s);
 const storageKey='oficina-aprende:estudo:v1';
 let completed=new Set(), activeGroup='Todos', currentModule=null, timeout;
 try{const saved=JSON.parse(localStorage.getItem(storageKey)||'[]');if(Array.isArray(saved))completed=new Set(saved.filter(id=>mods.some(m=>m.id===id)));}catch{}
 const escape=s=>String(s??'').replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v]));
 const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 function externalLink(url,types){
  try{const u=new URL(String(url||''));if(u.protocol!=='https:')return '';
   if(types==='form'){
    if(u.hostname==='forms.gle'&&/^\/[A-Za-z0-9_-]+\/?$/.test(u.pathname))return u.href;
    if(u.hostname==='docs.google.com'&&/^\/forms\/d\/(?:e\/)?[A-Za-z0-9_-]+\/viewform\/?$/.test(u.pathname))return u.href;
    return '';
   }
   if(types==='guide')return u.hostname==='docs.google.com'&&/^\/spreadsheets\/d\//.test(u.pathname)?u.href:'';
   return u.href;
  }catch{return '';}
 }
 function formLink(id){return externalLink(config.formularios?.[id],'form');}
 function save(){
  try{localStorage.setItem(storageKey,JSON.stringify([...completed]));return true;}catch{return false;}
 }
 function notify(message){
  const toast=$('#toast');toast.textContent=message;toast.hidden=false;clearTimeout(timeout);timeout=setTimeout(()=>toast.hidden=true,3200);
 }
 function updateProgress(){
  const n=completed.size,total=mods.length,p=total?n/total*100:0;
  $('#ring-count').textContent=n;
  $('#nav-count').textContent=n+'/'+total;
  $('#progress-ring').style.setProperty('--progress',p+'%');
  $('#progress-ring').setAttribute('aria-label',n+' de '+total+' módulos marcados como estudados');
  $('#progress-title').textContent=n===0?'Comece sua jornada':n===total?'Trilha estudada!':'Continue sua jornada';
  $('#progress-copy').textContent=n===total?'Você marcou todos os temas. Retome os estudos sempre que precisar.':'Marque os módulos estudados e acompanhe seu ritmo neste dispositivo.';
  $('#continue-btn').innerHTML=(n===0?'Iniciar primeiro módulo':n===total?'Revisar módulos':'Continuar estudando')+' <span aria-hidden="true">→</span>';
 }
 function filterUI(){
  $('#group-filters').innerHTML=['Todos',...groups].map(g=>'<button type="button" class="filter-btn" data-group="'+escape(g)+'" aria-pressed="'+String(g===activeGroup)+'">'+escape(g)+'</button>').join('');
 }
 function renderCatalog(){
  const query=norm($('#search').value),pending=$('#pending-only').checked;
  const filtered=mods.filter(m=>(activeGroup==='Todos'||activeGroup===m.eixo)&&(!pending||!completed.has(m.id))&&(!query||norm([m.id,m.titulo,m.eixo,m.objetivo,m.abertura,...m.teoria,...m.refs,m.exemplo,plans[m.id]?.curso,plans[m.id]?.titulo,plans[m.id]?.conceitos,JSON.stringify(labs[m.id]||{})].join(' ')).includes(query)));
  $('#result-count').textContent=filtered.length+' '+(filtered.length===1?'módulo':'módulos');
  $('#empty-state').hidden=filtered.length!==0;
  $('#catalog-list').innerHTML=groups.map(g=>{
   const list=filtered.filter(m=>m.eixo===g);if(!list.length)return '';
   return '<section class="group" data-group="'+escape(g)+'"><div class="group-head"><span class="group-label" aria-hidden="true"></span><h3>'+escape(g)+'</h3><small>'+list.length+' '+(list.length===1?'tema':'temas')+'</small></div><div class="card-grid">'+list.map(m=>{
      const done=completed.has(m.id),link=formLink(m.id);
      return '<article class="module-card"><div class="card-top"><span class="module-id">Módulo '+escape(m.id)+'</span><span class="card-state'+(done?' done':'')+'">'+(done?'Estudado':link?'Formulário disponível':'Conteúdo de estudo')+'</span></div><h4>'+escape(m.titulo)+'</h4><p>'+escape(m.objetivo)+'</p><div class="card-bottom"><span>'+escape(m.tempo)+' · '+(labs[m.id]?'Estudo de casos':'Plano de aula')+'</span><a href="#modulo-'+escape(m.id)+'" aria-label="Estudar '+escape(m.titulo)+'">'+(done?'Revisar':'Estudar módulo')+'</a></div></article>';
   }).join('')+'</div></section>';
  }).join('');
 }
 function refHtml(ref){
  const m=String(ref).match(/^(.*?)(https:\/\/[^\s]+)$/);
  if(!m)return escape(ref);
  const url=externalLink(m[2],'reference');
  if(!url)return escape(ref);
  const label=m[1].replace(/[:\s]+$/,'');
  return '<a href="'+escape(url)+'" target="_blank" rel="noopener noreferrer">'+escape(label||url)+' ↗</a>';
 }
 function planHtml(m,p){
  if(!p)return '';
  const facts=[['Público e duração',p.publico],['Pré-requisitos',p.pre],['Conceitos',p.conceitos],['Recursos',p.recursos]];
  const sections=[['Objetivo de aprendizagem',p.objetivo],['Por que esta abordagem?',p.justificativa]];
  const closing=[['Produto ou evidência final',p.produto],['Meta observável',p.meta],['Avaliação e feedback',p.avaliacao],['Mediação e inclusão',p.apoio],['Aplicação no mundo do trabalho',p.mercado],['Conexão com o cotidiano',p.cotidiano],['Atividade bônus',p.bonus]];
  let start=0;
  const block=([t,v])=>'<section class="plan-block"><h3>'+escape(t)+'</h3><p>'+escape(v)+'</p></section>';
  return '<article class="lesson-block plan-card" id="plano-aula"><div class="plan-label">PLANO DE AULA + ROTEIRO PRÁTICO</div><h2 class="plan-title">'+escape(p.titulo)+'</h2><p class="plan-source"><strong>Ementa de referência:</strong> '+escape(p.curso)+' · '+escape(p.encontro)+'</p><p>Exemplo adaptado à formação docente. Ajuste ao público, recursos e tempo disponíveis.</p>'+
   '<div class="plan-meta-row"><span>'+escape(p.publico)+'</span><span>'+escape(m.titulo)+'</span></div><dl class="plan-facts">'+facts.map(([k,v])=>'<div><dt>'+escape(k)+'</dt><dd>'+escape(v)+'</dd></div>').join('')+'</dl>'+
   sections.map(block).join('')+'<section class="plan-block"><h3>Roteiro de aula — '+p.etapas.reduce((n,e)=>n+e.min,0)+' minutos</h3><ol class="plan-timeline">'+p.etapas.map(e=>{const from=start;start+=e.min;return '<li class="plan-step"><span class="minutes">'+escape(e.min)+'<br>min</span><h4>'+escape(e.nome)+'</h4><div class="plan-time">Minutos '+from+'–'+start+'</div><p><b>Professor:</b> '+escape(e.docente)+'</p><p><b>Estudantes:</b> '+escape(e.estudante)+'</p><p><b>Evidência:</b> '+escape(e.evidencia)+'</p></li>';}).join('')+'</ol></section>'+
   closing.map(block).join('')+'<section class="plan-block"><h3>Fundamentação para o professor</h3><ul>'+m.refs.map(ref=>'<li>'+refHtml(ref)+'</li>').join('')+'</ul></section><p class="plan-note">Referência curricular: ementas de janeiro de 2027, autoria de Karina Pierroti. Plano ilustrativo adaptado; não representa uma oferta oficial ou cronograma confirmado. Reavalie acessibilidade, materiais e segurança da aula.</p>'+
   '<div class="plan-actions"><button type="button" id="copy-plan" class="button outline">Copiar plano</button><button type="button" id="print-plan" class="button primary">Imprimir / salvar PDF</button></div></article>';
 }
 function planText(m,p){
  const headings=[['Ementa',p.curso+' — '+p.encontro],['Público e duração',p.publico],['Pré-requisitos',p.pre],['Conceitos',p.conceitos],['Objetivo',p.objetivo],['Metodologia e justificativa',p.justificativa],['Recursos',p.recursos]];
  return ['OFICINA APRENDE | Oficina do Parque',m.titulo+' — '+p.titulo,'','Exemplo de planejamento adaptado das ementas de janeiro de 2027 (Karina Pierroti).',...headings.map(([k,v])=>k+': '+v),'','ROTEIRO',...p.etapas.flatMap(e=>[e.min+' min — '+e.nome,'Professor: '+e.docente,'Estudantes: '+e.estudante,'Evidência: '+e.evidencia,'']),...([['Produto final',p.produto],['Meta observável',p.meta],['Avaliação',p.avaliacao],['Mediação e inclusão',p.apoio],['Mercado de trabalho',p.mercado],['Cotidiano',p.cotidiano],['Bônus',p.bonus]].map(([k,v])=>k+': '+v)),'','Referências:',...m.refs].join('\n');
 }
 function caseHtml(m,lab){
  if(!lab)return '';
  const list=items=>'<ul>'+items.map(v=>'<li>'+escape(v)+'</li>').join('')+'</ul>';
  return '<article class="lesson-block case-lab" id="estudos-caso"><div class="plan-label">LABORATÓRIO DE CASOS</div><h2>'+escape(lab.titulo)+'</h2><p>'+escape(lab.intro)+'</p><p class="case-instruction">Leia a situação e discuta as perguntas antes de consultar os caminhos. Não há uma conduta universal: adapte a resposta ao contexto, à escuta dos envolvidos e aos protocolos institucionais.</p>'+
  lab.casos.map((c,i)=>'<section class="case-card"><h3>'+escape(c.titulo)+'</h3><p>'+escape(c.situacao)+'</p><h4>Para refletir e discutir</h4>'+list(c.perguntas)+'<details><summary>Explorar caminhos de intervenção</summary><div class="case-paths"><h4>Possibilidades de ação</h4>'+list(c.caminhos)+'<h4>O que evitar</h4><p>'+escape(c.evitar)+'</p><h4>Como acompanhar</h4><p>'+escape(c.acompanhar)+'</p></div></details></section>').join('')+
  '<p class="plan-note">Casos fictícios inspirados nas práticas e ementas da Oficina Aprende. Não inclua informações identificáveis de pessoas reais. Este material de discussão não constitui gabarito do formulário.</p><div class="plan-actions"><button id="copy-plan" type="button" class="button outline">Copiar casos</button><button id="print-plan" type="button" class="button primary">Imprimir / salvar PDF</button></div></article>';
 }
 function caseText(m,lab){
  return ['OFICINA APRENDE | Oficina do Parque',m.titulo+' — '+lab.titulo,lab.intro,'',...lab.casos.flatMap(c=>[c.titulo,c.situacao,'','Para discutir:',...c.perguntas.map(x=>'• '+x),'','Possibilidades de ação:',...c.caminhos.map(x=>'• '+x),'O que evitar: '+c.evitar,'Como acompanhar: '+c.acompanhar,'']),'Casos fictícios; não constituem gabarito.','Referências:',...m.refs].join('\n');
 }
 function renderDetail(m){
  const i=mods.indexOf(m),prev=mods[i-1],next=mods[i+1],link=formLink(m.id),guide=externalLink(config.guia,'guide'),done=completed.has(m.id),plan=plans[m.id],lab=labs[m.id];
  $('#module-content').innerHTML=
  '<header class="detail-header"><div class="detail-tag">Módulo '+escape(m.id)+' · '+escape(m.eixo)+'</div><h1>'+escape(m.titulo)+'</h1><p>'+escape(m.objetivo)+'</p><div class="detail-meta"><span>◷ '+escape(m.tempo)+'</span><span>Estudo individual</span><span>Devolutiva formativa</span></div></header>'+
  '<div class="detail-layout"><div class="lesson">'+
  '<article class="lesson-block scenario"><div class="eyebrow">CONEXÃO COM A PRÁTICA</div><h2>Antes de estudar, pense.</h2><p>'+escape(m.abertura)+'</p></article>'+
  '<article class="lesson-block"><h2>Estudo orientado</h2>'+m.teoria.map((t,n)=>'<h3>'+['Compreenda o conceito','Da teoria à mediação','Evidências e cuidados'][n]+'</h3><p>'+escape(t)+'</p>').join('')+'</article>'+
  '<article class="lesson-block"><h2>Exemplo de aplicação</h2><p>'+escape(m.exemplo)+'</p></article>'+
  (lab?caseHtml(m,lab):planHtml(m,plan))+
  '<article class="lesson-block"><h2>'+(lab?'Transfira para sua atuação':'Laboratório de aplicação')+'</h2><p>'+escape(m.pratica)+'</p><h3>Antes de concluir, confira:</h3><ul>'+m.criterios.map(x=>'<li>'+escape(x)+'</li>').join('')+'</ul></article>'+
  '<article class="lesson-block"><h2>Referências para aprofundamento</h2><ul>'+m.refs.map(r=>'<li>'+refHtml(r)+'</li>').join('')+'</ul></article>'+
  '</div><aside class="detail-sidebar" aria-label="Ações do módulo"><div class="side-panel"><h3>Pratique e receba sua devolutiva</h3><p>Após estudar, abra o formulário para responder aos cenários e registrar sua proposta de aplicação.</p>'+
  (link?'<a class="button primary available" href="'+escape(link)+'" target="_blank" rel="noopener noreferrer">Responder formulário ↗</a>':'<button class="button" disabled>Formulário ainda não vinculado</button><p style="margin-top:10px">O conteúdo de estudo já está disponível. A coordenação disponibilizará o link do formulário.</p>')+
  ((plan||lab)?'<button type="button" id="jump-plan" class="button outline plan-jump">'+(lab?'Ver estudos de caso':'Ver plano de aula')+' ↓</button>':'')+
  (guide?'<a class="text-link" href="'+escape(guide)+'" target="_blank" rel="noopener noreferrer">Consultar guia de acesso ↗</a>':'')+
  '</div><div class="side-panel"><h3>Seu acompanhamento</h3><p>Marque este módulo como estudado. O registro fica neste navegador e não substitui o envio do formulário.</p><button type="button" id="toggle-studied" class="button outline'+(done?' studied':'')+'" aria-pressed="'+done+'">'+(done?'✓ Estudado — desfazer':'Marcar como estudado')+'</button></div></aside></div>'+
  '<div class="nextprev">'+(prev?'<a href="#modulo-'+prev.id+'">← '+escape(prev.titulo)+'</a>':'<a href="#trilha">← Todos os módulos</a>')+(next?'<a href="#modulo-'+next.id+'">'+escape(next.titulo)+' →</a>':'<a href="#trilha">Voltar à trilha →</a>')+'</div>';
  if(plan||lab){
   $('#jump-plan').addEventListener('click',()=>document.getElementById(lab?'estudos-caso':'plano-aula').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));
   $('#print-plan').addEventListener('click',()=>{const closed=[...document.querySelectorAll('.case-lab details:not([open])')];closed.forEach(d=>d.open=true);window.print();closed.forEach(d=>d.open=false);});
   $('#copy-plan').addEventListener('click',async()=>{
    const value=lab?caseText(m,lab):planText(m,plan);
    const copied=lab?'Casos copiados.':'Plano copiado para edição.';
    try{if(!navigator.clipboard?.writeText)throw Error('clipboard');await navigator.clipboard.writeText(value);notify(copied);}
    catch{const t=document.createElement('textarea');t.value=value;t.setAttribute('readonly','');t.style.position='fixed';t.style.opacity='0';document.body.appendChild(t);t.select();const success=document.execCommand('copy');t.remove();notify(success?copied:'Não foi possível copiar. Selecione o texto ou use Imprimir / salvar PDF.');}
   });
  }
  $('#toggle-studied').addEventListener('click',()=>{
   if(completed.has(m.id))completed.delete(m.id);else completed.add(m.id);
   const stored=save();updateProgress();renderCatalog();
   const b=$('#toggle-studied'),isDone=completed.has(m.id);b.classList.toggle('studied',isDone);b.setAttribute('aria-pressed',String(isDone));b.textContent=isDone?'✓ Estudado — desfazer':'Marcar como estudado';
   notify(stored?(isDone?'Módulo marcado como estudado.':'Marcação removida.'):'Progresso alterado apenas nesta sessão; o navegador não permitiu salvá-lo.');
  });
 }
 function route(){
  const hash=location.hash.slice(1)||'inicio';
  const id=hash.startsWith('modulo-')?hash.slice(7):'';
  const m=mods.find(x=>x.id===id);
  if(m){currentModule=m.id;$('#home-view').hidden=true;$('#detail-view').hidden=false;renderDetail(m);document.title=m.titulo+' | Oficina Aprende';window.scrollTo(0,0);$('#conteudo').focus({preventScroll:true});}
  else{
   const wasDetail=currentModule!==null;currentModule=null;$('#home-view').hidden=false;$('#detail-view').hidden=true;renderCatalog();document.title='Oficina Aprende | Oficina do Parque';
   const section=['inicio','trilha','como-funciona','meu-percurso','conteudo'].includes(hash)?hash:'inicio';
   if(wasDetail||hash!=='inicio')requestAnimationFrame(()=>document.getElementById(section)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'}));
   else window.scrollTo(0,0);
  }
  document.querySelectorAll('[data-nav]').forEach(a=>{const active=a.dataset.nav===(m?'trilha':hash);a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});
 }
 $('#group-filters').addEventListener('click',e=>{const b=e.target.closest('button[data-group]');if(!b)return;activeGroup=b.dataset.group;filterUI();renderCatalog();});
 $('#search').addEventListener('input',renderCatalog);
 $('#pending-only').addEventListener('change',renderCatalog);
 $('#clear-filters').addEventListener('click',()=>{activeGroup='Todos';$('#search').value='';$('#pending-only').checked=false;filterUI();renderCatalog();$('#search').focus();});
 $('#progress-nav').addEventListener('click',()=>{if(location.hash==='#meu-percurso')$('#meu-percurso').scrollIntoView({behavior:'smooth'});else location.hash='meu-percurso';});
 $('#continue-btn').addEventListener('click',()=>{const m=mods.find(x=>!completed.has(x.id));location.hash=m?'modulo-'+m.id:'trilha';});
 window.addEventListener('hashchange',route);
 filterUI();updateProgress();renderCatalog();route();
})();
