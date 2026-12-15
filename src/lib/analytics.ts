import type { AppState, Topic, TopicStatus } from '../types'
import { topics, disciplineWeights, topicWeight } from '../data/topics'
import { addDays, daysBetween, today, weekStart, dateStr } from './date'
import { daysToExam as daysToExamFn } from './exam'

const statusScore:Record<TopicStatus,number>={nao_iniciado:0,estudando:45,revisando:72,dominado:100}
export const getProgress=(s:AppState,id:string)=>s.progress.find(p=>p.topicId===id)||{topicId:id,status:'nao_iniciado' as TopicStatus,updatedAt:null}
export const accuracyForTopic=(s:AppState,id:string)=>{const qs=s.questionSessions.filter(q=>q.topicId===id);const total=qs.reduce((a,b)=>a+b.total,0);if(!total)return null;return Math.round(qs.reduce((a,b)=>a+b.correct,0)/total*100)}
export const questionCountTopic=(s:AppState,id:string)=>s.questionSessions.filter(q=>q.topicId===id).reduce((a,b)=>a+b.total,0)
export const overallAccuracy=(s:AppState)=>{const total=s.questionSessions.reduce((a,b)=>a+b.total,0);return total?Math.round(s.questionSessions.reduce((a,b)=>a+b.correct,0)/total*100):0}
export const totalQuestions=(s:AppState)=>s.questionSessions.reduce((a,b)=>a+b.total,0)
export const totalStudySeconds=(s:AppState)=>s.sessions.reduce((a,b)=>a+(+b.durationSeconds||0),0)
export const openErrors=(s:AppState)=>s.errors.filter(e=>!e.resolved)
// Cobertura ponderada pelo que vale na prova: cada unidade pesa pelos pontos esperados (disciplina × peso da parte × incidência)
export const weightedCoverage=(s:AppState)=>{
  let n=0,d=0
  for(const t of topics){const w=topicWeight(t);n+=statusScore[getProgress(s,t.id).status]*w;d+=w}
  return d?Math.round(n/d):0
}
export const streak=(s:AppState)=>{const dates=[...new Set(s.sessions.map(x=>x.date))].sort().reverse();let c=0,d=today();for(;;){if(dates.includes(d)){c++;d=addDays(d,-1)}else if(c===0){d=addDays(d,-1);if(dates.includes(d)){c++;d=addDays(d,-1)}else break}else break}return c}

