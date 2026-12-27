import { app, scene, temp } from './paths.mjs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
process.chdir(app);
const runtime=createRequire(join(app,'package.json'));
const require=createRequire(runtime.resolve('@remotion/cli'));
const {bundle}=require('@remotion/bundler');
const {renderStill,getCompositions,openBrowser}=require('@remotion/renderer');
const {ensureSharedBrowserExecutable}=await import(pathToFileURL(join(app,'scripts/remotion-browser-executable.mjs')));
const browserExecutable=await ensureSharedBrowserExecutable();
const serveUrl=await bundle({entryPoint:join(scene,'entry.jsx'),publicDir:join(app,'public')});
const puppeteerInstance=await openBrowser('chrome',{browserExecutable});
try{
  const opts={browserExecutable,puppeteerInstance,serveUrl};
  const [film,cover]=await getCompositions(serveUrl,opts);
  const frames=process.argv.length>2?process.argv.slice(2).map(Number):[8,29,67,116,147,217,279,332,358,390,440,504,565,629,684,790];
  const still=(frame,composition=film)=>renderStill({...opts,composition,frame,scale:.45,imageFormat:'png',
    output:join(temp,composition===film?'key-'+frame+'.png':'cover.png')});
  await still(0,cover);
  while(frames.length) await Promise.all(frames.splice(0,4).map(frame=>still(frame)));
}finally{await puppeteerInstance.close({silent:true});}
