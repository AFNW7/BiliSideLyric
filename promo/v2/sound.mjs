// Original 120 bpm score, Foley and unmodified fish voice. Units are composition frames.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { synth, toWav } from '../vendor/bibibobo/bibibobo.js';
import { timeline, assets, dest, temp } from './paths.mjs';
const { fps, durationSeconds, shots } = timeline;
const sr=44100, tau=2*Math.PI, per=sr/fps, count=sr*durationSeconds;
const bed=[new Float32Array(count),new Float32Array(count)];
const voice=new Float32Array(count), effects=new Float32Array(count);
let seed=12987;
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/2147483648-1;}
const hz=n=>440*2**((n-69)/12);
const clock=frame=>new Date(Math.round(1000*frame/fps)).toISOString().slice(11,23).replace('.',',');
const srt=shots.map(({id,line,voice:start,caption,endFrame},i)=>{
  const fish=phrase=>synth(phrase,{voice:'fish',gap:.12});
  const samples=fish(line);
  if(id==='scrub'){
    const first=fish('早了。'),second=fish('哎，又过了！');
    const offset=(126-start)*per;
    assert(start*per+offset+second.length<endFrame*per);
    voice.set(first,start*per);
    voice.set(second,start*per+offset);
    writeFileSync(join(temp,id+'.wav'),toWav(voice.slice(start*per,endFrame*per)));
  }else{
    voice.set(samples,start*per);
    writeFileSync(join(temp,id+'.wav'),toWav(samples));
  }
  assert(start*per+samples.length<endFrame*per && start>=caption && samples.every(Number.isFinite));
  return [i+1,clock(caption)+' --> '+clock(endFrame-2),line].join('\n');
}).join('\n\n');
writeFileSync(join(dest,'captions.srt'),srt+'\n');
writeFileSync(join(dest,'fish.wav'),toWav(voice));
function tone(frame,dur,n,gain,type,pan=0){
  const start=Math.round(frame*per),len=Math.min(count-start,Math.round(sr*dur)),w=hz(n)*tau;
  let low=0;
  for(let j=0;j<len;j++){
    const t=j/sr, u=t/dur, a=w*t, env=Math.min(1,t*360,30*(dur-t));
    let s;
    if(type==='bass')s=(Math.sin(a+.21*Math.sin(a))+.24*Math.sin(a*2))*Math.exp(-3*u);
    if(type==='key')s=(Math.sin(a+1.8*Math.exp(-21*t)*Math.sin(a*2))+.25*Math.sin(2.003*a))*Math.exp(-5*u);
    if(type==='bell')s=(Math.sin(a)+.24*Math.sin(3.003*a)+.08*Math.sin(5.02*a))*Math.exp(-6*u);
    if(type==='pad')s=(Math.sin(.998*a)+Math.sin(a*1.002))*.5*Math.sin(Math.PI*u)**1.3;
    if(type==='kick')s=Math.sin(335*t+5.7*(1-Math.exp(-55*t)))*Math.exp(-15*t);
    if(type==='brush'){const noise=rand();low=.64*low+.36*noise;s=(noise-low)*Math.exp(-7*u);}
    if(type==='wood')s=(Math.sin(a)+.65*Math.sin(1.54*a)+.14*rand())*Math.exp(-7*u);
    bed[0][j+start]+=s*env*gain*Math.sqrt(1-pan);
    bed[1][j+start]+=s*env*gain*Math.sqrt(1+pan);
  }
}
// Nervous pizzicato pickup, a rest for the reveal, then rounded keys in 4/4.
for(const [i,n] of [50,53,57,64,62,57,56,55,53,52,50,49].entries()){
  const f=i*15;
  if(i!==4 && i!==11) tone(f,.28,n,.077,'key',.28*Math.sin(i));
  tone(f+8,.096,69+i%3,.033,'wood',-.4);
  if(i%2===0) tone(f,.3,n-12,.085,'bass');
}
const harmony=[[38,57,60,64,67],[43,55,59,62,69],[48,55,59,62,64],[45,55,60,64,67],
  [41,57,60,64,67],[43,57,59,62,65],[40,55,59,62,67],[45,55,60,64,71],
  [41,57,60,64,67],[43,55,57,62,65],[36,55,60,64,74]];
