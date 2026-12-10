import type { AppState, TopicStatus } from '../types'
import { disciplineReading } from '../lib/analytics'
import { STATUS_LABEL } from '../lib/status'

// Cobertura em PONTOS (não em número de unidades): cada disciplina vale o que vale na prova
const ORDER:TopicStatus[]=['dominado','revisando','estudando','nao_iniciado']
const COLOR:Record<TopicStatus,string>={dominado:'#18a47c',revisando:'#4f9cf2',estudando:'#e9ad3e',nao_iniciado:'#d5dfe6'}
const f=(x:number)=>(Math.round(x*10)/10).toString().replace('.',',')
export function StatusPoints({s}:{s:AppState}){
  const rows=disciplineReading(s),max=Math.max(...rows.map(r=>r.maxPts))
  const tot=ORDER.map(st=>({st,v:rows.reduce((a,r)=>a+r.byStatus[st],0)}))
  return <div className="status-points">
    {rows.map(r=><div className="sp-row" key={r.name}><div><b>{r.name}</b><small>{r.maxPts} pts</small></div>
      <div className="sp-track" style={{width:`${r.maxPts/max*100}%`}}>{ORDER.map(st=>r.byStatus[st]>0&&<span key={st} style={{width:`${r.byStatus[st]/r.maxPts*100}%`,background:COLOR[st]}} title={`${STATUS_LABEL[st]}: ${f(r.byStatus[st])} pts`}></span>)}</div></div>)}
    <div className="sp-legend">{tot.map(x=><span key={x.st}><i style={{background:COLOR[x.st]}}></i>{STATUS_LABEL[x.st]} <b>{f(x.v)}</b></span>)}<small>pontos de 80</small></div>
  </div>
}
