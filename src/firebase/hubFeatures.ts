import { hubAuth,hubDb,firestore as f,requireUser } from './hubCloud';
const txt=(x:unknown)=>typeof x==='string'?x:'';
const ms=(x:unknown)=>x instanceof f.Timestamp?x.toMillis():0;
const aliasPattern=/^[A-Za-z0-9]{20}$/;
export type Note={ id:string; title:string; folder:string; body:string; tags:string; createdAt:number; updatedAt:number };
export type VaultItem={ id:string; title:string; kind:string; license:string; remixAllowed:boolean; description:string; createdAt:number; updatedAt:number };
export type Artist={ alias:string; displayName:string };
export type Thread={id:string;participants:string[];createdAt:number};
export type Message={id:string;alias:string;body:string;createdAt:number};
export type Split={id:string;title:string;license:string;participants:string[];shares:number[];createdBy:string;createdAt:number};
type Err=(e:Error)=>void;
const privateCollection=(uid:string,name:'hubNotes'|'hubVault')=>f.collection(hubDb,'studioUsers',uid,name);
export function watchNotes(uid:string, cb:(items:Note[])=>void, fail:Err){
  requireUser(uid);
  return f.onSnapshot(f.query(privateCollection(uid,'hubNotes'),f.orderBy('updatedAt','desc'),f.limit(50)),snap=>{
    if(hubAuth.currentUser?.uid!==uid)return;
    cb(snap.docs.map(row=>{const d=row.data();return{id:row.id,title:txt(d.title),folder:txt(d.folder),body:txt(d.body),tags:txt(d.tags),createdAt:ms(d.createdAt),updatedAt:ms(d.updatedAt)};}));
  },fail);
}
export function watchVault(uid:string, cb:(items:VaultItem[])=>void, fail:Err){
  requireUser(uid);
  return f.onSnapshot(f.query(privateCollection(uid,'hubVault'),f.orderBy('updatedAt','desc'),f.limit(50)),snap=>{
    if(hubAuth.currentUser?.uid!==uid)return;
    cb(snap.docs.map(row=>{const d=row.data();return{id:row.id,title:txt(d.title),kind:txt(d.kind),license:txt(d.license),remixAllowed:d.remixAllowed===true,description:txt(d.description),createdAt:ms(d.createdAt),updatedAt:ms(d.updatedAt)};}));
  },fail);
}
async function savePrivate(uid:string,name:'hubNotes'|'hubVault',data:Record<string,unknown>,existing?:{id:string;updatedAt:number}){
  requireUser(uid);const ref=existing?f.doc(privateCollection(uid,name),existing.id):f.doc(privateCollection(uid,name));
  if(existing){
    await f.runTransaction(hubDb,async tx=>{
      requireUser(uid);const snap=await tx.get(ref);requireUser(uid);
      if(!snap.exists()||ms(snap.data().updatedAt)!==existing.updatedAt)throw Error('Dit item is intussen gewijzigd. Vernieuw de gegevens.');
      tx.update(ref,{...data,updatedAt:f.serverTimestamp()});
    });
  }else await f.setDoc(ref,{schema:1,...data,createdAt:f.serverTimestamp(),updatedAt:f.serverTimestamp()});
  requireUser(uid);return ref.id;
}
export async function saveNote(uid:string,form:Pick<Note,'title'|'folder'|'body'|'tags'>,existing?:Note){
  const title=form.title.trim(),folder=form.folder.trim(),tags=form.tags.trim();
  if(!title||title.length>120||folder.length>80||form.body.length>20000||tags.length>200)throw Error('Controleer de lengte van de notitievelden.');
  return savePrivate(uid,'hubNotes',{title,folder,body:form.body,tags},existing);
}
export async function saveVault(uid:string,form:Pick<VaultItem,'title'|'kind'|'license'|'remixAllowed'|'description'>,existing?:VaultItem){
  const title=form.title.trim(),license=form.license.trim();
  if(!title||title.length>120||license.length>200||form.description.length>2000||!['Beat','Vocal Stem','Vocal Chain Preset','Other'].includes(form.kind))throw Error('Controleer de rechteninformatie.');
  return savePrivate(uid,'hubVault',{title,kind:form.kind,license,remixAllowed:form.remixAllowed,description:form.description},existing);
}
export async function deletePrivate(uid:string,name:'hubNotes'|'hubVault',id:string){
  requireUser(uid);if(!aliasPattern.test(id))throw Error('Ongeldig document.');
  await f.deleteDoc(f.doc(privateCollection(uid,name),id));requireUser(uid);
}
export function watchMyAlias(uid:string,cb:(alias:string|null)=>void,fail:Err){
  requireUser(uid);
  return f.onSnapshot(f.doc(hubDb,'studioUsers',uid,'artistNetwork','profile'),snap=>{
    if(hubAuth.currentUser?.uid!==uid)return;
    const alias=txt(snap.data()?.alias);cb(aliasPattern.test(alias)?alias:null);
  },fail);
}
export function watchArtists(uid:string,cb:(artists:Artist[])=>void,fail:Err){
  requireUser(uid);
  return f.onSnapshot(f.query(f.collection(hubDb,'artistNetworkPosts'),f.orderBy('createdAt','desc'),f.limit(25)),snap=>{
    if(hubAuth.currentUser?.uid!==uid)return;
    const artists=new Map<string,Artist>();
    for(const row of snap.docs){const d=row.data();if(aliasPattern.test(txt(d.alias))&&!artists.has(d.alias))artists.set(d.alias,{alias:d.alias,displayName:txt(d.displayName)});}
    cb([...artists.values()]);
  },fail);
}
export async function getArtist(uid:string,alias:string):Promise<Artist>{
  requireUser(uid);if(!aliasPattern.test(alias))throw Error('Ongeldige artiestalias.');
  const result=await f.getDoc(f.doc(hubDb,'artistNetworkArtists',alias));requireUser(uid);
  if(!result.exists())throw Error('Dit artiestenprofiel bestaat niet.');
  return {alias,displayName:txt(result.data().displayName)};
}
export function watchThreads(uid:string,alias:string,cb:(items:Thread[])=>void,fail:Err){
  requireUser(uid);if(!aliasPattern.test(alias))throw Error('Ongeldige artiestalias.');
  return f.onSnapshot(f.query(f.collection(hubDb,'studioHubThreads'),f.where('participants','array-contains',alias),f.limit(25)),snap=>{
    if(hubAuth.currentUser?.uid!==uid)return;
    cb(snap.docs.map(row=>({id:row.id,participants:row.data().participants,createdAt:ms(row.data().createdAt)})).sort((a,b)=>b.createdAt-a.createdAt));
  },fail);
}
export async function startThread(uid:string,me:string,other:string){
  requireUser(uid);if(me===other||!aliasPattern.test(me)||!aliasPattern.test(other))throw Error('Kies een andere artiest.');
  await getArtist(uid,other);
  const parties=[me,other].sort(),id=parties.join('_'),ref=f.doc(hubDb,'studioHubThreads',id);
  try{const before=await f.getDoc(ref);if(before.exists()){requireUser(uid);return id;}}catch(e){if((e as {code?:string})?.code!=='permission-denied')throw e;}
  requireUser(uid);
  try{await f.setDoc(ref,{schema:1,participants:parties,createdAt:f.serverTimestamp()});}
  catch(e){const after=await f.getDoc(ref);if(!after.exists())throw e;}
  requireUser(uid);return id;
}
export function watchMessages(uid:string,thread:string,cb:(items:Message[])=>void,fail:Err){
  requireUser(uid);if(!/^[A-Za-z0-9]{20}_[A-Za-z0-9]{20}$/.test(thread))throw Error('Ongeldige chat.');
  return f.onSnapshot(f.query(f.collection(hubDb,'studioHubThreads',thread,'messages'),f.orderBy('createdAt','desc'),f.limit(50)),snap=>{
    if(hubAuth.currentUser?.uid!==uid)return;
    cb(snap.docs.map(row=>({id:row.id,alias:txt(row.data().alias),body:txt(row.data().body),createdAt:ms(row.data().createdAt)})).reverse());
  },fail);
}
export async function sendChat(uid:string,thread:string,alias:string,body:string){
  requireUser(uid);const clean=body.trim();
  if(!/^[A-Za-z0-9]{20}_[A-Za-z0-9]{20}$/.test(thread)||!aliasPattern.test(alias)||!clean||clean.length>3000)throw Error('Ongeldig chatbericht.');
  await f.addDoc(f.collection(hubDb,'studioHubThreads',thread,'messages'),{alias,body:clean,createdAt:f.serverTimestamp()});
  requireUser(uid);
}
export function watchSplits(uid:string,alias:string,cb:(items:Split[])=>void,fail:Err){
  requireUser(uid);if(!aliasPattern.test(alias))throw Error('Ongeldige artiestalias.');
  return f.onSnapshot(f.query(f.collection(hubDb,'studioHubSplits'),f.where('participants','array-contains',alias),f.limit(25)),snap=>{
    if(hubAuth.currentUser?.uid!==uid)return;
    cb(snap.docs.map(row=>({id:row.id,title:txt(row.data().title),license:txt(row.data().license),participants:row.data().participants,shares:row.data().shares,createdBy:txt(row.data().createdBy),createdAt:ms(row.data().createdAt)})).sort((a,b)=>b.createdAt-a.createdAt));
  },fail);
}
export async function createSplit(uid:string,me:string,title:string,license:string,parties:Array<{alias:string;share:number}>){
  requireUser(uid);
  const aliases=parties.map(i=>i.alias),shares=parties.map(i=>i.share),clean=title.trim(),terms=license.trim();
  if(!clean||clean.length>120||!terms||terms.length>200||aliases.length<2||aliases.length>5||!aliases.includes(me)||new Set(aliases).size!==aliases.length||aliases.some(a=>!aliasPattern.test(a))||shares.some(x=>!Number.isInteger(x)||x<=0||x>=100)||shares.reduce((a,b)=>a+b,0)!==100)throw Error('Kies 2 tot 5 verschillende artiesten en percentages die exact 100% vormen.');
  await Promise.all(aliases.map(a=>getArtist(uid,a)));requireUser(uid);
  const created=await f.addDoc(f.collection(hubDb,'studioHubSplits'),{schema:1,title:clean,license:terms,participants:aliases,shares,createdBy:me,createdAt:f.serverTimestamp()});requireUser(uid);return created.id;
}
export function watchConsents(uid:string,split:string,cb:(accepted:string[])=>void,fail:Err){
  requireUser(uid);if(!aliasPattern.test(split))throw Error('Ongeldige split sheet.');
  return f.onSnapshot(f.query(f.collection(hubDb,'studioHubSplits',split,'consents'),f.limit(5)),snap=>{if(hubAuth.currentUser?.uid===uid)cb(snap.docs.map(d=>d.id));},fail);
}
export async function acceptSplit(uid:string,split:string,alias:string){
  requireUser(uid);if(!aliasPattern.test(split)||!aliasPattern.test(alias))throw Error('Ongeldige split sheet.');
  await f.setDoc(f.doc(hubDb,'studioHubSplits',split,'consents',alias),{acceptedAt:f.serverTimestamp()});
  requireUser(uid);
}
