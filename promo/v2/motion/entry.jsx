import React from 'react';
import {AbsoluteFill, Audio, Composition, registerRoot, useCurrentFrame} from 'remotion';
import '@fontsource-variable/jetbrains-mono';
import {url,night} from './core';
import {Opening} from './Opening';
import {Lesson,CursorToAI} from './Lesson';
import {Workbench} from './SidePanel';
import {Outro} from './Outro';
import timeline from './timeline.json';

function Film(){
  const f=useCurrentFrame();
  return <AbsoluteFill style={{background:night,overflow:'hidden'}}>
    <Audio src={url('mix.wav')}/>
    {f>=231&&f<394&&<Lesson f={f}/>}
    {f<245&&<Opening f={f}/>}
    {f>=366&&f<394&&<CursorToAI f={f}/>}
    {f>=394&&f<651&&<Workbench f={f}/>}
    {f>=651&&f<720&&<Lesson f={f}/>}
    {f>=720&&<Outro f={f}/>}
  </AbsoluteFill>;
}
const Cover=()=> <Outro f={800} cover/>;
function Root(){
  const specs={width:1920,height:1080,fps:timeline.fps};
  return <>
    <Composition id="SideLyricPromo" component={Film} {...specs} durationInFrames={timeline.fps*timeline.durationSeconds}/>
    <Composition id="SideLyricCover" component={Cover} {...specs} durationInFrames={1}/>
  </>;
}
registerRoot(Root);
