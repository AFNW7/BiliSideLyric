// Isolated Edge, local responses only. Capture the real extension UI at 3x resolution.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { homedir, tmpdir } from 'node:os';
import { mkdtemp, cp, readFile, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { repo, assets, scene, timeline } from './paths.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.SIDELYRIC_PLAYWRIGHT_PATH ||
  join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const dir = await mkdtemp(join(tmpdir(), 'momo-sidelyric-'));
const ext = join(dir, 'side');
import {recordSettings} from './settings.mjs';
const model = 'https://api.openai.com';
const {custom}=timeline;
const origin = 'https://www.bilibili.com';
const title = '动画课 · 让跳跃更自然';
const cues = timeline.cues.map(([from,content],i,a)=>({from,content,to:a[i+1]?.[0]??28}));
const manifest = JSON.parse(await readFile(join(repo,'manifest.json'),'utf8'));
manifest.host_permissions.push(model+'/*','https://api.deepseek.com/*');
for (const d of ['assets','src']) await cp(join(repo,d),join(ext,d),{recursive:true});
await writeFile(join(ext,'manifest.json'),JSON.stringify(manifest));
await writeFile(join(ext,'overlay.html'),'<meta charset="utf-8"><style>body{margin:0}main{width:960px;height:540px;position:relative}video{width:100%;height:100%;visibility:hidden}</style><main><video></video></main>');
const context = await chromium.launchPersistentContext(join(dir,'browser'),{
  channel:'msedge', headless:true, deviceScaleFactor:3, viewport:{width:1110,height:760},
  args:['--disable-extensions-except='+ext,'--load-extension='+ext,'--no-first-run']
});
context.setDefaultTimeout(12000);
try {
  const worker = context.serviceWorkers()[0] || await context.waitForEvent('serviceworker');
  const base = 'chrome-extension://'+new URL(worker.url()).hostname;
  const fixture = await readFile(join(repo,'tests/fixtures/player.html'),'utf8').then(s=>s.replaceAll('BV17x411w7KC','BV1MomoDemo1'));
  const headers = {'access-control-allow-origin':origin,'access-control-allow-credentials':'true'};
  let prompt;
  const calls=[];
  await context.route(/^https?:\/\//, async route=>{
    const url = new URL(route.request().url());
    if(url.origin===origin) return route.fulfill({contentType:'text/html',body:fixture.replaceAll('自动化测试 · 旁白', title)});
    if(url.hostname==='api.bilibili.com'){
      const data = url.pathname.endsWith('/view') ? {aid:170001,bvid:'BV1MomoDemo1',title,pages:[{page:1,cid:279786}]} :
        {cid:279786,subtitle:{subtitles:[{id:1,lan:'zh-CN',lan_doc:'中文',subtitle_url:'//aisubtitle.hdslb.com/279786'}]}};
      return route.fulfill({headers,json:{code:0,data}});
    }
    if(url.hostname==='aisubtitle.hdslb.com') return route.fulfill({headers,json:{body:cues}});
    if(url.origin===model){
      const body=route.request().postDataJSON();
      calls.push(body.model);
      prompt = body.messages.at(-1).content;
      if(prompt==='请只回复 OK')return route.fulfill({json:{choices:[{message:{content:'OK'}}]}});
      const packet = JSON.stringify({choices:[{delta:{content:timeline.answer.join('\n')}}]});
      return route.fulfill({contentType:'text/event-stream',body:'data: '+packet+'\n\ndata: [DONE]\n\n'});
    }
    return route.abort();
  });
  const player=await context.newPage();
  await player.goto(origin+'/video/BV1MomoDemo1');
  await player.locator('#sidelyric-root .is-current').waitFor();
  const options=await context.newPage();
  await options.goto(base+'/src/ai/options.html');
  const rects={};
  const panel=await context.newPage();
  await panel.setViewportSize({width:380,height:720});
  await recordSettings(options,rects,async ()=>{
    await panel.goto(base+'/src/ai/panel.html');
    await player.bringToFront();
    await panel.locator('#status').filter({hasText:'字幕已连接'}).waitFor();
    await panel.getByText('总结流程',{exact:true}).waitFor();
    await panel.screenshot({path:join(assets,'panel-first.png')});
    await options.bringToFront();
  });
  await options.evaluate(()=> {
    window.showDirectoryPicker=async ()=>(await navigator.storage.getDirectory()).getDirectoryHandle('学习笔记',{create:true});
  });
  await options.locator('#choose').click();
  await options.locator('#auto').check();
  await options.locator('#notice').filter({hasText:'自动保存设置已更新'}).waitFor();
  await panel.reload();
  await player.bringToFront();
  await panel.locator('#status').filter({hasText:'字幕已连接'}).waitFor();
  const button=panel.getByText(custom.name,{exact:true});
  await button.waitFor();
  rects.ask=await button.boundingBox();
  rects.modelSelect=await panel.locator('#models').boundingBox();
  rects.config=await panel.locator('#config').boundingBox();
  assert.equal(await panel.locator('#models option').count(),2);
  await panel.screenshot({path:join(assets,'panel-default.png')});
  await panel.locator('#models').selectOption({index:1});
  await panel.locator('#models').blur();
  await panel.screenshot({path:join(assets,'ready.png')});
  await button.click();
  await panel.locator('#feedback').filter({hasText:'已保存到'}).waitFor();
  assert.ok(prompt.includes('[00:00:12] '+cues[3].content));
  assert.ok(prompt.includes(custom.prompt));
  for(const cue of cues)assert.equal(prompt.split(cue.content).length,2);
  assert.deepEqual(calls,[custom.model,custom.model]);
  console.info('PASS custom model selected, connection test, button and exact prompt + 10 cues checked');
  assert.equal(await panel.locator('.seek').count(),3);
  await panel.mouse.move(0,0);
  await panel.evaluate(()=>{document.querySelector('main').scrollTop=9999;});
  await panel.screenshot({path:join(assets,'answer.png')});
  const jump=panel.locator('.seek').first();
  rects.bubble=await panel.locator('.bubble').boundingBox();
  rects.seek=await jump.boundingBox();
  rects.note=await panel.locator('#feedback').boundingBox();
  rects.lines=await panel.locator('.answer .item').evaluateAll(els=>els.map(el=>el.getBoundingClientRect().toJSON()));
  await writeFile(join(scene,'rects.json'),JSON.stringify(rects,null,2));
  await jump.click();
  await player.waitForFunction(()=>document.querySelector('video').currentTime===12);
  const note=await options.evaluate(async()=>{
    const root=await window.showDirectoryPicker();
    const folder=await (await root.getDirectoryHandle('SideLyric')).getDirectoryHandle('动画课_BV1MomoDemo1');
    for await (const file of folder.values()) return (await file.getFile()).text();
  });
  assert.ok(note.includes(timeline.answer.join('\n')) && note.includes(custom.prompt));
  console.info('PASS · real summary action, demo reply, automatic Markdown save, 12s seek',rects);
  const page=await context.newPage();
  await page.setViewportSize({width:960,height:540});
  await page.goto(base+'/overlay.html');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.evaluate(async data=>{
    const {Renderer}=await import('/src/content/renderer.js');
    const render=new Renderer({fontSize:30,lineHeight:1.25,contextLines:2,leftPadding:48,opacity:1,maxWidthPct:40},{});
    render.attach(document.querySelector('video'));
    render.setTimeline(data);
    render.updateStatus({phase:'ready',message:'',source:'中文',count:data.length,tracks:[]});
    window.demo=render;
  },cues);
  await page.waitForFunction(()=>window.demo.ui.track.offsetWidth>0);
  for (const i of [2,3,4,5,6]){
    await page.evaluate(s=>{
      window.demo.render(s,true);
      window.demo.ui.root.classList.remove('sl-controls-visible');
    },cues[i].from+.01);
    await page.screenshot({path:join(assets,'lyric-'+i+'.png'),omitBackground:true,clip:{x:0,y:110,width:456,height:320}});
  }
  await page.evaluate(()=>window.demo.poke());
  const toolbar=page.locator('.sl-toolbar');
  await toolbar.screenshot({path:join(assets,'toolbar.png'),omitBackground:true});
  const ai=await page.locator('[data-action=ai]').boundingBox();
  const bar=await toolbar.boundingBox();
  rects.bar={w:bar.width,h:bar.height,x:ai.x-bar.x+ai.width/2,y:ai.y-bar.y+ai.height/2};
  await writeFile(join(scene,'rects.json'),JSON.stringify(rects,null,2));
  console.info('PASS · original Renderer layers, AI toolbar',rects.bar);
} finally {
  await context.close();
  await rm(dir,{recursive:true,force:true,maxRetries:4});
}
