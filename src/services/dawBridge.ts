// DAW Bridge: builds structured deep links to studio.jamaldrenthe.com
// and manages the local-to-DAW Transferable ArrayBuffer handoff descriptor.

export interface DawHandoffPayload {
  title: string;
  workspace: 'vocal' | 'production' | 'visual';
  assetId: string;
  presetId?: string;
  bpm: number;
  musicalKey: string;
  storageMode: 'Cloud Sync' | 'Lokaal';
}

export function buildDawDeepLink(payload: DawHandoffPayload): string {
  const params = new URLSearchParams({
    workspace: payload.workspace,
    assetId: payload.assetId,
    bpm: String(payload.bpm),
    key: payload.musicalKey,
    originHub: 'studio285',
  });
  if (payload.presetId) {
    params.set('presetId', payload.presetId);
  }
  if (payload.storageMode === 'Lokaal') {
    params.set('import', 'postMessage');
    params.set('targetTrack', 'lead-vocal');
  }
  return `https://studio.jamaldrenthe.com/?${params.toString()}`;
}

export function buildS285BundleJson(payload: DawHandoffPayload): Blob {
  const bundle = {
    format: 'JD Studio 285 Session Bundle',
    version: '5.2',
    createdAt: new Date().toISOString(),
    origin: 'studio285.jamaldrenthe.com',
    target: 'studio.jamaldrenthe.com',
    session: {
      title: payload.title,
      workspace: payload.workspace,
      bpm: payload.bpm,
      musicalKey: payload.musicalKey,
      presetId: payload.presetId ?? 'JD Legacy Vocal Chain v4.2',
      storageMode: payload.storageMode,
    },
  };
  return new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
}
