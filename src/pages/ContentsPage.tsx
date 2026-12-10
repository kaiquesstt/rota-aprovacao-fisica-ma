import { useEffect, useMemo, useState } from 'react'
import { BarChart3, BookOpen, CheckCircle2, Clock3, Eye, EyeOff, FileQuestion, Search, Star } from 'lucide-react'
import { topics } from '../data/topics'
import { useAppStore } from '../store/useAppStore'
import { accuracyForTopic, getProgress, questionCountTopic, topicVisualScore } from '../lib/analytics'
import type { PageId, TopicStatus } from '../types'
import { studyRequest } from '../lib/tutor'
import { ORIGIN_LABEL, STATUS_LABEL } from '../lib/status'
import { INCIDENCE_LABEL, topicWeight } from '../data/topics'

const statusLabel=STATUS_LABEL
const actionLabel:Record<TopicStatus,string>={nao_iniciado:'Pedir ao tutor',estudando:'Pedir ao tutor',revisando:'Pedir revisão',dominado:'Pedir revisão'}
const allStatuses:TopicStatus[]=['nao_iniciado','estudando','revisando','dominado']

export function ContentsPage({go}:{go:(p:PageId)=>void}){
  const s=useAppStore(x=>x.data)
  const initialQuery=typeof sessionStorage!=='undefined'?(sessionStorage.getItem('rota-content-query')||''):''
  const [query,setQuery]=useState(initialQuery),[discipline,setDiscipline]=useState('Todos')
  const [hidden,setHidden]=useState<Set<TopicStatus>>(new Set())
  const [selectedGroup,setSelectedGroup]=useState('Mecânica')
  useEffect(()=>{if(initialQuery)sessionStorage.removeItem('rota-content-query')},[])
  const disciplines=['Todos',...new Set(topics.map(t=>t.discipline))]
  const visible=(st:TopicStatus)=>!hidden.has(st)
  const toggleStatus=(st:TopicStatus)=>setHidden(prev=>{const n=new Set(prev);n.has(st)?n.delete(st):n.add(st);return n})
  const filtered=topics.filter(t=>(discipline==='Todos'||t.discipline===discipline)&&visible(getProgress(s,t.id).status)&&(!query||`${t.title} ${t.group} ${t.officialItem}`.toLowerCase().includes(query.toLowerCase())))
  const groups=useMemo(()=>[...new Set(filtered.map(t=>t.group))].map(group=>{const all=topics.filter(t=>t.group===group),view=filtered.filter(t=>t.group===group),counts={nao_iniciado:0,estudando:0,revisando:0,dominado:0} as Record<TopicStatus,number>;all.forEach(t=>counts[getProgress(s,t.id).status]++);return {group,all,view,counts,score:Math.round(all.reduce((a,t)=>a+topicVisualScore(s,t),0)/Math.max(1,all.length)),discipline:all[0]?.discipline||''}}),[filtered,s])
  const selected=groups.find(g=>g.group===selectedGroup)||groups[0]
  const groupTopics=selected?.view||[]
  return <div className="content-page">
    <div className="page-heading"><div><span className="eyebrow">CENTRO DO CONTEÚDO</span><h1>O edital como um mapa visual de estudo.</h1><p>O status de cada unidade é definido nas sessões com o tutor. Os botões copiam um pedido para colar na conversa.</p></div></div>
    <div className="content-toolbar-big"><label><Search size={18}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar tema, por exemplo: Leis de Newton..."/></label><select value={discipline} onChange={e=>setDiscipline(e.target.value)}>{disciplines.map(d=><option key={d}>{d}</option>)}</select><button className={`hide-dominated ${hidden.has('dominado')?'active':''}`} onClick={()=>toggleStatus('dominado')}>{hidden.has('dominado')?<Eye size={17}/>:<EyeOff size={17}/>} {hidden.has('dominado')?'Mostrar dominados':'Ocultar dominados'}</button></div>
    <div className="visibility-panel"><div><span className="eyebrow">VISIBILIDADE</span><b>Mostrar no mapa</b></div><div className="visibility-chips">{allStatuses.map(st=><button key={st} className={`visibility-chip ${st} ${visible(st)?'on':'off'}`} onClick={()=>toggleStatus(st)}>{visible(st)?<Eye size={15}/>:<EyeOff size={15}/>}<span>{statusLabel[st]}</span><b>{topics.filter(t=>getProgress(s,t.id).status===st).length}</b></button>)}</div><button className="text-btn" onClick={()=>setHidden(new Set())}>Mostrar tudo</button></div>
    <div className="content-workspace">
      <section className="group-cards"><div className="section-caption"><BookOpen size={19}/><b>Áreas e blocos do edital</b><span>{groups.length} grupos • {filtered.length} conteúdos visíveis</span></div><div className="group-grid">{groups.map(g=><button key={g.group} className={`group-card ${selected?.group===g.group?'selected':''} ${g.counts.dominado===g.all.length?'complete':''}`} onClick={()=>setSelectedGroup(g.group)}><div className="group-card-head"><div className="group-symbol">{g.counts.dominado===g.all.length?<CheckCircle2 size={22}/>:g.group.slice(0,1)}</div><div><strong>{g.group}</strong><small>{g.discipline}</small></div><Star size={15}/></div><div className="group-progress"><span style={{width:`${g.score}%`}}></span></div><div className="group-card-meta"><b>{g.counts.dominado===g.all.length?'Dominado • 100%':`${g.score}%`}</b><span>{g.all.reduce((a,t)=>a+topicWeight(t),0).toFixed(1).replace('.',',')} pt de 80 • {g.all.length} unid.</span></div><div className="status-mini"><i className="dom"></i>{g.counts.dominado}<i className="rev"></i>{g.counts.revisando}<i className="est"></i>{g.counts.estudando}<i className="new"></i>{g.counts.nao_iniciado}</div></button>)}</div>{!groups.length&&<div className="empty-state rich-empty"><EyeOff size={34}/><strong>Nenhum conteúdo visível</strong><span>Reative algum status ou limpe a busca para voltar a visualizar o mapa.</span><button className="secondary" onClick={()=>{setHidden(new Set());setQuery('')}}>Mostrar todos os conteúdos</button></div>}</section>
      {selected&&<aside className="content-detail"><div className="detail-head"><div><span className="eyebrow">{selected.discipline||'CONTEÚDOS'}</span><h2>{selected.group}</h2><p>{new Set(selected.all.map(t=>t.officialItem)).size} itens do edital • {selected.all.length} unidades • {selected.view.length} visíveis • progresso médio {selected.score}%</p></div><div className="detail-score">{selected.score}%</div></div>
        <div className="detail-tabs"><button className="active">Conteúdo</button><button onClick={()=>go('questions')}>Questões</button><button onClick={()=>go('performance')}>Desempenho</button></div>
        <div className="item-list">{[...new Set(groupTopics.map(t=>t.officialItem))].sort((a,b)=>(groupTopics.find(t=>t.officialItem===b)!.incidence)-(groupTopics.find(t=>t.officialItem===a)!.incidence)).map(item=>{const its=groupTopics.filter(t=>t.officialItem===item),all=topics.filter(t=>t.group===selected.group&&t.officialItem===item),dom=all.filter(t=>getProgress(s,t.id).status==='dominado').length,avg=Math.round(all.reduce((a,t)=>a+topicVisualScore(s,t),0)/Math.max(1,all.length));return <section className={`item-block ${dom===all.length?'complete':''}`} key={item}><header className="item-head"><div><span className="eyebrow">ITEM DO EDITAL <span className={`inc-pill inc-${its[0].incidence}`}>Incidência {INCIDENCE_LABEL[its[0].incidence].toLowerCase()}</span></span><h4>{item}</h4></div><div className="item-meta"><b>{dom}/{all.length}</b><small>dominadas</small></div></header><div className="item-progress"><span style={{width:`${avg}%`}}></span></div><div className="micro-list">{its.map(t=>{const p=getProgress(s,t.id),acc=accuracyForTopic(s,t.id),count=questionCountTopic(s,t.id);return <article className={`micro-card status-${p.status}`} key={t.id}><div className="micro-main"><div className="micro-title"><strong>{t.title}</strong><span className={`status-pill ${p.status}`}>{statusLabel[p.status]}</span></div><div className="micro-stats"><span title="Pontos esperados na nota objetiva (de 80)"><Star size={13}/>{topicWeight(t).toFixed(2).replace('.',',')} pt</span>{p.status!=='nao_iniciado'&&p.origin&&<span>{ORIGIN_LABEL[p.origin]}</span>}<span><FileQuestion size={13}/>{count} questões</span><span><BarChart3 size={13}/>{acc===null?'sem dados':`${acc}% acertos`}</span></div><div className="micro-progress"><span style={{width:`${topicVisualScore(s,t)}%`}}></span></div></div><div className="micro-actions"><button title="Copia um pedido para colar na conversa com o tutor" onClick={()=>studyRequest(t)}>{actionLabel[p.status]}</button></div></article>})}</div></section>})}</div>
      </aside>}
    </div>
  </div>
}
