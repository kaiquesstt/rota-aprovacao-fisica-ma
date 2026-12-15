import { ClipboardCopy } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'
import { gainRanking, pointsPace, sinceLast, activeDays, activityWindow, achievementData } from '../lib/analytics'
import { daysToExam, examLabel, studyDay } from '../lib/exam'
import { phases, currentPhase } from '../data/phases'
import { today, daysBetween, fmtDate } from '../lib/date'
import { askTutor } from '../lib/tutor'
import type { PageId } from '../types'

const KIND:Record<string,string>={diagnostico:'Diagnóstico',estudo:'Estudo',revisao:'Revisão',redacao:'Redação',simulado:'Simulado','prova-fcc':'Prova FCC'}
const f1=(x:number)=>x.toFixed(1).replace('.',',')
const IMG=import.meta.env.BASE_URL+'img/'
const PHASE_IMG:Record<string,string>={diagnostico:'fase-diagnostico.webp',construcao:'fase-construcao.webp','reta-final':'fase-reta-final.webp'}
const WEEKDAY=new Date().toLocaleDateString('pt-BR',{weekday:'long'}).toUpperCase()

// Hoje: uma tela só. O que fazer (plano do tutor), onde estou (pontos) e o que melhorou (desde a última vez).
export function HomePage({go}:{go:(p:PageId)=>void}){
  const s=useAppStore(x=>x.data),phase=currentPhase(today()),plan=s.plan,top=gainRanking(s,1,1)[0],pts=pointsPace(s)
  const note=[...s.tutorNotes].sort((a,b)=>b.date.localeCompare(a.date))[0]
  const since=sinceLast(s),act=activeDays(s),win=activityWindow(s)
  const next=achievementData(s).filter(a=>!a.done).sort((a,b)=>b.pct-a.pct)[0]
  const entry=new Set([...s.questionSessions.map(q=>q.date),...s.discursives.map(d=>d.date),...s.tutorNotes.map(n=>n.date)]).size+1
  const PH=phases(),phaseIdx=PH.findIndex(p=>p.id===phase.id),dte=daysToExam()
  const [first,...rest]=phase.name.split(' ')
  return <div className="nb-home">
    <header className="nb-head">
      <div><span className="mono">{WEEKDAY} · {fmtDate(today()).replace(/\//g,'.')} · ENTRADA Nº {entry}</span>
        <h1>Fase {phaseIdx+1}, <em>{(first+' '+rest.join(' ')).trim().toLowerCase()}.</em></h1>
        <p>{phase.goal}</p></div>
      <img className="nb-phase-img" src={IMG+(PHASE_IMG[phase.id]||PHASE_IMG.diagnostico)} alt="" aria-hidden="true"/>
      {dte!==null?<div className="stamp"><b>{dte}</b> dias · prova {examLabel().slice(0,5)}</div>:<div className="stamp"><b>Dia {studyDay()}</b> · edital suspenso</div>}
    </header>
    <div className="nb-grid">
      <section className="nb-card">
        <span className="mono">PROTOCOLO DO DIA</span><h3>{plan?'Próximas sessões':'Por onde começar'}</h3>
        <div className="nb-phases">{PH.map((p,i)=><div key={p.id} className={i===phaseIdx?'on':i<phaseIdx?'done':''}>{String(i+1).padStart(2,'0')} {p.name.toUpperCase()}</div>)}</div>
        {plan?<div className="nb-tasks">{plan.items.map((it,i)=><div className="nb-task" key={i}><i></i><div><span className={`k k-${it.kind}`}>{KIND[it.kind]}</span><b>{it.title}</b><small>{it.why}</small></div></div>)}</div>
          :top?<p className="nb-why">{top.t.title} ({top.t.discipline}): ganho esperado de <b>{f1(top.gain)} pt</b>. Na primeira sessão, o tutor monta o plano a partir do diagnóstico.</p>:null}
        <div className="nb-red"><span className="mono">REDAÇÃO NESTA FASE</span><p>{phase.redacao}</p></div>
        <button className="nb-btn" onClick={()=>askTutor(plan?`Tutor, vamos para a próxima sessão do plano: ${plan.items[0]?.title}.`:`Tutor, quero começar${top?`: ${top.t.title}`:''}.`)}><ClipboardCopy size={16}/> Pedir ao tutor</button>
      </section>
      <section className="nb-card">
        <span className="mono">MEDIÇÃO</span><h3>Pontos garantidos</h3>
        <div className="nb-big">{f1(pts.now)}<small> / 80</small></div>
        <div className="nb-ruler" role="img" aria-label={`${f1(pts.now)} de 80; 48 equivale à nota 6`}><span style={{width:`${pts.now/80*100}%`}}></span><i style={{left:`${48/80*100}%`}}></i></div>
        <span className="mono small">- - - linha tracejada: 48 pts = nota 6{pts.perWeek>0?` · ritmo +${f1(pts.perWeek)}/sem`:''}</span>
        <h3 className="mt">Desde a última vez</h3>
        {since.items.length?<><span className="mono small">EM {fmtDate(since.date!)}</span><div className="nb-since">{since.items.map((x,i)=><div key={i}><span>{x.label}</span><b className={x.good?'':'neutral'}>{x.value}</b></div>)}</div></>
          :<p className="nb-empty"><img className="nb-empty-img" src={IMG+'vazio.webp'} alt="" aria-hidden="true"/>Depois da primeira sessão, aqui aparece o que mudou: acertos, unidades que avançaram, erros resolvidos e pontos.</p>}
        <button className="nb-link" onClick={()=>go('performance')}>Ver desempenho →</button>
      </section>
      <section className="nb-card">
        <span className="mono">OBSERVAÇÃO DO TUTOR</span><h3>Nota</h3>
        {note?<><p className="nb-note">“{note.text}”</p><span className="mono small">{note.title} · {fmtDate(note.date)}</span></>:<p className="nb-empty">As observações do tutor depois de cada sessão aparecem aqui.</p>}
        <h3 className="mt">Constância</h3>
        <span className="mono small">{act} DIA{act===1?'':'S'} EM 4 SEMANAS</span>
        <div className="nb-dots">{win.map(d=><i key={d.date} className={`${d.on?'on':''} ${d.date===today()?'today':''}`} title={fmtDate(d.date)}></i>)}</div>
        {next&&<div className="nb-next"><span className="mono small">PRÓXIMO MARCO</span><div><span className="ic">{next.icon}</span><div><b>{next.title}</b><small>{next.desc}</small><div className="nb-mini"><span style={{width:`${next.pct}%`}}></span></div></div></div><button className="nb-link" onClick={()=>go('plan')}>Todos os marcos →</button></div>}
        <span className="mono small faint">{phase.end?`${Math.max(0,daysBetween(today(),phase.end))} dias para o fim desta fase`:phase.start?`${daysBetween(phase.start,today())+1}º dia desta fase · sem prazo até sair a nova data`:''}</span>
      </section>
    </div>
  </div>
}
