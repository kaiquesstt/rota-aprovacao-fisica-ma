import { PenLine, ShieldAlert, ShieldCheck, ShieldQuestion } from 'lucide-react'
import type { AppState } from '../types'
import { CUT_GRADE, CUT_LINE, MIN_PART_QUESTIONS, gradeEstimate, partMaxPoints, partSecured, partStats, wilson, type PartStat, type PartStatus } from '../lib/analytics'
import { Est, ciTip } from './Est'
import type { AppState as S } from '../types'

const statusText:Record<PartStatus,string>={sem_dados:'Sem dados suficientes',risco:'Abaixo do corte',atencao:'Pouca margem',seguro:'Acima do corte'}

function PartCard({p,simulation,s}:{p:PartStat;simulation?:{total:number;correct:number};s:S}){
  const Icon=p.status==='seguro'?ShieldCheck:p.status==='sem_dados'?ShieldQuestion:ShieldAlert
  const simPct=simulation&&simulation.total?Math.round(simulation.correct/simulation.total*100):null
  return <article className={`cut-card cut-${p.status}`}>
    <div className="cut-card-head">
      <div><span className="eyebrow">{p.id==='basicos'?'20 QUESTÕES · PESO 1':'30 QUESTÕES · PESO 2'}</span><h4>{p.label}</h4></div>
      <span className="cut-badge"><Icon size={15}/>{statusText[p.status]}</span>
    </div>
    <div className="cut-value"><strong>{p.accuracy===null?'—':<Est tip={ciTip(wilson(p.correct,p.questions),p.questions)}>{p.accuracy}%</Est>}</strong><small>{p.accuracy===null?`faltam ${p.missing} questões registradas para estimar`:`de acertos em ${p.questions} questões registradas`}</small></div>
    <div className="cut-meter" role="img" aria-label={`Acertos ${p.accuracy??'sem dados'}; referência em ${CUT_LINE}%`}>
      <span className="cut-fill" style={{width:`${p.accuracy??0}%`}}></span>
      <i className="cut-line" style={{left:`${CUT_LINE}%`}}><em>ref. {CUT_LINE}%</em></i>
    </div>
    <div className="cut-disciplines">{p.disciplines.map(d=><div key={d.name}><span>{d.name}</span><small>{p.id==='basicos'?`~${d.officialQuestions} q (estim.)`:`${d.officialQuestions} q no edital`}</small><b>{d.accuracy===null?'—':<Est tip={ciTip(wilson(d.correct,d.questions),d.questions)}>{d.accuracy}%</Est>}</b><small>{d.questions} feitas</small></div>)}</div>
    <div className="cut-foot"><span>Pontos garantidos nesta parte: <b>{partSecured(s,p.id).toFixed(1).replace('.',',')}</b> de {partMaxPoints(p.id)}</span>{simPct!==null&&<span>Último simulado: <b>{simPct}%</b></span>}</div>
  </article>
}

export function CutPanel({s}:{s:AppState}){
  const ps=partStats(s)
  const lastSplit=[...s.simulations].reverse().find(x=>(x.basicTotal||0)>0||(x.specificTotal||0)>0)
  // Nota objetiva: (Gerais + 2 × Específicos) / 3 ≥ 6,00 (itens 9.2 e 9.3)
  const est=gradeEstimate(s),grade=est?est.value:null
  const gradeStatus:PartStatus=grade===null?'sem_dados':grade<CUT_GRADE-.5?'risco':grade<CUT_GRADE+.5?'atencao':'seguro'
  // Redação: 0 a 10, eliminado abaixo de 6,00 (item 10.13.1). Média dos 3 últimos treinos com nota.
  const scored=s.discursives.filter(d=>d.score!==null&&d.kind!=='microtreino').slice(-3)
  const discAvg=scored.length?scored.reduce((a,d)=>a+(d.score as number)/d.maxScore,0)/scored.length:null
  const discPts=discAvg===null?null:Math.round(discAvg*100)/10
  const discStatus:PartStatus=scored.length<2||discPts===null?'sem_dados':discPts<6?'risco':discPts<7?'atencao':'seguro'
  const fmt=(x:number)=>x.toFixed(1).replace('.',',')
  return <article className="panel cut-panel">
    <div className="panel-title"><div><span className="eyebrow">LINHA DE CORTE</span><h3>Nota objetiva: Específicos valem o dobro</h3><p className="cut-note">Pelo edital (itens 9.2 e 9.3), a nota é (Gerais + 2 × Específicos) ÷ 3 e precisa ser pelo menos 6,00. Não há mínimo por parte: Física forte compensa Gerais fracos. A estimativa aparece a partir de {MIN_PART_QUESTIONS} questões registradas em cada parte.</p></div></div>
    <div className="cut-grid">
      <PartCard s={s} p={ps.basicos} simulation={lastSplit&&lastSplit.basicTotal?{total:lastSplit.basicTotal,correct:lastSplit.basicCorrect||0}:undefined}/>
      <PartCard s={s} p={ps.especificos} simulation={lastSplit&&lastSplit.specificTotal?{total:lastSplit.specificTotal,correct:lastSplit.specificCorrect||0}:undefined}/>
    </div>
    <div className={`cut-disc cut-${gradeStatus}`}>
      <ShieldCheck size={18}/>
      <div><b>Nota objetiva estimada</b><small>(Gerais + 2 × Específicos) ÷ 3 • mínimo 6,00</small></div>
      <strong>{grade===null||!est?'—':<Est tip={`Faixa provável: ${fmt(est.lo)} a ${fmt(est.hi)} (95%), pelo número de questões de cada parte.`}>{fmt(grade)} / 10</Est>}</strong>
      <span className="cut-badge">{grade===null?'medir as duas partes':grade>=CUT_GRADE?'Habilitado':'Abaixo de 6,00'}</span>
    </div>
    <div className={`cut-disc cut-${discStatus}`}>
      <PenLine size={18}/>
      <div><b>Redação</b><small>0 a 10 • mínimo 6,00 • média das 3 últimas</small></div>
      <strong>{discPts===null?'—':`${fmt(discPts)} / 10`}</strong>
      <span className="cut-badge">{scored.length<2?`${scored.length} redaç${scored.length===1?'ão':'ões'} com nota`:discPts!==null&&discPts>=6?'Acima de 6,00':'Abaixo de 6,00'}</span>
    </div>
  </article>
}
