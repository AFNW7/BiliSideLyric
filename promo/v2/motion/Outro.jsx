import React from 'react';
import {at,fill,type,mono,Brand,Logo,ivory,mint,amber,World,ease,frac,Streak,Label,Rail,out,Rays} from './core';

function EndPlate({f,cover}){
  const appear=out(f,718,742);
  const h1=out(f,730,746),h2=out(f,740,757);
  const logoSize=cover?116:125;
  return <div style={{...fill,opacity:appear*ease(f,722,736),transform:'translateX('+(1-appear)*-116+'px)'}}>
    <Brand x={125} y={cover?124:139} size={logoSize}/>
    <div style={{...at(126,cover?333:341),opacity:h1,transform:'translateY('+(1-h1)*62+'px)'}}>
      <div style={type(cover?148:120)}>{cover?'刚才':'让它跳，'}</div>
      <div style={{...type(cover?180:114,cover?amber:mint),opacity:h2,transform:'translateY('+(1-h2)*40+'px)'}}>
        {cover?'那句呢？':'进度条歇会儿。'}</div>
      <Streak x={4} y={cover?419:293} w={cover?606:659} p={out(f,748,769)} color={cover?amber:mint}/>
    </div>
    <div style={{...at(133,cover?840:750),...type(cover?55:45,ivory,600),letterSpacing:1,opacity:h2}}>
      B 站侧边字幕 <span style={{color:mint}}> · </span> AI 学习笔记</div>
    {!cover&&<div style={{...at(135,855),display:'flex',alignItems:'center',gap:23,opacity:out(f,745,762)}}>
      <div style={{...type(31,'#0a2530',750),borderRadius:9,background:mint,padding:'8px 16px 10px'}}>下载</div>
      <div style={{...type(38,mint,500),...mono}}>github.com/AFNW7/BiliSideLyric</div>
    </div>}
  </div>;
}

export function Outro({f,cover=false}){
  const u=ease(f,720,747);
  const t=cover?1.679:2.78+.27*frac(f,720,839);
  return <div style={{...fill,overflow:'hidden',background:'#071625'}}>
    {cover?<World t={t} zoom={1.95} dx={352} dy={470}/>:
      <World t={t} side={1-u} zoom={1+.63*u+.053*frac(f,747,839)} dx={-155*u} dy={-55*u}/>}
    <div style={{...fill,background:'linear-gradient(90deg,#061322 4%,#071624f9 31%,#071825c9 49%,#04132400 69%)',opacity:u}}/>
    <div style={{...fill,opacity:u,background:'linear-gradient(transparent 75%, #06121cd9)'}}/>
    <EndPlate f={f} cover={cover}/>
    <Rays x={cover?1631:1735} y={cover?248:276} size={cover?158:109} f={cover?759:f} a={743} color={cover?amber:mint}/>
    {cover?<div style={{...at(1292,760),...type(53,ivory),transform:'rotate(-5deg)',background:'#061625',padding:'17px 30px',
      boxShadow:'0 10px 0 #71d5b7',borderRadius:28}}>上一句还在！</div>:
      <Rail x={135} y={985} w={1642} s={14+14*frac(f,716,839)} h={7} opacity={u}/>}
  </div>;
}
