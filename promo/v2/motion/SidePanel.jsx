import React from 'react';
import {Lesson,CursorToAI,aiHot} from './Lesson';
import {at,fill,type,mono,night,mint,ivory,Asset,Pointer,ease,mix,show,out,pulse,pop,text,Streak} from './core';
import rects from './rects.json';

const paper='#101720';
function Filing({f}){
  const appear=pop(f,527,20), fly=ease(f,546,578),check=pop(f,575,13);
  const left=492+570*(1-fly),top=485+290*(1-fly)-157*Math.sin(Math.PI*fly)+56*fly;
  return <div style={{...fill,opacity:show(f,526,614,13)}}>
    <div style={{...at(475-167,552,334,204),background:'#47a69c',borderRadius:26,
      transform:'scale('+appear+')',boxShadow:'0 23px 70px #040d19ab'}}>
      <div style={{...at(0,-33,135,55),background:'#47a69c',borderRadius:'20px 23px 0 0'}}/>
      <div style={{...at(101,-33,84,54),clipPath:'polygon(0% 0%,30% 0,100% 100%,0 100%)',background:'#47a69c'}}/>
    </div>
    <div style={{...at(left-107,top-92,184,210),borderRadius:19,background:ivory,boxShadow:'0 14px 24px #0003',
      opacity:show(f,541,610),transform:'rotate('+(22-34*fly)+'deg) scale('+(1-.19*fly)+')'}}>
      <div style={{...at(19,19),...type(58,night),...mono,fontWeight:800}}>.md</div>
      {[0,1,2].map(i=><div key={i} style={{...at(25,112+i*26,128-i*21,8),borderRadius:9,background:'#94b8af'}}/>)}
    </div>
    <div style={{...at(302,592,346,168),background:'linear-gradient(150deg,#b3ffe6,#74cdbc)',borderRadius:22,
      transformOrigin:'50% 100%',transform:'scale('+appear+','+(appear-.14*pulse(f,573,12))+') skewX(-6deg)',
      ...type(43,'#12383a'),display:'grid',placeItems:'center'}}>学习笔记</div>
    <div style={{...at(581,672,104,104),borderRadius:90,background:night,border:'7px solid '+mint,
      transform:'scale('+check+')',display:'grid',placeItems:'center'}}>
      <svg width="60" height="60" viewBox="0 0 54 54"><path d="M6 27L21 42L48 12" stroke={mint} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>
    </div>
  </div>;
}
function LivePanel({f,x,y,w,h,z,offset}){
  const result=f>=459,opening=show(f,427,458,10),back=show(f,603,644,9);
  const outline=({x,y,width,height},v)=>(
    <div style={{...at(x-2,y-2,width+4,height+4),border:'2px solid '+mint,borderRadius:9,
      boxShadow:'0 0 24px #77e8c537',opacity:v,background:'#93f3d218'}}/>);
  const mask=(y,h,p)=><div style={{...at(5+367*p,y,367*(1-p),h),background:paper}}/>;
  return <div style={{...at(x,y,w,h),borderRadius:30,background:paper,overflow:'hidden',
    outline:'2px solid #b7e4f633',boxShadow:'0 30px 85px #01081380'}}>
    <div style={{...at(0,0,380,720),transformOrigin:'0 0',transform:'scale('+z+')'}}>
      <div style={{...at(0,59,380,661),overflow:'hidden'}}>
        <div style={{...at(0,-59-offset,380,720)}}>
          <Asset name={result?'answer':'ready'} style={at(0,0,380,720)}/>
          {!result&&outline(rects.ask,opening)}
          {result&&<>
            {rects.lines.map(({top,height},i)=><React.Fragment key={i}>{mask(top-1,height+3,out(f,469+i*15,483+i*15))}</React.Fragment>)}
            {mask(453,59,ease(f,511,522))}
            {mask(516,60,out(f,525,536))}
            {outline(rects.seek,back)}
            <div style={{...at(13,520,354,56),borderRadius:10,background:'#7affe01a',opacity:show(f,526,599,14)}}/>
          </>}
        </div>
      </div>
      <Asset name="ready" style={{...at(0,0,380,720),clipPath:'inset(0 0 661px 0)'}}/>
    <div style={{...at(0,59,380,9),background:'linear-gradient(#101720,transparent)'}}/>
      {result&&<div style={{...at(230,59,145,45),background:paper,opacity:ease(f,512,518)}}/>}
    </div>
    <div style={{...fill,background:paper,opacity:pulse(f,452,14)*.6}}/>
    <div style={{...at(0,h-36,w,36),background:'linear-gradient(transparent,#101720)'}}/>
  </div>;
}
function Heading({f,x,y,children,size=71}){
  return <div style={{...at(x,y),...type(size),letterSpacing:-1,opacity:out(f,0,9),transform:'translateY('+(1-out(f,0,14))*35+'px)'}}>{children}</div>;
}
export function Workbench({f}){
  const enter=ease(f,394,418),focus=ease(f,444,471),back=ease(f,634,651);
  const expansion=enter*(1-back);
  const w=685+212*focus,h=956,y=62;
  const left=1850-w;
  const x=left+(1-expansion)*1010;
  const z=w/380;
  const offset=f<459?70*ease(f,451,461):172+6*ease(f,459,478)+32*ease(f,515,540);
  const leftWidth=left-109,videoW=mix(1920,leftWidth,expansion),scale=videoW/1920;
  const note=show(f,525,614,10);
  const seek=f>=614;
  const cursorToButton=ease(f,403,439), move=out(f,609,631);
  const target=seek?rects.seek:rects.ask;
  const cx=x+(target.x+target.width*.62)*z,cy=y+(target.y+target.height*.60-offset)*z;
  const fromX=aiHot.x*scale+72*expansion,fromY=aiHot.y*scale+302*expansion;
  const pointerX=seek?cx+(1-move)*237:mix(fromX,cx,cursorToButton);
  const pointerY=seek?cy+(1-move)*197:mix(fromY,cy,cursorToButton)-93*Math.sin(cursorToButton*Math.PI);
  const desc=seek?text(7):f>=525?text(6):text(5);
  return <div style={{...fill,background:'radial-gradient(ellipse at 25% 75%,#12323b,#071522 70%)'}}>
    <div style={{...at(72*expansion,302*expansion,1920,1080),transformOrigin:'0 0',
      transform:'scale('+scale+')',overflow:'hidden',borderRadius:45*expansion,outline:'2px solid #b8fce336'}}>
      <Lesson f={f<642?Math.min(430,f):f}/>
      <div style={{...fill,background:'#030f1ce0',opacity:note}}/>
    </div>
    <div style={{...fill,opacity:expansion}}>
      <div style={{...fill,opacity:ease(f,406,415)*(1-ease(f,634,640))}}>
      <div style={{...at(80,98),...type(33,mint,600)}}>旁白 AI  /  {seek?'时间戳回看':f>=525?'自动保存':'总结流程'}</div>
      <Heading f={f-(seek?610:f>=525?524:408)} x={74} y={158} size={seek?65:71}>{desc}</Heading>
      <div style={{...at(78,954),...type(28,'#b3cbd2',500)}}>需自行配置模型  ·  演示回答</div>
      <div style={{...at(78,870),...type(34,mint,600),opacity:out(f,525,539)}}>已开启自动保存  /  Markdown</div>
      </div>
      <LivePanel {...{f,x,y,w,h,z,offset}}/>
      <Filing f={f}/>
    </div>
    {f<399&&<CursorToAI f={f}/>}
    <Pointer f={f} click={seek?634:447} x={pointerX} y={pointerY} size={74} turn={-10}
      opacity={seek?show(f,614,645,6):f<399?0:1-ease(f,449,458)}/>
    {f>=632&&<div style={{...at(cx-1100,cy-1100,2200,2200),background:mint,borderRadius:'50%',
      transform:'scale('+ease(f,632,650)+')',opacity:.5*pulse(f,632,19)}}/>}
  </div>;
}
