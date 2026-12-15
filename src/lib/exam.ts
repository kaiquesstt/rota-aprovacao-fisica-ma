import { addDays, daysBetween, fmtDate, today } from './date'

// Situação da prova. Vem do diário (chave "exam", escrita com `tools/diario.py prova`);
// o tutor atualiza quando sair o novo edital, sem mexer no código.
export type ExamInfo={status:'suspenso'|'marcada';date:string|null;note?:string}
export const STUDY_START='2026-12-10'
let EXAM:ExamInfo={status:'suspenso',date:null,note:'Edital suspenso em 11/12/2026'}
export const setExam=(e:Partial<ExamInfo>|null|undefined)=>{if(e&&(e.status==='suspenso'||e.status==='marcada'))EXAM={status:e.status,date:e.status==='marcada'&&e.date?e.date:null,note:e.note}}
export const exam=()=>EXAM
export const hasExamDate=()=>!!EXAM.date
export const daysToExam=():number|null=>EXAM.date?Math.max(0,daysBetween(today(),EXAM.date)):null
export const examLabel=()=>EXAM.date?fmtDate(EXAM.date):'sem data'
export const studyDay=()=>daysBetween(STUDY_START,today())+1
export const RETA_FINAL_DAYS=35
export const retaFinalStart=()=>EXAM.date?addDays(EXAM.date,-RETA_FINAL_DAYS+1):null
