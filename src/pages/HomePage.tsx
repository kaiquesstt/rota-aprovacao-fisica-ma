import { useState } from 'react'
import { BarChart3, BookOpen, CheckCircle2, ClipboardCopy, Clock3, FileQuestion, Flame, NotebookPen, RotateCcw, Target, Trophy, Zap } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, ComposedChart, Line, Pie, PieChart, Tooltip, XAxis, YAxis } from 'recharts'
import { MetricCard } from '../components/MetricCard'
import { ChartBox } from '../components/ChartBox'
import { CutPanel } from '../components/CutPanel'
import { useAppStore } from '../store/useAppStore'
import { INCIDENCE_LABEL, topics } from '../data/topics'
import { overallAccuracy } from '../lib/analytics'
import { gainRanking, pointsPace } from '../lib/analytics'
import { currentPhase } from '../data/phases'
import { today, daysBetween } from '../lib/date'
import { achievementData, daysToExam, disciplineStats, readinessInfo, recentActivity, statusCounts, streak, totalQuestions, totalStudySeconds, weightedCoverage, dailySeries, xpInfo } from '../lib/analytics'
import { fmtDate, fmtDuration } from '../lib/date'
import { askTutor } from '../lib/tutor'
const KIND:Record<string,string>={diagnostico:'Diagnóstico',estudo:'Estudo',revisao:'Revisão',redacao:'Redação',simulado:'Simulado','prova-fcc':'Prova FCC'}
const fmt=(x:number)=>x.toFixed(1).replace('.',',')
import type { PageId } from '../types'

