import {useEffect,useState,type FormEvent} from 'react';
import {requireUser} from '../firebase/hubCloud';

async function geminiKeyRequest(uid:string,method:'GET'|'PUT'|'DELETE',key?:string,signal?:AbortSignal):Promise<boolean>{
  const account=requireUser(uid);const token=await account.getIdToken();requireUser(uid);
  const response=await fetch('/api/studio/copilot',{
    method,headers:{Authorization:'Bearer '+token,Accept:'application/json',...(method==='PUT'?{'Content-Type':'application/json'}:{})},
    cache:'no-store',redirect:'error',signal,...(method==='PUT'?{body:JSON.stringify({key,paid:true})}:{})
  });
  requireUser(uid);
  if(!response.headers.get('content-type')?.includes('application/json'))throw Error('Studio sleutelkluis niet beschikbaar.');
  const data=await response.json();
  if(!response.ok||typeof data.configured!=='boolean')throw Error(typeof data.error==='string'?data.error:'Sleutelkluis kon de aanvraag niet verwerken.');
  return data.configured;
}
export function HubIntegrations({uid}:{uid:string}){
 const [configured,setConfigured]=useState<boolean|null>(null),[key,setKey]=useState(''),[paid,setPaid]=useState(false),[busy,setBusy]=useState(false),[status,setStatus]=useState(''),[bad,setBad]=useState(false),[confirm,setConfirm]=useState(false);
 useEffect(()=>{const ctrl=new AbortController();geminiKeyRequest(uid,'GET',undefined,ctrl.signal).then(result=>{if(!ctrl.signal.aborted)setConfigured(result);}).catch(e=>{if(!ctrl.signal.aborted){setBad(true);setStatus(e instanceof Error?e.message:'Sleutelstatus niet beschikbaar.');}});return()=>ctrl.abort();},[uid]);
 async function save(e:FormEvent){e.preventDefault();if(!paid||!key.trim())return;setBusy(true);setBad(false);setStatus('');try{const result=await geminiKeyRequest(uid,'PUT',key.trim());setConfigured(result);setKey('');setPaid(false);setStatus('Persoonlijke Gemini sleutel versleuteld opgeslagen.');}catch(e){setBad(true);setStatus(e instanceof Error?e.message:'Opslaan is niet bevestigd.');}finally{setBusy(false);}}
 async function remove(){setBusy(true);setBad(false);setStatus('');try{const result=await geminiKeyRequest(uid,'DELETE');setConfigured(result);setConfirm(false);setStatus('Sleutel verwijderd.');}catch(e){setBad(true);setStatus(e instanceof Error?e.message:'Verwijderen is niet bevestigd.');}finally{setBusy(false);}}
 return <><h1>API & integraties</h1><h2>Persoonlijke Gemini sleutel</h2><p>Dezelfde versleutelde sleutelkluis die de Studio Co-Pilot gebruikt. De sleutel wordt nooit teruggelezen of in browseropslag bewaard.</p><p role="status">{configured===null?'Sleutelstatus niet geverifieerd':configured?'Persoonlijke sleutel ingesteld':'Geen persoonlijke sleutel ingesteld'}</p>
 <form onSubmit={save} className="hub-form"><label>Gemini API sleutel<input type="password" autoComplete="off" maxLength={240} value={key} onChange={e=>setKey(e.target.value)}/></label>
 <label className="hub-check"><input type="checkbox" checked={paid} onChange={e=>setPaid(e.target.checked)}/>Ik bevestig dat Google facturering voor mijn eigen API sleutel actief is.</label>
 <button type="submit" className="hub-primary" disabled={busy||!paid||!key.trim()}>Beveiligd opslaan</button></form>
 {configured&&(!confirm?<button type="button" className="hub-button" onClick={()=>setConfirm(true)}>Sleutel verwijderen</button>:<button type="button" className="hub-button" disabled={busy} onClick={()=>void remove()}>Bevestig verwijderen van mijn sleutel</button>)}
 {status&&<p role={bad?'alert':'status'} className={bad?'hub-error':''}>{status}</p>}<p>Opslaan genereert geen AI invoer, muziek of factuur. Gebruik de Studio Co-Pilot om Gemini aan te roepen.</p></>;
}