// ---------- Partes da prova (Edital nº 01/2026 SEAD/MA, itens 9.1 a 9.3) ----------
// Gerais (20 q, peso 1) e Específicos (30 q, peso 2) valem 0 a 10 cada. Habilitado quem tiver
// média ponderada (Gerais + 2 × Específicos) / 3 ≥ 6,00. Não há mínimo por parte para Professor.
// O id interno 'basicos' foi mantido do app original e representa os Conhecimentos Gerais.
export type PartId='basicos'|'especificos'
export const PART_DISCIPLINES:Record<PartId,string[]>={basicos:['Língua Portuguesa','Matemática e Raciocínio Lógico','Geografia e História do MA','Informática'],especificos:['Física']}
export const PART_LABEL:Record<PartId,string>={basicos:'Conhecimentos Gerais',especificos:'Conhecimentos Específicos'}
export const partOf=(discipline:string):PartId=>PART_DISCIPLINES.especificos.includes(discipline)?'especificos':'basicos'
export const MIN_PART_QUESTIONS=15
export const MIN_READINESS_QUESTIONS=30
// 60% de acertos nas duas partes equivale à nota 6,00. É a referência visual por parte.
export const CUT_LINE=60
export const CUT_GRADE=6
export const PART_WEIGHT:Record<PartId,number>={basicos:1,especificos:2}
export type PartStatus='sem_dados'|'risco'|'atencao'|'seguro'
export type PartStat={id:PartId;label:string;questions:number;correct:number;accuracy:number|null;coverage:number;status:PartStatus;missing:number;disciplines:Array<{name:string;questions:number;accuracy:number|null;officialQuestions:number;correct:number}>}
const partStatus=(acc:number|null):PartStatus=>acc===null?'sem_dados':acc<55?'risco':acc<65?'atencao':'seguro'
export function partStats(s:AppState):Record<PartId,PartStat>{
  const out={} as Record<PartId,PartStat>
  for(const id of ['basicos','especificos'] as PartId[]){
    const discs=PART_DISCIPLINES[id]
    const qs=s.questionSessions.filter(q=>discs.includes(q.discipline))
    const questions=qs.reduce((a,b)=>a+b.total,0),correct=qs.reduce((a,b)=>a+b.correct,0)
    const accuracy=questions>=MIN_PART_QUESTIONS?Math.round(correct/questions*100):null
    let n=0,d=0
    const disciplines=discs.map(name=>{
      const ts=topics.filter(t=>t.discipline===name),w=disciplineWeights[name]||0
      if(ts.length){n+=ts.reduce((a,t)=>a+statusScore[getProgress(s,t.id).status],0)/ts.length*w;d+=w}
      const dq=qs.filter(q=>q.discipline===name),tot=dq.reduce((a,b)=>a+b.total,0),cor=dq.reduce((a,b)=>a+b.correct,0)
      return {name,questions:tot,accuracy:tot?Math.round(cor/tot*100):null,officialQuestions:w,correct:cor}
    })
    out[id]={id,label:PART_LABEL[id],questions,correct,accuracy,coverage:d?Math.round(n/d):0,status:partStatus(accuracy),missing:Math.max(0,MIN_PART_QUESTIONS-questions),disciplines}
  }
  return out
}

// Nota objetiva estimada (0 a 10) pela média ponderada; null enquanto alguma parte não tem dados
export function objectiveGrade(ps:Record<PartId,PartStat>):number|null{
  const g=ps.basicos.accuracy,e=ps.especificos.accuracy
  if(g===null||e===null)return null
  return Math.round((g*PART_WEIGHT.basicos+e*PART_WEIGHT.especificos)/(PART_WEIGHT.basicos+PART_WEIGHT.especificos))/10
}
// Prontidão: só usa componentes com dados reais; sem base mínima, devolve null (nada de valores inventados)
export type Readiness={value:number|null;reason:string;parts:string[]}
export function readinessInfo(s:AppState):Readiness{
  const totalQ=totalQuestions(s)
  if(totalQ<MIN_READINESS_QUESTIONS)return {value:null,reason:`Registre mais ${MIN_READINESS_QUESTIONS-totalQ} questões para calcular`,parts:[]}
  const ps=partStats(s),accs=[ps.basicos.accuracy,ps.especificos.accuracy].filter((x):x is number=>x!==null)
  const grade=objectiveGrade(ps),acc=grade!==null?Math.round(grade*10):accs.length?Math.round(accs.reduce((a,b)=>a+b,0)/accs.length):overallAccuracy(s)
  const comps:Array<[string,number,number]>=[['cobertura do edital',weightedCoverage(s),.35],['acertos',acc,.35]]
  const sim=s.simulations.at(-1)?.percent;if(typeof sim==='number')comps.push(['último simulado',sim,.15])
  const w=comps.reduce((a,c)=>a+c[2],0)
  return {value:Math.round(comps.reduce((a,c)=>a+c[1]*c[2],0)/w),reason:`Baseada em ${comps.map(c=>c[0]).join(', ')}`,parts:comps.map(c=>c[0])}
}
export const readiness=(s:AppState)=>readinessInfo(s).value
export { daysToExam } from './exam'
// Progresso visual = só o status (Dominado = 100%). Os acertos aparecem separados, para não descontar duas vezes.
export const topicVisualScore=(s:AppState,t:Topic)=>statusScore[getProgress(s,t.id).status]
export const disciplineStats=(s:AppState)=>Object.keys(disciplineWeights).map(d=>{const ts=topics.filter(t=>t.discipline===d);const score=ts.length?Math.round(ts.reduce((a,t)=>a+topicVisualScore(s,t),0)/ts.length):0;const q=s.questionSessions.filter(x=>x.discipline===d);const total=q.reduce((a,b)=>a+b.total,0);const correct=q.reduce((a,b)=>a+b.correct,0);return {name:d,score,accuracy:total?Math.round(correct/total*100):0,questions:total,dominated:ts.filter(t=>getProgress(s,t.id).status==='dominado').length,totalTopics:ts.length}})
export const statusCounts=(s:AppState)=>topics.reduce((a,t)=>{const st=getProgress(s,t.id).status;a[st]++;return a},{nao_iniciado:0,estudando:0,revisando:0,dominado:0} as Record<TopicStatus,number>)
export function weekStats(s:AppState,offset=0){const a=dateStr(weekStart(offset)),b=dateStr(new Date(weekStart(offset).getTime()+7*86400000));const ss=s.sessions.filter(x=>x.date>=a&&x.date<b),qs=s.questionSessions.filter(x=>x.date>=a&&x.date<b),time=ss.reduce((x,y)=>x+y.durationSeconds,0),total=qs.reduce((x,y)=>x+y.total,0),correct=qs.reduce((x,y)=>x+y.correct,0);return {a,b,time,total,correct,acc:total?Math.round(correct/total*100):0,sessions:ss.length}}
export const weeklySeries=(s:AppState,n=8)=>Array.from({length:n},(_,i)=>{const w=weekStats(s,i-(n-1));return {week:w.a.slice(5).replace('-','/'),hours:+(w.time/3600).toFixed(1),questions:w.total,accuracy:w.acc}})

