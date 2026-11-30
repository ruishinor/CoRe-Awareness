// Trust anchor: exact normalized data acquired in repository-controlled Actions run
// 46342612282, artifact 15343090615. This is not an upstream OSM signature.
export const TRUSTED_PILOT={
  sha256:'2cc78a4c64e5cfbdf2a428235f5da66e74a04f7763c12bb1497ad2fbde920024',
  snapshot:'2026-11-30T02:42:37.000Z',
  sourceRun:46342612282,
  artifact:15343090615,
} as const;
export async function fingerprint(bytes:ArrayBuffer){
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
}
export async function checkPilotTrust(bytes:ArrayBuffer){
  const sha256=await fingerprint(bytes);
  return {sha256,releaseVerified:sha256===TRUSTED_PILOT.sha256};
}
