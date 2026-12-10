import { useState } from 'react'
import { Database, ExternalLink } from 'lucide-react'
import { DIARY_GITHUB_URL } from '../lib/storage'
import { useAppStore } from '../store/useAppStore'
import { topics } from '../data/topics'
import { APP_VERSION } from '../version'

export function SettingsPage(){
  const s=useAppStore(x=>x.data),source=useAppStore(x=>x.source),update=useAppStore(x=>x.updateSettings),[name,setName]=useState(s.settings.displayName||'')
  const updated=s.meta?.diaryUpdatedAt?new Date(s.meta.diaryUpdatedAt).toLocaleString('pt-BR'):'—'
  return <div><div className="page-heading"><div><span className="eyebrow">CONFIGURAÇÕES</span><h1>De onde vêm os dados.</h1><p>Tudo o que o site mostra vem do diário de estudos, que o tutor atualiza no repositório ao fim de cada sessão. Não há nada para salvar ou exportar aqui.</p></div></div>
    <div className="settings-grid">
      <article className="panel safety-card"><div className="panel-title"><div><span className="eyebrow">DIÁRIO</span><h3>Situação</h3></div><Database/></div>
        <div className="storage-status"><div><small>Fonte</small><strong>{source||'—'}</strong></div><div><small>Última atualização</small><strong>{updated}</strong></div><div><small>Versão do site</small><strong>{APP_VERSION}</strong></div><div><small>Unidades do edital</small><strong>{topics.length}</strong></div></div>
        <p>{s.questionSessions.length} blocos de questões, {s.errors.length} erros, {s.discursives.length} redações e {s.tutorNotes.length} notas do tutor.</p>
        <a className="secondary" href={DIARY_GITHUB_URL} target="_blank" rel="noreferrer"><ExternalLink size={15}/> Ver o diário no GitHub</a>
      </article>
      <article className="panel"><span className="eyebrow">PERFIL</span><h3>Nome exibido</h3><label>Nome<input value={name} onChange={e=>setName(e.target.value)} placeholder="Opcional"/></label><button className="secondary" onClick={()=>update({displayName:name})}>Salvar nome</button><small>Fica só neste navegador.</small></article>
    </div></div>
}