export const dailySeries=(s:AppState,days=15)=>Array.from({length:days},(_,i)=>{
  const date=addDays(today(),-(days-1-i))
  const ss=s.sessions.filter(x=>x.date===date)
  const qs=s.questionSessions.filter(x=>x.date===date)
  const seconds=ss.reduce((a,b)=>a+(+b.durationSeconds||0),0)
  const total=qs.reduce((a,b)=>a+b.total,0)
  const correct=qs.reduce((a,b)=>a+b.correct,0)
  return {date,day:`${date.slice(8,10)}/${date.slice(5,7)}`,hours:+(seconds/3600).toFixed(1),minutes:Math.round(seconds/60),questions:total,accuracy:total?Math.round(correct/total*100):null}
})

// Mapa de calor: 5 semanas (segunda a domingo), terminando na semana atual
export const activityHeatmap=(s:AppState,weeks=5)=>{const start=dateStr(weekStart(-(weeks-1)));return Array.from({length:weeks*7},(_,i)=>{const date=addDays(start,i);const future=date>today();const seconds=s.sessions.filter(x=>x.date===date).reduce((a,b)=>a+b.durationSeconds,0);const questions=s.questionSessions.filter(x=>x.date===date).reduce((a,b)=>a+b.total,0);return {date,future,minutes:Math.round(seconds/60),questions,score:future?-1:Math.min(4,Math.ceil((seconds/60+questions*1.5)/35))}})}
export const xpInfo=(s:AppState)=>{const xp=Math.round(totalStudySeconds(s)/60)+totalQuestions(s)*2+topics.filter(t=>getProgress(s,t.id).status==='dominado').length*45+s.errors.filter(e=>e.resolved).length*20;const level=Math.floor(xp/500)+1;return {xp,level,current:xp%500,next:500}}
export const recentActivity=(s:AppState)=>[
  ...s.sessions.map(x=>({date:x.createdAt||`${x.date}T12:00:00`,kind:'Estudo',title:x.topicTitle||'Sessão de estudo',detail:`${Math.round(x.durationSeconds/60)} min`})),
  ...s.questionSessions.map(x=>({date:x.createdAt||`${x.date}T12:00:00`,kind:'Questões',title:x.topicTitle,detail:`${x.total} questões • ${x.accuracy}%`}))
].sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,8)


