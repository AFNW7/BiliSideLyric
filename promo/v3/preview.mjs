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
  const frames=process.argv.length>2?process.argv.slice(2).map(Number):[449,503,552,592,625,650,680,742,808,852,894,938,975,1024,1097,1179,1231,1282,1390];
  const still=(frame,composition=film)=>renderStill({...opts,composition,frame,scale:.45,imageFormat:'png',
    output:join(temp,composition===film?'key-'+frame+'.png':'cover.png')});
  await still(0,cover);
  while(frames.length) await Promise.all(frames.splice(0,4).map(frame=>still(frame)));
}finally{await puppeteerInstance.close({silent:true});}
