import { useState } from 'react'
import { CheckCircle2, CircleAlert, ClipboardCopy } from 'lucide-react'
import { reviewErrorRequest } from '../lib/tutor'
import { topics } from '../data/topics'
import { useAppStore } from '../store/useAppStore'
import { fmtDate } from '../lib/date'
import type { PageId } from '../types'

const REASONS=['Erro conceitual','Erro de cálculo','Interpretação','Fórmula esquecida','Distração']
type Filter='abertos'|'resolvidos'|'todos'

export function ErrorsPage(_:{go:(p:PageId)=>void}){
  const s=useAppStore(x=>x.data)
  const [filter,setFilter]=useState<Filter>('abertos'),[reason,setReason]=useState('')
  const open=s.errors.filter(e=>!e.resolved)
  const byReason=[...new Set([...REASONS,...s.errors.map(e=>e.reason||'Sem causa')])].map(r=>({r,n:open.filter(e=>(e.reason||'Sem causa')===r).length})).filter(x=>x.n>0).sort((a,b)=>b.n-a.n)
  const maxN=Math.max(1,...byReason.map(x=>x.n))
  const byDisc=[...new Set(open.map(e=>topics.find(t=>t.id===e.topicId)?.discipline||'Outro'))].map(d=>({d,n:open.filter(e=>(topics.find(t=>t.id===e.topicId)?.discipline||'Outro')===d).length})).sort((a,b)=>b.n-a.n)
  // Erros que se repetem: mesmo conceito (ou mesma unidade, quando o tutor não indicou conceito)
  const recurring=[...s.errors.reduce((m,e)=>{const k=e.concept||topics.find(t=>t.id===e.topicId)?.title||e.title||'?';const r=m.get(k)||{k,n:0,open:0,causes:new Set<string>(),last:''};r.n++;if(!e.resolved)r.open++;r.causes.add(e.reason||'Sem causa');if(e.date>r.last)r.last=e.date;m.set(k,r);return m},new Map<string,{k:string;n:number;open:number;causes:Set<string>;last:string}>()).values()].filter(r=>r.n>=2).sort((a,b)=>b.n-a.n||b.last.localeCompare(a.last))
  const list=s.errors.filter(e=>filter==='todos'||(filter==='abertos'?!e.resolved:e.resolved)).filter(e=>!reason||(e.reason||'Sem causa')===reason).sort((a,b)=>b.date.localeCompare(a.date))
  return <div>
    <div className="page-heading"><div><span className="eyebrow">ERROS</span><h1>Caderno de erros.</h1><p>Cada erro analisado com o tutor: o que a questão pedia, o que você marcou, o raciocínio certo e uma dica curta. O tutor marca como resolvido quando o ponto for retomado e acertado.</p></div></div>
    <div className="errors-grid">
      <aside className="panel"><span className="eyebrow">EM ABERTO</span><h3>{open.length} registro{open.length===1?'':'s'}</h3>
        {byReason.length?<div className="reason-bars">{byReason.map(x=><button key={x.r} className={reason===x.r?'active':''} onClick={()=>setReason(reason===x.r?'':x.r)}><span>{x.r}</span><i><b style={{width:`${x.n/maxN*100}%`}}></b></i><strong>{x.n}</strong></button>)}</div>:<p className="muted">Nenhum erro em aberto.</p>}
        {byDisc.length>0&&<div className="disc-chips">{byDisc.map(x=><span key={x.d}>{x.d}: <b>{x.n}</b></span>)}</div>}
        {reason&&<button className="text-btn" onClick={()=>setReason('')}>Mostrar todas as causas</button>}
        <div className="recurring"><span className="eyebrow">SE REPETEM</span>{recurring.length?recurring.map(r=><div key={r.k}><b>{r.k}</b><small>{r.n} vezes{r.open?` • ${r.open} em aberto`:' • todas resolvidas'} • {[...r.causes].join(', ')}</small></div>):<p className="muted">Nenhum ponto errado mais de uma vez até agora.</p>}</div>
      </aside>
      <section className="panel">
        <div className="panel-title"><div><span className="eyebrow">REGISTROS</span><h3>{reason||'Todas as causas'}</h3></div><div className="range-switch">{(['abertos','resolvidos','todos'] as Filter[]).map(f=><button key={f} className={filter===f?'active':''} onClick={()=>setFilter(f)}>{f[0].toUpperCase()+f.slice(1)}</button>)}</div></div>
        <div className="error-list">{list.map(e=>{const t=topics.find(x=>x.id===e.topicId);return <article key={e.id} className={`error-card ${e.resolved?'resolved':''}`}>
          <div className="error-icon">{e.resolved?<CheckCircle2 size={18}/>:<CircleAlert size={18}/>}</div>
          <div className="error-body"><b>{t?.title||e.title||'Conteúdo'}</b><small>{t?.discipline||''}{t?` • ${t.officialItem}`:''} • {fmtDate(e.date)}</small><p><span className="reason-tag">{e.reason||'Sem causa'}</span>{e.concept&&<span className="concept-tag">{e.concept}</span>} {e.note}</p>
            {(e.asked||e.marked||e.reasoning||e.tip)&&<dl className="error-notebook">
              {e.asked&&<><dt>O que pedia</dt><dd>{e.asked}</dd></>}
              {(e.marked||e.answer)&&<><dt>Resposta</dt><dd>{e.marked&&<span className="ans wrong">marcou {e.marked}</span>}{e.answer&&<span className="ans right">correta {e.answer}</span>}{e.seconds?<span className="ans time">{Math.floor(e.seconds/60)}:{String(e.seconds%60).padStart(2,'0')}</span>:null}</dd></>}
              {e.reasoning&&<><dt>Raciocínio certo</dt><dd>{e.reasoning}</dd></>}
              {e.tip&&<><dt>Para não errar de novo</dt><dd className="tip">{e.tip}</dd></>}
            </dl>}</div>
          <div className="error-actions">{t&&!e.resolved&&<button title="Copiar pedido para retomar com o tutor" onClick={()=>reviewErrorRequest(t,e.note)}><ClipboardCopy size={15}/></button>}</div>
        </article>})}</div>
        {!list.length&&<div className="empty-state">{filter==='abertos'?'Nenhum erro em aberto.':'Nada por aqui.'}</div>}
      </section>
    </div>
  </div>
}