export type AchievementInfo={id:string;icon:string;title:string;desc:string;current:number;target:number;suffix?:string;done:boolean;pct:number;currentLabel:string;targetLabel:string}
export function achievementData(s:AppState):AchievementInfo[]{
  const totalQ=totalQuestions(s),resolved=s.errors.filter(e=>e.resolved).length,pts=securedPoints(s)
  const full=s.discursives.filter(d=>d.kind!=='microtreino'),micro=s.discursives.length-full.length
  const diagDone=(d:string)=>s.questionSessions.some(q=>q.discipline===d&&q.origin==='diagnostico')?1:0
  const fcc=s.questionSessions.filter(q=>/prova real/i.test(q.bank||'')).length
  const D:Array<[string,string]>=[['Física','⚛️'],['Língua Portuguesa','📖'],['Matemática e Raciocínio Lógico','🧮'],['Geografia e História do MA','🗺️'],['Informática','💻']]
  const list=[
    ...D.map(([d,icon])=>({id:`diag-${d}`,icon,title:`Diagnóstico: ${d}`,desc:`Fazer a lista diagnóstica de ${d}`,current:diagDone(d),target:1})),
    {id:'red1',icon:'✍️',title:'Primeira redação',desc:'Escrever a redação diagnóstica',current:full.length,target:1},
    {id:'redmao',icon:'🖋️',title:'À mão',desc:'Escrever uma redação à mão, como na prova',current:full.filter(d=>d.mode==='manuscrita').length,target:1},
    {id:'red6',icon:'📜',title:'Redação acima do mínimo',desc:'Tirar 6 ou mais numa redação',current:full.some(d=>(d.score??0)>=6)?1:0,target:1},
    {id:'micro5',icon:'🧪',title:'Cinco microtreinos',desc:'Fazer 5 microtreinos de redação',current:micro,target:5},
    {id:'fcc1',icon:'🎯',title:'Prova real',desc:'Resolver um bloco de prova real da FCC',current:fcc,target:1},
    {id:'q100',icon:'🏅',title:'Cem questões',desc:'Resolver 100 questões',current:totalQ,target:100},
    {id:'q300',icon:'🎖️',title:'Trezentas questões',desc:'Resolver 300 questões',current:totalQ,target:300},
    {id:'err10',icon:'🔧',title:'Dez erros resolvidos',desc:'Retomar e acertar 10 erros do caderno',current:resolved,target:10},
    {id:'err30',icon:'🛠️',title:'Trinta erros resolvidos',desc:'Retomar e acertar 30 erros do caderno',current:resolved,target:30},
    ...[10,20,30,40].map(n=>({id:`pts${n}`,icon:'📐',title:`${n} pontos garantidos`,desc:`Chegar a ${n} dos 80 pontos da objetiva`,current:Math.floor(pts*10)/10,target:n})),
    {id:'pts48',icon:'🛡️',title:'Nota 6 no mapa',desc:'Chegar a 48 pontos garantidos (equivale à nota 6)',current:Math.floor(pts*10)/10,target:48},
    {id:'ativo20',icon:'📅',title:'Mês constante',desc:'Estudar em 20 dias de uma janela de 4 semanas',current:activeDays(s),target:20},
    {id:'sim1',icon:'📝',title:'Primeiro simulado',desc:'Fazer um simulado completo',current:s.simulations.length,target:1},
  ] as Array<{id:string;icon:string;title:string;desc:string;current:number;target:number;suffix?:string}>
  return list.map(a=>{const raw=Number.isFinite(a.current)?a.current:0;const done=raw>=a.target;const pct=Math.max(0,Math.min(100,Math.round(raw/a.target*100)));return {...a,done,pct,currentLabel:`${String(raw).replace('.',',')}${a.suffix||''}`,targetLabel:`${a.target}${a.suffix||''}`}})
}
// Dias com estudo nas últimas n semanas (sem "sequência" que zera: constância sem culpa)
export function activityDates(s:AppState){return new Set([...s.sessions.map(x=>x.date),...s.questionSessions.map(x=>x.date),...s.discursives.map(x=>x.date)])}
export function activeDays(s:AppState,days=28){const set=activityDates(s),start=addDays(today(),-(days-1));return [...set].filter(d=>d>=start&&d<=today()).length}
export function activityWindow(s:AppState,days=28){const set=activityDates(s),start=addDays(today(),-(days-1));return Array.from({length:days},(_,i)=>{const d=addDays(start,i);return {date:d,on:set.has(d)}})}
// XP discreto: soma de coisas reais feitas
export function xpReal(s:AppState){
  const full=s.discursives.filter(d=>d.kind!=='microtreino').length,micro=s.discursives.length-full
  const xp=totalQuestions(s)*2+s.errors.filter(e=>e.resolved).length*15+full*40+micro*15+achievementData(s).filter(a=>a.done).length*50
  return {xp,level:Math.floor(xp/500)+1,current:xp%500,next:500}
}
// "Desde a última vez": o que mudou no último dia com registros, comparado ao que havia antes
export type Since={label:string;value:string;good:boolean}
export function sinceLast(s:AppState):{date:string|null;items:Since[]}{
  const last=[...activityDates(s),...s.statusLog.map(e=>e.date.slice(0,10))].sort().at(-1)||null
  if(!last)return {date:null,items:[]}
  const items:Since[]=[],f1=(x:number)=>x.toFixed(1).replace('.',',')
  // acerto por unidade praticada no dia: acumulado antes × bloco do dia
  const day=s.questionSessions.filter(q=>q.date===last)
  for(const id of [...new Set(day.map(q=>q.topicId))]){
    const t=topics.find(x=>x.id===id),before=s.questionSessions.filter(q=>q.topicId===id&&q.date<last),now=day.filter(q=>q.topicId===id)
    const bn=before.reduce((a,q)=>a+q.total,0),bc=before.reduce((a,q)=>a+q.correct,0),nn=now.reduce((a,q)=>a+q.total,0),nc=now.reduce((a,q)=>a+q.correct,0)
    const pNow=Math.round(nc/nn*100)
    items.push(bn?{label:t?.title||'Unidade',value:`${Math.round(bc/bn*100)}% → ${pNow}%`,good:pNow>=Math.round(bc/bn*100)}:{label:t?.title||'Unidade',value:`${nc}/${nn} na primeira lista`,good:true})
  }
  // status que mudaram no dia
  const lastSt=new Map<string,typeof s.statusLog[number]>();for(const e of s.statusLog.filter(e=>e.date.slice(0,10)===last))lastSt.set(e.topicId,e)
  for(const e of lastSt.values()){const t=topics.find(x=>x.id===e.topicId);if(t)items.push({label:t.title,value:({dominado:'Dominado',revisando:'Em consolidação',estudando:'Lacuna',nao_iniciado:'Não visto'} as Record<string,string>)[e.status],good:e.status!=='estudando'})}
  const res=s.errors.filter(e=>e.resolved&&e.resolvedAt===last).length
  if(res)items.push({label:'Erros resolvidos',value:String(res),good:true})
  // redação: critérios que subiram em relação à anterior
  const reds=s.discursives.filter(d=>d.kind!=='microtreino'&&d.criteria).sort((a,b)=>a.date.localeCompare(b.date)),lr=reds.at(-1),pr=reds.at(-2)
  if(lr&&pr&&lr.date===last)for(const [k,v] of Object.entries(lr.criteria!)){const pv=pr.criteria?.[k as keyof typeof pr.criteria];if(pv!==undefined&&v-pv>=.2)items.push({label:`Redação: ${k==='recorte'?'recorte':k==='interpretacao'?'leitura crítica':k==='progressao'?'progressão':k}`,value:`+${f1(v-pv)}`,good:true})}
  // pontos garantidos: antes do dia × agora
  const at=(d:string)=>{const st=new Map<string,TopicStatus>();for(const e of [...s.statusLog].sort((a,b)=>a.date.localeCompare(b.date)))if(e.date.slice(0,10)<=d)st.set(e.topicId,e.status);let p=0;for(const [id,x] of st){const t=topics.find(t=>t.id===id);if(t)p+=topicWeight(t)*MASTERY[x]}return p}
  const dp=at(last)-at(addDays(last,-1))
  if(Math.abs(dp)>=.1)items.unshift({label:'Pontos garantidos',value:`${dp>0?'+':''}${f1(dp)}`,good:dp>0})
  return {date:last,items:items.slice(0,6)}
}