harmony.forEach(([root,...keys],i)=>{
  const f=180+60*i;
  keys.forEach((n,j)=>{
    tone(f+j*.65,1.06,n,.030,'key',-.45+.25*j);
    tone(f+j,2.13,n,.025,'pad',.4-.24*j);
    if(i<10) tone(f+38+j*.32,.48,n,.019,'key',.45-.2*j);
  });
  tone(f,1.3,root,.098,'bass');
  if(i===10)return;
  tone(f+30,.59,root+7,.064,'bass');
  if(i>0){
    for(const beat of [0,30])tone(f+beat,.22,40,.108,'kick');
    for(const beat of [15,45])tone(f+beat,.14,73,.035,'wood',.2);
    for(const beat of [8,23,38,53])tone(f+beat,.09,60,.038,'brush',-.43);
  }
});
for(const [f,n] of [[180,69],[188,76],[212,72],[226,79],[234,81],[290,83],[298,79],
  [306,74],[367,76],[375,72],[401,79],[473,74],[486,72],[499,67],[514,76],
  [588,79],[603,76],[661,72],[669,76],[679,79],[694,81],[709,74],[728,72],[782,79],[796,76],[805,72]])
  tone(f,.72,n,.048,'bell',Math.sin(f)*.33);

function effect(f,dur,base,target,gain,noise=0,soft=false) {
  const start=Math.round(f*per);
  let a=0,lp=0;
  for(let j=0;j<sr*dur && start+j<count;j++){
    const u=j/(sr*dur);
    a+=tau/sr*base*(target/base)**u;
    lp+=.19*(rand()-lp);
    const env=soft?Math.sin(Math.PI*u)**2:Math.min(1,j/45)*Math.exp(-5*u)*Math.min(1,(1-u)*22);
    effects[start+j]+=env*gain*((1-noise)*Math.sin(a)+noise*lp*2);
  }
}
for(const f of [32,93,124,166,393,447,634]){
  effect(f,.051,1350,390,.18,.37);
  effect(f+1.3,.047,880,210,.12,.51);
}
for(const f of [14,345,675]){
  effect(f-5,.17,265,147,.085,.18,true);
  effect(f,.32,275,815,.122,.08,true);
}
for(const f of [374,706,734])effect(f,.20,230,48,.29,.12);
for(const [f,a,b] of [[93,870,123],[125,154,1000],[156,700,310]]){
  effect(f,.39,a,b,.132,.25,true);
  effect(f+11,.14,430,92,.19);
}
for(const f of [180,227,396,451,564,635,716])effect(f,.47,106,395,.1,.97,true);
for(const [f,n] of [[194,880],[198,1320],[273,960],[473,660],[488,825],[503,990],[535,784],[539,1175],[576,530],[633,1109],[739,987]])
  effect(f,.29,n,n,.089);
const buffer=Buffer.alloc(44+4*count);
buffer.write('RIFF',0);buffer.writeUInt32LE(buffer.length-8,4);buffer.write('WAVEfmt ',8);
buffer.writeUInt32LE(16,16);buffer.writeUInt16LE(1,20);buffer.writeUInt16LE(2,22);
buffer.writeUInt32LE(sr,24);buffer.writeUInt32LE(sr*4,28);buffer.writeUInt16LE(4,32);
buffer.writeUInt16LE(16,34);buffer.write('data',36);buffer.writeUInt32LE(count*4,40);
let peak=0,energy=0;
for(let i=0;i<count;i++){
  const f=i/per;
  const duck=shots.reduce((a,s)=>Math.min(a,.56+.44*Math.min(1,Math.max(0,s.voice-f,f-s.voice-35)/6)),1);
  for(let c=0;c<2;c++){
    const tail=(bed[1-c][i-6717]||0)*.105+(bed[c][i-11443]||0)*.074;
    const mix=voice[i]*.55+effects[i]+(bed[c][i]+tail)*duck;
    const master=.89*Math.tanh(mix*1.48)*Math.min(1,i/180,(count-i)/(sr*.69));
    peak=Math.max(peak,Math.abs(master));energy+=master*master;
    buffer.writeInt16LE(Math.round(master*32767),44+4*i+2*c);
  }
}
assert(peak>.25 && peak<.93);
console.info('Original stereo mix, peak',peak,'RMS',Math.sqrt(energy/(count*2)));
writeFileSync(join(assets,'mix.wav'),buffer);
