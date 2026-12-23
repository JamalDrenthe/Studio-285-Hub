import {hubAuth,hubDb,firestore as f,requireUser} from './hubCloud';
export type AddonKind='storage'|'backup';
export type AddonRequest={id:string;uid:string;kind:AddonKind;gb:number;status:'pending'|'approved'|'rejected';createdAt:number};
export type Addons={storageBytes:number;backupBytes:number};
export const noAddons:Addons={storageBytes:0,backupBytes:0};
const bytes=(v:unknown)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0?v:0;
const requestRef=(uid:string,id:string)=>f.doc(hubDb,'studioUsers',uid,'hubAddonRequests',id);
const entitlementRef=(uid:string)=>f.doc(hubDb,'studioUsers',uid,'access','addons');
function parseRequest(snapshot:f.QueryDocumentSnapshot):AddonRequest|null {
 const path=snapshot.ref.path.split('/'),d=snapshot.data();
 if(path.length!==4||path[0]!=='studioUsers'||path[2]!=='hubAddonRequests'||!['storage','backup'].includes(d.kind)||![5,8,16,32].includes(d.gb)||!['pending','approved','rejected'].includes(d.status))return null;
 return {uid:path[1],id:snapshot.id,kind:d.kind,gb:d.gb,status:d.status,createdAt:d.createdAt instanceof f.Timestamp?d.createdAt.toMillis():0};
}
export function watchAddons(uid:string,cb:(data:Addons)=>void,fail:(e:Error)=>void){
 requireUser(uid);return f.onSnapshot(entitlementRef(uid),snap=>{if(hubAuth.currentUser?.uid===uid)cb({storageBytes:bytes(snap.data()?.storageBytes),backupBytes:bytes(snap.data()?.backupBytes)});},fail);
}
export function watchAddonRequests(uid:string,cb:(data:AddonRequest[])=>void,fail:(e:Error)=>void){
 requireUser(uid);return f.onSnapshot(f.query(f.collection(hubDb,'studioUsers',uid,'hubAddonRequests'),f.orderBy('createdAt','desc'),f.limit(25)),snap=>{if(hubAuth.currentUser?.uid===uid)cb(snap.docs.flatMap(row=>{const parsed=parseRequest(row);return parsed?[parsed]:[];}));},fail);
}
export async function requestAddon(uid:string,kind:AddonKind,gb:number){
 requireUser(uid);if(!['storage','backup'].includes(kind)||![5,8,16,32].includes(gb))throw Error('Kies een geldige bundel.');
 await f.addDoc(f.collection(hubDb,'studioUsers',uid,'hubAddonRequests'),{schema:1,kind,gb,status:'pending',createdAt:f.serverTimestamp(),updatedAt:f.serverTimestamp(),reviewedAt:null,reviewedBy:null});requireUser(uid);
}
async function owner(uid:string){
 const user=requireUser(uid);const token=await user.getIdTokenResult();requireUser(uid);
 if(token.signInProvider!=='google.com'||token.claims.email!=='info@jamaldrenthe.com'||token.claims.email_verified!==true)throw Error('Beheer vereist de geverifieerde eigenaar.');
}
export async function listAdminAddonRequests(uid:string,after?:f.QueryDocumentSnapshot){
 await owner(uid);const size=25;
 const snap=await f.getDocs(f.query(f.collectionGroup(hubDb,'hubAddonRequests'),f.orderBy(f.documentId()),...(after?[f.startAfter(after)]:[]),f.limit(size)));await owner(uid);
 return {items:snap.docs.flatMap(r=>{const parsed=parseRequest(r);return parsed?[parsed]:[];}),next:snap.docs.length===size?snap.docs.at(-1):undefined};
}
export async function reviewAddon(uid:string,request:AddonRequest,decision:'approved'|'rejected'){
 await owner(uid);
 await f.runTransaction(hubDb,async tx=>{
  requireUser(uid);
  const ref=requestRef(request.uid,request.id),snap=await tx.get(ref);const data=snap.data();
  if(!snap.exists()||data?.status!=='pending'||data.kind!==request.kind||data.gb!==request.gb)throw Error('Deze aanvraag is al verwerkt of gewijzigd.');
  if(decision==='approved'){
   const access=entitlementRef(request.uid),old=await tx.get(access),current=old.data();
   const increment=request.gb*1000000000;
   tx.set(access,{schema:1,storageBytes:bytes(current?.storageBytes)+(request.kind==='storage'?increment:0),backupBytes:bytes(current?.backupBytes)+(request.kind==='backup'?increment:0),lastRequestId:request.id,updatedAt:f.serverTimestamp(),updatedBy:uid});
  }
  tx.update(ref,{status:decision,reviewedAt:f.serverTimestamp(),reviewedBy:uid,updatedAt:f.serverTimestamp()});
 });
 await owner(uid);
}
