import { useEffect, useMemo, useRef, useState } from 'react'
import { BarChart3, BookOpen, CalendarDays, CheckCircle2, ChevronDown, CircleAlert, Clock3, Download, FileQuestion, History, Home, Layers3, Library, Pause, PenLine, Play, Search, Settings, ShieldCheck, Square, Target, Upload, Zap } from 'lucide-react'
import type { PageId } from '../types'
import { useAppStore } from '../store/useAppStore'
import { topics } from '../data/topics'
import { EXAM_DATE_LABEL, daysToExam } from '../lib/analytics'
import { exportBackup, migrateState } from '../lib/storage'
import { notify } from '../lib/feedback'
import { APP_VERSION } from '../version'

const nav:Array<{id:PageId;label:string;icon:any}>=[
  {id:'home',label:'Hoje',icon:Home},{id:'plan',label:'Ritmo',icon:CalendarDays},{id:'study',label:'Estudar',icon:BookOpen},{id:'contents',label:'Conteúdos',icon:Layers3},{id:'questions',label:'Questões',icon:FileQuestion},{id:'errors',label:'Erros',icon:CircleAlert},{id:'performance',label:'Desempenho',icon:BarChart3},{id:'discursive',label:'Redação',icon:PenLine},{id:'simulations',label:'Simulados',icon:Target},{id:'history',label:'Histórico',icon:History},
]

