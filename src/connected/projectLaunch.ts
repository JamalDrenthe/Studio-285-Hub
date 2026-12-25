import { requireUser } from '../firebase/hubCloud';

export type ProjectMode = 'vocal' | 'production';
export type ProjectKind = 'session' | 'preset';
const KEY = 'jd-studio285:hub-launch:v1';

export function launchHubProject(uid: string, id: string, kind: ProjectKind, mode: ProjectMode) {
  requireUser(uid);
  if (!/^[a-zA-Z0-9]{20}$/.test(id) || (kind === 'preset' && mode !== 'vocal')) {
    throw Error('Dit Studio-project kan niet in deze werkruimte worden geopend.');
  }
  const nonce = crypto.randomUUID();
  const url = new URL('/', location.origin);
  if (mode === 'production') url.searchParams.set('production', '');
  url.searchParams.set('hubProject', id);
  url.searchParams.set('hubLaunch', nonce);
  // A fresh tab retains the current same-origin Firebase session but never
  // navigates or replaces a DAW tab that may contain unsaved work.
  const child = window.open('about:blank', '_blank');
  if (!child) throw Error('Sta pop-ups toe om je project in een apart tabblad te openen.');
  try {
    child.sessionStorage.setItem(KEY, JSON.stringify({nonce, uid, id, kind, mode, createdAt: Date.now()}));
    child.opener = null;
    child.location.replace(url.href);
  } catch {
    child.close();
    throw Error('Het nieuwe Studio-tabblad kon niet worden geopend. Probeer opnieuw.');
  }
}