// ---------- Itens do edital (nível intermediário do mapa) ----------
export const itemsOfGroup=(group:string)=>[...new Set(topics.filter(t=>t.group===group).map(t=>t.officialItem))]

// ---------- Revisão misturada ----------
// Unidades dominadas há mais tempo sem contato (status ou questões), para montar listas de revisão.
export const REVIEW_AFTER_DAYS=10
export function reviewQueue(s:AppState,n=8){
  return topics.filter(t=>getProgress(s,t.id).status==='dominado').map(t=>{
    const p=getProgress(s,t.id),dates=[p.updatedAt?dateStr(new Date(p.updatedAt)):'',...s.questionSessions.filter(q=>q.topicId===t.id).map(q=>q.date)].filter(Boolean).sort()
    const last=dates.at(-1)||today()
    return {t,last,days:daysBetween(last,today())}
  }).filter(x=>x.days>=REVIEW_AFTER_DAYS).sort((a,b)=>b.days-a.days).slice(0,n)
}

// ---------- Ganho esperado e pontos garantidos (categoria 3) ----------
// Domínio estimado de uma unidade (0 a 1) pelo status; se houver questões, mistura com a taxa de acerto.
export const MASTERY:Record<TopicStatus,number>={nao_iniciado:0,estudando:.35,revisando:.7,dominado:1}
export function masteryOf(s:AppState,t:Topic){
  const st=getProgress(s,t.id).status,acc=accuracyForTopic(s,t.id),base=MASTERY[st]
  return acc===null||st==='dominado'?base:Math.round((base*.6+acc/100*.4)*100)/100
}
// Ganho esperado = pontos da unidade (de 80) × o quanto falta dominar
export type Gain={t:Topic;weight:number;mastery:number;gain:number;openErrors:number}
export function gainRanking(s:AppState,n=8,perDiscipline=2):Gain[]{
  const rows=topics.map(t=>{const w=topicWeight(t),m=masteryOf(s,t);return {t,weight:w,mastery:m,gain:w*(1-m),openErrors:s.errors.filter(e=>e.topicId===t.id&&!e.resolved).length}})
    .filter(x=>x.gain>0).sort((a,b)=>b.gain-a.gain||b.openErrors-a.openErrors)
  const out:Gain[]=[],count:Record<string,number>={}
  for(const x of rows){if(out.length>=n)break;if((count[x.t.discipline]||0)>=perDiscipline)continue;count[x.t.discipline]=(count[x.t.discipline]||0)+1;out.push(x)}
  return out
}
export const securedPoints=(s:AppState)=>topics.reduce((a,t)=>a+topicWeight(t)*MASTERY[getProgress(s,t.id).status],0)
// Pontos garantidos semana a semana, reconstruídos pelo histórico de status do diário
export function pointsSeries(s:AppState,weeks=8){
  const log=[...s.statusLog].sort((a,b)=>a.date.localeCompare(b.date)),byId=new Map(topics.map(t=>[t.id,t]))
  return Array.from({length:weeks},(_,i)=>{
    const end=addDays(dateStr(weekStart(i-(weeks-1))),6),st=new Map<string,TopicStatus>()
    for(const e of log){if(e.date.slice(0,10)<=end)st.set(e.topicId,e.status)}
    let pts=0;for(const [id,status] of st){const t=byId.get(id);if(t)pts+=topicWeight(t)*MASTERY[status]}
    return {week:end.slice(8,10)+'/'+end.slice(5,7),points:Math.round(pts*10)/10}
  })
}
export function pointsPace(s:AppState){
  // Só calcula ritmo com pelo menos 2 semanas de histórico; usa até as últimas 4 semanas
  const now=securedPoints(s),dte=daysToExamFn(),weeksLeft=dte===null?null:Math.max(0,dte/7)
  const first=[...s.statusLog].map(e=>e.date.slice(0,10)).sort()[0]
  const span=first?daysBetween(first,today())/7:0
  if(span<2)return {now,perWeek:0,projected:weeksLeft===null?null:now,weeksLeft}
  const w=Math.min(4,Math.floor(span)),series=pointsSeries(s,w+1)
  const perWeek=Math.max(0,(now-series[0].points)/w)
  return {now,perWeek,projected:weeksLeft===null?null:Math.min(80,now+perWeek*weeksLeft),weeksLeft}
}

