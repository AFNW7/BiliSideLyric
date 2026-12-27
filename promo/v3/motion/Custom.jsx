import React from 'react';
import {Asset,at,fill,Brand,Pointer,type,show,out,ease,mix,mono,ivory,mint,amber,Streak} from './core';
import {Configure} from './Configure';
import {Lesson,aiHot} from './Lesson';
import rects from './rects.json';
import story from './timeline.json';

const bg='radial-gradient(ellipse at 25% 75%,#12323b,#071522 70%)';
const paper='#101720';
const Frame=({x,y,z,h,children})=>
  <div style={{...at(x,y,380*z,h),background:paper,overflow:'hidden',borderRadius:30,outline:'2px solid #b7e4f633',
    boxShadow:'0 30px 85px #01081380'}}>
    <div style={{...at(0,0,380,720),transform:'scale('+z+')',transformOrigin:'0 0'}}>{children}</div>
    <div style={{...at(0,h-45,380*z,45),background:'linear-gradient(transparent,#101720)'}}/>
  </div>;
function Ring({box,p,c=mint}){
  return <div style={{...at(box.x-2,box.y-2,box.width+4,box.height+4),border:'2px solid '+c,
    borderRadius:10,opacity:p,background:c+'12',boxShadow:'0 0 18px '+c+'55'}}/>;
}
function Intro({f}){
  const u=ease(f,394,419),x=1165+(1-u)*965,y=62,z=685/380;
  const scale=1-.45*u,k=ease(f,405,455);
  const cfg=rects.config;
  const cx=mix(aiHot.x*scale+72*u,x+(cfg.x+41)*z,k);
  const cy=mix(aiHot.y*scale+302*u,y+(cfg.y+19)*z,k)-114*Math.sin(k*Math.PI);
  return <div style={{...fill,background:bg}}>
    <div style={{...at(72*u,302*u,1920,1080),transformOrigin:'0 0',transform:'scale('+scale+')',
      overflow:'hidden',borderRadius:45*u,outline:'2px solid #b8fce336'}}>
      <Lesson f={Math.min(430,f)}/>
    </div>
    <div style={{...fill,opacity:out(f,406,420)}}>
      <div style={{...at(80,91),...type(34,mint,600)}}>旁白 AI  /  快捷指令</div>
      <div style={{...at(74,158),...type(68)}}>总结流程？<span style={{color:amber,opacity:out(f,426,437)}}>我还想看易错点。</span></div>
      <div style={{...at(76,947),...type(31,'#b3cbd2',500)}}>从「配置模型」进入 AI 设置</div>
    </div>
    <Frame {...{x,y,z,h:956}}>
      <Asset name="panel-first" style={at(0,0,380,720)}/>
      <Ring box={{x:16,y:286,width:170,height:43}} p={show(f,413,442,6)}/>
      <Ring box={cfg} p={show(f,438,479,8)}/>
    </Frame>
    <Pointer f={f} click={f<408?393:460} opacity={1-ease(f,462,477)} x={cx} y={cy} size={75}/>
    <div style={{...fill,opacity:ease(f,467,480),background:'#071522'}}/>
  </div>;
}
function Select({f}){
  const u=ease(f,870,884),x=947+(1-u)*320,y=62,z=897/380;
  const k=ease(f,911,937);
  const sel=rects.modelSelect,btn=rects.ask;
  const mx=x+z*mix(sel.x+sel.width*.94,btn.x+btn.width*.70,k);
  const my=y+z*(mix(sel.y+sel.height*.6,btn.y+btn.height*.62,k)-mix(85,110,k));
  const click=f<917?901:944;
  return <div style={{...fill,opacity:u}}>
    <Brand x={82} y={85} size={66}/>
    <div style={{...at(88,237),...type(32,mint),...mono}}>03 / 03</div>
    <div style={{...at(78,303),...type(104)}}>点一下，</div>
    <div style={{...at(78,455),...type(70,mint)}}>字幕和提示词</div>
    <div style={{...at(78,558),...type(70)}}>一起发给 AI。</div>
    <Streak x={80} y={661} w={453} p={out(f,897,923)}/>
    <div style={{...at(84,782,780),...type(41,ivory,600),opacity:out(f,897,913)}}>
      {story.custom.name}  <span style={{color:mint}}>→  OpenAI</span>
    </div>
    <div style={{...at(84,933),...type(28,'#b3cbd2',500)}}>仅在主动发送时调用  ·  演示模型</div>
    <Frame {...{x,y,z,h:956}}>
      <div style={{...at(0,59,380,661),overflow:'hidden'}}>
        <div style={at(0,-59-mix(85,110,k),380,720)}>
          <Asset name={f<902?'panel-default':'ready'} style={at(0,0,380,720)}/>
          <Ring box={sel} p={show(f,878,929,9)}/>
          <Ring box={btn} p={show(f,918,969,9)}/>
        </div>
      </div>
      <Asset name="ready" style={{...at(0,0,380,720),clipPath:'inset(0 0 661px 0)'}}/>
      <div style={{...at(0,59,380,23),background:'linear-gradient(#101720,transparent)'}}/>
    </Frame>
    <Pointer f={f} click={click} x={mx} y={my} size={73} opacity={show(f,878,957,9)}/>
    {[0,1,2].map(i=><div key={i} style={{...at(1290+i*35,938-13*Math.sin((f-i*4)*.33),16,16),background:mint,
      opacity:show(f,949,973,7),borderRadius:16}}/>)}
  </div>;
}
function Result({f}){
  const u=ease(f,962,979),v=ease(f,1055,1072),b=ease(f,1096,1125);
  const ox=947-182*u*(1-b),z=(1850-ox)/380;
  const oy=62,h=956;
  const pan=mix(155,178,ease(f,970,1001));
  const appear=out(f,970,998);
  const focus=show(f,1050,1114,12);
  return <div style={{...fill,opacity:u}}>
    <div style={{...at(80,96),...type(34,mint,600)}}>旁白 AI  /  {story.custom.name}</div>
    <div style={{...at(76,176),...type(62,ivory),opacity:appear}}>原来落地时，</div>
    <div style={{...at(76,263),...type(73,amber),opacity:out(f,1013,1031)}}>膝盖不能绷直！</div>
    <Streak x={81} y={364} w={479} color={amber} p={out(f,1032,1052)}/>
    <div style={{...at(75,439,1920,1080),transformOrigin:'0 0',transform:'scale(.318)',
      overflow:'hidden',borderRadius:62,outline:'3px solid #c8ffec38'}}>
      <Lesson f={Math.min(400,322+(f-969)*.76)} clean/>
    </div>
    <div style={{...at(78,861),...type(32,mint,600),opacity:v}}>三个动作  /  时间点  /  易错提醒</div>
    <div style={{...at(78,954),...type(28,'#b3cbd2',500)}}>需自行配置模型  ·  演示回答</div>
    <Frame x={ox} y={oy} z={z} h={h}>
      <div style={{...at(0,59,380,661),overflow:'hidden'}}>
        <div style={{...at(0,-59-pan,380,720)}}>
          <Asset name="answer" style={at(0,0,380,720)}/>
          {rects.lines.map(({top,height},i)=>{
            const t=out(f,987+25*i,1009+25*i);
            return <div key={i} style={{...at(10+357*t,top-1,357*(1-t),height+3),background:paper}}/>;
          })}
          <div style={{...at(0,454,380,120),background:paper,opacity:1-b}}/>
          <div style={{...at(0,517,380,60),background:paper}}/>
          <Ring box={{x:162,y:421,width:87,height:29}} c={amber} p={focus}/>
        </div>
      </div>
      <Asset name="ready" style={{...at(0,0,380,720),clipPath:'inset(0 0 661px 0)'}}/>
    </Frame>
  </div>;
}
export function Custom({f}){
  return <div style={{...fill,background:bg}}>
    {f<480?<Intro f={f}/>:f<870?<Configure f={f}/>:<>
      {f<982&&<div style={{...fill,opacity:1-ease(f,960,969)}}><Select f={f}/></div>}
      {f>=962&&<Result f={f}/>}
    </>}
  </div>;
}
