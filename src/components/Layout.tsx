import { useEffect, useMemo, useRef, useState } from 'react'
import { BarChart3, BookOpen, CalendarDays, ChevronDown, CircleAlert, Home, Layers3, NotebookPen, PenLine, Search, Settings } from 'lucide-react'
import type { PageId } from '../types'
import { useAppStore } from '../store/useAppStore'
import { topics } from '../data/topics'
import { xpReal } from '../lib/analytics'
import { daysToExam, examLabel, exam, studyDay } from '../lib/exam'
import { fmtDate } from '../lib/date'
import { APP_VERSION } from '../version'

const nav:Array<{id:PageId;label:string;icon:any}>=[
  {id:'home',label:'Hoje',icon:Home},{id:'plan',label:'Ritmo',icon:CalendarDays},{id:'contents',label:'Conteúdos',icon:Layers3},{id:'errors',label:'Erros',icon:CircleAlert},{id:'performance',label:'Desempenho',icon:BarChart3},{id:'discursive',label:'Redação',icon:PenLine},{id:'history',label:'Diário',icon:NotebookPen},
]

export function Layout({page,setPage,children}:{page:PageId;setPage:(p:PageId)=>void;children:React.ReactNode}){
  const data=useAppStore(s=>s.data)
  const [menuOpen,setMenuOpen]=useState(false),[search,setSearch]=useState(''),[searchOpen,setSearchOpen]=useState(false)
  const menuRef=useRef<HTMLDivElement>(null),searchRef=useRef<HTMLInputElement>(null),searchBoxRef=useRef<HTMLDivElement>(null)

  useEffect(()=>{const onClick=(e:MouseEvent)=>{const n=e.target as Node;if(menuRef.current&&!menuRef.current.contains(n))setMenuOpen(false);if(searchBoxRef.current&&!searchBoxRef.current.contains(n))setSearchOpen(false)};document.addEventListener('mousedown',onClick);return()=>document.removeEventListener('mousedown',onClick)},[])
  useEffect(()=>{const h=(e:KeyboardEvent)=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();searchRef.current?.focus();setSearchOpen(true)}};window.addEventListener('keydown',h);return()=>window.removeEventListener('keydown',h)},[])

  const xp=xpReal(data)
  const firstName=(data.settings.displayName||'Kaique').trim().split(/\s+/)[0]||'Kaique'
  const q=search.trim().toLowerCase()
  const topicResults=useMemo(()=>q?topics.filter(t=>`${t.title} ${t.group} ${t.discipline} ${t.officialItem}`.toLowerCase().includes(q)).slice(0,6):[],[q])

  const openTopic=(title:string)=>{sessionStorage.setItem('rota-content-query',title);setPage('contents');setSearch('');setSearchOpen(false)}

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><img src={import.meta.env.BASE_URL+'img/atomo.webp'} alt=""/></div><div><strong>Rota da Aprovação</strong><span>CADERNO DE LABORATÓRIO · SEDUC-MA · FÍSICA</span></div></div>
      <nav>{nav.map(item=>{const I=item.icon;return <button key={item.id} className={page===item.id?'active':''} onClick={()=>setPage(item.id)}><I size={18}/><span>{item.label}</span></button>})}</nav>
      <button className="sb-level" onClick={()=>setPage('plan')} title="Marcos da preparação (em Ritmo)"><span>NÍVEL {xp.level} · {xp.current}/{xp.next} XP</span><i><b style={{width:`${xp.current/xp.next*100}%`}}></b></i></button>
      <div className="sidebar-foot">{daysToExam()!==null?<><b>{daysToExam()} dias</b><span>até a prova ({examLabel()})</span></>:<><b>Dia {studyDay()}</b><span>de preparação · {exam().note||'edital suspenso'}</span></>}<small>v{APP_VERSION} • diário {data.meta?.diaryUpdatedAt?`de ${fmtDate(data.meta.diaryUpdatedAt.slice(0,10))}`:'sem registros'}</small></div>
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
          <div className="top-greeting"><small>{new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'long'})}</small><strong>Olá, {firstName}.</strong></div>
          <div className="profile-menu" ref={menuRef}><button className="profile-trigger" onClick={()=>setMenuOpen(v=>!v)} aria-expanded={menuOpen}><div className="avatar">K</div><div className="profile-copy"><b>{firstName}</b><span>Configurações</span></div><ChevronDown size={16}/></button>
            {menuOpen&&<div className="profile-dropdown"><div className="dropdown-head"><div className="avatar small">K</div><div><b>Olá, Kaique!</b><span>Seus dados vêm do diário escrito pelo tutor.</span></div></div><button onClick={()=>{setPage('settings');setMenuOpen(false)}}><Settings size={15}/> Configurações</button></div>}
          </div>
        </div>
      </header>
      <div className="page-wrap">{children}</div>
    </main>
  </div>
}
