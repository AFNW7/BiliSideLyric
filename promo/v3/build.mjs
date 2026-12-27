import { existsSync, cpSync, copyFileSync, writeFileSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { here, app, scene, repo, dest, assets, temp, skill } from './paths.mjs';

const run=(args,cwd=here)=>execFileSync(process.execPath,args,{stdio:'inherit',cwd});
const action=process.argv[2]||'all';
if(!['all','check','render','preview','studio','prep'].includes(action))throw new Error('Unknown task '+action);
if(action==='all'||!existsSync(join(scene,'rects.json'))||!existsSync(join(assets,'panel-first.png')))run(['capture.mjs']);
run(['sound.mjs']);
cpSync(join(here,'motion'),scene,{recursive:true});
copyFileSync(join(here,'timeline.json'),join(scene,'timeline.json'));
copyFileSync(join(repo,'assets/mark.svg'),join(assets,'mark.svg'));
await import('./archive.mjs');
const entries=[];
const fileRef=p=>relative(dest,p.startsWith(app)?join(dest,'source',relative(app,p)):p).replaceAll('\\','/');
function record(id,role,path,ref,note,url){
  entries.push({id,role,localPath:fileRef(path),sourceUrl:url||'user-provided://'+ref,
    sourceType:url?'official-repository':'user-provided-original',verifiedAgainst:url||ref,
    rightsNote:note,authenticity:'verified',checksum:createHash('sha256').update(readFileSync(path)).digest('hex')});
}
const gh='https://github.com/AFNW7/BiliSideLyric/blob/v1.1.1/';
record('side','logo',join(assets,'mark.svg'),'assets/mark.svg','旁白原始图标，未重绘。',gh+'assets/mark.svg');
for(const file of ['renderer','engine'])record('momo-'+file,'animation',join(app,'motion/disney-momo',file+'.js'),
  'VibeMotion/motion/disney-momo/'+file+'.js','用户提供的本机 Momo 动画，用于示例课程。');
for(const file of readdirSync(assets).filter(s=>s.endsWith('.png'))){
  const src=/^(answer|ready|panel)/.test(file)?'src/ai/panel.html':
    /^(model|command)/.test(file)?'src/ai/options.html':'src/content/renderer.js';
  record(file.slice(0,-4),'interface',join(assets,file),src,'旁白真实界面，Edge 本地采集，字幕和回答为录制示例。',gh+src);
}
record('voice','audio',join(dest,'fish.wav'),'fish','原版 bibibobo fish。MIT，版权声明见 LICENSE-bibibobo.txt。',
  'https://github.com/hakihakii/bibibobo/tree/3ac39a2299f84e41432ee8a2f52c174b7a7dfe67');
record('score','audio',join(assets,'mix.wav'),'BiliSideLyric/promo/v3/sound.mjs','原创合成乐、音效与大肥鱼角色音混音。');
copyFileSync(join(here,'../vendor/bibibobo/LICENSE'),join(dest,'LICENSE-bibibobo.txt'));
copyFileSync(join(here,'timeline.json'),join(dest,'timeline.json'));
writeFileSync(join(dest,'asset-manifest.json'),JSON.stringify({project:'SideLyric Promo V3',accessedAt:'2026-12-13',assets:entries},null,2));
for(const [kind,file] of [['assets','asset-manifest'],['timeline','timeline']])
  run([join(skill,'scripts/validate-'+kind+'.mjs'),join(dest,file+'.json')]);
const entry='motion/sidelyric-v3/entry.jsx';
const cli=(...args)=>run(['scripts/remotion-cli.mjs',...args],app);
if(action==='preview'){
  const frames=process.argv.slice(3).map(Number);
  run(['preview.mjs',...frames.map(String)]);
}else if(action==='studio')cli('studio',entry);
else if(action==='check'){
  run(['node_modules/eslint/bin/eslint.js','motion/sidelyric-v3'],app);
  cli('compositions',entry);
}else if(['render','all'].includes(action)){
  cli('still',entry,'SideLyricAICover',join(dest,'cover.png'),'--overwrite');
  cli('render',entry,'SideLyricAI',join(temp,'visual.mp4'),'--codec=h264','--crf=16',
    '--muted','--pixel-format=yuv420p','--image-format=png','--concurrency=6','--overwrite');
  execFileSync(process.env.PYTHON||'python',[join(here,'verify.py'),dest,temp,assets],{cwd:app,stdio:'inherit'});
}
