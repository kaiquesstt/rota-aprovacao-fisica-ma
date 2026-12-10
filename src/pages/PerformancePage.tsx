import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line, Pie, PieChart, Tooltip, XAxis, YAxis } from 'recharts'
import { useAppStore } from '../store/useAppStore'
import { BUDGET_SECONDS, EXAM_MINUTES, REDACAO_MINUTES, CARD_MINUTES, examTimeProjection, timeByDiscipline, activityHeatmap, dailySeries, disciplineStats, overallAccuracy, readinessInfo, statusCounts, totalQuestions, totalStudySeconds, weightedCoverage, xpInfo } from '../lib/analytics'
import { fmtDate, fmtDuration, today } from '../lib/date'
import { MetricCard } from '../components/MetricCard'
import { ChartBox } from '../components/ChartBox'
import { CutPanel } from '../components/CutPanel'
import { BarChart3, BookOpen, Clock3, FileQuestion, Target, Timer, Trophy } from 'lucide-react'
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

export function PerformancePage(){
  const s=useAppStore(x=>x.data),[days,setDays]=useState<15|30>(15)
  const ready=readinessInfo(s),qTotal=totalQuestions(s),series=dailySeries(s,days),disc=disciplineStats(s),status=statusCounts(s),heat=activityHeatmap(s),xp=xpInfo(s)
  const hasDaily=series.some(d=>d.questions>0||d.minutes>0)
  const pie=[['Dominado',status.dominado,'#18a47c'],['Em consolidação',status.revisando,'#4f9cf2'],['Lacuna',status.estudando,'#e9ad3e'],['Não visto',status.nao_iniciado,'#c8d5df']].map(([name,value,color])=>({name,value,color}))
  return <div>
    <div className="page-heading"><div><span className="eyebrow">DESEMPENHO</span><h1>Sua evolução, dia após dia.</h1><p>Questões, tempo, simulados e o mapa do edital, tudo registrado pelo tutor.</p></div></div>
    <div className="metric-row performance"><MetricCard label="Prontidão" value={ready.value===null?'—':`${ready.value}%`} sub={ready.reason} icon={<Target/>}/><MetricCard label="Edital" value={`${weightedCoverage(s)}%`} icon={<BookOpen/>}/><MetricCard label="Acertos" value={qTotal?`${overallAccuracy(s)}%`:'—'} icon={<BarChart3/>}/><MetricCard label="Questões" value={totalQuestions(s)} icon={<FileQuestion/>}/><MetricCard label="Estudo" value={fmtDuration(totalStudySeconds(s))} icon={<Clock3/>}/><MetricCard label="Nível" value={xp.level} sub={`${xp.xp} XP`} icon={<Trophy/>}/></div>
    <CutPanel s={s}/>
    <div className="dashboard-grid two"><TimePanel s={s}/><SimulationsPanel s={s}/></div>
    <BlocksPanel s={s}/>
    <div className="dashboard-grid two">
      <article className="panel chart-panel daily-chart-panel"><div className="panel-title"><div><span className="eyebrow">EVOLUÇÃO DIÁRIA</span><h3>Questões × acertos × estudo</h3></div><div className="range-switch"><button className={days===15?'active':''} onClick={()=>setDays(15)}>15 dias</button><button className={days===30?'active':''} onClick={()=>setDays(30)}>30 dias</button></div></div>{hasDaily?<ChartBox height={340}>{({width,height})=><ComposedChart width={width} height={height} data={series} margin={{top:12,right:24,left:0,bottom:8}}><CartesianGrid strokeDasharray="3 3" stroke="#e5edf3"/><XAxis dataKey="day" interval={days===15?1:2}/><YAxis yAxisId="left"/><YAxis yAxisId="right" orientation="right" domain={[0,100]}/><Tooltip/><Legend/><Bar yAxisId="left" dataKey="questions" name="Questões" fill="#6aa7ed" radius={[5,5,0,0]}/><Bar yAxisId="left" dataKey="minutes" name="Minutos" fill="#a9d8e2" radius={[5,5,0,0]}/><Line yAxisId="right" type="monotone" dataKey="accuracy" name="Acertos %" stroke="#18a47c" strokeWidth={3} dot={{r:3}} connectNulls/></ComposedChart>}</ChartBox>:<div className="chart-empty"><BarChart3 size={42}/><strong>Seu gráfico começa com o primeiro registro</strong><span>Salve uma sessão de estudo ou um bloco de questões para visualizar a evolução diária.</span></div>}</article>
      <article className="panel chart-panel"><span className="eyebrow">STATUS</span><h3>Distribuição do mapa de conteúdos</h3><div className="donut-wrap"><div className="donut-chart-shell"><ChartBox height={280}>{({width,height})=><PieChart width={width} height={height}><Pie data={pie} dataKey="value" cx="50%" cy="50%" innerRadius={68} outerRadius={102}>{pie.map((p:any)=><Cell key={p.name} fill={p.color}/>)}</Pie><Tooltip/></PieChart>}</ChartBox></div><div className="legend-list">{pie.map((p:any)=><div key={p.name}><i style={{background:p.color}}></i><span>{p.name}</span><b>{p.value}</b></div>)}</div></div></article>
    </div>
    <div className="dashboard-grid two"><article className="panel chart-panel"><span className="eyebrow">ÁREAS</span><h3>Progresso por disciplina</h3><ChartBox height={320}>{({width,height})=><BarChart width={width} height={height} data={disc} margin={{top:12,right:18,left:0,bottom:8}}><CartesianGrid strokeDasharray="3 3" stroke="#e5edf3"/><XAxis dataKey="name" tick={{fontSize:11}}/><YAxis domain={[0,100]}/><Tooltip/><Legend/><Bar dataKey="score" name="Progresso" fill="#168fb2" radius={[6,6,0,0]}/><Bar dataKey="accuracy" name="Acertos" fill="#31b587" radius={[6,6,0,0]}/></BarChart>}</ChartBox></article><article className="panel"><span className="eyebrow">MAPA DE CALOR</span><h3>Últimas 5 semanas</h3><div className="heat5"><div className="heat5-days">{['S','T','Q','Q','S','S','D'].map((d,i)=><span key={i}>{d}</span>)}</div><div className="heat5-grid">{heat.map(d=><div key={d.date} className={`heat ${d.future?'future':`lv${d.score}`} ${d.date===today()?'is-today':''}`} title={d.future?fmtDate(d.date):`${fmtDate(d.date)}: ${d.minutes} min • ${d.questions} questões`}><small>{+d.date.slice(8,10)}</small></div>)}</div></div><div className="heat-legend"><span>menos</span>{[0,1,2,3,4].map(x=><i key={x} className={`heat lv${x}`}></i>)}<span>mais</span></div></article></div>
  </div>
}
