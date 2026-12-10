import { useMemo, useState } from 'react'
import { FileQuestion } from 'lucide-react'
import { topics } from '../data/topics'
import { useAppStore } from '../store/useAppStore'
import { accuracyForTopic, questionCountTopic } from '../lib/analytics'
import { fmtDate } from '../lib/date'

const mmss=(s:number)=>`${Math.floor(s/60)}:${String(Math.round(s%60)).padStart(2,'0')}`

export function QuestionsPage(){
  const s=useAppStore(x=>x.data)
  const [discipline,setDiscipline]=useState('Todas')
  const disciplines=['Todas',...new Set(topics.map(t=>t.discipline))]
  const list=useMemo(()=>s.questionSessions.filter(q=>discipline==='Todas'||q.discipline===discipline).sort((a,b)=>(b.createdAt||b.date).localeCompare(a.createdAt||a.date)),[s.questionSessions,discipline])
  const practiced=[...new Set(s.questionSessions.map(q=>q.topicId))].map(id=>topics.find(t=>t.id===id)).filter(Boolean)
  return <div>
    <div className="page-heading"><div><span className="eyebrow">QUESTÕES</span><h1>Cada bloco que você resolveu.</h1><p>Registrados pelo tutor ao fim de cada sessão: acertos, tempo e origem das questões.</p></div></div>
    <article className="panel"><div className="panel-title"><div><span className="eyebrow">BLOCOS</span><h3>{list.length} bloco{list.length===1?'':'s'} • {list.reduce((a,q)=>a+q.total,0)} questões</h3></div><select value={discipline} onChange={e=>setDiscipline(e.target.value)}>{disciplines.map(d=><option key={d}>{d}</option>)}</select></div>
      <div className="table-wrap"><table><thead><tr><th>Data</th><th>Unidade</th><th>Origem</th><th>Acertos</th><th>%</th><th>Tempo</th><th>Média/questão</th></tr></thead><tbody>{list.map(q=><tr key={q.id}><td>{fmtDate(q.date)}</td><td>{q.topicTitle}<br/><small className="muted">{q.discipline}</small></td><td>{q.bank||'Lista própria'}</td><td>{q.correct}/{q.total}</td><td>{q.accuracy}%</td><td>{q.durationSeconds?mmss(q.durationSeconds):'—'}</td><td>{q.durationSeconds&&q.total?mmss(q.durationSeconds/q.total):'—'}</td></tr>)}</tbody></table></div>
      {!list.length&&<div className="empty-state"><FileQuestion/> Nenhum bloco ainda. Depois de cada lista, o tutor registra o resultado aqui.</div>}
    </article>
    {practiced.length>0&&<article className="panel" style={{marginTop:16}}><span className="eyebrow">POR UNIDADE</span><h3>Acumulado nas unidades praticadas</h3><div className="review-list">{practiced.map(t=><div className="review-row" key={t!.id}><div><b>{t!.title}</b><small>{t!.discipline} • {t!.group}</small></div><span>{questionCountTopic(s,t!.id)} questões • {accuracyForTopic(s,t!.id)}%</span></div>)}</div></article>}
  </div>
}
