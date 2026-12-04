import {stable,copy,fail} from './indexed_journal.mjs';
const encoder=new TextEncoder();
export function policyAnchor(manifest){return {schema:manifest.schema,version:manifest.version,content_sha256:manifest.content_sha256,base_bank_manifest:copy(manifest.base_bank_manifest)};}
export async function verifyPolicyManifest(manifest,{baseManifest,readBytes,digest,yieldControl=()=>Promise.resolve(),signal=null}){
  const p8=manifest?.schema==='piano.p8.policy_manifest.v1'&&manifest.version==='p8.1',p7=manifest?.schema==='piano.p7.policy_manifest.v1'&&manifest.version==='p7.1';
  if(!(p8||p7)||!Array.isArray(manifest.sources)||!manifest.sources.length||manifest.sources.length>512||typeof readBytes!=='function')fail('P8_POLICY_MANIFEST_REQUIRED');
  if(stable(baseManifest)!==stable(manifest.base_bank_manifest))fail('P7_BASE_BANK_IDENTITY_MISMATCH');
  const material={version:manifest.version,base_bank_manifest:manifest.base_bank_manifest,sources:manifest.sources};
  if(await digest(encoder.encode(stable(material)))!==manifest.content_sha256)fail('P7_POLICY_CONTENT_HASH_MISMATCH');
  const seen=new Set();for(const s of manifest.sources){
    if(signal?.aborted)fail('OPEN_ABORTED');if(typeof s.path!=='string'||!(p8?/^(project7|project6|project5|p3_dependencies|practice|archive|foundation|dependencies)\//.test(s.path):(s.path.startsWith('project7/')||s.path.startsWith("practice/")))||s.path.includes('\\')||s.path.split('/').some(p=>p==='..'||p==='.'||p==='')||seen.has(s.path)||!Number.isSafeInteger(s.bytes)||s.bytes<0||!/^[a-f0-9]{64}$/.test(s.sha256))fail('INVALID_POLICY_SOURCE_PATH');seen.add(s.path);
    const raw=await readBytes(s.path);if(raw.byteLength!==s.bytes||await digest(raw)!==s.sha256)fail('P7_POLICY_SOURCE_BYTES_CHANGED',s.path);await yieldControl();
  }
  return policyAnchor(manifest);
}
