import React from 'react';
import {World,at,fill,type,mint,ivory,amber,mono,night,frac,out,show,ease,pulse,
  Timebar,Pointer,Label,Rays,Logo,Streak,Asset,Bubble,Brand,text} from './core';
import rects from './rects.json';

export const aiHot={x:96+rects.bar.x*2.1,y:48+rects.bar.y*2.1};

function Lyrics({f,sourceFrame}){
  // Each bitmap is an original Shadow DOM frame. Slide by the renderer's computed 51.5px line pitch.
  const frame=sourceFrame;
  const index=frame<0?4:frame<30?3:frame<60?4:5;
  const slide=frame<30?1:out(frame,frame>=60?60:30,frame>=60?70:40);
  const reveal=out(f,238,259);
  const row=51.5*2;
  const highlighted=show(f,258,315,9);
  return <div style={{...at(0,0,930,1080),maskImage:'linear-gradient(90deg,black 83%,transparent)'}}>
    <div style={{...fill,background:'linear-gradient(90deg,#06141ff0 0%,#081723b8 58%,#08172300 100%)'}}/>
    <div style={{...at(0,218,912,640),transform:'translateX('+(-52*(1-reveal))+'px)',
      maskImage:'linear-gradient(transparent 1%, black 13%, black 86%,transparent 100%)',
      clipPath:'inset(0 0 '+(100-100*reveal)+'% 0)'}}>
      {slide<1&&<Asset name={'lyric-'+(index-1)} style={{...at(0,-slide*row,912,640),opacity:1-slide}}/>}
      <Asset name={'lyric-'+index} style={{...at(0,(1-slide)*row,912,640),opacity:slide}}/>
    </div>
    <div style={{...at(67,524,8,35),background:mint,borderRadius:6,opacity:reveal}}/>
    <div style={{...fill,opacity:highlighted}}>
      <Streak x={337} y={464} w={318} p={out(f,263,281)}/>
      <Rays x={661} y={405} f={f} a={273} size={82} color={mint}/>
    </div>
  </div>;
}

function JumpEcho({p}){
  const u=frac(p,30,58);
  const fade=show(p,29,67,9);
  return <svg viewBox="0 0 1920 1080" style={{...fill,opacity:fade}}>
    <path pathLength="1" d="M860 901Q1210 -215 1731 717" stroke={ivory} strokeWidth="4" strokeDasharray=".007 .016"
      strokeLinecap="round" fill="none" opacity=".38" style={{clipPath:'inset(0 '+(100-(46+44*u))+'% 0 0)'}}/>
  </svg>;
}
export function Lesson({f,clean=false}){
  const second=f>=615;
  const p=second?Math.max(0,f-645):f<315?-1:Math.min(83,f-315);
  const s=p<0?13.44+.42*frac(f,240,315):12+p/30;
  const t=p<0?1.72+.42*frac(f,240,315):.28+p/30;
  const z=1+.046*pulse(p,0,65)+.046*show(f,261,314,19);
  const toolbar=clean?0:show(f,361,428,13);
  return <div style={{...at(0,0,1920,1080),overflow:'hidden',background:night}}>
    <World t={t} side={1} zoom={z} dx={-(z-1)*425} dy={-(z-1)*90}/>
    <JumpEcho p={p}/>
    <div style={{...fill,opacity:1-ease(f,710,720)}}><Lyrics f={f} sourceFrame={p}/></div>
    <div style={{...fill,opacity:(1-toolbar)*(1-ease(f,708,719))}}>
      <Brand x={94} y={71} size={56}/>
    </div>
    <div style={{...fill,opacity:toolbar,transform:'translateY('+(toolbar-1)*14+'px)'}}>
      <Asset name="toolbar" style={at(96,48,rects.bar.w*2.1,rects.bar.h*2.1)}/>
    </div>
    <div style={{...fill,opacity:second||clean?0:show(f,315,368,6)}}>
      <Label x={1594} y={81}>动作回看</Label>
    </div>
    <Rays a={60} f={f>=398&&!second||f>=719?104:p} x={1799} y={470} size={128} color={amber}/>
    <div style={{...fill,background:'linear-gradient(0deg,#03101eeb,transparent 19%)'}}/>
    <Timebar s={s} y={993} paused={f>=398&&!second} opacity={1-ease(f,710,720)}/>
    {f<315&&<Bubble f={f} a={250} b={315} y={855} line={text(3)}/>}
    {f>=315&&!second&&!clean&&<Bubble f={f} a={319} b={390} y={86} line={text(4)}/>}
    {second&&<div style={{...at(0,82,1920),display:'flex',justifyContent:'center',alignItems:'center',gap:22,opacity:show(f,646,718,9)}}>
      <span style={{...type(36,mint),...mono,background:'#102c33',padding:'8px 16px',borderRadius:15}}>[00:00:12]</span>
      <span style={{...type(49),textShadow:'0 4px 10px #04141a'}}>{text(13)}</span>
    </div>}
    <div style={{...fill,background:ivory,opacity:.28*pulse(f,311,8)}}/>
  </div>;
}

export function CursorToAI({f}){
  const k=ease(f,369,391);
  return <Pointer f={f} click={393} x={aiHot.x+490*(1-k)} y={aiHot.y+650*(1-k)-92*Math.sin(Math.PI*k)}
    opacity={show(f,366,408,7)} turn={k*6}/>;
}
