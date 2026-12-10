import { useMemo, useState } from 'react'
import { CartesianGrid, Line, LineChart, ReferenceLine, Tooltip, XAxis, YAxis } from 'recharts'
import { Clock3, Hand, Keyboard, PenLine, Repeat } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'
import { fmtDate } from '../lib/date'
import { ChartBox } from '../components/ChartBox'
import { CRITERIA, CRITERION_LABEL, REDACAO_MIN } from '../data/redacao'
import type { DiscursiveRecord, RedacaoCriterion } from '../types'

// Edital Seduc-MA, capítulo 10: dissertativo-argumentativo, 20 a 30 linhas, 0 a 10, mínimo 6,00.
// Grade (10.4): Tema 7 (recorte 2, interpretação crítica 2, progressão 3) + Norma 3 (vocabulário 0,8, coesão 1,6, morfossintaxe 0,6).
const fmt=(x:number)=>String(Math.round(x*100)/100).replace('.',',')
const pctOf=(d:DiscursiveRecord,c:RedacaoCriterion)=>{const v=d.criteria?.[c],m=CRITERIA.find(x=>x.id===c)!.max;return v===undefined?null:Math.round(v/m*100)}

function Entry({d}:{d:DiscursiveRecord}){
  const [open,setOpen]=useState(false)
  const micro=d.kind==='microtreino'
  return <article className="disc-entry">
    <button className="disc-entry-head" onClick={()=>setOpen(o=>!o)} aria-expanded={open}>
      <div><b>{micro?`Microtreino: ${d.piece||d.theme}`:d.theme}</b><small>{fmtDate(d.date)}{d.lines?` • ${d.lines} linhas`:''}{d.minutes?` • ${d.minutes} min`:''} • {d.mode==='manuscrita'?'à mão':'digitada'}{micro?` • ${d.theme}`:''}</small></div>
      <span className={`disc-score ${d.score===null?'pending':micro?'pending':d.score>=REDACAO_MIN?'good':'warn'}`}>{micro?'microtreino':d.score===null?'Sem nota':`${fmt(d.score)}/${d.maxScore}`}</span>
    </button>
    {open&&<div className="disc-entry-body">
      {d.criteria&&<div className="crit-grid">{CRITERIA.filter(c=>d.criteria![c.id]!==undefined).map(c=><div key={c.id}><small>{c.label}</small><b>{fmt(d.criteria![c.id]!)} <i>/ {fmt(c.max)}</i></b><span className="crit-bar"><span style={{width:`${pctOf(d,c.id)}%`}}></span></span></div>)}</div>}
      {d.feedback&&<><span className="eyebrow">CORREÇÃO DO TUTOR</span><p className="disc-text">{d.feedback}</p></>}
      {d.problems&&d.problems.length>0&&<><span className="eyebrow">O QUE AJUSTAR</span><div className="red-problems">{d.problems.map((p,i)=><div key={i}><span className="concept-tag">{CRITERION_LABEL[p.criterion]}</span><b>{p.concept}</b>{p.excerpt&&<p className="excerpt">“{p.excerpt}”</p>}{p.fix&&<p className="fix">{p.fix}</p>}</div>)}</div></>}
      {d.prompt&&<><span className="eyebrow">PROPOSTA</span><p className="disc-text">{d.prompt}</p></>}
      {d.plan&&<><span className="eyebrow">PLANEJAMENTO</span><p className="disc-text">{d.plan}</p></>}
      {d.answer&&<><span className="eyebrow">{micro?'TEXTO':'REDAÇÃO'}</span><p className="disc-text">{d.answer}</p></>}
      {d.notes&&<><span className="eyebrow">OBSERVAÇÕES</span><p className="disc-text">{d.notes}</p></>}
    </div>}
  </article>
}

