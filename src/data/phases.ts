// Fases da preparação (referência, sem datas por assunto). O tutor ajusta se o ritmo pedir.
import { addDays } from '../lib/date'
import { exam, retaFinalStart } from '../lib/exam'
export interface Phase { id:string; name:string; start:string|null; end:string|null; goal:string; redacao:string }
const BASE:Phase[]=[
  {id:'diagnostico',name:'Diagnóstico',start:'2026-12-10',end:'2026-12-14',
   goal:'Medir cada disciplina por blocos, marcar o que já está dominado e achar as lacunas que mais valem pontos.',
   redacao:'Uma redação diagnóstica para medir seu nível de escrita em cada critério da grade da FCC, e microtreinos no ponto mais fraco.'},
  {id:'construcao',name:'Construção',start:'2026-12-15',end:null,
   goal:'Fechar lacunas em ordem de ganho esperado, com Português toda semana e revisões misturadas a cada poucas sessões.',
   redacao:'Uma redação por semana (uma a cada 3 ou 4 à mão), com reescrita do parágrafo mais fraco; microtreinos nos dias curtos.'},
  {id:'reta-final',name:'Reta final',start:null,end:null,
   goal:'Revisão misturada, questões reais de provas da FCC e simulados completos no tempo de prova.',
   redacao:'Duas redações por semana, a maioria à mão, em até 60 minutos.'},
]
// Datas das fases: o diagnóstico já terminou; a construção vai até 5 semanas antes da prova;
// sem data de prova (edital suspenso), a construção fica em aberto e a reta final sem datas.
export function phases():Phase[]{
  const rf=retaFinalStart(),e=exam()
  return BASE.map(p=>p.id==='construcao'?{...p,end:rf?addDays(rf,-1):null}:p.id==='reta-final'?{...p,start:rf,end:e.date}:p)
}
export const phaseRange=(p:Phase)=>p.start&&p.end?`${p.start}|${p.end}`:p.start?`${p.start}|`:''
export function currentPhase(date:string):Phase{
  const ps=phases()
  return ps.find(p=>p.start&&date>=p.start&&(!p.end||date<=p.end))||(ps[0].start&&date<ps[0].start?ps[0]:ps.filter(p=>p.start&&date>=p.start).at(-1)||ps[0])
}
