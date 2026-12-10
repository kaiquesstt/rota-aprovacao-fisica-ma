import { useMemo, useState } from 'react'
import { PenLine } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'
import { fmtDate } from '../lib/date'
import type { DiscursiveRecord } from '../types'

// Edital Seduc-MA, capítulo 10: redação dissertativo-argumentativa, 20 a 30 linhas, nota de 0 a 10,
// eliminado abaixo de 6,00. Os treinos são escritos na conversa e corrigidos e registrados pelo tutor.
const fmt=(x:number)=>String(Math.round(x*100)/100).replace('.',',')

function Entry({d}:{d:DiscursiveRecord}){
  const [open,setOpen]=useState(false)
  return <article className="disc-entry">
    <button className="disc-entry-head" onClick={()=>setOpen(o=>!o)} aria-expanded={open}>
      <div><b>{d.theme}</b><small>{fmtDate(d.date)} • {d.lines} linhas</small></div>
      <span className={`disc-score ${d.score===null?'pending':d.score/d.maxScore>=.6?'good':'warn'}`}>{d.score===null?'Sem nota':`${fmt(d.score)}/${d.maxScore}`}</span>
    </button>
    {open&&<div className="disc-entry-body">
      {d.feedback&&<><span className="eyebrow">CORREÇÃO DO TUTOR</span><p className="disc-text">{d.feedback}</p></>}
      {d.prompt&&<><span className="eyebrow">PROPOSTA</span><p className="disc-text">{d.prompt}</p></>}
      {d.answer&&<><span className="eyebrow">REDAÇÃO</span><p className="disc-text">{d.answer}</p></>}
      {d.notes&&<><span className="eyebrow">OBSERVAÇÕES</span><p className="disc-text">{d.notes}</p></>}
    </div>}
  </article>
}

export function DiscursivePage(){
  const s=useAppStore(x=>x.data)
  const list=[...s.discursives].sort((a,b)=>b.date.localeCompare(a.date))
  const scored=list.filter(d=>d.score!==null)
  const avg=useMemo(()=>scored.length?scored.reduce((a,d)=>a+(d.score as number)/d.maxScore*10,0)/scored.length:null,[scored])
  return <div>
    <div className="page-heading"><div><span className="eyebrow">REDAÇÃO</span><h1>Treinos de redação FCC.</h1><p>Texto dissertativo-argumentativo sobre tema de interesse geral, com 20 a 30 linhas. Nota de 0 a 10: até 7 pontos pelo tema e 3 pela norma-padrão. Você escreve na conversa; o tutor corrige pela grade do edital e registra aqui.</p></div></div>
    <div className="metric-row compact">
      <div className="metric-card"><div className="metric-icon"><PenLine/></div><div><small>Redações</small><strong>{list.length}</strong><span>{scored.length} com nota</span></div></div>
      <div className="metric-card"><div className="metric-icon"><PenLine/></div><div><small>Média</small><strong>{avg===null?'—':fmt(avg)}</strong><span>de 10</span></div></div>
      <div className="metric-card"><div className="metric-icon"><PenLine/></div><div><small>Mínimo do edital</small><strong>6 de 10</strong><span>abaixo disso, eliminado</span></div></div>
    </div>
    <section className="panel"><div className="panel-title"><div><span className="eyebrow">HISTÓRICO</span><h3>Redações registradas</h3></div></div>
      <div className="disc-list">{list.map(d=><Entry key={d.id} d={d}/>)}</div>
      {!list.length&&<div className="empty-state">Nenhuma redação ainda. Peça ao tutor uma proposta no estilo FCC.</div>}
    </section>
  </div>
}