export function DiscursivePage(){
  const s=useAppStore(x=>x.data)
  const list=useMemo(()=>[...s.discursives].sort((a,b)=>b.date.localeCompare(a.date)||(b.createdAt||'').localeCompare(a.createdAt||'')),[s.discursives])
  const full=list.filter(d=>d.kind!=='microtreino'),micro=list.filter(d=>d.kind==='microtreino')
  const scored=full.filter(d=>d.score!==null)
  const chrono=[...scored].reverse()
  const series=chrono.map((d,i)=>({n:`${i+1}ª`,date:fmtDate(d.date),score:d.score,mode:d.mode==='manuscrita'?'à mão':'digitada'}))
  // Por critério: última nota, média das anteriores e quantas redações avaliadas
  const crit=CRITERIA.map(c=>{const vals=chrono.map(d=>d.criteria?.[c.id]).filter((v):v is number=>v!==undefined);const last=vals.at(-1)??null,prev=vals.slice(0,-1),prevAvg=prev.length?prev.reduce((a,b)=>a+b,0)/prev.length:null;return {...c,last,prevAvg,n:vals.length,lost:last===null?null:c.max-last}})
  const weakest=crit.filter(c=>c.lost!==null).sort((a,b)=>b.lost!-a.lost!)[0]
  const recurring=useMemo(()=>{const m=new Map<string,{concept:string;criterion:RedacaoCriterion;n:number;last:string}>();for(const d of list)for(const p of d.problems||[]){const r=m.get(p.concept)||{concept:p.concept,criterion:p.criterion,n:0,last:''};r.n++;if(d.date>r.last)r.last=d.date;m.set(p.concept,r)}return [...m.values()].sort((a,b)=>b.n-a.n||b.last.localeCompare(a.last))},[list])
  const avg=scored.length?scored.reduce((a,d)=>a+(d.score as number),0)/scored.length:null
  const hand=full.filter(d=>d.mode==='manuscrita').length
  const avgMin=full.filter(d=>d.minutes).length?Math.round(full.filter(d=>d.minutes).reduce((a,d)=>a+(d.minutes||0),0)/full.filter(d=>d.minutes).length):null
  return <div>
    <div className="page-heading"><div><span className="eyebrow">REDAÇÃO</span><h1>Redação FCC, critério por critério.</h1><p>Texto dissertativo-argumentativo sobre tema de interesse geral, de 20 a 30 linhas, a partir de textos de apoio. O tema vale 7 dos 10 pontos; a norma-padrão, 3. Você escreve na folha do tutor (ou à mão e manda a foto); o tutor corrige pela grade do edital e registra aqui.</p></div></div>
    <div className="metric-row compact">
      <div className="metric-card"><div className="metric-icon"><PenLine/></div><div><small>Redações</small><strong>{full.length}</strong><span>{micro.length} microtreino{micro.length===1?'':'s'}</span></div></div>
      <div className="metric-card"><div className="metric-icon"><PenLine/></div><div><small>Última nota</small><strong>{scored[0]?fmt(scored[0].score as number):'—'}</strong><span>{avg===null?'mínimo do edital: 6':`média ${fmt(avg)} • mínimo 6`}</span></div></div>
      <div className="metric-card"><div className="metric-icon"><Hand/></div><div><small>À mão</small><strong>{hand}</strong><span>{full.length-hand} digitada{full.length-hand===1?'':'s'}</span></div></div>
      <div className="metric-card"><div className="metric-icon"><Clock3/></div><div><small>Tempo médio</small><strong>{avgMin===null?'—':`${avgMin} min`}</strong><span>referência: 60 min</span></div></div>
    </div>
    <div className="dashboard-grid two">
      <article className="panel"><div className="panel-title"><div><span className="eyebrow">GRADE DO EDITAL</span><h3>Onde estão os pontos</h3></div></div>
        <div className="crit-table">{crit.map(c=><div key={c.id} className={weakest&&weakest.id===c.id?'weak':''}>
          <div><b>{c.label}</b><small>{c.group} • vale {fmt(c.max)} • {c.what}</small></div>
          <span className="crit-bar"><span style={{width:`${c.last===null?0:c.last/c.max*100}%`}}></span></span>
          <strong>{c.last===null?'—':fmt(c.last)}<i> / {fmt(c.max)}</i></strong>
          <small className="trend">{c.prevAvg===null?(c.n?'1ª avaliação':''):c.last!>c.prevAvg+.05?'▲ acima da média anterior':c.last!<c.prevAvg-.05?'▼ abaixo da média anterior':'= estável'}</small>
        </div>)}</div>
        {weakest?<p className="muted small-note">Onde a última redação mais perdeu: <b>{weakest.label}</b> ({fmt(weakest.lost!)} de {fmt(weakest.max)}).</p>:<p className="muted small-note">As barras aparecem depois da redação diagnóstica.</p>}
      </article>
      <article className="panel"><div className="panel-title"><div><span className="eyebrow">EVOLUÇÃO</span><h3>Nota por redação</h3></div></div>
        {series.length?<ChartBox height={250}>{({width,height})=><LineChart width={width} height={height} data={series} margin={{top:12,right:18,left:-10,bottom:4}}><CartesianGrid strokeDasharray="3 3" stroke="#e4dccb"/><XAxis dataKey="n"/><YAxis domain={[0,10]} ticks={[0,2,4,6,8,10]}/><Tooltip formatter={(v:any)=>fmt(+v)} labelFormatter={(l,p:any)=>p?.[0]?`${l} • ${p[0].payload.date} • ${p[0].payload.mode}`:l}/><ReferenceLine y={REDACAO_MIN} stroke="#c2410c" strokeDasharray="4 4" label={{value:'mínimo 6',position:'insideTopRight',fontSize:11,fill:'#9a3412'}}/><Line dataKey="score" name="Nota" stroke="#1f2a37" strokeWidth={3} dot={{r:4}}/></LineChart>}</ChartBox>:<div className="empty-state">A linha começa na redação diagnóstica.</div>}
        <div className="recurring"><span className="eyebrow"><Repeat size={11}/> SE REPETEM</span>{recurring.filter(r=>r.n>=2).length?recurring.filter(r=>r.n>=2).map(r=><div key={r.concept}><b>{r.concept}</b><small>{r.n} vezes • {CRITERION_LABEL[r.criterion]}</small></div>):<p className="muted">Nenhum problema apareceu mais de uma vez até agora.</p>}</div>
      </article>
    </div>
    <section className="panel" style={{marginTop:16}}><div className="panel-title"><div><span className="eyebrow">HISTÓRICO</span><h3>Redações e microtreinos</h3></div><Keyboard/></div>
      <div className="disc-list">{list.map(d=><Entry key={d.id} d={d}/>)}</div>
      {!list.length&&<div className="empty-state">Nenhuma redação ainda. A primeira é a diagnóstica: peça ao tutor a proposta.</div>}
    </section>
  </div>
}
