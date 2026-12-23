import {useEffect,useState,useId,type FormEvent,type ReactNode} from 'react';
import {acceptSplit,createSplit,deletePrivate,getArtist,saveNote,saveVault,sendChat,startThread,watchArtists,watchConsents,watchMessages,watchMyAlias,watchNotes,watchSplits,watchThreads,watchVault,type Artist,type Message,type Note,type Split,type Thread,type VaultItem} from '../firebase/hubFeatures';

type Live<T>={loading:boolean;data:T;error:string};
const message=(e:unknown)=>e instanceof Error?e.message:'Er ging iets mis.';
function useLive<T>(initial:T,subscribe:((set:(data:T)=>void,fail:(error:Error)=>void)=>()=>void)|null,deps:unknown[]):Live<T>{
  const [state,set]=useState<Live<T>>({loading:!!subscribe,data:initial,error:''});
  useEffect(()=>{
    let active=true;set({loading:!!subscribe,data:initial,error:''});
    if(!subscribe)return;
    let stop=()=>{};
    try{stop=subscribe(data=>{if(active)set({loading:false,data,error:''});},error=>{if(active)set({loading:false,data:initial,error:message(error)});});}
    catch(e){set({loading:false,data:initial,error:message(e)});}
    return()=>{active=false;stop();};
  },deps);
  return state;
}
function LiveState({state,children}:{state:Live<unknown>;children:ReactNode}){
  if(state.loading)return <p role="status">Laden…</p>;
  if(state.error)return <p role="alert" className="hub-error">{state.error}</p>;
  return <>{children}</>;
}
const emptyNote={title:'',folder:'',body:'',tags:''};
export function HubNotesView({uid,approved}:{uid:string;approved:boolean}){
  const notes=useLive<Note[]>([],(ok,fail)=>watchNotes(uid,ok,fail),[uid]);
  const [selected,setSelected]=useState<Note|null>(null),[form,setForm]=useState(emptyNote),[status,setStatus]=useState(''),[bad,setBad]=useState(false),[busy,setBusy]=useState(false),[remove,setRemove]=useState(false);
  const edit=(item:Note|null)=>{setSelected(item);setForm(item?{title:item.title,folder:item.folder,body:item.body,tags:item.tags}:emptyNote);setStatus('');setRemove(false);};
  async function save(e:FormEvent){e.preventDefault();setBusy(true);setStatus('');setBad(false);try{const id=await saveNote(uid,form,selected??undefined);setStatus('Notitie opgeslagen in Firebase.');setSelected(null);setForm(emptyNote);}catch(e){setBad(true);setStatus(message(e));}finally{setBusy(false);}}
  async function del(){if(!selected)return;setBusy(true);try{await deletePrivate(uid,'hubNotes',selected.id);edit(null);setStatus('Notitie verwijderd.');setBad(false);}catch(e){setBad(true);setStatus(message(e));}finally{setBusy(false);}}
  return <><h1>Knowledge OS</h1><p>Privénotities, mappen en tags synchroniseren via jouw Studio Firebase account.</p>
    <LiveState state={notes}><div className="hub-actions"><button className="hub-primary" disabled={!approved} onClick={()=>edit(null)}>Nieuwe notitie</button></div><div className="hub-columns"><ul className="hub-list">{notes.data.map(n=><li key={n.id}><div><strong>{n.title}</strong><p>{n.folder||'Zonder map'} · {n.tags}</p></div><button className="hub-button" onClick={()=>edit(n)}>Open</button></li>)}</ul>
    <form className="hub-form" onSubmit={save}><label>Titel<input required maxLength={120} value={form.title} onChange={e=>setForm(v=>({...v,title:e.target.value}))}/></label><label>Map<input maxLength={80} value={form.folder} onChange={e=>setForm(v=>({...v,folder:e.target.value}))}/></label><label>Tags<input maxLength={200} value={form.tags} onChange={e=>setForm(v=>({...v,tags:e.target.value}))}/></label><label>Notitie<textarea rows={10} maxLength={20000} value={form.body} onChange={e=>setForm(v=>({...v,body:e.target.value}))}/></label><button disabled={busy||!approved} className="hub-primary" type="submit">Opslaan</button>
    {selected&&(!remove?<button type="button" className="hub-button" onClick={()=>setRemove(true)}>Verwijderen</button>:<button type="button" className="hub-button" onClick={()=>void del()} disabled={busy}>Bevestig verwijderen</button>)}</form></div></LiveState>
    {!approved&&<p>Voor het opslaan van notities is een actief lidmaatschap nodig.</p>}{status&&<p role={bad?'alert':'status'} className={bad?'hub-error':''}>{status}</p>}</>;
}
function useArtistAccess(uid:string,approved:boolean){
  const alias=useLive<string|null>(null,(ok,fail)=>watchMyAlias(uid,ok,fail),[uid]);
  const artists=useLive<Artist[]>([],approved?((ok,fail)=>watchArtists(uid,ok,fail)):null,[uid,approved]);
  return{alias,artists};
}
function ArtistPicker({artists,me,value,onChange}:{artists:Artist[];me:string;value:string;onChange:(value:string)=>void}){
  const listId=useId();
  return <><label>Artiestalias<input list={listId} maxLength={20} value={value} onChange={e=>onChange(e.target.value.trim())} placeholder="Kies een artiest of plak een gedeelde alias"/></label><datalist id={listId}>{artists.filter(a=>a.alias!==me).map(a=><option key={a.alias} value={a.alias}>{a.displayName}</option>)}</datalist></>;
}
function Name({uid,alias,me}:{uid:string;alias:string;me:string}){
  const [name,setName]=useState(alias===me?'Jij':'Artiest');
  useEffect(()=>{let alive=true;if(alias===me){setName('Jij');return;}setName('Artiest');getArtist(uid,alias).then(v=>{if(alive)setName(v.displayName||'Artiest');}).catch(()=>{});return()=>{alive=false;};},[uid,alias,me]);
  return <>{name}</>;
}
export function HubChatView({uid,approved}:{uid:string;approved:boolean}){
  const {alias,artists}=useArtistAccess(uid,approved);const me=alias.data||'';
  const threads=useLive<Thread[]>([],approved&&me?((ok,fail)=>watchThreads(uid,me,ok,fail)):null,[uid,approved,me]);
  const [selected,setSelected]=useState(''),[target,setTarget]=useState(''),[input,setInput]=useState(''),[status,setStatus]=useState(''),[busy,setBusy]=useState(false),[bad,setBad]=useState(false);
  const messages=useLive<Message[]>([],approved&&selected?((ok,fail)=>watchMessages(uid,selected,ok,fail)):null,[uid,approved,selected]);
  async function start(e:FormEvent){e.preventDefault();setBusy(true);setStatus('');setBad(false);try{setSelected(await startThread(uid,me,target));setTarget('');}catch(e){setBad(true);setStatus(message(e));}finally{setBusy(false);}}
  async function send(e:FormEvent){e.preventDefault();setBusy(true);setStatus('');setBad(false);try{await sendChat(uid,selected,me,input);setInput('');setStatus('Bericht opgeslagen.');}catch(e){setBad(true);setStatus(message(e));}finally{setBusy(false);}}
  if(!approved)return <><h1>Studio Chat</h1><p>Beschikbaar voor goedgekeurde leden met een actief abonnement.</p></>;
  if(!me)return <><h1>Studio Chat</h1><LiveState state={alias}><p>Maak eerst een pseudoniem artiestenprofiel aan via de Quantum Feed.</p></LiveState></>;
  return <><h1>Studio Chat</h1><p>Privéberichten tussen artiestenprofielen. Alleen deelnemers kunnen hun gesprekken lezen. Je eigen artiestalias: <code>{me}</code></p>
  <LiveState state={artists}><form className="hub-form" onSubmit={start}><ArtistPicker artists={artists.data} me={me} value={target} onChange={setTarget}/><button type="submit" className="hub-primary" disabled={busy}>Open 1 op 1 chat</button></form></LiveState>
  <div className="hub-columns"><LiveState state={threads}><ul className="hub-list">{threads.data.map(t=><li key={t.id}><strong><Name uid={uid} alias={t.participants.find(a=>a!==me)||me} me={me}/></strong><button className="hub-button" aria-pressed={selected===t.id} onClick={()=>setSelected(t.id)}>Open</button></li>)}</ul></LiveState>
  {selected&&<div className="hub-form"><LiveState state={messages}><ul className="hub-chat-list">{messages.data.map(m=><li key={m.id} data-self={m.alias===me}><strong><Name uid={uid} alias={m.alias} me={me}/></strong><p>{m.body}</p></li>)}</ul></LiveState><form className="hub-form" onSubmit={send}><label>Bericht<textarea required rows={3} maxLength={3000} value={input} onChange={e=>setInput(e.target.value)}/></label><button className="hub-primary" type="submit" disabled={busy}>Verstuur</button></form></div>}</div>
  {status&&<p role={bad?'alert':'status'} className={bad?'hub-error':''}>{status}</p>}<p className="hub-muted">Recente 25 gesprekken en 50 berichten per gesprek. Audio bijlagen hebben een aparte beveiligde opslagkoppeling nodig.</p></>;
}
const emptyVault={title:'',kind:'Beat',license:'',remixAllowed:false,description:''};
function SplitConsent({uid,me,item}:{uid:string;me:string;item:Split}){
  const consent=useLive<string[]>([],(ok,fail)=>watchConsents(uid,item.id,ok,fail),[uid,item.id]); const[status,setStatus]=useState(''),[bad,setBad]=useState(false),[busy,setBusy]=useState(false);
  const all=consent.data.length===item.participants.length&&item.participants.every(a=>consent.data.includes(a));
  async function approve(){setBusy(true);setStatus('');setBad(false);try{await acceptSplit(uid,item.id,me);setStatus('Jouw eigen akkoord is geregistreerd.');}catch(e){setBad(true);setStatus(message(e));}finally{setBusy(false);}}
  return <div className="hub-subcard"><h3>{item.title}</h3><p>Licentie: {item.license}</p><LiveState state={consent}><ul className="hub-list">{item.participants.map((a,i)=><li key={a}><span><Name uid={uid} alias={a} me={me}/> · {item.shares[i]}%</span><strong>{consent.data.includes(a)?'Akkoord':'Wacht op akkoord'}</strong></li>)}</ul>
  <p>{all?'Alle deelnemers hebben deze voorstelversie geaccepteerd.':'Er is nog geen volledig akkoord.'}</p>{!consent.data.includes(me)&&<button className="hub-primary" disabled={busy} onClick={()=>void approve()}>Bevestig mijn eigen akkoord</button>}</LiveState>{status&&<p role={bad?'alert':'status'} className={bad?'hub-error':''}>{status}</p>}</div>;
}
function SplitSheets({uid,approved}:{uid:string;approved:boolean}){
  const {alias,artists}=useArtistAccess(uid,approved),me=alias.data||'';
  const splits=useLive<Split[]>([],approved&&me?((ok,fail)=>watchSplits(uid,me,ok,fail)):null,[uid,approved,me]);
  const [title,setTitle]=useState(''),[license,setLicense]=useState(''),[parties,setParties]=useState<Array<{alias:string;share:number}>>([{alias:'',share:50},{alias:'',share:50}]),[selected,setSelected]=useState(''),[status,setStatus]=useState(''),[bad,setBad]=useState(false),[busy,setBusy]=useState(false);
  useEffect(()=>{if(me)setParties([{alias:me,share:50},{alias:'',share:50}]);},[me]);
  async function create(e:FormEvent){e.preventDefault();setBusy(true);setStatus('');setBad(false);try{setSelected(await createSplit(uid,me,title,license,parties));setTitle('');setLicense('');setStatus('Splitvoorstel opgeslagen. Elke deelnemer moet zelf akkoord gaan.');}catch(e){setBad(true);setStatus(message(e));}finally{setBusy(false);}}
  if(!approved||!me)return <p>Split sheets vereisen een actief lidmaatschap en een artiestenprofiel in de Quantum Feed.</p>;
  return <div className="hub-subcard"><h2>Split sheets</h2><p>Leg een voorstel vast. Iedere deelnemer kan uitsluitend zijn eigen akkoord geven. Dit registreert geen betaling of C2PA certificaat.</p>
    <LiveState state={artists}><form className="hub-form" onSubmit={create}><label>Titel<input value={title} required maxLength={120} onChange={e=>setTitle(e.target.value)}/></label><label>Licentie / voorwaarden<input required maxLength={200} value={license} onChange={e=>setLicense(e.target.value)}/></label>
    {parties.map((p,i)=><div className="hub-columns" key={i}>{i===0?<label>Jouw alias<input value={me} readOnly/></label>:<ArtistPicker artists={artists.data} me={me} value={p.alias} onChange={alias=>setParties(rows=>rows.map((r,j)=>i===j?{...r,alias}:r))}/>}<label>Aandeel (%)<input type="number" min={1} max={99} value={p.share} onChange={e=>setParties(rows=>rows.map((r,j)=>i===j?{...r,share:Number(e.target.value)}:r))}/></label>{i>1&&<button type="button" className="hub-button" onClick={()=>setParties(rows=>rows.filter((_,j)=>j!==i))}>Verwijder deelnemer</button>}</div>)}
    <p>Totaal: {parties.reduce((sum,p)=>sum+p.share,0)}%</p><button className="hub-button" type="button" disabled={parties.length>=5} onClick={()=>setParties(rows=>[...rows,{alias:'',share:1}])}>Deelnemer toevoegen</button><button className="hub-primary" disabled={busy||parties.reduce((s,p)=>s+p.share,0)!==100} type="submit">Maak voorstel</button></form></LiveState>
    <LiveState state={splits}><ul className="hub-list">{splits.data.map(item=><li key={item.id}><strong>{item.title}</strong><button className="hub-button" onClick={()=>setSelected(item.id)}>Open</button></li>)}</ul>{splits.data.filter(i=>i.id===selected).map(item=><SplitConsent key={item.id} uid={uid} me={me} item={item}/>)}</LiveState>
    {status&&<p role={bad?'alert':'status'} className={bad?'hub-error':''}>{status}</p>}</div>;
}
export function HubVaultView({uid,approved}:{uid:string;approved:boolean}){
  const vault=useLive<VaultItem[]>([],(ok,fail)=>watchVault(uid,ok,fail),[uid]);const[selected,setSelected]=useState<VaultItem|null>(null),[form,setForm]=useState(emptyVault),[status,setStatus]=useState(''),[bad,setBad]=useState(false),[busy,setBusy]=useState(false),[remove,setRemove]=useState(false);
  const edit=(v:VaultItem|null)=>{setSelected(v);setForm(v?{title:v.title,kind:v.kind,license:v.license,remixAllowed:v.remixAllowed,description:v.description}:emptyVault);setRemove(false);setStatus('');};
  async function save(e:FormEvent){e.preventDefault();setBusy(true);setBad(false);try{await saveVault(uid,form,selected??undefined);edit(null);setStatus('Rechteninformatie opgeslagen.');}catch(e){setBad(true);setStatus(message(e));}finally{setBusy(false);}}
  async function del(){if(!selected)return;setBusy(true);try{await deletePrivate(uid,'hubVault',selected.id);edit(null);setStatus('Rechteninformatie verwijderd.');setBad(false);}catch(e){setBad(true);setStatus(message(e));}finally{setBusy(false);}}
  return <><h1>Beats & rechtenkluis</h1><p>Privé rechtenmetadata en afspraken over je tracks, gesynchroniseerd via Firebase. Mediabestanden beheer je in Music Drive. Er wordt geen certificering gesimuleerd.</p>
  <LiveState state={vault}><div className="hub-actions"><button className="hub-primary" disabled={!approved} onClick={()=>edit(null)}>Nieuw rechtenitem</button></div><div className="hub-columns"><ul className="hub-list">{vault.data.map(item=><li key={item.id}><div><strong>{item.title}</strong><p>{item.kind} · {item.license}</p></div><button className="hub-button" onClick={()=>edit(item)}>Open</button></li>)}</ul>
  <form className="hub-form" onSubmit={save}><label>Titel<input required maxLength={120} value={form.title} onChange={e=>setForm(v=>({...v,title:e.target.value}))}/></label><label>Type<select value={form.kind} onChange={e=>setForm(v=>({...v,kind:e.target.value}))}>{['Beat','Vocal Stem','Vocal Chain Preset','Other'].map(k=><option key={k}>{k}</option>)}</select></label><label>Licentie<input maxLength={200} value={form.license} onChange={e=>setForm(v=>({...v,license:e.target.value}))}/></label><label>Omschrijving<textarea maxLength={2000} value={form.description} rows={4} onChange={e=>setForm(v=>({...v,description:e.target.value}))}/></label><label className="hub-check"><input type="checkbox" checked={form.remixAllowed} onChange={e=>setForm(v=>({...v,remixAllowed:e.target.checked}))}/>Remix toegestaan volgens eigen aantekening</label><button className="hub-primary" disabled={busy||!approved} type="submit">Opslaan</button>
    {selected&&(!remove?<button className="hub-button" type="button" onClick={()=>setRemove(true)}>Verwijderen</button>:<button type="button" className="hub-button" disabled={busy} onClick={()=>void del()}>Bevestig verwijderen</button>)}</form></div></LiveState>
  {status&&<p role={bad?'alert':'status'} className={bad?'hub-error':''}>{status}</p>}<SplitSheets uid={uid} approved={approved}/></>;
}
