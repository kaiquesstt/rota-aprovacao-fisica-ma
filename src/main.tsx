import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import '@fontsource-variable/fraunces/opsz.css'
import '@fontsource-variable/fraunces/opsz-italic.css'
import '@fontsource/ibm-plex-sans/400.css'
import '@fontsource/ibm-plex-sans/600.css'
import '@fontsource/ibm-plex-mono/500.css'
import './styles.css'
import './theme-caderno.css'

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>)

if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(()=>{}))}

// Pede ao navegador armazenamento persistente, para que o progresso não seja apagado automaticamente quando faltar espaço
if(navigator.storage&&navigator.storage.persist){navigator.storage.persisted().then(ok=>{if(!ok)navigator.storage.persist().catch(()=>{})}).catch(()=>{})}
