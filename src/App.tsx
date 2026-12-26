import {useCallback,useEffect,useRef,useState} from 'react';
import {LayoutDashboard,UsersRound,ShieldCheck,ScrollText,KeyRound,Info,RotateCcw,SlidersHorizontal,Pencil,Eye,FolderOpen,Layers,LogIn,Fingerprint,LifeBuoy,ArrowRight,MonitorSmartphone} from 'lucide-react';
import {change,identities,initial,readStored,storageKey,roles,type Identity,type Role,type Snapshot,type Status,type Event} from './domain';
type Locale='es'|'en';type View='overview'|'identities'|'roles'|'audit'|'security';type Step='signin'|'verify'|'recovery';
type Dialog={type:'identity';id:Identity['id']}|{type:'confirm';id:Identity['id'];kind:'role'|'status';to:Role|Status}|{type:'reset'}|{type:'event';event:Event}|null;
const views:View[]=['overview','identities','roles','audit','security'];
const navIcons=[LayoutDashboard,UsersRound,ShieldCheck,ScrollText,KeyRound];
const roleIcons={admin:SlidersHorizontal,editor:Pencil,viewer:Eye};
const stepIcons={signin:LogIn,verify:Fingerprint,recovery:LifeBuoy};
const steps:Step[]=['signin','verify','recovery'];
/* One list of conceptual actions feeds both the role matrix and the key schedule on the overview. */
const actionRows:{key:string;roles:readonly Role[];full:[string,string];short:[string,string]}[]=[
 {key:'read',roles:['admin','editor','viewer'],full:['Leer recursos asignados','Read assigned resources'],short:['Leer','Read']},
 {key:'edit',roles:['admin','editor'],full:['Editar recursos asignados','Edit assigned resources'],short:['Editar','Edit']},
 {key:'review',roles:['admin'],full:['Revisar accesos','Review access'],short:['Revisar','Review']}
];
function locationState(){const p=new URLSearchParams(location.hash.slice(1)),v=p.get('view');return {locale:(p.get('lang')==='en'?'en':'es') as Locale,view:(views.includes(v as View)?v:'overview') as View}}
const person=(id:Identity['id'])=>identities.find(i=>i.id===id)!;
const initials=(name:string)=>name.split(' ').map(n=>n[0]).join('');
/* Three nested arches: the threshold. Drawn once on load, never looped. */
function ThresholdArt(){
 return <svg className="arch-art" viewBox="0 0 360 320" aria-hidden="true" focusable="false">
  <path className="draw a1" pathLength={1} d="M24 296V150a156 156 0 0 1 312 0v146"/>
  <path className="draw a2" pathLength={1} d="M72 296V158a108 108 0 0 1 216 0v138"/>
  <path className="draw a3" pathLength={1} d="M120 296V166a60 60 0 0 1 120 0v130"/>
  <path className="base" d="M6 296h348"/>
  <g className="keyhole"><circle cx="180" cy="204" r="13"/><path d="M180 217v38"/></g>
 </svg>
}
function JourneyArt({step}:{step:Step}){
 return <svg className="journey-art" data-step={step} viewBox="0 0 160 150" aria-hidden="true" focusable="false">
  <path className="j1" d="M18 134V78a62 62 0 0 1 124 0v56"/>
  <path className="j2" d="M44 134V82a36 36 0 0 1 72 0v52"/>
  <path className="j3" d="M68 134V86a12 12 0 0 1 24 0v48"/>
  <path className="jbase" d="M6 134h148"/>
  <circle className="jkey" cx="80" cy="92" r="6"/>
 </svg>
}
export function App(){
 const [route,setRoute]=useState(locationState),[initialStore]=useState(readStored),[snapshot,setSnapshot]=useState(initialStore.state),[storageMode,setStorageMode]=useState(initialStore.kind),[conflict,setConflict]=useState(false),[announcement,setAnnouncement]=useState(''),[dialog,setDialog]=useState<Dialog>(null),[roleDraft,setRoleDraft]=useState<Role>('viewer'),[query,setQuery]=useState(''),[filterRole,setFilterRole]=useState('all'),[filterStatus,setFilterStatus]=useState('all'),[auditQuery,setAuditQuery]=useState(''),[auditKind,setAuditKind]=useState('all'),[journey,setJourney]=useState<Step>('signin'),[sampleSession,setSampleSession]=useState(true);
 const modal=useRef<HTMLDialogElement>(null);const english=route.locale==='en';const t=useCallback((es:string,en:string)=>english?en:es,[english]);
 const names:Record<string,string>={admin:t('Administrador','Admin'),editor:'Editor',viewer:t('Lector','Viewer'),active:t('Activo','Active'),suspended:t('Suspendido','Suspended')};
 const viewNames:Record<View,string>={overview:t('Resumen','Overview'),identities:t('Identidades','Identities'),roles:t('Roles y recursos','Roles & resources'),audit:t('Actividad','Activity'),security:t('Recorrido de acceso','Access journey')};
 const selectRoute=(view:View,locale=route.locale)=>{const h=`#lang=${locale}&view=${view}`;history.pushState(null,'',h);setRoute({view,locale})};
 useEffect(()=>{const onHash=()=>setRoute(locationState());window.addEventListener('hashchange',onHash);return()=>window.removeEventListener('hashchange',onHash)},[]);
 useEffect(()=>{document.documentElement.lang=route.locale;document.title=english?'Copper Threshold — identity study':'Copper Threshold — estudio de identidad'},[route.locale,english]);
 useEffect(()=>{const handler=(e:StorageEvent)=>{if(e.key===storageKey&&storageMode!=='unavailable')setConflict(true)};window.addEventListener('storage',handler);return()=>window.removeEventListener('storage',handler)},[storageMode]);
 useEffect(()=>{const el=modal.current;if(!el)return;if(dialog&&!el.open){el.showModal()}else if(!dialog&&el.open){el.close()}if(dialog)el.querySelector<HTMLElement>('[data-initial]')?.focus()},[dialog]);
 function reload(){const next=readStored();if(next.kind==='ok'||next.kind==='missing'){setSnapshot(next.state);setStorageMode(next.kind);setConflict(false);setAnnouncement(t('Datos de ejemplo recargados.','Example data reloaded.'))}else{setStorageMode(next.kind);setAnnouncement(t('No se pudieron leer los datos. Puedes reiniciar la demo.','The data could not be read. You can reset the demo.'))}}
 function commit(next:Snapshot,reset=false){
  if(storageMode!=='unavailable'){const current=readStored();if(!reset&&(conflict||current.kind==='invalid'||current.kind==='unavailable'||current.state.revision!==snapshot.revision)){setConflict(true);setAnnouncement(t('Los datos cambiaron en otra pestaña; recárgalos antes de modificar.','Data changed in another tab; reload before making changes.'));return false}
   if(reset&&current.kind!=='invalid'&&current.kind!=='unavailable'&&current.state.revision!==snapshot.revision){setConflict(true);setAnnouncement(t('Recarga los datos antes de reiniciar.','Reload data before resetting.'));return false}
   try{localStorage.setItem(storageKey,JSON.stringify(next));setStorageMode('ok')}catch{setStorageMode('unavailable')}
  }
  setSnapshot(next);setConflict(false);return true
 }
 function confirm(){if(!dialog)return;if(dialog.type==='reset'){const current=readStored();const base=current.kind==='ok'?current.state.revision:snapshot.revision;const reset={...initial(),revision:Math.max(base,snapshot.revision)+1};if(commit(reset,true)){setAnnouncement(t('Demo restablecida. No cambió ninguna cuenta real.','Demo reset. No real account was changed.'));setDialog(null)}return}if(dialog.type!=='confirm')return;
  const next=change(snapshot,dialog.id,dialog.kind,dialog.to,new Date().toISOString(),crypto.randomUUID());if(next&&commit(next)){setAnnouncement(t('Cambio de ejemplo guardado. No cambió ninguna cuenta real.','Example change saved. No real account was changed.'));setDialog(null)}
 }
 const status=(value:Status)=><span className={`status-pill ${value}`}>{names[value]}</span>;
 const roleLabel=(role:Role)=><span className={`role-label ${role}`}>{names[role]}</span>;
 const date=(value:string)=>new Intl.DateTimeFormat(english?'en-US':'es-SV',{dateStyle:'medium',timeStyle:'short'}).format(new Date(value));
 const eventTitle=(event:Event)=>event.kind==='role'?t('Rol de ejemplo actualizado','Example role updated'):t('Estado de ejemplo actualizado','Example status updated');
 const visible=snapshot.identities.filter(i=>{const p=person(i.id);return (filterRole==='all'||i.role===filterRole)&&(filterStatus==='all'||i.status===filterStatus)&&`${p.name} ${p.email}`.toLowerCase().includes(query.trim().toLowerCase())});
 const events=snapshot.events.filter(e=>(auditKind==='all'||auditKind===e.kind)&&`${person(e.subject).name} ${names[e.from]} ${names[e.to]} ${eventTitle(e)}`.toLowerCase().includes(auditQuery.trim().toLowerCase()));
 const selected=dialog&&('id' in dialog)?snapshot.identities.find(i=>i.id===dialog.id):undefined;
 const action=(id:Identity['id'])=>{const item=snapshot.identities.find(i=>i.id===id);if(item){setRoleDraft(item.role);setDialog({type:'identity',id})}};
 const pageHead=(title:string,body:string)=><header className="page-head"><h1>{title}</h1><p className="intro">{body}</p></header>;
 /* A dot per identity and action: filled when the role plans it, ringed while access is suspended, a dash when it is not planned. */
 const keyCell=(i:Identity,allowed:boolean)=>{
  if(!allowed)return <><span className="key off" aria-hidden="true"/><span className="sr-only">{t('No previsto','Not planned')}</span></>;
  if(i.status==='suspended')return <><span className="key held" aria-hidden="true"/><span className="sr-only">{t('En pausa: acceso suspendido','On hold: access suspended')}</span></>;
  return <><span className={`key on ${i.role}`} aria-hidden="true"/><span className="sr-only">{t('Previsto','Planned')}</span></>
 };
 const stats:[string,number,string,string][]=[
  [t('Total de identidades','Total identities'),snapshot.identities.length,t('En el directorio de ejemplo','In the example directory'),'all'],
  [t('Acceso activo','Active access'),snapshot.identities.filter(i=>i.status==='active').length,t('Registros ficticios activos','Fictional records marked active'),'ok'],
  [t('Acceso suspendido','Suspended access'),snapshot.identities.filter(i=>i.status==='suspended').length,t('Registros ficticios suspendidos','Fictional records marked suspended'),'hold']
 ];
 const stepTitle=(step:Step)=>step==='signin'?t('Ingresar','Sign in'):step==='verify'?t('Verificar identidad','Verify identity'):t('Otra opción','Another option');
 return <>
 <a className="skip-link" href="#main">{t('Saltar al contenido','Skip to content')}</a>
 <div className="review-bar" role="region" aria-label={t('Aviso de revisión local','Local review notice')}><span><span className="review-dot" aria-hidden="true"/>{t('Revisión local de identidades ficticias','Local review of fictional identities')}</span><div className="review-actions"><button type="button" onClick={()=>selectRoute(route.view,english?'es':'en')} aria-label={english?'ES: Leer en español':'EN: Read in English'}>{english?'ES':'EN'}</button>{import.meta.env.DEV&&<a href={`https://oliverascencio.com/${english?'en/':''}work/copper-threshold/`}>{t('Caso del portafolio','Portfolio case')}</a>}</div></div>
 <div className="shell">
  <aside className="rail" aria-label={t('Barra lateral del espacio','Workspace sidebar')}>
   <a className="brand" href="#main"><img src={`${import.meta.env.BASE_URL}logo.svg`} alt=""/><span><strong>Copper Threshold</strong><small>{t('Estudio de identidad','Identity study')}</small></span></a>
   <nav className="side-nav" aria-label={t('Navegación principal','Main navigation')}>{views.map((view,i)=>{const Icon=navIcons[i];return <button key={view} type="button" className={`nav-item${route.view===view?' active':''}`} aria-current={route.view===view?'page':undefined} onClick={()=>selectRoute(view)}><Icon className="nav-icon" size={19} aria-hidden="true"/><span>{viewNames[view]}</span></button>})}</nav>
   <p className="rail-foot"><strong>{t('Estudio local','Local study')}</strong><span>{t('Sin proveedor conectado','No provider connected')}</span></p>
  </aside>
  <main className="workspace" id="main" tabIndex={-1}>
   <header className="topbar"><span>{t('Espacio de ejemplo','Example workspace')} <span className="top-divider" aria-hidden="true">/</span> <strong>{viewNames[route.view]}</strong></span><span className="top-status"><span aria-hidden="true"/>{t('Entorno de ejemplo','Sample environment')}</span></header>
   <div className="content">
    <div className="notice"><Info size={20} aria-hidden="true"/><p><strong>{t('Solo datos ilustrativos.','Illustrative data only.')}</strong> {t('Las identidades y cambios son ficticios y locales. No hay autenticación ni control de acceso conectados.','Identities and changes are fictional and local. No authentication or access control is connected.')}</p><button type="button" className="text-button" onClick={()=>setDialog({type:'reset'})}>{t('Reiniciar demo','Reset demo')}</button></div>
    {(conflict||storageMode==='invalid'||storageMode==='unavailable')&&<div className="conflict" role="status"><p>{conflict?t('Los datos cambiaron en otra pestaña. Recarga antes de hacer cambios.','Data changed in another tab. Reload before making changes.'):storageMode==='invalid'?t('Los datos guardados no son válidos. Reinicia la demo para reemplazarlos.','Saved data is invalid. Reset the demo to replace it.'):t('El almacenamiento no está disponible; los cambios duran solo esta sesión.','Storage is unavailable; changes last only for this session.')}</p>{conflict&&<button className="button outline" type="button" onClick={reload}>{t('Cargar datos recientes','Load latest data')}</button>}</div>}

    {route.view==='overview'&&<section>
     <div className="hero">
      <div className="hero-copy">
       <h1>{t('Una visión más clara del acceso.','A clearer view of access.')}</h1>
       <p className="intro">{t('Un estudio de interfaz para comprender quién tiene acceso a qué.','An interface study for understanding who has access to what.')}</p>
       <div className="hero-actions"><button type="button" className="button primary" onClick={()=>selectRoute('identities')}>{t('Explorar identidades','Explore identities')}</button><button type="button" className="button ghost" onClick={()=>selectRoute('audit')}>{t('Ver actividad','View activity')}</button></div>
      </div>
      <ThresholdArt/>
     </div>
     <div className="stats" role="group" aria-label={t('Resumen de identidades de ejemplo','Example identity overview')}>{stats.map(([title,count,copy,tone])=><div className={`stat ${tone}`} key={title}><span>{title}</span><strong>{count}</strong><p>{copy}</p></div>)}</div>
     <div className="overview-grid">
      <article className="panel">
       <h2 id="keys-title">{t('Calendario de llaves','Key schedule')}</h2>
       <p>{t('Lo que cada identidad de ejemplo podría hacer según su rol y estado. Es un concepto: no aplica permisos.','What each example identity could do given its role and status. It is a concept: it enforces no permissions.')}</p>
       <table className="key-grid" aria-labelledby="keys-title"><thead><tr><th scope="col">{t('Identidad','Identity')}</th>{actionRows.map(a=><th scope="col" key={a.key}>{t(a.short[0],a.short[1])}</th>)}</tr></thead><tbody>{snapshot.identities.map(i=>{const p=person(i.id);return <tr key={i.id}><th scope="row"><span className="identity-avatar sm" aria-hidden="true">{initials(p.name)}</span><span className="who"><strong>{p.name}</strong>{roleLabel(i.role)}</span></th>{actionRows.map(a=><td key={a.key}>{keyCell(i,a.roles.includes(i.role))}</td>)}</tr>})}</tbody></table>
       <ul className="key-legend"><li><span className="key on admin" aria-hidden="true"/>{t('Previsto','Planned')}</li><li><span className="key held" aria-hidden="true"/>{t('En pausa: acceso suspendido','On hold: access suspended')}</li><li><span className="key off" aria-hidden="true"/>{t('No previsto','Not planned')}</li></ul>
      </article>
      <article className="panel">
       <h2>{t('Cambios en esta demo','Changes in this demo')}</h2>
       <p className="panel-copy">{t('Las acciones locales aparecen aquí para revisión.','Local actions appear here for review.')}</p>
       <div className="overview-activity">{snapshot.events.length?snapshot.events.slice(0,3).map(e=><div className="activity-row" key={e.id}><strong>{person(e.subject).name}: {names[e.to]}</strong><span>{date(e.at)}</span></div>):<p className="empty-note">{t('Aún no hay cambios de demo locales.','No local demo changes yet.')}</p>}</div>
       <p className="try-it">{t('Pruébalo: en Identidades, suspende un acceso o cambia un rol y vuelve aquí. El calendario de llaves se actualiza.','Try it: in Identities, suspend an access or change a role, then come back. The key schedule updates.')}</p>
       <button type="button" className="text-button" onClick={()=>selectRoute('audit')}>{t('Ver actividad','View activity')}</button>
      </article>
     </div>
    </section>}

    {route.view==='identities'&&<section>
     {pageHead(t('Las personas en contexto.','People in context.'),t('Explora identidades ficticias y prueba controles locales de rol y estado.','Explore fictional identities and try local role and status controls.'))}
     <div className="list-panel">
      <div className="filters"><label className="search-field"><span>{t('Buscar identidades','Search identities')}</span><input type="search" placeholder={t('Nombre o correo','Name or email')} value={query} onChange={e=>setQuery(e.target.value)}/></label><label><span>{t('Rol','Role')}</span><select value={filterRole} onChange={e=>setFilterRole(e.target.value)}><option value="all">{t('Todos los roles','All roles')}</option>{roles.map(r=><option key={r} value={r}>{names[r]}</option>)}</select></label><label><span>{t('Estado de acceso','Access status')}</span><select value={filterStatus} onChange={e=>setFilterStatus(e.target.value)}><option value="all">{t('Todos los estados','All statuses')}</option><option value="active">{names.active}</option><option value="suspended">{names.suspended}</option></select></label></div>
      <p className="list-count" role="status">{visible.length} {t('de','of')} {snapshot.identities.length} {t('identidades de ejemplo','example identities')}</p>
      <div className="list-columns" aria-hidden="true"><span>{t('Identidad','Identity')}</span><span>{t('Rol','Role')}</span><span>{t('Acceso','Access')}</span><span>{t('Acción','Action')}</span></div>
      <div className="identities-list">{visible.length?visible.map(i=>{const p=person(i.id);return <article className="identity-row" key={i.id}><div className="identity-subject"><span className="identity-avatar" aria-hidden="true">{initials(p.name)}</span><div className="identity-main"><strong>{p.name}</strong><small>{p.email}</small></div></div>{roleLabel(i.role)}{status(i.status)}<button type="button" className="identity-action" aria-label={t(`Ver detalles de ${p.name} (demo)`,`View details for ${p.name} (demo)`)} onClick={()=>action(i.id)}>{t('Ver detalles','View details')}</button></article>}):<p className="empty-state">{t('Ninguna identidad de ejemplo coincide con los filtros.','No example identities match the filters.')}</p>}</div>
     </div>
    </section>}

    {route.view==='roles'&&<section>
     {pageHead(t('Roles con propósito.','Roles with purpose.'),t('Un modelo conceptual para un futuro sistema de acceso.','A conceptual model for a future access system.'))}
     <div className="role-grid">{roles.map(role=>{const Icon=roleIcons[role];return <article className={`role-card ${role}`} key={role}><span className="role-icon" aria-hidden="true"><Icon size={26}/></span><h2>{names[role]}</h2><p>{role==='admin'?t('Gestión ilustrativa del espacio y revisión de accesos.','Illustrative workspace management and access review.'):role==='editor'?t('Ver y modificar recursos asignados en este ejemplo.','View and edit assigned resources in this example.'):t('Lectura de recursos asignados en este ejemplo.','Read assigned resources in this example.')}</p><span className="concept-tag">{t('Solo concepto','Concept only')}</span></article>})}</div>
     <p className="roles-intro">{t('Estos roles describen un posible modelo. No controlan accesos ni conceden permisos reales.','These sample roles describe a possible model. They do not control access or grant real permissions.')}</p>
     <div className="resources-panel">
      <div className="panel-top"><h2>{t('Recursos de ejemplo','Example resources')}</h2><span className="concept-tag">{t('Sin conexión','Not connected')}</span></div>
      {[t('Proyecto de ejemplo','Example project'),t('Colección de ejemplo','Example collection')].map((item,i)=><div className="resource-row" key={item}><span className="resource-icon" aria-hidden="true">{i?<Layers size={20}/>:<FolderOpen size={20}/>}</span><div><strong>{item}</strong><small>{t('Recurso de ejemplo','Example resource')}</small></div><span className="concept-tag">{t('Ilustrativo','Illustrative')}</span></div>)}
      <div className="access-matrix" role="region" tabIndex={0} aria-label={t('Matriz conceptual de roles','Conceptual role matrix')}><table><caption>{t('Matriz conceptual de acciones por rol; no aplica permisos.','Conceptual action matrix by role; no permissions are enforced.')}</caption><thead><tr><th scope="col">{t('Acción','Action')}</th>{roles.map(r=><th scope="col" key={r}>{names[r]}</th>)}</tr></thead><tbody>{actionRows.map(a=><tr key={a.key}><th scope="row">{t(a.full[0],a.full[1])}</th>{roles.map(r=>{const ok=a.roles.includes(r);return <td key={r}><span className={`key ${ok?'on':'off'} ${r}`} aria-hidden="true"/>{ok?t('Previsto','Planned'):t('No previsto','Not planned')}</td>})}</tr>)}</tbody></table></div>
     </div>
    </section>}

    {route.view==='audit'&&<section>
     {pageHead(t('Un registro de cambios.','A record of changes.'),t('Revisa las acciones realizadas en esta demostración local.','Review actions made in this local demonstration.'))}
     <div className="list-panel">
      <p className="audit-explainer">{t('Solo cambios de ejemplo en este navegador. No es una auditoría de seguridad real.','Only example changes in this browser. This is not a real security audit.')} <span className="count">{events.length} {events.length===1?t('evento','event'):t('eventos','events')}</span></p>
      <div className="audit-filters"><label><span>{t('Buscar actividad','Search activity')}</span><input type="search" placeholder={t('Identidad o acción','Identity or action')} value={auditQuery} onChange={e=>setAuditQuery(e.target.value)}/></label><label><span>{t('Tipo de cambio','Change type')}</span><select value={auditKind} onChange={e=>setAuditKind(e.target.value)}><option value="all">{t('Todos los cambios','All changes')}</option><option value="role">{t('Rol','Role')}</option><option value="status">{t('Estado','Status')}</option></select></label></div>
      <div className="audit-list">{events.length?events.map(e=><article className="audit-row" key={e.id} data-kind={e.kind} data-to={e.to}><time className="audit-time" dateTime={e.at}>{date(e.at)}</time><div className="audit-action"><strong>{eventTitle(e)}</strong><small>{t(`Para ${person(e.subject).name}, por el operador de demo`,`For ${person(e.subject).name}, by the demo operator`)}</small><button className="audit-detail" type="button" onClick={()=>setDialog({type:'event',event:e})}>{t('Ver detalle del evento','View event details')}</button></div><span className="audit-badge">{t('Demo local','Local demo')}</span></article>):<p className="empty-state">{snapshot.events.length?t('Ningún evento coincide con los filtros.','No events match the filters.'):t('Aún no hay cambios de demo registrados localmente.','No local demo changes recorded yet.')}</p>}</div>
     </div>
    </section>}

    {route.view==='security'&&<section>
     {pageHead(t('El lado humano de la seguridad.','The human side of security.'),t('Explora posibles estados de ingreso, verificación y sesión sin conexión.','Explore possible sign-in, verification and session states offline.'))}
     <div className="journey-layout">
      <article className="journey-card">
       <div className="journey-copy">
        <h2>{journey==='signin'?t('Ingresar','Sign in'):journey==='verify'?t('Verificar identidad','Verify identity'):t('¿Necesitas otra opción?','Need another way?')}</h2>
        <p>{journey==='signin'?t('Un futuro proveedor de identidad guiaría a cada persona a su espacio. Este estudio no solicita credenciales.','A future identity provider would guide a person into their workspace. This study does not request credentials.'):journey==='verify'?t('Un segundo factor o clave de acceso podría añadir una verificación. Aquí no se recopilan códigos ni datos biométricos.','A second factor or passkey could add verification. No codes or biometric data are collected here.'):t('Un futuro proceso de recuperación ayudaría a recuperar acceso mediante el proveedor. Esta vista no puede restaurar una cuenta.','A future recovery flow would help regain access through the provider. This preview cannot restore an account.')}</p>
        <p className="journey-note">{t('Solo vista de interfaz, sin cuenta conectada.','Interface preview only, no connected account.')}</p>
       </div>
       <JourneyArt step={journey}/>
      </article>
      <div className="journey-steps" role="group" aria-label={t('Vista previa del recorrido de acceso','Access journey preview')}>{steps.map(step=>{const Icon=stepIcons[step];return <button className={`journey-step${journey===step?' active':''}`} type="button" aria-pressed={journey===step} key={step} onClick={()=>setJourney(step)}><span className="step-icon" aria-hidden="true"><Icon size={22}/></span><span className="step-text"><strong>{stepTitle(step)}</strong><small>{step==='signin'?t('Entrar al espacio','Enter workspace'):step==='verify'?t('Segundo factor o clave de acceso','Second factor or passkey'):t('Recuperación y soporte','Recovery and support')}</small></span><ArrowRight size={18} aria-hidden="true"/></button>})}</div>
     </div>
     <article className="sessions-study">
      <div className="panel-top"><h2>{t('Conoce dónde has iniciado sesión.','Know where you are signed in.')}</h2><span className="concept-tag">{t('Solo ilustrativo','Illustrative only')}</span></div>
      <p>{t('Las sesiones serían gestionadas por el proveedor de identidad. Este ejemplo no representa un dispositivo ni conexión reales.','Sessions would be managed by the identity provider. This sample does not represent a real device or connection.')}</p>
      <div className="session-example"><span className="session-icon" aria-hidden="true"><MonitorSmartphone size={22}/></span><div><strong>{t('Navegador de ejemplo','Sample browser')}</strong><small>{sampleSession?t('Sesión de ejemplo: activa','Sample session: active'):t('Sesión de ejemplo: finalizada','Sample session: ended')}</small></div><button type="button" className="button outline" onClick={()=>setSampleSession(!sampleSession)}>{sampleSession?t('Finalizar sesión de ejemplo','End sample session'):t('Restaurar sesión de ejemplo','Restore sample session')}</button></div>
     </article>
    </section>}

    <p className="app-status" role="status" aria-live="polite">{announcement}</p>
    <footer className="footer"><span>{t('Copper Threshold, estudio de identidad','Copper Threshold, identity study')}</span><span>{t('Revisión local, sin conexión activa','Local review, no active connection')}</span></footer>
   </div>
  </main>
 </div>
 <dialog ref={modal} className="modal" aria-labelledby="modal-heading" onClose={()=>setDialog(null)}>
  <div className="modal-top"><span className="modal-label">{t('Detalle de la demo local','Local demo detail')}</span><button type="button" className="close-button" aria-label={t('Cerrar diálogo','Close dialog')} onClick={()=>setDialog(null)}>×</button></div>
  {dialog?.type==='identity'&&selected&&<><h2 id="modal-heading" tabIndex={-1} data-initial>{person(selected.id).name}</h2><p className="modal-copy">{person(selected.id).email}</p><div className="detail-row"><span>{t('Rol de ejemplo','Example role')}</span><strong>{names[selected.role]}</strong></div><div className="detail-row"><span>{t('Acceso de ejemplo','Example access')}</span>{status(selected.status)}</div><p className="detail-note">{t('Estos datos son ficticios. Ningún cambio afecta cuentas ni sesiones reales.','These records are fictional. No change affects real accounts or sessions.')}</p><label className="detail-role"><span>{t('Elegir rol de ejemplo','Choose example role')}</span><select value={roleDraft} onChange={e=>setRoleDraft(e.target.value as Role)}>{roles.map(r=><option key={r} value={r}>{names[r]}</option>)}</select></label><div className="detail-buttons"><button className="button outline" type="button" disabled={roleDraft===selected.role||conflict||storageMode==='invalid'} onClick={()=>setDialog({type:'confirm',id:selected.id,kind:'role',to:roleDraft})}>{t('Cambiar rol de ejemplo','Change example role')}</button><button className="button danger" type="button" disabled={conflict||storageMode==='invalid'} onClick={()=>setDialog({type:'confirm',id:selected.id,kind:'status',to:selected.status==='active'?'suspended':'active'})}>{selected.status==='active'?t('Suspender acceso de ejemplo','Suspend example access'):t('Restaurar acceso de ejemplo','Restore example access')}</button></div></>}
  {dialog?.type==='confirm'&&selected&&<><h2 id="modal-heading" tabIndex={-1} data-initial>{t('¿Confirmar este cambio?','Confirm this change?')}</h2><p className="modal-copy">{person(selected.id).name}, {dialog.kind==='role'?t('rol','role'):t('estado','status')}: <strong>{names[selected[dialog.kind]]} → {names[dialog.to]}</strong></p><p className="modal-note">{t('Esto solo actualiza el ejemplo local. No cambia el acceso real de nadie.','This only updates the local example. It does not change anyone’s real access.')}</p><div className="modal-actions"><button className="button outline" type="button" onClick={()=>setDialog({type:'identity',id:selected.id})}>{t('Volver','Back')}</button><button className="button primary" type="button" onClick={confirm}>{t('Confirmar cambio de ejemplo','Confirm example change')}</button></div></>}
  {dialog?.type==='reset'&&<><h2 id="modal-heading" tabIndex={-1} data-initial>{t('¿Reiniciar la demo?','Reset the demo?')}</h2><p className="modal-copy">{t('Se restaurarán las cuatro identidades ficticias y se borrará la actividad local.','The four fictional identities will be restored and local activity will be deleted.')}</p><div className="modal-actions"><button className="button outline" type="button" onClick={()=>setDialog(null)}>{t('Cancelar','Cancel')}</button><button className="button primary" type="button" onClick={confirm}><RotateCcw size={14} aria-hidden="true"/> {t('Reiniciar demo','Reset demo')}</button></div></>}
  {dialog?.type==='event'&&<><h2 id="modal-heading" tabIndex={-1} data-initial>{eventTitle(dialog.event)}</h2><p className="modal-copy">{t('Detalle de un evento ficticio local.','Details of a fictional local event.')}</p>{[[t('Actor','Actor'),t('Operador de demo','Demo operator')],[t('Identidad','Identity'),person(dialog.event.subject).name],[t('Cambio','Change'),`${names[dialog.event.from]} → ${names[dialog.event.to]}`],[t('Fecha','Date'),date(dialog.event.at)]].map(([label,value])=><div className="detail-row" key={label}><span>{label}</span><strong>{value}</strong></div>)}<div className="modal-actions"><button className="button outline" type="button" onClick={()=>setDialog(null)}>{t('Cerrar','Close')}</button></div></>}
 </dialog>
 </>
}