// ---------- Tempo por questão × orçamento da prova (categoria 4) ----------
// Prova de 4h: reserva de referência de 60 min para a redação e 10 min para o cartão-resposta;
// sobram 170 min para 50 questões ≈ 3,4 min (204 s) por questão. É referência de ritmo, não meta.
export const EXAM_MINUTES=240,REDACAO_MINUTES=60,CARD_MINUTES=10,EXAM_QUESTIONS=50
export const BUDGET_SECONDS=Math.round((EXAM_MINUTES-REDACAO_MINUTES-CARD_MINUTES)*60/EXAM_QUESTIONS)
const perQuestionSeconds=(q:AppState['questionSessions'][number])=>q.perQuestion?.length?q.perQuestion.map(p=>p.seconds):q.secondsPerQuestion?.length?q.secondsPerQuestion:[]
export type TimeRow={name:string;examQuestions:number;timed:number;avg:number|null;over:number;overPct:number|null}
export function timeByDiscipline(s:AppState):TimeRow[]{
  return Object.entries(disciplineWeights).map(([name,examQuestions])=>{
    const qs=s.questionSessions.filter(q=>q.discipline===name&&(q.durationSeconds||0)>0&&q.total>0)
    const timed=qs.reduce((a,q)=>a+q.total,0),secs=qs.reduce((a,q)=>a+(q.durationSeconds||0),0)
    const each=qs.flatMap(perQuestionSeconds).filter(x=>x>0),over=each.filter(x=>x>BUDGET_SECONDS).length
    return {name,examQuestions,timed,avg:timed?Math.round(secs/timed):null,over,overPct:each.length?Math.round(over/each.length*100):null}
  })
}
// Projeção: as 50 questões no ritmo atual de cada disciplina (sem dados = orçamento de referência)
export function examTimeProjection(s:AppState){
  const rows=timeByDiscipline(s),hasData=rows.some(r=>r.avg!==null)
  const objective=rows.reduce((a,r)=>a+(r.avg??BUDGET_SECONDS)*r.examQuestions,0)/60
  return {hasData,objectiveMinutes:Math.round(objective),leftForRedacao:Math.round(EXAM_MINUTES-CARD_MINUTES-objective),estimatedDisciplines:rows.filter(r=>r.avg===null).map(r=>r.name)}
}

