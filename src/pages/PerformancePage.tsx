import { useMemo, useState } from 'react'
import { Bar, CartesianGrid, ComposedChart, Legend, Line, Tooltip, XAxis, YAxis } from 'recharts'
import { useAppStore } from '../store/useAppStore'
import { BUDGET_SECONDS, EXAM_MINUTES, REDACAO_MINUTES, CARD_MINUTES, SOURCE_LABEL, disciplineReading, examTimeProjection, filterSource, gradeEstimate, guessStats, securedPoints, sourceOf, timeByDiscipline, activityHeatmap, totalQuestions, weeklyReading, wilson, type Source } from '../lib/analytics'
import { Est, ciTip } from '../components/Est'
import { StatusPoints } from '../components/StatusPoints'
import { fmtDate, today } from '../lib/date'
import { MetricCard } from '../components/MetricCard'
import { ChartBox } from '../components/ChartBox'
import { CutPanel } from '../components/CutPanel'
import { BarChart3, BookOpen, Dices, FileQuestion, Target, Timer } from 'lucide-react'
import { topics } from '../data/topics'
import type { AppState } from '../types'

const mmss=(s:number)=>`${Math.floor(s/60)}:${String(Math.round(s%60)).padStart(2,'0')}`
const pct=(c:number,t:number)=>t?Math.round(c/t*100):0

// Tempo médio por questão em cada disciplina, comparado ao orçamento de referência da prova
function TimePanel({s}:{s:AppState}){
  const rows=timeByDiscipline(s),proj=examTimeProjection(s),max=Math.max(BUDGET_SECONDS*1.6,...rows.map(r=>r.avg||0))
  return <article className="panel time-panel"><div className="panel-title"><div><span className="eyebrow">TEMPO POR QUESTÃO</span><h3>Seu ritmo × o tempo da prova</h3></div><Timer/></div>
    <p className="muted small-note">Prova de {EXAM_MINUTES/60}h. Reservando {REDACAO_MINUTES} min para a redação e {CARD_MINUTES} min para o cartão, sobram cerca de <b>{mmss(BUDGET_SECONDS)}</b> por questão. É uma referência de ritmo para a prova, não para as listas de estudo.</p>
    <div className="time-rows">{rows.map(r=><div className="time-row" key={r.name}><div><b>{r.name}</b><small>{r.examQuestions} q na prova{r.timed?` • ${r.timed} cronometradas`:''}</small></div>
      <div className="time-bar"><span className={r.avg!==null&&r.avg>BUDGET_SECONDS?'over':''} style={{width:`${r.avg===null?0:Math.min(100,r.avg/max*100)}%`}}></span><i style={{left:`${BUDGET_SECONDS/max*100}%`}}></i></div>
      <strong>{r.avg===null?'—':mmss(r.avg)}</strong><small>{r.overPct===null?'':`${r.overPct}% acima`}</small></div>)}</div>
    {proj.hasData?<div className="time-projection"><span>No ritmo atual, as 50 questões levariam <b>~{proj.objectiveMinutes} min</b>, deixando <b>~{proj.leftForRedacao} min</b> para a redação.</span>{proj.estimatedDisciplines.length>0&&<small>Sem tempo registrado em {proj.estimatedDisciplines.join(', ')}: usei a referência de {mmss(BUDGET_SECONDS)}.</small>}</div>:<div className="empty-state">O tempo aparece depois da primeira lista: cada questão é cronometrada no arquivo de questões.</div>}
  </article>
}

