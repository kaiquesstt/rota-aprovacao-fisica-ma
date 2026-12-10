// Fases da preparação (referência, sem datas por assunto). O tutor ajusta se o ritmo pedir.
export interface Phase { id:string; name:string; start:string; end:string; goal:string; redacao:string }
export const PHASES:Phase[]=[
  {id:'diagnostico',name:'Diagnóstico',start:'2026-12-10',end:'2027-01-04',
   goal:'Medir cada disciplina por blocos, marcar o que já está dominado e achar as lacunas que mais valem pontos.',
   redacao:'Uma redação diagnóstica para medir seu nível de escrita em cada critério da grade da FCC, e microtreinos no ponto mais fraco.'},
  {id:'construcao',name:'Construção',start:'2027-01-05',end:'2027-02-28',
   goal:'Fechar lacunas em ordem de ganho esperado, com Português toda semana e revisões misturadas a cada poucas sessões.',
   redacao:'Uma redação por semana (uma a cada 3 ou 4 à mão), com reescrita do parágrafo mais fraco; microtreinos nos dias curtos.'},
  {id:'reta-final',name:'Reta final',start:'2027-03-01',end:'2027-04-04',
   goal:'Revisão misturada, questões reais de provas da FCC e simulados completos no tempo de prova.',
   redacao:'Duas redações por semana, a maioria à mão, em até 60 minutos.'},
]
export const currentPhase=(date:string)=>PHASES.find(p=>date>=p.start&&date<=p.end)||(date<PHASES[0].start?PHASES[0]:PHASES[PHASES.length-1])
