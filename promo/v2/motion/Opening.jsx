import React from 'react';
import {World,at,fill,type,mint,amber,ivory,night,mono,pop,out,show,ease,pulse,clock,
  Timebar,Rail,Pointer,Label,Rays,Logo,Streak} from './core';
import story from './timeline.json';

const scrubbing=f=>13.63-7.3*ease(f,92,105)+.7*ease(f,105,115)+12.6*ease(f,123,140)
  -1.6*ease(f,140,151)-3.6*ease(f,155,166)+.6*ease(f,166,173);
function Scrub({f,s}){
  const a=ease(f,81,95),end=ease(f,178,194);
  const width=1424*(1-a)+1550*a;
  const left=270*(1-a)+185*a;
  const py=1000-319*a;
  const h=9+12*a;
  const x=left+width*s/28;
  const side=f<125?1:-1;
  const impact=pulse(f,105,11)-pulse(f,139,12);
  const early=pop(f,95,13),late=pop(f,126,15);
  const label=show(f,90,182,8);
  return <div style={{...fill}}>
    <div style={{...fill,opacity:a,background:'linear-gradient(0deg,#05101be6,#08192622)'}}/>
    <div style={{...at(0,165,1920),textAlign:'center',opacity:label,transform:'rotate('+(-1.1+1.7*impact)+'deg)'}}>
      <span style={{display:'inline-block',...type(114),transform:'scale('+early+')',opacity:early}}>早了。</span>
      <span style={{display:'inline-block',...type(114,amber),transform:'scale('+late+')',opacity:late}}>哎，又过了！</span>
    </div>
    {[[999,387,73,109,-18],[335,450,116,108,-14],[1510,411,144,138,19],[1625,357,64,143,30]].map(([x,y,n,t,r])=>
      <div key={x} style={{...at(x,y-45*out(f,t,t+14)),...type(n,amber),opacity:show(f,t,t+36),transform:'rotate('+r+'deg) scale('+pop(f,t)+')'}}>?</div>)}
    <div style={{...fill,transform:'translate('+(end*(960-x))+'px,'+((540-py)*end+impact*8)+'px) scale('+(1-.989*end)+')',
      transformOrigin:x+'px '+py+'px'}}>
      <div style={{...fill,opacity:label}}>
        {Array.from({length:57},(_,i)=><div key={i} style={{...at(left+width*i/56,py+57,3,i%4?12:27),
          background:i===24?mint:'#fff9',opacity:i%4?.32:.72}}/>)}
        {[0,1,2,3,4,5,6,7].map(i=><div key={i} style={{...at(left+width*i/7-57,py+105,114),textAlign:'center',
          ...type(28,i===3?mint:'#bacdd6',500),...mono}}>{clock(4*i)}</div>)}
        <div style={{...at(x-103,py-144,206,90),background:amber,borderRadius:24,textAlign:'center',paddingTop:12,
          ...type(50,night),...mono,fontWeight:800,transform:'rotate('+(impact*7)+'deg)'}}>
          {clock(s)}<div style={{...at(90,74,27,27),transform:'rotate(45deg)',background:amber}}/></div>
      </div>
      <Rail x={left} y={py} w={width} s={s} tone={amber} h={h} opacity={1-end}/>
    </div>
    <Pointer f={f} click={f<119?93:f<149?124:166} opacity={show(f,78,184,8)} size={92}
      x={x+250*(1-out(f,78,92))} y={py+13+64*(1-out(f,78,92))} color={amber} turn={side*impact*13}/>
  </div>;
}

function Reveal({f}){
  const p=pop(f,186,15),move=ease(f,190,200),exit=ease(f,224,242);
  const size=194*p+1840*exit;
  const cx=960-310*move*(1-exit);
  return <div style={{...fill,overflow:'hidden',opacity:1-ease(f,232,245)}}>
    <div style={{...fill,background:'radial-gradient(ellipse at 35% 50%,#16433f,#061521 65%)',opacity:ease(f,180,191)}}/>
    {[0,1,2].map(i=>{
      const u=out(f,188+i*6,229+i*6),r=60+u*1100;
      return <div key={i} style={{...at(cx-r,540-r,2*r,2*r),borderRadius:'50%',border:'2px solid '+mint,
        background:'#87f8d10d',opacity:.52*show(f,188+i*6,243,10)*(1-u*.83)}}/>;
    })}
    <div style={{...fill,opacity:1-ease(f,224,231)}}>
      <div style={{...at(785,462),...type(114),opacity:ease(f,195,201),transform:'translateX('+((1-pop(f,194,12))*70)+'px)'}}>
        试试<span style={{color:mint}}>旁白。</span></div>
      <Streak x={1012} y={614} w={270} p={out(f,202,213)}/>
    </div>
    {size>0&&<Logo x={cx-size/2} y={540-size/2} size={size} rotate={-42*(1-p)-7+12*exit}/>}
    <div style={{...fill,background:mint,opacity:ease(f,226,235)}}/>
  </div>;
}

export function Opening({f}){
  const freeze=out(f,32,46),scrub=ease(f,79,95);
  const s=f<90?Math.min(13.63,12.3+f/24):scrubbing(f);
  const t=f<90?Math.min(1.73,.71+f*.032):Math.max(.13,Math.min(3,1.73+(s-13.63)*.8));
  const zoom=1.05+freeze*.49-scrub*.525;
  const cue=story.cues.filter(([a])=>a<=s).at(-1)[1];
  const p=pop(f,32,13),q=pop(f,42,14);
  return <div style={{...fill,background:f<230?night:'transparent',overflow:'hidden'}}>
    {f<193&&<>
      <World t={t} zoom={zoom} dx={freeze*(1-scrub)*326} dy={freeze*(1-scrub)*218}
        style={{filter:f<83?'none':'blur('+(scrub*4+8*pulse(f,93,14)+8*pulse(f,125,16))+'px)'}}/>
      <div style={{...fill,background:'linear-gradient(0deg,#05101ee0 0%,transparent 19%),linear-gradient(90deg,#04121b44,transparent 59%)'}}/>
      <div style={{...fill,opacity:1-scrub}}>
        <Label x={96} y={75} tone={amber}>B 站动画课  /  普通字幕</Label>
        <div style={{...at(0,816,1920),textAlign:'center',opacity:1-ease(f,33,44)}}>
          <span style={{...type(58,'white',650),padding:'10px 29px',background:'#030b11b8',borderRadius:12}}>{cue}</span></div>
        <div style={{...at(124,305),...type(124),opacity:p,transformOrigin:'0 60%',transform:'rotate(-3deg) scale('+p+')'}}>等下，</div>
        <div style={{...at(112,483),...type(141,amber),opacity:q,transformOrigin:'0 60%',transform:'rotate(-3deg) scale('+q+')'}}>刚才那句呢？</div>
        <Streak x={153} y={682} w={630} color={amber} p={out(f,53,67)}/>
        <Rays x={1655} y={218} a={36} f={f} size={142}/>
      </div>
      <Timebar s={s} tone={amber} paused={f>=32} opacity={1-ease(f,81,85)}/>
      {f>=84&&<Scrub f={f} s={s}/>}
      <div style={{...fill,background:ivory,opacity:.22*pulse(f,31,5)}}/>
    </>}
    {f>=180&&<Reveal f={f}/>}
  </div>;
}