function BlocksPanel({s}:{s:AppState}){
  const [discipline,setDiscipline]=useState('Todas')
  const disciplines=['Todas',...new Set(topics.map(t=>t.discipline))]
  const list=useMemo(()=>s.questionSessions.filter(q=>discipline==='Todas'||q.discipline===discipline).sort((a,b)=>(b.createdAt||b.date).localeCompare(a.createdAt||a.date)),[s.questionSessions,discipline])
  return <article className="panel"><div className="panel-title"><div><span className="eyebrow">BLOCOS DE QUESTÕES</span><h3>{list.length} bloco{list.length===1?'':'s'} • {list.reduce((a,q)=>a+q.total,0)} questões</h3></div><select value={discipline} onChange={e=>setDiscipline(e.target.value)}>{disciplines.map(d=><option key={d}>{d}</option>)}</select></div>
    <div className="table-wrap"><table><thead><tr><th>Data</th><th>Unidade</th><th>Origem</th><th>Acertos</th><th>Tempo</th><th>Média/questão</th><th>Chutes</th></tr></thead><tbody>{list.map(q=><tr key={q.id}><td>{fmtDate(q.date)}</td><td>{q.topicTitle}<br/><small className="muted">{q.discipline}</small></td><td>{q.bank||'Lista própria'}</td><td>{q.correct}/{q.total} ({q.accuracy}%)</td><td>{q.durationSeconds?mmss(q.durationSeconds):'—'}</td><td>{q.durationSeconds&&q.total?mmss(q.durationSeconds/q.total):'—'}</td><td>{q.perQuestion?.some(p=>p.guess)?`${q.perQuestion.filter(p=>p.guess).length} (${q.perQuestion.filter(p=>p.guess&&p.correct).length} certos)`:'—'}</td></tr>)}</tbody></table></div>
    {!list.length&&<div className="empty-state"><FileQuestion/> Nenhum bloco ainda. Depois de cada lista, o tutor registra o resultado aqui.</div>}
  </article>
}

function SimulationsPanel({s}:{s:AppState}){
  return <article className="panel"><div className="panel-title"><div><span className="eyebrow">SIMULADOS</span><h3>Provas completas</h3></div><Target/></div>{s.simulations.slice().reverse().map(x=><div className="upcoming-row" key={x.id}><div><b>{x.name||'Simulado'}</b><small>{fmtDate(x.date)}{x.basicTotal||x.specificTotal?` · Gerais ${pct(x.basicCorrect||0,x.basicTotal||0)}% · Específicos ${pct(x.specificCorrect||0,x.specificTotal||0)}%`:''}</small></div><span>{x.percent}%</span></div>)}{!s.simulations.length&&<p className="muted">Nenhum simulado ainda. O tutor registra separando Gerais e Específicos, e o resultado entra no painel da nota objetiva acima.</p>}</article>
}

const f1=(x:number)=>x.toFixed(1).replace('.',',')

// Onde perco pontos: acerto por disciplina (faixa no hover) convertido em pontos perdidos de 80
export function LossPanel({s}:{s:AppState}){
  const rows=disciplineReading(s),maxLost=Math.max(1,...rows.map(r=>r.lost||0))
  return <article className="panel"><div className="panel-title"><div><span className="eyebrow">ONDE PERCO PONTOS</span><h3>Acerto nas questões × peso na prova</h3></div></div>
    <p className="muted small-note">Pontos perdidos = pontos da disciplina na prova (questões × peso) × taxa de erro nas suas questões. Passe o mouse no acerto para ver a faixa provável.</p>
    <div className="loss-rows">{rows.map(r=><div className="loss-row" key={r.name}><div><b>{r.name}</b><small>{r.examQ} q × peso {r.maxPts/r.examQ} = {r.maxPts} pts</small></div>
      <span className="loss-acc">{r.acc===null?<small>sem questões</small>:<Est tip={ciTip(r.ci,r.n)}>{r.acc}%</Est>}<small>{r.n?`${r.n} q`:''}</small></span>
      <div className="loss-bar"><span style={{width:`${r.lost===null?0:r.lost/maxLost*100}%`}}></span></div>
      <strong>{r.lost===null?'—':`−${f1(r.lost)}`}<small> pts</small></strong></div>)}</div>
  </article>
}

function WeeklyPanel({s}:{s:AppState}){
  const data=weeklyReading(s,10),has=data.some(d=>d.questions>0),g=guessStats(s)
  return <article className="panel chart-panel"><div className="panel-title"><div><span className="eyebrow">EVOLUÇÃO SEMANAL</span><h3>Questões e acerto por semana</h3></div></div>
    {has?<ChartBox height={300}>{({width,height})=><ComposedChart width={width} height={height} data={data} margin={{top:12,right:18,left:0,bottom:4}}><CartesianGrid strokeDasharray="3 3" stroke="#e4dccb"/><XAxis dataKey="week"/><YAxis yAxisId="q" allowDecimals={false}/><YAxis yAxisId="p" orientation="right" domain={[0,100]} unit="%"/><Tooltip/><Legend/><Bar yAxisId="q" dataKey="questions" name="Questões" fill="#d6c9a8" radius={[5,5,0,0]}/><Line yAxisId="p" dataKey="accuracy" name="Acerto da semana" stroke="#c2410c" strokeDasharray="4 3" dot={{r:3}} connectNulls/><Line yAxisId="p" dataKey="moving" name="Média móvel (3 semanas)" stroke="#1f2a37" strokeWidth={3} dot={false} connectNulls/></ComposedChart>}</ChartBox>:<div className="chart-empty"><BarChart3 size={42}/><strong>O gráfico começa na primeira semana com questões</strong><span>A média móvel suaviza a oscilação natural de blocos curtos.</span></div>}
    <div className="guess-box"><Dices size={18}/><div><b>Chutes</b><small>{g.n?<>Acertou <Est tip={ciTip(g.ci,g.n)}>{g.acc}%</Est> de {g.n} chute{g.n===1?'':'s'}. Pelo acaso seriam 20%; bem acima disso indica que você sabe mais do que imagina.</>:'Marque "Chutei esta" nas listas para medir quanto do chute é conhecimento parcial.'}</small></div></div>
  </article>
}

