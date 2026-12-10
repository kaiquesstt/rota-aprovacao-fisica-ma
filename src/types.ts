export type TopicStatus = 'nao_iniciado' | 'estudando' | 'revisando' | 'dominado'

export interface Topic {
  id: string
  discipline: string
  group: string
  officialItem: string
  title: string
  minutes: number
  part: string
  officialQuestions: number
  legacyId?: string
  incidence: 1|2|3
}

export interface ProgressItem { topicId:string; status:TopicStatus; updatedAt:string|null; origin?:'diagnostico'|'estudo' }
export interface StudySession { id?:string; topicId?:string; topicTitle?:string; discipline?:string; group?:string; type?:string; durationSeconds:number; objective?:string; date:string; createdAt?:string }
export interface QuestionSession { id:string; topicId:string; discipline:string; topicTitle:string; bank?:string; year?:number; total:number; correct:number; wrong:number; accuracy:number; reason?:string; notes?:string; date:string; createdAt?:string; source?:string; importId?:string; durationSeconds?:number; secondsPerQuestion?:number[]; perQuestion?:QuestionAnswer[]; origin?:'diagnostico'|'estudo' }
export interface QuestionAnswer { n:number; correct:boolean; seconds:number; marked?:string; answer?:string; guess?:boolean }
export interface ErrorRecord { id:string; topicId:string; title?:string; note?:string; reason?:string; date:string; resolved?:boolean; resolvedAt?:string; tags?:string[]; questionSessionId?:string; n?:number; concept?:string; asked?:string; marked?:string; answer?:string; reasoning?:string; tip?:string; seconds?:number }
export interface Simulation { id:string; date:string; total?:number; correct?:number; percent:number; name?:string; durationMinutes?:number; basicTotal?:number; basicCorrect?:number; specificTotal?:number; specificCorrect?:number }
export type RedacaoCriterion='recorte'|'interpretacao'|'progressao'|'vocabulario'|'coesao'|'morfossintaxe'
export interface RedacaoProblem { criterion:RedacaoCriterion; concept:string; excerpt?:string; fix?:string }
export interface DiscursiveRecord { id:string; date:string; createdAt?:string; theme:string; topicId?:string; prompt?:string; answer?:string; lines:number; score:number|null; maxScore:number; notes?:string; feedback?:string
  kind?:'redacao'|'microtreino'; mode?:'digitada'|'manuscrita'; minutes?:number; plan?:string; piece?:string
  criteria?:Partial<Record<RedacaoCriterion,number>>; problems?:RedacaoProblem[] }
export interface AppSettings { theme:'light'|'dark'; displayName?:string }
export interface AppMeta { diaryUpdatedAt?:string; diarySource?:string }
export type PlanKind='diagnostico'|'estudo'|'revisao'|'redacao'|'simulado'|'prova-fcc'
export interface PlanItem { title:string; kind:PlanKind; why:string; topicIds?:string[] }
export interface TutorPlan { updatedAt:string; items:PlanItem[] }
export interface StatusLogEntry { topicId:string; status:TopicStatus; date:string; origin?:'diagnostico'|'estudo' }
export interface TutorNote { id:string; date:string; title:string; text:string; topicIds?:string[] }
// Estado exibido pelo site. Os dados de estudo vêm do diário (public/diario.json), escrito pelo tutor;
// só settings e achievementsSeen ficam no navegador.
export interface AppState {
  version:string
  progress:ProgressItem[]
  sessions:StudySession[]
  questionSessions:QuestionSession[]
  errors:ErrorRecord[]
  simulations:Simulation[]
  discursives:DiscursiveRecord[]
  tutorNotes:TutorNote[]
  plan:TutorPlan|null
  statusLog:StatusLogEntry[]
  achievementsSeen:string[]
  settings:AppSettings
  meta?:AppMeta
}

export type PageId = 'home'|'plan'|'contents'|'errors'|'performance'|'history'|'settings'|'discursive'
