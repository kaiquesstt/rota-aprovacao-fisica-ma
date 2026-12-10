import type { Topic } from '../types'
import { notify } from './feedback'

// Integração site → tutor: copia um pedido pronto para colar na conversa com o Claude.
export async function askTutor(text:string){
  try{await navigator.clipboard.writeText(text);notify('Pedido copiado','Cole na conversa com o tutor.')}
  catch{notify('Não foi possível copiar','Selecione o texto e copie manualmente.','warning')}
}
export const studyRequest=(t:Topic)=>askTutor(`Tutor, quero estudar: ${t.title} (${t.discipline} • ${t.group}).`)
export const reviewErrorRequest=(t:Topic,note?:string)=>askTutor(`Tutor, quero retomar um erro em ${t.title} (${t.discipline})${note?`: ${note}`:''}.`)
