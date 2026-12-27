import assert from 'node:assert/strict';
import {join} from 'node:path';
import {assets,timeline} from './paths.mjs';
const {custom}=timeline;

// Only form fixtures. The isolated context routes every provider request locally.
export async function recordSettings(options,rects,first){
  await options.setViewportSize({width:1000,height:1060});
  const get=sel=>options.locator(sel);
  const save=get('#profile .primary');
  const notice=text=>get('#notice').filter({hasText:text}).waitFor();
  const shot=async (root,name,selectors=[])=>{
    const box=await get(root).boundingBox();
    const meta={width:box.width,height:box.height};
    for(const id of selectors){
      const b=await get('#'+id).boundingBox();
      meta[id]={x:b.x-box.x,y:b.y-box.y,w:b.width,h:b.height};
    }
    await options.mouse.move(1,1);
    await get(root).screenshot({path:join(assets,name+'.png'),caret:'hide'});
    return meta;
  };
  await get('#key').fill('example-only-first');
  await save.click();
  await notice('模型已保存');
  await shot('#models','model-first');
  await first();
  await get('#add').click();
  await get('#name').fill(custom.profile);
  await get('#model').fill(custom.model);
  await get('#base').fill('https://api.openai.com/v1');
  await get('#key').fill('placeholder-example');
  await get('#remember').uncheck();
  await get('#key').blur();
  rects.models=await shot('#models','model-filled',['profiles','add','name','model','base','key','test']);
  const box=await get('#models').boundingBox(),b=await save.boundingBox();
  rects.models.save={x:b.x-box.x,y:b.y-box.y,w:b.width,h:b.height};
  await get('#test').click();
  await notice('连接成功');
  await shot('#notice','model-ok');
  await save.click();
  await notice('模型已保存');
  await shot('#notice','model-saved');
  assert.equal(await get('#profiles option').count(),3);
  await get('#label').fill(custom.name);
  await get('#prompt').fill(custom.prompt);
  await get('#prompt').blur();
  await get('#notice').waitFor({state:'hidden'});
  rects.command=await shot('#actions','command-filled',['list','label','prompt','submit']);
  await get('#submit').click();
  await notice('快捷指令已更新');
  await shot('#notice','command-ok');
  await get('#list').getByText(custom.name,{exact:true}).waitFor();
}
