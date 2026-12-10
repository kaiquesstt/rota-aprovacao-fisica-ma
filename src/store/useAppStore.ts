import { create } from 'zustand'
import type { AppState } from '../types'
import { defaultState, persistPrefs } from '../lib/storage'

// Somente leitura: quem escreve os dados de estudo é o tutor, no diário do repositório.
type Store={
  data:AppState; hydrated:boolean; source:string
  hydrate:(data:AppState,source:string)=>void
  updateSettings:(patch:Partial<AppState['settings']>)=>void
  markAchievementSeen:(id:string)=>void
}

export const useAppStore=create<Store>((set)=>({
  data:defaultState(),hydrated:false,source:'',
  hydrate:(data,source)=>set({data,hydrated:true,source}),
  updateSettings:(patch)=>set(st=>{const data={...st.data,settings:{...st.data.settings,...patch}};persistPrefs(data);return {data}}),
  markAchievementSeen:(id)=>set(st=>{if(st.data.achievementsSeen.includes(id))return st;const data={...st.data,achievementsSeen:[...st.data.achievementsSeen,id]};persistPrefs(data);return {data}}),
}))
