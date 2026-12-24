import { getApps, getApp, initializeApp } from 'firebase/app';
import {
  browserLocalPersistence, browserSessionPersistence, connectAuthEmulator,
  getAuth, GoogleAuthProvider, onAuthStateChanged, setPersistence,
  signInWithEmailAndPassword, signInWithPopup, signOut, type User,
} from 'firebase/auth';
import * as firestore from 'firebase/firestore';
import { studioFirebaseConfig } from './config';

const demo = import.meta.env.VITE_STUDIO_HUB_EMULATOR === 'true'
  && ['localhost', '127.0.0.1'].includes(location.hostname);
const config = demo
  ? { apiKey: 'demo-studio285', authDomain: 'demo-studio285.firebaseapp.com', projectId: 'demo-studio285', appId: '1:123:web:demo' }
  : studioFirebaseConfig;
// Same Firebase DEFAULT app, project, web app ID and origin as Studio-285.
export const hubApp = getApps().some(app => app.name === '[DEFAULT]') ? getApp() : initializeApp(config);
if (hubApp.options.projectId !== config.projectId || hubApp.options.apiKey !== config.apiKey) throw new Error('Studio Hub Firebase configuration mismatch');
export const hubAuth = getAuth(hubApp);
export const hubDb = firestore.getFirestore(hubApp);
export { firestore };
if (demo) {
  connectAuthEmulator(hubAuth, 'http://127.0.0.1:9198', { disableWarnings: true });
  firestore.connectFirestoreEmulator(hubDb, '127.0.0.1', 8186);
}

export const watchUser = (callback: (user: User | null) => void) => onAuthStateChanged(hubAuth, callback);
export function requireUser(uid: string): User {
  const account = hubAuth.currentUser;
  if (!account || account.uid !== uid) throw new Error('Je Studio account is gewijzigd.');
  return account;
}
export async function signInPassword(username: string, password: string, remember: boolean) {
  const cleaned = username.trim().toLowerCase();
  const bare = cleaned.replace(/@users\.studio285\.app$/, '');
  if (!/^[a-z0-9._-]{3,24}$/.test(bare) || /^__.*__$|^[.]|[.]$|[.][.]/.test(bare)) throw Error('Vul je Studio gebruikersnaam in.');
  await setPersistence(hubAuth, remember ? browserLocalPersistence : browserSessionPersistence);
  const credential=await signInWithEmailAndPassword(hubAuth, bare + '@users.studio285.app', password);
  try {
    const mapping=await firestore.getDoc(firestore.doc(hubDb,'usernames',bare));
    if(hubAuth.currentUser?.uid!==credential.user.uid||mapping.data()?.uid!==credential.user.uid)
      throw Error('De Studio gebruikersnaam is niet aan dit account gekoppeld.');
    return credential;
  }catch(error){
    if(hubAuth.currentUser?.uid===credential.user.uid)await signOut(hubAuth).catch(()=>{});
    throw error;
  }
}
export async function signInGoogle(remember: boolean) {
  await setPersistence(hubAuth, remember ? browserLocalPersistence : browserSessionPersistence);
  return signInWithPopup(hubAuth, new GoogleAuthProvider());
}
export const signOutHub = () => signOut(hubAuth);