export function HomePage({go}:{go:(p:PageId)=>void}){
  const s=useAppStore(x=>x.data),phase=currentPhase(today()),plan=s.plan,top=gainRanking(s,1,1)[0],pts=pointsPace(s),note=[...s.tutorNotes].sort((a,b)=>b.date.localeCompare(a.date))[0]
  const ready=readinessInfo(s),qTotal=totalQuestions(s),openErr=s.errors.filter(e=>!e.resolved).length,series=dailySeries(s,15),status=statusCounts(s),xp=xpInfo(s),disc=disciplineStats(s).filter(x=>x.totalTopics>0),recent=recentActivity(s),achievements=achievementData(s)
  const [showAllAchievements,setShowAllAchievements]=useState(false)
  const unlocked=achievements.filter(a=>a.done).length
  const statusData=[{name:'Dominado',value:status.dominado,color:'#18a47c'},{name:'Em consolidação',value:status.revisando,color:'#4f9cf2'},{name:'Lacuna',value:status.estudando,color:'#e9ad3e'},{name:'Não visto',value:status.nao_iniciado,color:'#c8d5df'}]
  return <div className="home-grid">
    <section className="home-main">
      <div className="page-heading"><div><span className="eyebrow">COMANDO DE ESTUDO</span><h1>Seu centro de controle para a aprovação em Física.</h1></div><div className="quote">“Disciplina hoje. Aprovação amanhã.”</div></div>
      <div className="today-row">
        <article className="today-hero"><span className="eyebrow light">FASE ATUAL • {phase.name.toUpperCase()}</span><h2>{phase.name}</h2><p>{phase.goal}</p><p className="phase-redacao"><b>Redação:</b> {phase.redacao}</p><div className="mountain-art"><span></span><span></span><span></span></div><small>{Math.max(0,daysBetween(today(),phase.end))} dias nesta fase • {daysToExam()} até a prova</small></article>
        <article className="next-action tutor-plan"><div className="next-head"><div className="round-icon"><Zap size={21}/></div><div><span className="eyebrow">{plan?'PLANO DO TUTOR':'SUGESTÃO DO MODELO'}</span><h2>{plan?'Próximas sessões':(top?.t.title||'Escolher um conteúdo')}</h2></div></div>
          {plan?<ol className="plan-list">{plan.items.map((it,i)=><li key={i}><span className={`plan-kind k-${it.kind}`}>{KIND[it.kind]}</span><b>{it.title}</b><small>{it.why}</small></li>)}</ol>
          :top?<p className="next-why">{top.t.discipline} • {top.t.group}. Ganho esperado: {fmt(top.weight)} pt × {Math.round((1-top.mastery)*100)}% a dominar = <b>{fmt(top.gain)} pt</b>. Na primeira sessão, o tutor monta o plano a partir do diagnóstico.</p>:null}
          <button className="cta" onClick={()=>askTutor(plan?`Tutor, vamos para a próxima sessão do plano: ${plan.items[0]?.title}.`:`Tutor, quero começar${top?`: ${top.t.title}`:''}.`)}><ClipboardCopy size={17}/> Pedir ao tutor</button></article>
      </div>
      <div className="quick-actions">
        <button onClick={()=>go('questions')}><FileQuestion/><span><b>Questões</b><small>Blocos registrados pelo tutor</small></span></button>
        <button onClick={()=>go('history')}><NotebookPen/><span><b>Diário</b><small>Sessões e notas do tutor</small></span></button>
        <button onClick={()=>go('errors')}><RotateCcw/><span><b>Erros</b><small>{openErr} em aberto para retomar</small></span></button>
        <button onClick={()=>go('performance')}><BarChart3/><span><b>Desempenho</b><small>Veja sua evolução gráfica</small></span></button>
      </div>
      <div className="metric-row">
        <MetricCard label="Prontidão" value={ready.value===null?'—':`${ready.value}%`} sub={ready.value===null?ready.reason:'índice composto'} icon={<Target size={20}/>}/>
        <MetricCard label="Edital" value={`${weightedCoverage(s)}%`} sub="cobertura ponderada" icon={<BookOpen size={20}/>}/>
        <MetricCard label="Acertos" value={qTotal?`${overallAccuracy(s)}%`:'—'} sub={qTotal?'nas questões registradas':'nenhuma questão registrada'} icon={<CheckCircle2 size={20}/>}/>
        <MetricCard label="Questões" value={totalQuestions(s)} sub="volume acumulado" icon={<FileQuestion size={20}/>}/>
        <MetricCard label="Estudo" value={fmtDuration(totalStudySeconds(s))} sub="tempo acumulado" icon={<Clock3 size={20}/>}/>
        <MetricCard label="Sequência" value={`${streak(s)} dias`} sub="consistência recente" icon={<Flame size={20}/>}/>
      </div>
      <CutPanel s={s}/>
      <article className="panel achievements-panel"><div className="panel-title"><div><span className="eyebrow">CONQUISTAS</span><h3>Marcos da sua preparação</h3><p className="achievement-summary-copy">{unlocked} de {achievements.length} conquistas desbloqueadas</p></div><button className="text-btn" onClick={()=>setShowAllAchievements(v=>!v)}>{showAllAchievements?'Mostrar menos':'Ver todas'} →</button></div><div className="achievement-overall"><span style={{width:`${Math.round(unlocked/achievements.length*100)}%`}}></span></div><div className="achievement-grid">{achievements.slice(0,showAllAchievements?achievements.length:6).map(a=><div className={`achievement-card ${a.done?'unlocked':'locked'}`} key={a.id}><div className="achievement-icon">{a.icon}</div><div className="achievement-copy"><strong>{a.title}</strong><small>{a.desc}</small><div className="achievement-meta"><span>{a.done?'Concluída':'Em progresso'}</span><b>{a.currentLabel} / {a.targetLabel}</b></div><div className="achievement-progress"><i style={{width:`${a.done?100:a.pct}%`}}></i></div></div></div>)}</div></article>
      <div className="dashboard-grid two">
        <article className="panel chart-panel"><div className="panel-title"><div><span className="eyebrow">EVOLUÇÃO DIÁRIA</span><h3>Últimos 15 dias</h3></div><button className="text-btn" onClick={()=>go('performance')}>Ver detalhes →</button></div><ChartBox height={270}>{({width,height})=><ComposedChart width={width} height={height} data={series} margin={{top:10,right:18,left:0,bottom:8}}><CartesianGrid strokeDasharray="3 3" stroke="#e6edf3"/><XAxis dataKey="day" interval={2}/><YAxis/><Tooltip/><Bar dataKey="questions" fill="#7db8f5" opacity={.55}/><Line type="monotone" dataKey="accuracy" stroke="#15a6b6" strokeWidth={3} dot={{r:3}} connectNulls/></ComposedChart>}</ChartBox></article>
        <article className="panel chart-panel"><div className="panel-title"><div><span className="eyebrow">CONTEÚDOS</span><h3>Distribuição dos status</h3></div></div><div className="donut-wrap"><div className="donut-chart-shell"><ChartBox height={250}>{({width,height})=><PieChart width={width} height={height}><Pie data={statusData} dataKey="value" cx="50%" cy="50%" innerRadius={58} outerRadius={88} paddingAngle={2}>{statusData.map(x=><Cell key={x.name} fill={x.color}/>)}</Pie><Tooltip/></PieChart>}</ChartBox></div><div className="legend-list">{statusData.map(x=><div key={x.name}><i style={{background:x.color}}></i><span>{x.name}</span><b>{x.value}</b></div>)}</div></div></article>
      </div>
      <div className="dashboard-grid three">
        <article className="panel"><span className="eyebrow">DESEMPENHO POR ÁREA</span><h3>Leitura rápida</h3><ChartBox height={230}>{({width,height})=><BarChart width={width} height={height} data={disc.slice(0,6)} margin={{top:10,right:14,left:0,bottom:8}}><CartesianGrid strokeDasharray="3 3" stroke="#e8eef3"/><XAxis dataKey="name" tick={{fontSize:11}}/><YAxis domain={[0,100]}/><Tooltip/><Bar dataKey="score" fill="#238ed3" radius={[6,6,0,0]}/></BarChart>}</ChartBox></article>
        <article className="panel journey"><div className="panel-title"><div><span className="eyebrow">SUA JORNADA</span><h3>Nível {xp.level}</h3></div><Trophy size={22}/></div><strong>{xp.xp.toLocaleString('pt-BR')} XP</strong><div className="xpbar"><span style={{width:`${Math.round(xp.current/xp.next*100)}%`}}></span></div><small>{xp.next-xp.current} XP para o próximo nível</small><div className="journey-badges"><div><Flame/> {streak(s)} dias</div><div><FileQuestion/> {totalQuestions(s)} questões</div><div><CheckCircle2/> {status.dominado} dominados</div></div></article>
        <article className="panel recent"><span className="eyebrow">ATIVIDADE RECENTE</span><h3>Últimos registros</h3>{recent.slice(0,5).map((a,i)=><div className="activity" key={i}><div className="activity-dot"></div><div><b>{a.title}</b><small>{a.kind} • {a.detail}</small></div></div>)}{!recent.length&&<p className="muted">Seus primeiros registros aparecerão aqui.</p>}</article>
      </div>
    </section>
    <aside className="right-rail">
      <article className="rail-card dark pace-rail"><div className="rail-title"><CalendarIcon/> <b>Pontos garantidos</b></div><div className="pace-big"><strong>{fmt(pts.now)}</strong><span>de 80 pontos ponderados da prova objetiva (precisa de 48 para a nota 6)</span></div><div className={`pace-status ${pts.projected>=48?'ok':'behind'}`}>{pts.perWeek>0?`+${fmt(pts.perWeek)} pt/semana nas últimas 4 semanas • projeção ${fmt(pts.projected)}`:'O ritmo aparece com 2 semanas de histórico'}</div><button onClick={()=>go('plan')}>Ver ritmo completo →</button></article>
      <article className="rail-card tutor-note"><span className="eyebrow">NOTA DO TUTOR</span>{note?<><h3>{note.title}</h3><small>{fmtDate(note.date)}</small><p>{note.text}</p><button className="text-btn" onClick={()=>go('history')}>Ver diário →</button></>:<p className="muted">As observações do tutor depois de cada sessão aparecem aqui.</p>}</article>
      <article className="rail-card"><span className="eyebrow">RESUMO</span><h3>{status.dominado} de {topics.length} unidades dominadas</h3><p>{topics.length-status.dominado} unidades por dominar e {openErr} erro(s) em aberto.</p><button className="secondary" onClick={()=>go('performance')}>Abrir desempenho</button></article>
    </aside>
  </div>
}
function CalendarIcon(){return <Clock3 size={18}/>}
