import { useMemo } from 'react'
import { NotebookPen } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'
import { topics } from '../data/topics'
import { fmtDate, fmtDuration } from '../lib/date'

type Entry={date:string;kind:'nota'|'questoes'|'redacao'|'simulado';title:string;detail:string;text?:string}

// Diário: linha do tempo de tudo o que o tutor registrou, com as notas de cada sessão.
export function HistoryPage(){
  const s=useAppStore(x=>x.data)
  const days=useMemo(()=>{
    const e:Entry[]=[
      ...s.tutorNotes.map(n=>({date:n.date,kind:'nota' as const,title:n.title,detail:(n.topicIds||[]).map(id=>topics.find(t=>t.id===id)?.title).filter(Boolean).join(' • '),text:n.text})),
      ...s.questionSessions.map(q=>({date:q.date,kind:'questoes' as const,title:q.topicTitle,detail:`${q.correct}/${q.total} (${q.accuracy}%)${q.durationSeconds?` • ${fmtDuration(q.durationSeconds)}`:''}${q.bank&&q.bank!=='Lista própria'?` • ${q.bank}`:''}`})),
      ...s.discursives.map(d=>({date:d.date,kind:'redacao' as const,title:`Redação: ${d.theme}`,detail:d.score===null?'sem nota':`nota ${String(d.score).replace('.',',')}/${d.maxScore}`})),
      ...s.simulations.map(x=>({date:x.date,kind:'simulado' as const,title:x.name||'Simulado',detail:`${x.percent}%`})),
    ]
    const by=new Map<string,Entry[]>();for(const x of e){by.set(x.date,[...(by.get(x.date)||[]),x])}
    return [...by.entries()].sort((a,b)=>b[0].localeCompare(a[0]))
  },[s])
  const label={nota:'Nota do tutor',questoes:'Questões',redacao:'Redação',simulado:'Simulado'}
  return <div><div className="page-heading"><div><span className="eyebrow">DIÁRIO</span><h1>O caminho até aqui, dia a dia.</h1><p>Cada sessão com o tutor: o que foi feito, como foi e o que ficou combinado.</p></div></div>
    {days.map(([date,items])=><article className="panel diary-day" key={date}><span className="eyebrow">{fmtDate(date)}</span>
      {items.sort((a,b)=>a.kind==='nota'?-1:b.kind==='nota'?1:0).map((x,i)=><div className={`diary-item diary-${x.kind}`} key={i}><small>{label[x.kind]}</small><b>{x.title}</b>{x.detail&&<span>{x.detail}</span>}{x.text&&<p>{x.text}</p>}</div>)}
    </article>)}
    {!days.length&&<div className="empty-state nb-empty-big"><img src={import.meta.env.BASE_URL+'img/vazio.webp'} alt="" aria-hidden="true"/><p>O diário começa na primeira sessão com o tutor.</p></div>}
  </div>
}