export type Plan = 'starter' | 'pro' | 'studio';
export interface AccountProfile {
  username: string; firstName: string; lastName: string; artistName: string; phone: string;
  email: string; plan: Plan | null; updatedAt: number | null;
}
export interface Membership {
  decision: 'pending' | 'approved' | 'rejected'; subscription: 'none' | 'active' | 'suspended';
  plan: Plan | null; expiresAt: number | null;
}
export interface StudioItem { id: string; name: string; kind: string; createdAt: number | null; }
export const noMembership: Membership = { decision:'pending', subscription:'none', plan:null, expiresAt:null };
const str = (v: unknown) => typeof v === 'string' ? v : '';
const plan = (v: unknown): Plan | null => v === 'starter' || v === 'pro' || v === 'studio' ? v : null;
const date = (v: unknown) => v instanceof firestore.Timestamp ? v.toMillis() : null;
const own = (uid: string, ...segments: string[]) => firestore.doc(hubDb, 'studioUsers', uid, ...segments);
export function activeMembership(m: Membership, now = Date.now()) {
  return m.decision === 'approved' && m.subscription === 'active' && !!m.plan && m.expiresAt !== null && m.expiresAt > now;
}
export const planLabel: Record<Plan,string> = { starter:'Starter', pro:'Pro', studio:'Studio' };
export const sampleIncludedGB: Record<Plan,number> = { starter:1, pro:4, studio:8 };
export function watchProfile(uid: string, success: (value: AccountProfile | null) => void, failure: (error: Error) => void) {
  requireUser(uid);
  return firestore.onSnapshot(own(uid,'profile','account'), (snap) => {
    if (hubAuth.currentUser?.uid !== uid) return;
    const d = snap.data();
    success(d ? { username:str(d.username), firstName:str(d.firstName),lastName:str(d.lastName),artistName:str(d.artistName),phone:str(d.phone),email:str(d.email),plan:plan(d.plan),updatedAt:date(d.updatedAt) } : null);
  }, error => { if(hubAuth.currentUser?.uid===uid) failure(error); });
}
export function watchMembership(uid: string, success: (value: Membership) => void, failure: (error: Error) => void) {
  requireUser(uid);
  return firestore.onSnapshot(own(uid,'access','membership'), snap => {
    if (hubAuth.currentUser?.uid !== uid) return;
    const d = snap.data();
    success(d ? {
      decision: d.decision === 'approved' || d.decision === 'rejected' ? d.decision : 'pending',
      subscription: d.subscription === 'active' || d.subscription === 'suspended' ? d.subscription : 'none',
      plan:plan(d.plan), expiresAt:date(d.expiresAt),
    } : noMembership);
  }, error => { if(hubAuth.currentUser?.uid===uid)failure(error); });
}
export function watchItems(uid: string, name: 'vocalV2' | 'mixPresets', success: (items: StudioItem[]) => void, failure: (error: Error) => void) {
  requireUser(uid);
  const items = firestore.query(firestore.collection(hubDb,'studioUsers',uid,name), firestore.orderBy('createdAt','desc'), firestore.limit(25));
  return firestore.onSnapshot(items, snap => {
    if(hubAuth.currentUser?.uid!==uid)return;
    success(snap.docs.map(row=>({ id:row.id,name:str(row.data().name),kind:str(row.data().kind),createdAt:date(row.data().createdAt) })));
  }, error => { if(hubAuth.currentUser?.uid===uid)failure(error); });
}
// Google users may request a membership with their existing verified UID.
// Registration does not grant paid access and cannot replace another profile.
export async function registerGoogleProfile(uid:string,input:{username:string;firstName:string;lastName:string;artistName:string;phone:string;plan:Plan}) {
 const account=requireUser(uid);
 const token=await account.getIdTokenResult();
 requireUser(uid);
 if(token.signInProvider!=='google.com'||token.claims.email_verified!==true||typeof token.claims.email!=='string')throw Error('Gebruik je geverifieerde Google account.');
 const username=input.username.trim().toLowerCase();
 const next={firstName:input.firstName.trim(),lastName:input.lastName.trim(),artistName:input.artistName.trim(),phone:input.phone.trim(),plan:input.plan};
 if(!/^[a-z0-9._-]{3,24}$/.test(username)||/^__.*__$|^[.]|[.]$|[.][.]/.test(username)||!next.firstName||!next.lastName||next.firstName.length>80||next.lastName.length>80||next.artistName.length>80||next.phone.length>40||!plan(next.plan))throw Error('Controleer je profielgegevens.');
 await firestore.runTransaction(hubDb,async transaction=>{
   requireUser(uid);
   const nameRef=firestore.doc(hubDb,'usernames',username),ref=own(uid,'profile','account');
   const [mapping,previous]=await Promise.all([transaction.get(nameRef),transaction.get(ref)]);
   requireUser(uid);
   if(mapping.exists())throw Error('Deze gebruikersnaam is al in gebruik.');
   if(previous.exists())throw Error('Je Studio profiel bestaat al.');
   transaction.set(nameRef,{uid,createdAt:firestore.serverTimestamp()});
   transaction.set(ref,{username,...next,email:token.claims.email,createdAt:firestore.serverTimestamp(),updatedAt:firestore.serverTimestamp()});
 });
 requireUser(uid);
}
export async function updateProfile(uid: string, next: Pick<AccountProfile,'firstName'|'lastName'|'artistName'|'phone'>, expectedVersion: number | null) {
  requireUser(uid);
  const cleaned = { firstName:next.firstName.trim(), lastName:next.lastName.trim(), artistName:next.artistName.trim(), phone:next.phone.trim() };
  if (!cleaned.firstName || !cleaned.lastName || cleaned.firstName.length>80 || cleaned.lastName.length>80 || cleaned.artistName.length>80 || cleaned.phone.length>40) throw Error('Controleer de lengte van de profielvelden.');
  await firestore.runTransaction(hubDb, async transaction => {
    requireUser(uid);
    const ref=own(uid,'profile','account'), snap=await transaction.get(ref);
    requireUser(uid);
    if(!snap.exists()||date(snap.data().updatedAt)!==expectedVersion)throw Error('Je profiel is gewijzigd. Vernieuw de gegevens en probeer opnieuw.');
    transaction.update(ref,{...cleaned,updatedAt:firestore.serverTimestamp()});
  });
  requireUser(uid);
}
export async function verifiedOwner(uid: string, signal?: AbortSignal): Promise<boolean> {
  const account = requireUser(uid);
  const tokenResult=await account.getIdTokenResult();
  requireUser(uid);
  if(tokenResult.signInProvider!=='google.com'||tokenResult.claims.email!=='info@jamaldrenthe.com'||tokenResult.claims.email_verified!==true)return false;
  const response=await fetch('/api/studio/admin',{headers:{Authorization:'Bearer '+tokenResult.token,Accept:'application/json'},cache:'no-store',signal});
  if(response.status===403)return false;
  if(!response.ok||!response.headers.get('content-type')?.includes('application/json'))throw Error('Studio beheercontrole is niet beschikbaar.');
  const result=await response.json();
  requireUser(uid);
  return result.role==='owner' && result.project==='jd-studio-285' && result.identityProvider==='Google';
}
