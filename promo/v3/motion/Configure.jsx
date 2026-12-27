import React from 'react';
import {at,fill,Asset,Pointer,Brand,Streak,type,mint,ivory,mono,ease,out,mix,show,pop} from './core';
import rects from './rects.json';

const focus='#8eefd5';
function Mark({box,opacity}){
  return <div style={{...at(box.x-1,box.y-1,box.w+2,box.h+2),border:'1.6px solid '+focus,borderRadius:9,
    opacity,background:'#8ff0ce0b',boxShadow:'0 0 16px #78edc733'}}/>;
}
function TypeIn({f,a,b,x,y,w}){
  const t=Math.floor(ease(f,a,b)*w/7)*7;
  return f>b+7?null:<>
    <div style={{...at(x+t,y,Math.max(0,w-t),22),background:'#0f1923'}}/>
    <div style={{...at(x+t,y+2,1.35,17),background:mint,opacity:show(f,a,b+7,3)}}/>
  </>;
}
function SetupWindow({f,cmd}){
  const b=cmd?rects.command:rects.models;
  const filled=f>=516;
  const autoPan=ease(f,581,605);
  const detail=ease(f,680,707);
  const width=cmd?1180:1210;
  const mag=cmd?1.67+.86*detail:1.72+.54*autoPan;
  const viewY=cmd?387*detail:15*ease(f,514,531)+427*autoPan;
  const viewX=cmd?14*detail:16*autoPan;
  const x=1920-width-75,y=113,h=cmd?838:842;
  const point=(box)=>[x+(box.x+box.w*.65-viewX)*mag,y+(box.y+box.h*.56-viewY)*mag];
  const [x1,y1]=point(cmd?b.label:b.add);
  const [x2,y2]=point(cmd?b.submit:b.test);
  const [x3]=point(cmd?b.submit:b.save);
  const u=cmd?ease(f,806,834):ease(f,589,609);
  const v=cmd?0:ease(f,620,636);
  const mx=cmd?mix(x+890,x2,u):f<550?x1+238*(1-ease(f,480,504)):mix(x2,x3,v);
  const my=cmd?mix(y+366,y2,u)-39*Math.sin(u*Math.PI):f<550?y1+150*(1-ease(f,480,504)):y2+210*(1-u);
  const opacity=cmd?show(f,806,852,9):show(f,480,527,9)+show(f,594,650,10);
  const clip=cmd?'command-filled':filled?'model-filled':'model-first';
  return <>
    <div style={{...at(x,y,width,h),overflow:'hidden',background:'#17232e',borderRadius:35,
      outline:'2px solid #a5e4dc35',boxShadow:'0 26px 76px #0308148c'}}>
      <div style={{...at(-viewX*mag,-viewY*mag,b.width,b.height),transform:'scale('+mag+')',transformOrigin:'0 0'}}>
        <Asset name={clip} style={at(0,0,b.width,b.height)}/>
        {cmd?<React.Fragment>
          <Mark box={b.label} opacity={show(f,700,754)}/>
          <Mark box={b.prompt} opacity={show(f,746,842)}/>
          <Mark box={b.submit} opacity={show(f,824,856)}/>
          <TypeIn f={f} x={43} y={431} w={69} a={710} b={729}/>
          <TypeIn f={f} x={43} y={521} w={155} a={750} b={775}/>
          <TypeIn f={f} x={43} y={544} w={231} a={775} b={806}/>
        </React.Fragment>:<>
          <Mark box={b.profiles} opacity={show(f,480,504)}/>
          <Mark box={b.add} opacity={show(f,495,522)}/>
          <Mark box={b.model} opacity={show(f,518,557)}/>
          <Mark box={b.base} opacity={show(f,540,578)}/>
          <Mark box={b.key} opacity={show(f,562,591)}/>
          <Mark box={b.test} opacity={show(f,599,626)}/>
          <Mark box={b.save} opacity={show(f,623,655)}/>
          {filled&&<>
            <TypeIn f={f} a={518} b={528} x={43} y={216} w={70}/>
            <TypeIn f={f} a={521} b={540} x={378} y={216} w={104}/>
            <TypeIn f={f} a={539} b={563} x={43} y={302} w={189}/>
            <TypeIn f={f} a={562} b={579} x={43} y={387} w={151}/>
          </>}
        </>}
      </div>
      <div style={{...at(0,0,width,46),background:'linear-gradient(#16202aff,transparent)',opacity:cmd?detail:autoPan}}/>
      <div style={{...at(0,h-42,width,42),background:'linear-gradient(transparent,#16202aff)'}}/>
    </div>
    <Pointer x={mx} y={my} f={f} click={cmd?836:f<550?507:f<622?610:636} opacity={opacity} size={79}/>
  </>;
}

function Status({f}){
  const [image,a,b,w]=f>=660?['command-ok',839,870,345]:f<636?['model-ok',612,636,529]:['model-saved',638,661,521];
  return <div style={{...at(76,783,w),opacity:show(f,a,b,5),transform:'scale('+pop(f,a,8)+')',transformOrigin:'0 50%'}}>
    <Asset name={image} style={{width:w,borderRadius:22}}/></div>;
}

export function Configure({f}){
  const cmd=f>=660;
  const frame=cmd?f-660:f-480;
  const x=cmd?2:1;
  const second=f>=(cmd?750:570);
  const [first,accent]=cmd?['自定义','快捷按钮']:['自定义','AI 模型'];
  const [one,two]=cmd?second?['拆成三步，标上时间，','再提醒我哪儿容易错。']:['给自己加个按钮，','叫动作拆解。']:
    second?['填好地址和密钥，','测试，再保存。']:['用哪个模型，','我来选。'];
  const tween=out(frame,0,14);
  const open=cmd?show(f,658,873,10):show(f,474,662,9);
  return <div style={{...fill,background:'radial-gradient(ellipse at 22% 78%,#113338,#071522 67%)'}}>
    <div style={{...fill,opacity:open,transform:'translateY('+(1-tween)*22+'px)'}}>
      <Brand x={75} y={93} size={69}/>
      <div style={{...at(80,248),...type(31,mint,600),...mono,letterSpacing:1.1}}>0{x} / 03</div>
      <div style={{...at(71,313),...type(99,ivory)}}>{first}</div>
      <div style={{...at(71,439),...type(102,mint)}}>{accent}</div>
      <Streak x={79} y={567} w={cmd?402:354} p={out(frame,7,26)} color={mint}/>
      <div style={{...at(78,628),...type(cmd&&second?46:51,ivory,650),lineHeight:1.48,
        opacity:second?out(f,cmd?750:570,8+(cmd?750:570)):1}}>
        {one}<br/>{two}
      </div>
      {!cmd&&<div style={{...at(81,777),...type(39,mint,700),opacity:show(f,486,570,8)}}>
        DeepSeek <span style={{opacity:out(f,512,529)}}> → OpenAI</span>
      </div>}
      <div style={{...at(80,904),...type(cmd?28:27,'#c1d8da',500),lineHeight:1.52}}>
        {cmd?'快捷指令  /  按钮名称 + 预设提示词':<>支持 OpenAI Chat Completions 兼容接口<br/>演示配置  ·  请使用自己的 API Key</>}
      </div>
      <SetupWindow f={f} cmd={cmd}/>
      <Status f={f}/>
    </div>
  </div>;
}
