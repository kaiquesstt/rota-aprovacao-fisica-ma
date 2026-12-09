import { useState } from 'react'
import { ClipboardPaste, FileCheck2, X } from 'lucide-react'
import { topics } from '../data/topics'
import { useAppStore } from '../store/useAppStore'
import { ERROR_CAUSES, matchTopics, parseReportCodes, type ImportedReport } from '../lib/reportImport'
import { fmtDate } from '../lib/date'
import { notify } from '../lib/feedback'

const mmss=(s:number)=>`${Math.floor(s/60)}:${String(Math.round(s%60)).padStart(2,'0')}`
const statusLabel:Record<string,string>={estudando:'Estudando',revisando:'Revisando',dominado:'Dominado'}
type Item={report:ImportedReport;topicId:string;options:string[];reason:string}

function ItemCard({item,single,onChange}:{item:Item;single:boolean;onChange:(patch:Partial<Item>)=>void}){
  const {report,topicId,options,reason}=item
  const acc=Math.round(report.correct/report.total*100)
  const avg=report.total&&report.durationSeconds?report.durationSeconds/report.total:0
  const slow=[...report.perQuestion].sort((a,b)=>b.seconds-a.seconds).slice(0,3)
  const wrong=report.perQuestion.filter(q=>!q.correct).map(q=>q.n)
  const matched=topics.find(t=>t.id===topicId)
  return <div className={single?'':'import-item'}>
    <div className="import-stats">
      <div><strong>{report.correct}/{report.total}</strong><small>acertos • {acc}%</small></div>
      <div><strong>{report.durationSeconds?mmss(report.durationSeconds):'—'}</strong><small>tempo total</small></div>
      <div><strong>{avg?mmss(avg):'—'}</strong><small>média por questão</small></div>
      <div><strong>{fmtDate(report.date)}</strong><small>data</small></div>
    </div>
    {(slow.length>0||wrong.length>0)&&<p className="import-detail">{wrong.length>0&&<>Erradas: questões {wrong.join(', ')}. </>}{slow.length>0&&<>Mais demoradas: {slow.map(q=>`Q${q.n} (${mmss(q.seconds)})`).join(', ')}.</>}</p>}
    <label>Conteúdo do app {report.topic&&<span>(no relatório: “{report.topic}”)</span>}
      <select value={topicId} onChange={e=>onChange({topicId:e.target.value})}>
        {!topicId&&<option value="">Escolha o conteúdo…</option>}
        {options.length>0&&<optgroup label="Mais parecidos">{options.map(id=>{const t=topics.find(x=>x.id===id)!;return <option key={id} value={id}>{t.discipline} — {t.title}</option>})}</optgroup>}
        <optgroup label="Todos os conteúdos">{topics.filter(t=>!options.includes(t.id)).map(t=><option key={t.id} value={t.id}>{t.discipline} — {t.title}</option>)}</optgroup>
      </select>
    </label>
    {matched&&<small className="muted">{matched.group} • {matched.officialItem}</small>}
    {(report.status||report.errors.length>0||report.bank)&&<div className="import-closing">
      {report.status&&<span>Status: <b>{statusLabel[report.status]}</b></span>}
      {report.bank&&<span>Origem: <b>{report.bank}</b></span>}
      {report.errors.length>0&&<ul>{report.errors.map((e,i)=><li key={i}><b>Q{e.n}</b> · {e.cause}{e.note?` — ${e.note}`:''}</li>)}</ul>}
    </div>}
    {report.correct<report.total&&report.errors.length===0&&<label>Causa principal dos erros <span>(opcional; cria um registro na página Erros)</span><select value={reason} onChange={e=>onChange({reason:e.target.value})}><option value="">Não registrar causa</option>{ERROR_CAUSES.map(c=><option key={c}>{c}</option>)}</select></label>}
  </div>
}

export function ReportImport(){
  const importReport=useAppStore(x=>x.importReport)
  const [code,setCode]=useState(''),[error,setError]=useState(''),[items,setItems]=useState<Item[]>([])
  const read=()=>{
    try{
      const list=parseReportCodes(code)
      setItems(list.map(r=>{const m=matchTopics(r);return {report:r,topicId:m.exact?.id||m.candidates[0]?.id||'',options:m.candidates.map(t=>t.id),reason:''}}));setError('')
    }catch(e){setItems([]);setError(e instanceof Error?e.message:'Não foi possível ler o código.')}
  }
  const clear=()=>{setCode('');setItems([]);setError('')}
  const patch=(i:number,p:Partial<Item>)=>setItems(xs=>xs.map((x,j)=>j===i?{...x,...p}:x))
  const confirm=()=>{
    if(items.length===1){if(importReport(items[0].report,items[0].topicId,items[0].reason))clear();return}
    let ok=0;for(const it of items)if(importReport(it.report,it.topicId,it.reason,true))ok++
    notify('Relatório importado',`${ok} de ${items.length} unidades registradas.`);if(ok)clear()
  }
  const ready=items.length>0&&items.every(x=>x.topicId)
  return <section className="panel import-panel">
    <div className="panel-title"><div><span className="eyebrow">IMPORTAR RELATÓRIO</span><h3>Lista de questões em HTML</h3><p className="import-hint">Cole o código do relatório (começa com <b>ROTA1:</b>). Acertos e tempo entram no histórico; o código de fechamento também registra os erros com a causa e o status da unidade.</p></div><ClipboardPaste/></div>
    {!items.length&&<><textarea className="import-code" rows={3} value={code} onChange={e=>setCode(e.target.value)} placeholder="ROTA1:eyJ2Ijox..."/>
      {error&&<div className="import-error">{error}</div>}
      <button className="cta" onClick={read} disabled={!code.trim()}><FileCheck2 size={16}/> Ler relatório</button></>}
    {items.length>0&&<div className="import-preview">
      {items.length>1&&<p className="import-detail"><b>{items.length} unidades</b> neste relatório.</p>}
      {items.map((it,i)=><ItemCard key={it.report.id+i} item={it} single={items.length===1} onChange={p=>patch(i,p)}/>)}
      <div className="disc-actions"><button className="cta" disabled={!ready} onClick={confirm}><FileCheck2 size={16}/> {items.length>1?'Confirmar tudo':'Confirmar importação'}</button><button className="secondary" onClick={clear}><X size={16}/> Cancelar</button></div>
    </div>}
  </section>
}
