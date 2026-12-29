'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const cp = require('node:child_process');
const known = require('./source-checks.json');
const target = 'runtime/vendor/common-windows.ps1';
const gate = '    if ($applications.Count -ne 1) { return $null }';
const select = [
'    # Compatibility: only resolve the exact App + Skydive pair.',
'    if ($applications.Count -eq 2) {',
"      $primary = @($applications | Where-Object { $_.Id -ceq 'App' })",
"      $secondary = @($applications | Where-Object { $_.Id -ceq 'Skydive' })",
'      if ($primary.Count -ne 1 -or $secondary.Count -ne 1) { return $null }',
'      $expected = "$($Package.PackageFamilyName)!App"',
'      $links = @(Get-StartApps -ErrorAction Stop | Where-Object { $_.AppID -ieq $expected })',
'      if ($links.Count -lt 1) { return $null }',
'      $applications = $primary',
'    }'
].join('\n');
function canonical(s) { return s.replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').trimEnd(); }
function verify(dir) {
  for (const [file,hash] of Object.entries(known)) {
    const data = fs.readFileSync(path.join(dir,file),'utf8');
    if (crypto.createHash('sha256').update(canonical(data)).digest('hex') !== hash)
      throw Error('Source not recognized: '+file+'. Use clean source from tag v1.2.2.');
  }
}
function adjust(s) {
  if (s.split(gate).length !== 2) throw Error('Expected exactly one matching guard.');
  return s.replace(gate,()=>select.replace(/\n/g,s.includes('\r\n')?'\r\n':'\n')+(s.includes('\r\n')?'\r\n':'\n')+gate);
}
function threadMotion(source) {
  function replaceOnce(from,to) {
    if(source.split(from).length!==2) throw Error('Unexpected renderer. Please use the unmodified v1.2.2 source folder.');
    source=source.replace(from,to);
  }
  replaceOnce("const revision = 'pioneer-native-8';","const revision = 'pioneer-native-8-motion3';");
  replaceOnce("config.motion && route === 'chat' ? 'on' : 'off'",
              "config.motion && (route === 'chat' || route === 'thread') ? 'on' : 'off'");
  replaceOnce('// The watermark animates only on the empty new-chat page. Thread and',
              '// Follow the motion preference in both new and existing chats.');
  replaceOnce('// settings pages show the still mark, which saves the per-frame repaint.',
              '// Settings retain the original static design.');
  return source;
}
function prepare(dir) {
  let root=fs.realpathSync(dir);
  if (!fs.existsSync(path.join(root,'scripts/build.ps1'))) {
    const sub=fs.readdirSync(root,{withFileTypes:true}).filter(d=>d.isDirectory() && !d.name.startsWith('Rhine-local-') && fs.existsSync(path.join(root,d.name,'scripts/build.ps1')));
    if(sub.length===1)root=path.join(root,sub[0].name);
  }
  if(!fs.existsSync(path.join(root,'scripts/build.ps1'))) throw Error('Drag the extracted v1.2.2 SOURCE folder containing VERSION and scripts/build.ps1 onto Build.cmd.');
  if(path.basename(root).startsWith('Rhine-local-')) throw Error('Drag the original source folder, not the old working copy.');
  verify(root);
  const out=fs.mkdtempSync(path.join(path.dirname(root),'Rhine-local-'));
  console.log('Working copy:',out);
  fs.cpSync(root,out,{recursive:true,filter:(p)=>{
    if (['dist','.git','node_modules','.checks'].includes(path.basename(p))) return false;
    const item=fs.lstatSync(p);
    if(!item.isFile()&&!item.isDirectory()) throw Error('Unsupported link or special file.');
    return true;
  }});
  verify(out);
  const file=path.join(out,target);
  fs.writeFileSync(file,adjust(fs.readFileSync(file,'utf8')),'utf8');
  const renderer=path.join(out,'runtime','renderer.js');
  const result=threadMotion(fs.readFileSync(renderer,'utf8'));
  new (require('node:vm').Script)(result);
  fs.writeFileSync(renderer,result,'utf8');
  console.log('Chat motion V3 prepared. Settings page unchanged.');
  return out;
}
function policyFlags(info) {
  const scopes=['MachinePolicy','UserPolicy','Process','CurrentUser','LocalMachine'];
  if(!info || !scopes.every(s=>typeof info[s]==='string')) throw Error('Cannot verify PowerShell policies.');
  if(['AllSigned','Restricted'].includes(info.effective)){
    if(info.effective==='Restricted' && scopes.every(s=>info[s]==='Undefined')){
      return ['-ExecutionPolicy','RemoteSigned'];
    }
    throw Error('An explicit execution policy applies. Settings were left unchanged.');
  }
  if(!['RemoteSigned','Unrestricted','Bypass'].includes(info.effective)) throw Error('Unsupported PowerShell policy.');
  return [];
}
function readPolicy(shell){
  const command = "$ErrorActionPreference='Stop'; $x=@{effective=[string](Get-ExecutionPolicy)}; foreach($item in (Get-ExecutionPolicy -List)){$x[[string]$item.Scope]=[string]$item.ExecutionPolicy}; ConvertTo-Json -InputObject $x -Compress";
  const r=cp.spawnSync(shell,['-NoProfile','-NonInteractive','-Command',command],{encoding:'utf8',timeout:20000});
  if(r.status!==0)throw Error('Could not read execution policies. No settings changed.');
  const info=JSON.parse(r.stdout.replace(/^\uFEFF/,'').trim());
  console.log('PowerShell policy:',JSON.stringify(info));
  return policyFlags(info);
}
function main(){
  if(process.platform!=='win32'||Number(process.versions.node.split('.')[0])<22) throw Error('Windows and Node.js 22+ required.');
  const dir=process.argv[2] || __dirname;
  const shell=path.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
  const flags=readPolicy(shell);
  if(flags.length) console.log('Using RemoteSigned for the two child processes only.');
  const out=prepare(dir);
  for(const args of [['scripts/build.ps1'],['runtime/install.ps1','-CheckOnly']]){
    const r=cp.spawnSync(shell,['-NoProfile','-NonInteractive',...flags,'-File',path.join(out,args[0]),...args.slice(1)],{cwd:out,stdio:'inherit'});
    if(r.status!==0) throw Error(args[0]+' failed. Do not install this copy. Keep the error for diagnosis.');
  }
  const dist=path.join(out,'dist');
  if(!fs.existsSync(path.join(dist,'Rhine-Lab-Codex-Theme-1.2.2-Windows.zip'))) throw Error('Missing output.');
  const archive='Rhine-Lab-Codex-Theme-1.2.2-Windows.zip';
  const label='Rhine-ChatMotion-v3-Windows.zip';
  fs.copyFileSync(path.join(dist,archive),path.join(dist,label),fs.constants.COPYFILE_EXCL);
  console.log('Use this copy: '+label);
  console.log('CHECK PASSED. Local build only. Nothing installed. Output:',dist);
  cp.spawnSync(path.join(process.env.SystemRoot,'explorer.exe'),[dist],{timeout:4000});
}
if(require.main===module){try{main()}catch(error){console.error('STOP:',error.message);process.exitCode=1;}}
module.exports={threadMotion,policyFlags,prepare,canonical,verify,adjust};
