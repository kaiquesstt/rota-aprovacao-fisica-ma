import { ClipboardCopy, Flag, Gauge, TrendingUp } from 'lucide-react'
import { CartesianGrid, Line, LineChart, ReferenceLine, Tooltip, XAxis, YAxis } from 'recharts'
import { askTutor, studyRequest } from '../lib/tutor'
import { useAppStore } from '../store/useAppStore'
import { ChartBox } from '../components/ChartBox'
import { achievementData, xpReal, REVIEW_AFTER_DAYS, gainRanking, getProgress, MASTERY, pointsPace, pointsSeries, reviewQueue } from '../lib/analytics'
import { disciplineWeights, topics, topicWeight } from '../data/topics'
import { phases, currentPhase } from '../data/phases'
import { examLabel, exam, RETA_FINAL_DAYS } from '../lib/exam'
import { fmtDate, today } from '../lib/date'
import type { PageId } from '../types'

const n1=(x:number)=>x.toFixed(1).replace('.',',')

export function PlanPage(_:{go?:(p:PageId)=>void}){
  const s=useAppStore(x=>x.data)
  const pts=pointsPace(s),series=pointsSeries(s,8),gains=gainRanking(s,8,2),review=reviewQueue(s,8),phase=currentPhase(today())
  const byDisc=Object.keys(disciplineWeights).map(name=>{const ts=topics.filter(t=>t.discipline===name),total=ts.reduce((a,t)=>a+topicWeight(t),0),got=ts.reduce((a,t)=>a+topicWeight(t)*MASTERY[getProgress(s,t.id).status],0);return {name,total,got}})
  return <div>
    <div className="page-heading"><div><span className="eyebrow">RITMO ATÉ A PROVA</span><h1>Pontos garantidos e para onde vão os próximos.</h1><p>Cada unidade vale os pontos que pode render na prova objetiva (de 80 ponderados). "Garantido" usa o status de cada unidade: Dominado conta inteiro, Em consolidação 70%, Lacuna 35%.</p></div></div>
    <div className="metric-row compact">
      <div className="metric-card"><div className="metric-icon"><Gauge/></div><div><small>Garantidos hoje</small><strong>{n1(pts.now)} / 80</strong><span>nota 6 equivale a 48</span></div></div>
      <div className="metric-card"><div className="metric-icon"><TrendingUp/></div><div><small>Ritmo</small><strong>{pts.perWeek>0?`+${n1(pts.perWeek)}/sem`:'—'}</strong><span>{pts.perWeek>0?'média das últimas semanas':'aparece com 2 semanas de histórico'}</span></div></div>
      <div className="metric-card"><div className="metric-icon"><Flag/></div><div><small>{pts.weeksLeft===null?'Projeção':`Projeção em ${examLabel().slice(0,5)}`}</small><strong>{pts.weeksLeft!==null&&pts.perWeek>0&&pts.projected!==null?n1(pts.projected):'—'}</strong><span>{pts.weeksLeft===null?`sem data de prova (${exam().note||'edital suspenso'})`:`${n1(pts.weeksLeft)} semanas até a prova`}</span></div></div>
    </div>
    <section className="panel phases-panel"><div className="panel-title"><div><span className="eyebrow">FASES DA PREPARAÇÃO</span><h3>Referência, sem datas por assunto</h3></div></div>
      <div className="phase-track">{phases().map(p=><article key={p.id} className={`phase ${p.id===phase.id?'current':p.end&&today()>p.end?'done':''}`}><small>{p.start&&p.end?`${fmtDate(p.start)} a ${fmtDate(p.end)}`:p.start?`desde ${fmtDate(p.start)} · até 5 semanas antes da prova`:`últimas ${RETA_FINAL_DAYS/7} semanas antes da prova`}</small><b>{p.name}</b><p>{p.goal}</p><p className="phase-redacao"><b>Redação:</b> {p.redacao}</p></article>)}</div>
    </section>
    <div className="pace-grid">
      <section className="panel chart-panel"><div className="panel-title"><div><span className="eyebrow">EVOLUÇÃO</span><h3>Pontos garantidos por semana</h3></div></div>
        <ChartBox height={240}>{({width,height})=><LineChart width={width} height={height} data={series} margin={{top:10,right:18,left:0,bottom:8}}><CartesianGrid strokeDasharray="3 3" stroke="#e4dccb"/><XAxis dataKey="week"/><YAxis domain={[0,80]}/><Tooltip/><ReferenceLine y={48} stroke="#c2410c" strokeDasharray="4 4"/><Line type="monotone" dataKey="points" stroke="#1f2a37" strokeWidth={3} dot={{r:3}}/></LineChart>}</ChartBox>
        <div className="pace-disciplines">{byDisc.map(d=><div key={d.name}><div className="pace-row-head"><b>{d.name}</b><span>{n1(d.got)} de {n1(d.total)} pt</span></div><div className="pace-bar"><i style={{width:`${Math.round(d.got/Math.max(.01,d.total)*100)}%`}}></i></div></div>)}</div>
      </section>
      <aside className="panel"><div className="panel-title"><div><span className="eyebrow">MODELO DE GANHO</span><h3>Onde estão os pontos</h3><p className="cut-note">Ganho = pontos da unidade × o quanto falta dominar. É a referência do tutor, não uma ordem. No máximo duas por disciplina.</p></div></div>
        <div className="queue-list">{gains.map(({t,weight,mastery,gain,openErrors},i)=><div className="queue-row" key={t.id}><span className="queue-n">{i+1}</span><div><b>{t.title}</b><small>{t.discipline} • {t.group}</small><em>{n1(weight)} pt × {Math.round((1-mastery)*100)}% = {n1(gain)} pt{openErrors?` • ${openErrors} erro(s) em aberto`:''}</em></div><button title="Copiar pedido para o tutor" onClick={()=>studyRequest(t)}><ClipboardCopy size={15}/></button></div>)}</div>
      </aside>
    </div>
    <section className="panel" style={{marginTop:18}}><div className="panel-title"><div><span className="eyebrow">REVISÃO MISTURADA</span><h3>Para revisar</h3><p className="cut-note">Unidades dominadas sem contato há {REVIEW_AFTER_DAYS} dias ou mais.</p></div>{review.length>0&&<button className="secondary" onClick={()=>askTutor(`Tutor, quero uma revisão misturada com: ${review.slice(0,5).map(r=>r.t.title).join('; ')}.`)}><ClipboardCopy size={15}/> Pedir revisão</button>}</div>
      {review.length?<div className="review-list">{review.map(({t,days})=><div className="review-row" key={t.id}><div><b>{t.title}</b><small>{t.discipline} • {t.group}</small></div><span>há {days} dias</span></div>)}</div>:<div className="empty-state">Nenhuma unidade dominada precisando de revisão ainda.</div>}
    </section>
    <Milestones s={s}/>
  </div>
}

// Marcos da preparação (gamificação discreta): conquistas reais + nível pelo que foi feito
function Milestones({s}:{s:ReturnType<typeof useAppStore.getState>['data']}){
  const list=achievementData(s),done=list.filter(a=>a.done).length,xp=xpReal(s)
  return <section className="panel" style={{marginTop:18}}><div className="panel-title"><div><span className="eyebrow">MARCOS DA PREPARAÇÃO</span><h3>{done} de {list.length} conquistados</h3><p className="cut-note">Nível {xp.level} · {xp.xp} XP. XP vem do que foi feito: questões (2), erros resolvidos (15), redações (40), microtreinos (15) e marcos (50).</p></div></div>
    <div className="ms-grid">{[...list].sort((a,b)=>Number(b.done)-Number(a.done)||b.pct-a.pct).map(a=><div key={a.id} className={`ms ${a.done?'done':''}`}><span className="ic">{a.icon}</span><div><b>{a.title}</b><small>{a.desc}</small><div className="nb-mini"><span style={{width:`${a.pct}%`}}></span></div><em>{a.done?'conquistado':`${a.currentLabel} / ${a.targetLabel}`}</em></div></div>)}</div>
  </section>
}
