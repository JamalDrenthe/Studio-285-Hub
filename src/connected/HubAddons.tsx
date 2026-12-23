import {useEffect,useState,type FormEvent} from 'react';
import {listAdminAddonRequests,noAddons,requestAddon,reviewAddon,watchAddonRequests,watchAddons,type AddonKind,type AddonRequest,type Addons} from '../firebase/hubAddons';
import {requireUser} from '../firebase/hubCloud';
import type {QueryDocumentSnapshot} from 'firebase/firestore';
const gb=(n:number)=>String(n/1000000000)+' GB';
export function HubAddons({uid,approved}:{uid:string;approved:boolean}){
 const [entitlement,setEntitlement]=useState<Addons|null>(null),[requests,setRequests]=useState<AddonRequest[]>([]),[kind,setKind]=useState<AddonKind>('storage'),[size,setSize]=useState(5),[status,setStatus]=useState(''),[bad,setBad]=useState(false),[busy,setBusy]=useState(false);
 const [backupService,setBackupService]=useState<{status:'loading'|'ready'|'unavailable';used?:number;quota?:number;canUpload?:boolean}>({status:'loading'});
 useEffect(()=>{
 let alive=true;const fail=(e:Error)=>{if(alive){setBad(true);setStatus(e.message);}};
 const a=watchAddons(uid,items=>{if(alive)setEntitlement(items);},fail),b=watchAddonRequests(uid,items=>{if(alive)setRequests(items);},fail);
 return()=>{alive=false;a();b();};
 },[uid]);
 useEffect(()=>{
  let live=true;
  const controller=new AbortController();
  if(!entitlement?.backupBytes){setBackupService({status:'unavailable'});return;}
  setBackupService({status:'loading'});
  void (async()=>{
   try{
    const token=await requireUser(uid).getIdToken();
    const response=await fetch('/api/studio/audio',{headers:{Authorization:'Bearer '+token,Accept:'application/json'},cache:'no-store',redirect:'error',signal:controller.signal});
    if(!response.ok)throw Error('Backup service unavailable');
    const data=await response.json() as {usedBytes?:number;quotaBytes?:number;canUpload?:boolean};
    if(typeof data.usedBytes!=='number'||typeof data.quotaBytes!=='number'||typeof data.canUpload!=='boolean')throw Error('Backup quota not returned');
    if(live)setBackupService({status:'ready',used:data.usedBytes,quota:data.quotaBytes,canUpload:data.canUpload});
   }catch{if(live)setBackupService({status:'unavailable'});}
  })();
  return()=>{live=false;controller.abort();};
 },[uid,entitlement?.backupBytes,approved]);
 async function submit(e:FormEvent){e.preventDefault();setBusy(true);setStatus('');setBad(false);try{await requestAddon(uid,kind,size);setStatus('Aanvraag geregistreerd. De beheerder beoordeelt deze handmatig.');}catch(e){setBad(true);setStatus(e instanceof Error?e.message:'Aanvraag niet bevestigd.');}finally{setBusy(false);}}
 return <div className="hub-subcard"><h2>Extra opslag en cloud back-up</h2><p>Losse aanvragen worden door de beheerder beoordeeld. Een aanvraag is geen betaling en geeft niet automatisch toegang.</p>
 {entitlement?<dl className="hub-facts"><dt>Extra opslag vrijgegeven</dt><dd>{gb(entitlement.storageBytes)}</dd><dt>Back-upbundel vrijgegeven</dt><dd>{gb(entitlement.backupBytes)}</dd></dl>:<p role="status">Bundelrechten controleren…</p>}
 {entitlement&&entitlement.backupBytes>0&&<p role="status">{backupService.status==='ready'?('Back-upservice: '+(backupService.canUpload?'actief':'alleen ophalen')+' · '+((backupService.used??0)/1000000000).toFixed(2)+' / '+((backupService.quota??0)/1000000000).toFixed(2)+' GB gebruikt'):backupService.status==='loading'?'Back-upservice controleren…':'De toegekende bundel is geregistreerd, maar de audio-opslag is nog niet bereikbaar.'}</p>}
 {approved&&<form className="hub-form" onSubmit={submit}><label>Bundeltype<select value={kind} onChange={e=>setKind(e.target.value as AddonKind)}><option value="storage">Extra opslag</option><option value="backup">Cloud back-up</option></select></label><label>Omvang<select value={size} onChange={e=>setSize(Number(e.target.value))}>{[5,8,16,32].map(n=><option key={n} value={n}>{n} GB</option>)}</select></label><button className="hub-primary" disabled={busy} type="submit">Aanvraag versturen</button></form>}
 <ul className="hub-list">{requests.map(r=><li key={r.id}><span>{r.kind==='backup'?'Cloud back-up':'Extra opslag'} · {r.gb} GB</span><strong>{r.status==='pending'?'Wacht op beoordeling':r.status==='approved'?'Goedgekeurd':'Afgewezen'}</strong></li>)}</ul>{status&&<p role={bad?'alert':'status'} className={bad?'hub-error':''}>{status}</p>}</div>;
}
export function HubAddonsAdmin({uid}:{uid:string}){
 const [items,setItems]=useState<AddonRequest[]>([]),[next,setNext]=useState<QueryDocumentSnapshot|undefined>(),[status,setStatus]=useState(''),[bad,setBad]=useState(false),[busy,setBusy]=useState(false),[confirm,setConfirm]=useState<{request:AddonRequest;decision:'approved'|'rejected'}|null>(null);
 async function load(after?:QueryDocumentSnapshot){setBusy(true);setBad(false);try{const result=await listAdminAddonRequests(uid,after);setItems(v=>after?[...v,...result.items]:result.items);setNext(result.next);setStatus('Aanvragen geladen.');}catch(e){setBad(true);setStatus(e instanceof Error?e.message:'Laden niet gelukt.');}finally{setBusy(false);}}
 useEffect(()=>{void load();},[uid]);
 async function review(){if(!confirm)return;setBusy(true);setBad(false);try{await reviewAddon(uid,confirm.request,confirm.decision);setConfirm(null);await load();}catch(e){setBad(true);setStatus(e instanceof Error?e.message:'Beoordeling niet bevestigd.');}finally{setBusy(false);}}
 return <div className="hub-subcard"><h2>Opslag en back-up aanvragen</h2><p>Goedkeuren geeft de gekozen capaciteit vrij op het account. Bevestig alleen nadat de aanvraag en betaling buiten dit systeem zijn gecontroleerd.</p><button className="hub-button" disabled={busy} onClick={()=>void load()}>Vernieuwen</button>
 <ul className="hub-list">{items.map(r=><li key={r.uid+r.id}><div><strong>{r.kind==='backup'?'Cloud back-up':'Extra opslag'} · {r.gb} GB</strong><p>Account ID: {r.uid} · {r.status}</p></div>{r.status==='pending'&&<div className="hub-actions"><button className="hub-button" disabled={busy} onClick={()=>setConfirm({request:r,decision:'approved'})}>Goedkeuren</button><button className="hub-button" disabled={busy} onClick={()=>setConfirm({request:r,decision:'rejected'})}>Afwijzen</button></div>}</li>)}</ul>
 {next&&<button className="hub-button" disabled={busy} onClick={()=>void load(next)}>Meer aanvragen</button>}
 {confirm&&<div className="hub-card"><p>Bevestig {confirm.decision==='approved'?'goedkeuring':'afwijzing'} van {confirm.request.gb} GB voor account {confirm.request.uid}.</p><button className="hub-primary" disabled={busy} onClick={()=>void review()}>Bevestig</button><button className="hub-button" onClick={()=>setConfirm(null)}>Annuleren</button></div>}
 {status&&<p role={bad?'alert':'status'} className={bad?'hub-error':''}>{status}</p>}</div>;
}