export function Layout({page,setPage,children}:{page:PageId;setPage:(p:PageId)=>void;children:React.ReactNode}){
  const data=useAppStore(s=>s.data),timer=useAppStore(s=>s.timer),tick=useAppStore(s=>s.tick),toggle=useAppStore(s=>s.toggleTimer),finish=useAppStore(s=>s.finishTimer),replaceData=useAppStore(s=>s.replaceData)
  const [menuOpen,setMenuOpen]=useState(false),[search,setSearch]=useState(''),[searchOpen,setSearchOpen]=useState(false)
  const fileRef=useRef<HTMLInputElement>(null),menuRef=useRef<HTMLDivElement>(null),searchRef=useRef<HTMLInputElement>(null),searchBoxRef=useRef<HTMLDivElement>(null)

  useEffect(()=>{if(!timer.running)return;tick();const h=window.setInterval(tick,1000);const sync=()=>tick();window.addEventListener('focus',sync);document.addEventListener('visibilitychange',sync);return()=>{window.clearInterval(h);window.removeEventListener('focus',sync);document.removeEventListener('visibilitychange',sync)}},[timer.running,tick])
  useEffect(()=>{const onClick=(e:MouseEvent)=>{const n=e.target as Node;if(menuRef.current&&!menuRef.current.contains(n))setMenuOpen(false);if(searchBoxRef.current&&!searchBoxRef.current.contains(n))setSearchOpen(false)};document.addEventListener('mousedown',onClick);return()=>document.removeEventListener('mousedown',onClick)},[])
  useEffect(()=>{const h=(e:KeyboardEvent)=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();searchRef.current?.focus();setSearchOpen(true)}};window.addEventListener('keydown',h);return()=>window.removeEventListener('keydown',h)},[])

  const timerTopic=topics.find(t=>t.id===timer.topicId)
  const timerElapsed=Math.max(0,timer.seconds),timerTarget=timer.mode==='countdown'?timer.preset*60:0,timerOver=timer.mode==='countdown'&&timerTarget>0&&timerElapsed>=timerTarget,timerShown=timer.mode==='countup'?timerElapsed:timerOver?timerElapsed-timerTarget:Math.max(0,timerTarget-timerElapsed),hh=Math.floor(timerShown/3600),mm=String(Math.floor((timerShown%3600)/60)).padStart(2,'0'),ss=String(timerShown%60).padStart(2,'0'),timerText=`${timerOver?'+':''}${hh>0?`${String(hh).padStart(2,'0')}:${mm}:${ss}`:`${mm}:${ss}`}`
  const firstName=(data.settings.displayName||'Kaique').trim().split(/\s+/)[0]||'Kaique'
  const q=search.trim().toLowerCase()
  const topicResults=useMemo(()=>q?topics.filter(t=>`${t.title} ${t.group} ${t.discipline} ${t.officialItem}`.toLowerCase().includes(q)).slice(0,6):[],[q])

  const openTopic=(title:string)=>{sessionStorage.setItem('rota-content-query',title);setPage('contents');setSearch('');setSearchOpen(false)}
  const lastBackup=data.meta?.lastBackupAt;const backupDays=lastBackup?Math.floor((Date.now()-new Date(lastBackup).getTime())/86400000):999;
  const handleExport=()=>{const next=exportBackup(data);replaceData(next);setMenuOpen(false);notify('Backup exportado','Seu arquivo JSON foi preparado para download.')}
  const handleImport=async(e:React.ChangeEvent<HTMLInputElement>)=>{const f=e.target.files?.[0]; if(!f)return; try{replaceData(migrateState(JSON.parse(await f.text())));notify('Backup importado com sucesso','Os dados foram carregados nesta versão.')}catch{notify('Backup inválido','Não foi possível ler esse arquivo.','danger')} finally {e.target.value=''; setMenuOpen(false)}}

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark">⚛</div><div><strong>Rota da Aprovação</strong><span>SEDUC-MA • Física • Imperatriz</span></div></div>
      <nav>{nav.map(item=>{const I=item.icon;return <button key={item.id} className={page===item.id?'active':''} onClick={()=>setPage(item.id)}><I size={18}/><span>{item.label}</span></button>})}</nav>
      <div className="sidebar-focus"><Zap size={18}/><div><b>Modo foco</b><span>Mais foco. Mais resultados.</span></div></div>
      <div className="sidebar-foot"><b>{daysToExam()} dias</b><span>até {EXAM_DATE_LABEL}</span><small>v{APP_VERSION} • Offline-first</small></div>
    </aside>
    <main className="main-area">
      <header className="topbar">
        <div className="global-search" ref={searchBoxRef}>
          <div className="search-shell input"><Search size={18}/><input ref={searchRef} value={search} onChange={e=>{setSearch(e.target.value);setSearchOpen(true)}} onFocus={()=>setSearchOpen(true)} placeholder="Buscar conteúdos do edital..."/><kbd>Ctrl K</kbd></div>
          {searchOpen&&q&&<div className="search-results">
            {topicResults.length>0&&<div className="search-section"><span>CONTEÚDOS</span>{topicResults.map(t=><button key={t.id} onClick={()=>openTopic(t.title)}><BookOpen size={16}/><div><b>{t.title}</b><small>{t.discipline} • {t.group}</small></div></button>)}</div>}
            {!topicResults.length&&<div className="search-empty"><Search size={24}/><b>Nenhum resultado encontrado</b><span>Tente outro termo ou parte do nome do conteúdo.</span></div>}
          </div>}
        </div>
        <div className="topbar-right">
          <div className="top-greeting"><small>{new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'long'})}</small><strong>Olá, Kaique!</strong><span>Constância transforma esforço em resultado.</span></div>
          <div className="profile-menu" ref={menuRef}><button className="profile-trigger" onClick={()=>setMenuOpen(v=>!v)} aria-expanded={menuOpen}><div className="avatar">K</div><div className="profile-copy"><b>{firstName}</b><span>Ferramentas e backup</span></div><ChevronDown size={16}/></button>
            {menuOpen&&<div className="profile-dropdown"><div className="dropdown-head"><div className="avatar small">K</div><div><b>Olá, Kaique!</b><span>Configurações, backup e recursos menos frequentes.</span></div></div><button onClick={()=>{setPage('settings');setMenuOpen(false)}}><Settings size={15}/> Configurações</button><button onClick={handleExport}><Download size={15}/> Exportar backup</button><button onClick={()=>fileRef.current?.click()}><Upload size={15}/> Importar backup</button><input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={handleImport}/></div>}
          </div>
        </div>
      </header>
      {timer.topicId&&<div className="persistent-timer"><div className="timer-dot"></div><div className="persistent-timer-copy"><small>Sessão ativa</small><strong>{timerTopic?.title||'Conteúdo selecionado'}</strong></div><div className="timer-clock">{timerText}</div><button onClick={toggle}>{timer.running?<Pause size={16}/>:<Play size={16}/>}</button><button onClick={finish} title="Encerrar sessão"><Square size={16}/></button></div>}
      {backupDays!==null&&backupDays>=7&&<div className="backup-reminder"><Download size={16}/><span>{backupDays>=999?'Você ainda não exportou nenhum backup.':`Seu último backup foi há ${backupDays} dias.`} Seus dados ficam só neste navegador.</span><button onClick={handleExport}>Exportar agora</button></div>}
      <div className="page-wrap">{children}</div>
    </main>
  </div>
}
