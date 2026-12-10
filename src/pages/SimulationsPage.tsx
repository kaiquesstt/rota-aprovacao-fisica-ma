import { Target } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'

const pct=(c:number,t:number)=>t?Math.round(c/t*100):0

export function SimulationsPage(){
  const s=useAppStore(x=>x.data)
  return <div><div className="page-heading"><div><span className="eyebrow">SIMULADOS</span><h1>Provas completas, quando fizer.</h1><p>O tutor registra cada simulado separando Gerais e Específicos; o resultado alimenta o painel da nota objetiva.</p></div></div>
    <article className="panel"><div className="panel-title"><div><span className="eyebrow">HISTÓRICO</span><h3>Resultados</h3></div><Target/></div>{s.simulations.slice().reverse().map(x=><div className="upcoming-row" key={x.id}><div><b>{x.name||'Simulado'}</b><small>{x.date}{x.basicTotal||x.specificTotal?` · Gerais ${pct(x.basicCorrect||0,x.basicTotal||0)}% · Específicos ${pct(x.specificCorrect||0,x.specificTotal||0)}%`:''}</small></div><span>{x.percent}%</span></div>)}{!s.simulations.length&&<p className="muted">Nenhum simulado registrado.</p>}</article></div>
}
