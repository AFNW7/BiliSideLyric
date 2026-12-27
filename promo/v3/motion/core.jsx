import React from 'react';
import {Img,staticFile} from 'remotion';
import MomoEngine from '../disney-momo/engine.js';
import MomoRenderer from '../disney-momo/renderer.js';
import story from './timeline.json';

export const mint='#94f4d7', ivory='#fff8e8', amber='#ffab6b', night='#071523';
export const fill={position:'absolute',inset:0};
export const at=(left,top,width,height)=>({position:'absolute',left,top,width,height});
export const type=(size,color=ivory,weight=800)=>({fontSize:size,color,fontWeight:weight,lineHeight:1.25,
  whiteSpace:'nowrap',fontFamily:'"Microsoft YaHei",sans-serif',WebkitTextStroke:weight>=800?size*.017+'px':'0'});
export const mono={fontFamily:'"JetBrains Mono Variable",monospace',fontWeight:560,letterSpacing:'-.035em'};
export const mix=(a,b,u)=>a+(b-a)*u;
export const frac=(f,a,b)=>Math.min(1,Math.max(0,(f-a)/(b-a)));
export const ease=(f,a,b)=>{const u=frac(f,a,b);return u*u*u*(10+u*(-15+6*u));};
export const out=(f,a,b)=>1-(1-frac(f,a,b))**3;
export const pulse=(f,a,d=10)=>Math.sin(Math.PI*frac(f,a,a+d));
export function pop(f,a,d=16){
  const u=frac(f,a,a+d)-1;
  return 1+2.4*u**3+1.4*u**2;
}
export const show=(f,a,b,d=9)=>out(f,a,a+d)*(1-ease(f,b-d,b));
export const url=name=>staticFile('sidelyric-v3/'+name);
export const text=i=>story.shots[i].line;
export const clock=s=>'00:'+Math.max(0,Math.floor(s)).toString().padStart(2,'0');
export function Asset({name,style}){
  return <Img src={url(name+'.png')} style={{position:'absolute',display:'block',...style}}/>;
}
export function Logo({x,y,size,rotate=0}){
  return <Img src={url('mark.svg')} style={{...at(x,y,size,size),transform:'rotate('+rotate+'deg)'}}/>;
}
export function Brand({x,y,size=64}){
  return <div style={{...at(x,y,520,size),display:'flex',alignItems:'center',gap:size*.22}}>
    <Logo x={0} y={0} size={size}/>
    <div style={{...type(size*.79),marginLeft:size*1.2}}>旁白</div>
    <div style={{...type(size*.52,mint,600),fontFamily:'Segoe UI, sans-serif',letterSpacing:'-.025em',paddingTop:size*.1}}>SideLyric</div>
  </div>;
}
// Remove the study title only. Translate the original camera stage, keeping the sky full bleed.
export function World({t,side=0,zoom=1,dx=0,dy=0,actor=true,style={}}){
  const state=MomoEngine.createStateAtTime(t);
  const k=1-.09*side;
  let svg=MomoRenderer.renderSceneSvg(state)
    .replace(/<g transform="translate\(64 54\)">[\s\S]*?<\/svg>/,'</svg>')
    .replace('<path d="M 0 548', '<path d="M -360 595 Q-170 624 0 548')
    .replace('L 0 720 Z" fill="#12303d"','L -360 720 Z" fill="#12303d"')
    .replace('<path d="M 0 610', '<path d="M -360 648 Q-100 625 0 610')
    .replace('L 0 720 Z" fill="#0d2834"','L -360 720 Z" fill="#0d2834"')
    .replace('<path d="M 0 672', '<path d="M -360 680 Q-200 692 0 672')
    .replace('L 0 720 Z" fill="#071923"','L -360 720 Z" fill="#071923"')
    .replace('<circle cx="652" cy="252" r="330"', '<g transform="translate('+(side*282)+' '+(720*(1-k))+') scale('+k+')"><circle cx="652" cy="252" r="330"')
    .replace('<rect width="1280" height="720" fill="url(#momoVignette)"','</g><rect width="1280" height="720" fill="url(#momoVignette)"');
  if(!actor) svg=svg.replace(MomoRenderer.renderActor(state),'');
  return <div style={{...fill,transform:'translate('+dx+'px,'+dy+'px) scale('+zoom+')',...style}}
    dangerouslySetInnerHTML={{__html:svg}}/>;
}
export function Pointer({x,y,f,click,opacity=1,size=63,color=mint,turn=0}){
  const u=frac(f,click,click+16);
  const r=12+68*out(u,0,1);
  return <div style={{...at(x,y),opacity,filter:'drop-shadow(0 6px 9px #00142266)'}}>
    {u>0&&u<1&&<div style={{...at(-r,-r,2*r,2*r),border:'5px solid '+color,borderRadius:'100%',opacity:1-u}}/>}
    <svg width={size} height={size*1.15} viewBox="0 0 52 60" style={{...at(-5,-5),transformOrigin:'5px 5px',transform:'rotate('+turn+'deg) scale('+(1-.24*pulse(f,click-3,7))+')'}}>
      <path d="M5 5L45 31L27 34L19 52Z" fill="#fffef5" stroke="#09141f" strokeWidth="4" strokeLinejoin="round"/>
    </svg>
  </div>;
}
export function Streak({x,y,w,p=1,color=mint}){
  return <svg width={w} height="32" viewBox="0 0 480 32" preserveAspectRatio="none"
    style={{...at(x,y),clipPath:'inset(0 '+(100-100*p)+'% 0 0)'}}>
    <path d="M6 22Q142 2 473 9Q219 8 114 24" stroke={color} strokeWidth="8" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>;
}
export function Rays({x,y,f,a,color=amber,size=110}){
  const u=out(f,a,a+13);
  return <svg style={{...at(x-size*.5,y-size*.5,size,size),overflow:'visible',opacity:show(f,a,a+36,7)}} viewBox="0 0 100 100">
    {[0,1,2].map(i=><path key={i} d={'M50 '+(36-u*10)+' L50 '+(36-u*(i===1?55:41))} transform={'rotate('+(8+32*i)+' 50 50)'}
      fill="none" strokeWidth="8" strokeLinecap="round" stroke={color}/>)}
  </svg>;
}
export function Label({x,y,children,tone=mint}){
  return <div style={{...at(x,y),display:'flex',alignItems:'center',gap:16,...type(29,tone,600)}}>
    <div style={{width:12,height:12,background:tone,borderRadius:20,boxShadow:'0 0 22px '+tone+'88'}}/>{children}</div>;
}
export function Rail({x,y,w,s=12,h=9,tone=mint,opacity=1}){
  return <div style={{...at(x,y,w,h),background:'#ffffff35',borderRadius:26,opacity}}>
    <div style={{...at(0,0,w*s/28,h),background:tone,borderRadius:26}}/>
    <div style={{...at(w*s/28-1.21*h,-h*.71,h*2.42,h*2.42),borderRadius:60,
      background:ivory,boxShadow:'0 0 0 '+h*.55+'px '+tone+'40,0 0 32px '+tone+'70'}}/>
  </div>;
}
export function Timebar({s,tone=mint,y=1000,paused=false,opacity=1}){
  return <div style={{...fill,opacity}}>
    <svg style={{...at(94,y-13,32,35)}} viewBox="0 0 28 32">
      <path fill={ivory} d={paused?'M4 1L27 16L4 31Z':'M3 2H10V30H3ZM17 2H24V30H17Z'}/></svg>
    <div style={{...at(153,y-15),...type(28,ivory,500),...mono}}>{clock(s)}</div>
    <Rail x={270} y={y} w={1424} s={s} tone={tone}/>
    <div style={{...at(1730,y-15),...type(28,'#bdd1d3',500),...mono}}>00:28</div>
  </div>;
}
export function Bubble({f,a,b,line,y=897}){
  const u=pop(f,a,11);
  return <div style={{...at(0,y,1920,80),display:'flex',alignItems:'center',justifyContent:'center',
    opacity:show(f,a,b,6),transform:'translateY('+(1-u)*28+'px)'}}>
    <span style={{...type(49),padding:'10px 30px 14px',background:'#061320ef',borderRadius:22,
      boxShadow:'0 6px 20px #0003',letterSpacing:1}}>{line}</span>
  </div>;
}
