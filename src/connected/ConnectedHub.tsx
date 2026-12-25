import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { BookOpen, CreditCard, Disc3, ExternalLink, LayoutDashboard, LogOut, Menu, Mic, Music, Radio, Shield, Sliders, User as UserIcon, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import { JDLogo } from '../components/visuals/JDLogo';
import {
  activeMembership, firestore, hubAuth, hubDb, noMembership, planLabel, sampleIncludedGB, signInGoogle, signInPassword, signOutHub,
  registerGoogleProfile, updateProfile, verifiedOwner, watchItems, watchMembership, watchProfile, watchUser, type AccountProfile, type Membership, type StudioItem, type Plan,
} from '../firebase/hubCloud';
import { mountMusicDrive } from './legacy/music-drive.mjs';
import { mountArtistNetwork } from './legacy/artist-network.mjs';
import { mountWorkspaceAdmin } from './legacy/studio-owner-admin.mjs';
import { mountVoiceNotes } from './legacy/studio-voicenotes.mjs';
import './legacy/music-drive.css';
import './legacy/artist-network.css';
import './legacy/studio-os.css';
import './connected.css';
import { HubNotesView, HubChatView, HubVaultView } from './HubFeatures';
import { HubIntegrations } from './HubIntegrations';
import { HubAddons, HubAddonsAdmin } from './HubAddons';
import { launchHubProject, type ProjectMode } from './projectLaunch';

const LANDING = 'https://studio285.jamaldrenthe.com/';
const DAW = '/';
function StudioLink({href,className,children}:{href:string;className?:string;children:ReactNode}){
 const [blocked,setBlocked]=useState(false);
 return <><a href={href} className={className} target="_blank" rel="noopener noreferrer" onClick={e=>{
   if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
   e.preventDefault();
   const target=new URL(href,location.origin);
   if(target.origin!==location.origin)return;
   const child=window.open(target.pathname+target.search,'_blank');
   if(child){try{child.opener=null;}catch{}setBlocked(false);}else setBlocked(true);
 }}>{children}</a>{blocked&&<span role="alert">Sta pop-ups toe om de studiosessie te behouden.</span>}</>;
}
type Tab = 'overview'|'projects'|'presets'|'drive'|'feed'|'voice'|'account'|'billing'|'admin'|'notes'|'chat'|'vault'|'integrations';
type Status = 'loading'|'ready'|'error';
type Loaded<T> = { status:Status; value:T; error?:string };
const err = (e:unknown) => e instanceof Error ? e.message : 'Er ging iets mis.';
const fmt = (n:number|null) => n===null?'Niet ingesteld':new Date(n).toLocaleDateString('nl-NL',{timeZone:'Europe/Amsterdam'});

function AuthScreen({ loading, error:externalError }: {loading:boolean;error?:string}) {
  const [username,setUsername]=useState(''), [password,setPassword]=useState(''), [remember,setRemember]=useState(false);
  const [busy,setBusy]=useState(false), [error,setError]=useState('');
  async function login(form?:FormEvent) {
    form?.preventDefault();setBusy(true);setError('');
    try {
      if(form) await signInPassword(username,password,remember);
      else await signInGoogle(remember);
    } catch {setError('Aanmelding niet gelukt. Controleer je Studio account en probeer opnieuw.');}
    finally {setBusy(false);}
  }
  return <main className="connected-auth"><section className="glass-panel hub-card max-w-md w-full">
    <div className="flex items-center gap-3"><JDLogo size={44}/><div><h1>JD Studio 285</h1><p>Member Hub</p></div></div>
    {loading?<p role="status">Studio account controleren…</p>:<>
      <h2>Inloggen</h2><p>Gebruik hetzelfde Studio account als in Vocal Studio en Production.</p>
      <form className="hub-form" onSubmit={login}>
        <label>Gebruikersnaam<input autoComplete="username" value={username} required onChange={e=>setUsername(e.target.value)}/></label>
        <label>Wachtwoord<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label>
        <label className="hub-check"><input type="checkbox" checked={remember} onChange={e=>setRemember(e.target.checked)}/>Ingelogd blijven</label>
        <button className="hub-primary" disabled={busy} type="submit">Inloggen</button>
      </form>
      <button className="hub-button" disabled={busy} onClick={()=>void login()}>Inloggen met Google</button>
      {(error||externalError)&&<p role="alert" className="hub-error">{error||externalError}</p>}
      <p><a href={LANDING+'aanmelden'}>Studio account aanvragen</a></p>
    </>}
    <a href={DAW}>Naar de DAW</a>
  </section></main>;
}

function useData<T>(uid:string, initial:T, subscribe:(uid:string,onData:(v:T)=>void,onError:(e:Error)=>void)=>()=>void):Loaded<T>{
  const [state,setState]=useState<Loaded<T>>({status:'loading',value:initial});
  useEffect(()=>{
    let active=true;setState({status:'loading',value:initial});
    let stop=()=>{};
    try{stop=subscribe(uid,value=>{if(active)setState({status:'ready',value});},error=>{if(active)setState({status:'error',value:initial,error:err(error)});});}
    catch(e){setState({status:'error',value:initial,error:err(e)});}
    return()=>{active=false;stop();};
  },[uid,subscribe]);
  return state;
}
const watchProjects=(uid:string,ok:(items:StudioItem[])=>void,fail:(error:Error)=>void)=>watchItems(uid,'vocalV2',ok,fail);
const watchPresets=(uid:string,ok:(items:StudioItem[])=>void,fail:(error:Error)=>void)=>watchItems(uid,'mixPresets',ok,fail);
function DataStatus({state,children}:{state:Loaded<unknown>;children:ReactNode}){
  if(state.status==='loading')return <p role="status">Gegevens laden…</p>;
  if(state.status==='error')return <p role="alert" className="hub-error">Gegevens konden niet laden. {state.error}</p>;
  return <>{children}</>;
}
function ProjectActions({uid,item}:{uid:string;item:StudioItem}){
  const [failure,setFailure]=useState('');
  function launch(mode:ProjectMode){
    setFailure('');
    try{launchHubProject(uid,item.id,item.kind==='session'?'session':'preset',mode);}
    catch(e){setFailure(err(e));}
  }
  const title=item.name||'Naamloos';
  return <div className="hub-project-actions">
    <button className="hub-button" type="button" aria-label={'Open '+title+' in Vocal Studio'} onClick={()=>launch('vocal')}>Vocal Studio <ExternalLink size={14} aria-hidden="true"/></button>
    {item.kind==='session'&&<button className="hub-button" type="button" aria-label={'Open '+title+' in Production'} onClick={()=>launch('production')}>Production <ExternalLink size={14} aria-hidden="true"/></button>}
    {failure&&<p role="alert" className="hub-error">{failure}</p>}
  </div>;
}
function ItemList({state,kind,uid,nativeMix=false}:{state:Loaded<StudioItem[]>;kind:'session'|'preset';uid:string;nativeMix?:boolean}){
  const matching=state.value.filter(i=>kind==='session'?i.kind==='session':i.kind==='preset'||i.kind==='vocal'||i.kind==='master');
  return <DataStatus state={state}><ul className="hub-list">
    {matching.map(i=><li key={i.id}><div><strong>{i.name||'Naamloos'}</strong><p>{i.kind} · {fmt(i.createdAt)}</p></div>
      {!nativeMix&&(i.kind==='session'||i.kind==='preset')?<ProjectActions uid={uid} item={i}/>:<StudioLink href={DAW}>Open presetkiezer</StudioLink>}
    </li>)}
  </ul>{matching.length===0&&<p>Geen {kind==='session'?'cloudprojecten':'mixpresets'} gevonden.</p>}<p className="hub-muted">Maximaal 25 recente items per cloudlijst. Projecten openen direct in de gekozen werkruimte, in een nieuw tabblad. Vocal-presets openen een nieuwe Vocal-sessie; overige mixpresets blijven beschikbaar in de native presetkiezer.</p></DataStatus>;
}
function GoogleProfileForm({user}:{user:User}){
 const names=(user.displayName??'').trim().split(/\s+/);
 const [form,setForm]=useState({username:'',firstName:names[0]??'',lastName:names.slice(1).join(' '),artistName:'',phone:'',plan:'starter' as Plan});
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 async function submit(e:FormEvent){e.preventDefault();setBusy(true);setError('');try{await registerGoogleProfile(user.uid,form);}catch(e){setError(err(e));}finally{setBusy(false);}}
 if(!user.emailVerified||!user.providerData.some(p=>p.providerId==='google.com'))return <p>Je Studio profiel is niet beschikbaar. Meld je opnieuw aan met een geverifieerd account.</p>;
 return <><h2>Studio profiel aanvragen</h2><p>Je Google account blijft je inlogmethode. Een aangevraagd abonnement wordt pas actief na goedkeuring door de beheerder.</p><form className="hub-form" onSubmit={submit}>
 <label>E-mailadres<input type="email" readOnly value={user.email??''}/></label>
 <label>Gebruikersnaam<input required maxLength={24} minLength={3} value={form.username} onChange={e=>setForm(v=>({...v,username:e.target.value}))}/></label>
 {(['firstName','lastName','artistName','phone'] as const).map((key,i)=><label key={key}>{['Voornaam','Achternaam','Artiestennaam','Telefoonnummer'][i]}<input required={i<2} maxLength={i===3?40:80} value={form[key]} onChange={e=>setForm(v=>({...v,[key]:e.target.value}))}/></label>)}
 <label>Gewenst abonnement<select aria-label="Gewenst abonnement" value={form.plan} onChange={e=>setForm(v=>({...v,plan:e.target.value as Plan}))}>{(['starter','pro','studio'] as const).map(p=><option key={p} value={p}>{planLabel[p]}</option>)}</select></label>
 <button className="hub-primary" disabled={busy} type="submit">Profiel aanvragen</button>{error&&<p role="alert" className="hub-error">{error}</p>}</form></>;
}
function ProfileForm({uid,profile}:{uid:string;profile:AccountProfile}){
  const [form,setForm]=useState({firstName:profile.firstName,lastName:profile.lastName,artistName:profile.artistName,phone:profile.phone});
  const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[bad,setBad]=useState(false);
  async function save(e:FormEvent){e.preventDefault();setBusy(true);setMessage('');setBad(false);try{await updateProfile(uid,form,profile.updatedAt);setMessage('Profiel opgeslagen in Firebase.');}catch(e){setBad(true);setMessage(err(e));}finally{setBusy(false);}}
  const labels={firstName:'Voornaam',lastName:'Achternaam',artistName:'Artiestennaam',phone:'Telefoonnummer'};
  return <form className="hub-form" onSubmit={save}>{(Object.keys(labels) as Array<keyof typeof labels>).map(key=><label key={key}>{labels[key]}<input value={form[key]} maxLength={key==='phone'?40:80} required={key==='firstName'||key==='lastName'} onChange={e=>setForm(v=>({...v,[key]:e.target.value}))}/></label>)}
    <button className="hub-primary" disabled={busy} type="submit">Opslaan</button>{message&&<p className={bad?'hub-error':''} role={bad?'alert':'status'}>{message}</p>}
  </form>;
}
function EmbeddedModule({kind,uid,approved,owner,recordingChanged}:{kind:'drive'|'feed'|'voice'|'admin';uid:string;approved:boolean;owner:boolean;recordingChanged:(value:boolean)=>void}){
  const root=useRef<HTMLDivElement>(null),handle=useRef<any>(null);
  useEffect(()=>{
    const node=root.current;if(!node)return;
    let cleanup=()=>{};
    if(kind==='drive'){
      const h=mountMusicDrive(node,{db:hubDb,uid,firestore,canWrite:approved});handle.current=h;cleanup=()=>h.dispose();
    }else if(kind==='feed'){
      const h=mountArtistNetwork(node,{db:hubDb,uid,firestore,approved});handle.current=h;cleanup=()=>h.dispose();
    }else if(kind==='voice'){
      cleanup=mountVoiceNotes(node,{uid,onRecordingChange:(recording:boolean)=>recordingChanged(recording)});
    }else if(kind==='admin'&&owner){
      cleanup=mountWorkspaceAdmin(node,{db:hubDb,auth:hubAuth,firestore,uid});
    }
    return()=>{cleanup();handle.current=null;recordingChanged(false);};
  },[kind,uid,owner]);
  useEffect(()=>{handle.current?.setCanWrite?.(approved);handle.current?.setApproved?.(approved);},[approved]);
  return <div ref={root} className="hub-module"/>;
}
const sidebar: Array<{id:Tab,label:string,icon:typeof LayoutDashboard}>=[
 {id:'overview',label:'Overzicht',icon:LayoutDashboard},
 {id:'projects',label:'Projecten',icon:Music},
 {id:'presets',label:'Presets',icon:Sliders},
 {id:'drive',label:'Music Drive',icon:Disc3},
 {id:'feed',label:'Quantum Feed',icon:Radio},
 {id:'voice',label:'VoiceNotes',icon:Mic},
 {id:'notes',label:'Knowledge OS',icon:BookOpen},
 {id:'chat',label:'Studio Chat',icon:Radio},
 {id:'vault',label:'Rechtenkluis',icon:Disc3},
 {id:'account',label:'Account & beveiliging',icon:UserIcon},
 {id:'integrations',label:'API & integraties',icon:Sliders},
 {id:'billing',label:'Lidmaatschap & opslag',icon:CreditCard},
 {id:'admin',label:'Beheer',icon:Shield},
];
function MemberHub({user}:{user:User}){
  const uid=user.uid;
  const [tab,setTab]=useState<Tab>('overview'),[owner,setOwner]=useState(false),[ownerError,setOwnerError]=useState(''),[recording,setRecording]=useState(false);
  const [menuOpen,setMenuOpen]=useState(false);
  const menuDialog=useRef<HTMLDialogElement>(null),menuToggle=useRef<HTMLButtonElement>(null);
  const openMenu=()=>{
    if(!menuDialog.current||menuDialog.current.open)return;
    menuDialog.current.showModal();
    setMenuOpen(true);
  };
  const closeMenu=()=>menuDialog.current?.close();
  const onMenuClosed=()=>{
    setMenuOpen(false);
    menuToggle.current?.focus({preventScroll:true});
  };
  const profile=useData(uid,null,watchProfile),membership=useData(uid,noMembership,watchMembership);
  const projects=useData(uid,[],watchProjects),presets=useData(uid,[],watchPresets);
  const [now,setNow]=useState(Date.now());
  useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),30000);return()=>clearInterval(timer);},[]);
  const approved=owner||(membership.status==='ready'&&activeMembership(membership.value,now));
  useEffect(()=>{
    const ctrl=new AbortController();let alive=true;
    verifiedOwner(uid,ctrl.signal).then(result=>{if(alive)setOwner(result);}).catch(e=>{if(alive)setOwnerError(err(e));});
    return()=>{alive=false;ctrl.abort();};
  },[uid]);
  useEffect(()=>{if(!recording)return;const listener=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue='';};window.addEventListener('beforeunload',listener);return()=>window.removeEventListener('beforeunload',listener);},[recording]);
  const name=profile.value?.artistName||profile.value?.firstName||user.displayName||'Studio artiest';
  const displayPlan=owner?'Beheerder':membership.status==='loading'?'Laden…':membership.status==='error'?'Niet beschikbaar':approved&&membership.value.plan?planLabel[membership.value.plan]:'Geen actief abonnement';
  const choose=(id:Tab)=>{if(recording)return;if(id==='admin'&&!owner)return;setTab(id);};
  const itemCount=(data:Loaded<StudioItem[]>)=>data.status==='ready'?String(data.value.length):'…';
  return <div className="hub-shell" data-hub-account={uid}>
    <header className="hub-header"><a className="hub-brand" href="/hub/"><JDLogo size={38}/><div><strong>JD STUDIO 285</strong><small>MEMBER HUB</small></div></a><button type="button" ref={menuToggle} className="hub-button hub-menu-toggle" aria-label="Hub menu openen" aria-controls="hub-menu" aria-expanded={menuOpen} aria-haspopup="dialog" onClick={openMenu}><Menu size={23} aria-hidden="true"/><span>Menu</span></button><div className="hub-header-actions">
      <span className="hub-pill">{displayPlan}</span>
      <StudioLink className="hub-button" href={DAW}>Vocal Studio <ExternalLink size={14}/></StudioLink>
      <StudioLink className="hub-button" href={DAW+'?production'}>Production <ExternalLink size={14}/></StudioLink>
      <button className="hub-button" disabled={recording} onClick={()=>void signOutHub()}><LogOut size={17}/> Uitloggen</button>
    </div></header>
    <div className="hub-body">
      <dialog id="hub-menu" ref={menuDialog} className="hub-menu" aria-labelledby="hub-menu-title" onClose={onMenuClosed} onClick={event=>{if(event.target===event.currentTarget)closeMenu();}}>
        <div className="hub-menu-panel">
          <div className="hub-menu-heading"><h2 id="hub-menu-title">Member Hub</h2><button type="button" className="hub-button hub-menu-close" aria-label="Hub menu sluiten" autoFocus onClick={closeMenu}><X size={23} aria-hidden="true"/></button></div>
          {recording&&<p role="status" className="hub-muted">Stop en bewaar eerst je VoiceNote om een andere pagina te openen.</p>}
          <nav className="hub-nav" aria-label="Hub navigatie">{sidebar.filter(item=>item.id!=='admin'||owner).map(({id,label,icon:Icon})=><button type="button" key={id} disabled={recording&&tab!==id} aria-current={tab===id?'page':undefined} onClick={()=>{choose(id);closeMenu();}}><Icon size={17} aria-hidden="true"/>{label}</button>)}</nav>
        </div>
      </dialog>
      <main className="hub-main">
        {recording&&<p role="status" className="hub-pill">Opname actief. Stop en bewaar eerst je VoiceNote.</p>}
        {ownerError&&<p role="alert" className="hub-error">{ownerError}</p>}
        {tab==='overview'&&<>
          <section className="glass-panel hub-card"><span className="hub-eyebrow">JOUW STUDIO</span><h1>Welkom, {name}</h1><p>Je gebruikt hetzelfde Firebase account als in de DAW.</p>
          <div className="hub-metrics"><article><small>Account</small><strong>{displayPlan}</strong></article><article><small>Recente cloudprojecten</small><strong>{itemCount(projects)}</strong></article><article><small>Recente mixpresets</small><strong>{itemCount(presets)}</strong></article></div></section>
          <section className="glass-panel hub-card"><h2>Jouw werkruimtes</h2><div className="hub-actions"><StudioLink className="hub-primary" href={DAW}>Vocal Studio</StudioLink><StudioLink className="hub-button" href={DAW+'?production'}>Production</StudioLink><button className="hub-button" onClick={()=>choose('projects')}>Projecten</button></div><p>Open de DAW in een apart tabblad zodat een lopende sessie open kan blijven.</p></section>
          <section className="glass-panel hub-card"><h2>Recente cloudprojecten</h2><ItemList state={projects} kind="session" uid={uid}/></section>
        </>}
        {tab==='projects'&&<section className="glass-panel hub-card"><h1>Projecten</h1><ItemList state={projects} kind="session" uid={uid}/></section>}
        {tab==='presets'&&<section className="glass-panel hub-card"><h1>Presets</h1><h2>Vocal Studio</h2><ItemList state={projects} kind="preset" uid={uid}/><h2>Mix presets</h2><ItemList state={presets} kind="preset" uid={uid} nativeMix/></section>}
        {tab==='drive'&&<section className="glass-panel hub-card"><h1>Music Drive</h1><EmbeddedModule kind="drive" uid={uid} approved={approved} owner={owner} recordingChanged={setRecording}/></section>}
        {tab==='feed'&&<section className="glass-panel hub-card"><h1>Quantum Feed</h1><EmbeddedModule kind="feed" uid={uid} approved={approved} owner={owner} recordingChanged={setRecording}/></section>}
        {tab==='voice'&&<section className="glass-panel hub-card"><h1>VoiceNotes</h1><EmbeddedModule kind="voice" uid={uid} approved={approved} owner={owner} recordingChanged={setRecording}/></section>}
        {tab==='account'&&<section className="glass-panel hub-card"><h1>Account & beveiliging</h1><DataStatus state={profile}>{profile.value?<ProfileForm key={profile.value.updatedAt??uid} uid={uid} profile={profile.value}/>:<GoogleProfileForm user={user}/>}</DataStatus>
          <p>Identiteit: {user.providerData.some(p=>p.providerId==='google.com')?'Google':'Studio gebruikersnaam'}</p><p>E-mailadres: {profile.value?.email||(!user.email?.endsWith('@users.studio285.app')?user.email:null)||'Niet ingesteld'}</p></section>}
        {tab==='billing'&&<section className="glass-panel hub-card"><h1>Lidmaatschap & opslag</h1><DataStatus state={membership}><dl className="hub-facts"><dt>Toegang</dt><dd>{displayPlan}</dd><dt>Aangevraagd pakket</dt><dd>{profile.value?.plan?planLabel[profile.value.plan]:'Niet geregistreerd'}</dd><dt>Geldig t/m</dt><dd>{fmt(membership.value.expiresAt)}</dd>{approved&&!owner&&membership.value.plan&&<><dt>Inbegrepen sampleopslag</dt><dd>{sampleIncludedGB[membership.value.plan]} GB</dd></>}</dl></DataStatus>
          <HubAddons uid={uid} approved={approved}/><p>Werkelijk cloudverbruik en factuurgegevens worden pas weergegeven zodra de beveiligde backend deze kan leveren.</p><a href={LANDING+'prijzen'}>Studio prijzen bekijken</a></section>}
        {tab==='admin'&&owner&&<section className="glass-panel hub-card"><EmbeddedModule kind="admin" uid={uid} approved={approved} owner={owner} recordingChanged={setRecording}/><HubAddonsAdmin uid={uid}/></section>}
        {tab==='integrations'&&<section className="glass-panel hub-card"><HubIntegrations uid={uid}/></section>}
        {tab==='notes'&&<section className="glass-panel hub-card"><HubNotesView uid={uid} approved={approved}/></section>}
        {tab==='chat'&&<section className="glass-panel hub-card"><HubChatView uid={uid} approved={approved}/></section>}
        {tab==='vault'&&<section className="glass-panel hub-card"><HubVaultView uid={uid} approved={approved}/></section>}
      </main>
    </div>
  </div>;
}
export default function ConnectedHub(){
  const [user,setUser]=useState<User|null>(null),[loading,setLoading]=useState(true);
  useEffect(()=>watchUser(account=>{setUser(account);setLoading(false);}),[]);
  return loading||!user?<AuthScreen loading={loading}/>:<MemberHub key={user.uid} user={user}/>;
}