export function PerformancePage(){
  const all=useAppStore(x=>x.data),[src,setSrc]=useState<Source>('todas')
  const s=useMemo(()=>filterSource(all,src),[all,src])
  const counts=useMemo(()=>{const c={todas:all.questionSessions.length,estudo:0,diagnostico:0,fcc:0} as Record<Source,number>;for(const q of all.questionSessions)c[sourceOf(q)]++;return c},[all])
  const est=gradeEstimate(s),qTotal=totalQuestions(s),correct=s.questionSessions.reduce((a,q)=>a+q.correct,0),heat=activityHeatmap(all),pts=securedPoints(all)
  return <div>
    <div className="page-heading"><div><span className="eyebrow">DESEMPENHO</span><h1>Quanto eu faria hoje, e onde perco pontos.</h1><p>Números estimados mostram a faixa provável ao passar o mouse. Com poucas questões, a faixa é larga: o número é uma pista, não um veredito.</p></div>
      <div className="range-switch src-switch">{(Object.keys(SOURCE_LABEL) as Source[]).map(k=><button key={k} className={src===k?'active':''} onClick={()=>setSrc(k)} disabled={k!=='todas'&&!counts[k]}>{SOURCE_LABEL[k]}{k!=='todas'&&counts[k]?` (${counts[k]})`:''}</button>)}</div></div>
    <div className="metric-row four">
      <MetricCard label="Nota objetiva estimada" value={est?<Est tip={`Faixa provável: ${f1(est.lo)} a ${f1(est.hi)} (95%).`}>{f1(est.value)}</Est>:'—'} sub={est?'mínimo 6,00':'medir as duas partes'} icon={<Target/>}/>
      <MetricCard label="Acerto" value={qTotal?<Est tip={ciTip(wilson(correct,qTotal),qTotal)}>{Math.round(correct/qTotal*100)}%</Est>:'—'} sub={SOURCE_LABEL[src]} icon={<BarChart3/>}/>
      <MetricCard label="Questões" value={qTotal} sub={`${s.questionSessions.length} blocos`} icon={<FileQuestion/>}/>
      <MetricCard label="Pontos garantidos" value={f1(pts)} sub="de 80 (pelo status das unidades)" icon={<BookOpen/>}/>
    </div>
    <CutPanel s={s}/>
    <div className="dashboard-grid two"><LossPanel s={s}/><article className="panel"><span className="eyebrow">COBERTURA EM PONTOS</span><h3>Status das unidades, pesado pela prova</h3><StatusPoints s={all}/></article></div>
    <div className="dashboard-grid two"><WeeklyPanel s={s}/><TimePanel s={s}/></div>
    <div className="dashboard-grid two"><SimulationsPanel s={all}/><article className="panel"><span className="eyebrow">CONSTÂNCIA</span><h3>Últimas 5 semanas</h3><div className="heat5"><div className="heat5-days">{['S','T','Q','Q','S','S','D'].map((d,i)=><span key={i}>{d}</span>)}</div><div className="heat5-grid">{heat.map(d=><div key={d.date} className={`heat ${d.future?'future':`lv${d.score}`} ${d.date===today()?'is-today':''}`} title={d.future?fmtDate(d.date):`${fmtDate(d.date)}: ${d.minutes} min • ${d.questions} questões`}><small>{+d.date.slice(8,10)}</small></div>)}</div></div><div className="heat-legend"><span>menos</span>{[0,1,2,3,4].map(x=><i key={x} className={`heat lv${x}`}></i>)}<span>mais</span></div></article></div>
    <BlocksPanel s={s}/>
  </div>
}
