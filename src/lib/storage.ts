import type { AppState, DiscursiveRecord } from '../types'
import { dateStr, today } from './date'
import { setExam } from './exam'

// Os dados de estudo vêm do diário (public/diario.json), escrito pelo tutor no repositório.
// No navegador ficam só as preferências e uma cópia do último diário, para abrir sem internet.
// O site do PA fica no mesmo domínio (kaiquesstt.github.io): estas chaves são exclusivas da versão MA.
export const PREFS_KEY='seduc-ma-fisica-prefs-v2'
const DIARY_CACHE_KEY='seduc-ma-fisica-diario-cache-v1'
export const DIARY_URL=`${import.meta.env.BASE_URL}diario.json`
export const DIARY_GITHUB_URL='https://github.com/kaiquesstt/rota-aprovacao-fisica-ma/blob/main/public/diario.json'

export function defaultState():AppState{
  return {version:'2.0.0',progress:[],sessions:[],questionSessions:[],errors:[],simulations:[],discursives:[],tutorNotes:[],plan:null,statusLog:[],achievementsSeen:[],settings:{theme:'light',displayName:''},meta:{}}
}

const arr=<T,>(x:unknown):T[]=>Array.isArray(x)?x as T[]:[]
function normalizeDiscursives(x:unknown):DiscursiveRecord[]{
  return arr<any>(x).filter(d=>d&&typeof d==='object').map((d,i)=>({
    id:String(d.id||`disc-${i}`),
    date:String(d.date||(d.createdAt?dateStr(new Date(d.createdAt)):today())),
    createdAt:d.createdAt,theme:String(d.theme||'Redação'),topicId:d.topicId||undefined,
    prompt:d.prompt||'',answer:d.answer||'',lines:Number.isFinite(+d.lines)?+d.lines:0,
    score:d.score===null||d.score===undefined||d.score===''||!Number.isFinite(+d.score)?null:+d.score,
    maxScore:Number.isFinite(+d.maxScore)&&+d.maxScore>0?+d.maxScore:10,notes:d.notes||'',feedback:d.feedback||'',
    kind:d.kind==='microtreino'?'microtreino':'redacao',mode:d.mode==='manuscrita'?'manuscrita':'digitada',
    minutes:Number.isFinite(+d.minutes)&&+d.minutes>0?+d.minutes:undefined,plan:d.plan||undefined,piece:d.piece||undefined,
    criteria:d.criteria&&typeof d.criteria==='object'?d.criteria:undefined,problems:Array.isArray(d.problems)?d.problems:undefined
  }))
}

type Diary={updatedAt?:string;progress?:unknown;sessions?:unknown;questionSessions?:unknown;errors?:unknown;simulations?:unknown;discursives?:unknown;tutorNotes?:unknown;plan?:any;statusLog?:unknown;exam?:any}
function fromDiary(d:Diary,prefs:Partial<AppState>,source:string):AppState{
  const base=defaultState()
  setExam(d.exam)
  return {...base,
    progress:arr(d.progress),sessions:arr(d.sessions),questionSessions:arr(d.questionSessions),errors:arr(d.errors),
    simulations:arr(d.simulations),discursives:normalizeDiscursives(d.discursives),tutorNotes:arr(d.tutorNotes),plan:d.plan&&Array.isArray(d.plan.items)?d.plan:null,statusLog:arr(d.statusLog),
    achievementsSeen:arr<string>(prefs.achievementsSeen),settings:{...base.settings,...(prefs.settings||{})},
    meta:{diaryUpdatedAt:d.updatedAt,diarySource:source}}
}
function readJSON<T>(key:string):T|null{try{const raw=localStorage.getItem(key);return raw?JSON.parse(raw) as T:null}catch{return null}}

export async function loadInitialState():Promise<{state:AppState;source:string}>{
  const prefs=readJSON<Partial<AppState>>(PREFS_KEY)||{}
  try{
    const res=await fetch(`${DIARY_URL}?t=${Date.now()}`,{cache:'no-store'})
    if(!res.ok)throw new Error(String(res.status))
    const diary=await res.json() as Diary
    try{localStorage.setItem(DIARY_CACHE_KEY,JSON.stringify(diary))}catch{}
    return {state:fromDiary(diary,prefs,'online'),source:'Diário online'}
  }catch{
    const cached=readJSON<Diary>(DIARY_CACHE_KEY)
    if(cached)return {state:fromDiary(cached,prefs,'cache'),source:'Cópia salva (sem internet)'}
    return {state:fromDiary({},prefs,'vazio'),source:'Diário indisponível'}
  }
}

export function persistPrefs(state:AppState){
  try{localStorage.setItem(PREFS_KEY,JSON.stringify({settings:state.settings,achievementsSeen:state.achievementsSeen}))}catch{}
}