// ---------- Leitura dos dados (categoria 6) ----------
// Origem de um bloco: diagnóstico, estudo ou prova real da FCC (o termômetro mais honesto)
export type Source='todas'|'estudo'|'diagnostico'|'fcc'
export const SOURCE_LABEL:Record<Source,string>={todas:'Todas',estudo:'Estudo',diagnostico:'Diagnóstico',fcc:'Provas FCC reais'}
type QS=AppState['questionSessions'][number]
export const sourceOf=(q:QS):Exclude<Source,'todas'>=>/prova real/i.test(q.bank||'')?'fcc':q.origin==='diagnostico'?'diagnostico':'estudo'
export const filterSource=(s:AppState,src:Source):AppState=>src==='todas'?s:{...s,questionSessions:s.questionSessions.filter(q=>sourceOf(q)===src)}
// Intervalo de Wilson (95%) para uma proporção de acertos, em %
export function wilson(c:number,n:number):[number,number]|null{
  if(!n)return null
  const z=1.96,p=c/n,den=1+z*z/n,mid=(p+z*z/(2*n))/den,half=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/den
  return [Math.max(0,Math.round((mid-half)*100)),Math.min(100,Math.round((mid+half)*100))]
}
// Nota objetiva estimada com faixa: (G + 2E)/3, variância (Vg + 4Ve)/9 (aproximação normal)
export function gradeEstimate(s:AppState){
  const ps=partStats(s),g=ps.basicos,e=ps.especificos
  if(g.accuracy===null||e.accuracy===null)return null
  const pg=g.correct/g.questions,pe=e.correct/e.questions
  const v=(pg*(1-pg)/g.questions+4*pe*(1-pe)/e.questions)/9,sd=Math.sqrt(v)
  const val=(pg+2*pe)/3*10
  return {value:Math.round(val*10)/10,lo:Math.max(0,Math.round((val-1.96*sd*10)*10)/10),hi:Math.min(10,Math.round((val+1.96*sd*10)*10)/10)}
}
// Por disciplina: acerto com faixa, pontos perdidos na prática (de 80) e cobertura em pontos por status
export function disciplineReading(s:AppState){
  return Object.entries(disciplineWeights).map(([name,examQ])=>{
    const w=partOf(name)==='especificos'?PART_WEIGHT.especificos:PART_WEIGHT.basicos,maxPts=examQ*w
    const qs=s.questionSessions.filter(q=>q.discipline===name),n=qs.reduce((a,q)=>a+q.total,0),c=qs.reduce((a,q)=>a+q.correct,0)
    const byStatus={dominado:0,revisando:0,estudando:0,nao_iniciado:0} as Record<TopicStatus,number>
    for(const t of topics.filter(t=>t.discipline===name))byStatus[getProgress(s,t.id).status]+=topicWeight(t)
    return {name,examQ,maxPts,n,c,acc:n?Math.round(c/n*100):null,ci:wilson(c,n),lost:n?Math.round(maxPts*(1-c/n)*10)/10:null,byStatus}
  })
}
// Semanas: questões, acerto da semana e média móvel de 3 semanas (ponderada pelas questões)
export function weeklyReading(s:AppState,n=10){
  const w=Array.from({length:n},(_,i)=>{const x=weekStats(s,i-(n-1));return {week:x.a.slice(8,10)+'/'+x.a.slice(5,7),questions:x.total,correct:x.correct,accuracy:x.total?x.acc:null as number|null}})
  return w.map((x,i)=>{const win=w.slice(Math.max(0,i-2),i+1),t=win.reduce((a,b)=>a+b.questions,0);return {...x,moving:t?Math.round(win.reduce((a,b)=>a+b.correct,0)/t*100):null}})
}
// Chutes: com 5 alternativas, o acaso dá 20%; bem acima disso indica conhecimento parcial
export function guessStats(s:AppState){
  const g=s.questionSessions.flatMap(q=>q.perQuestion||[]).filter(p=>p.guess)
  const c=g.filter(p=>p.correct).length
  return {n:g.length,c,acc:g.length?Math.round(c/g.length*100):null,ci:wilson(c,g.length)}
}
// Pontos garantidos por parte (para o painel de corte)
export const partSecured=(s:AppState,id:PartId)=>topics.filter(t=>partOf(t.discipline)===id).reduce((a,t)=>a+topicWeight(t)*MASTERY[getProgress(s,t.id).status],0)
export const partMaxPoints=(id:PartId)=>Object.entries(disciplineWeights).filter(([d])=>partOf(d)===id).reduce((a,[,q])=>a+q*PART_WEIGHT[id],0)
