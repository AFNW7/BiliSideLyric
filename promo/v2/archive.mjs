import { copyFileSync, cpSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { here, dest, app, scene, assets } from './paths.mjs';

// Keep an exact snapshot, including UI captures with this recording's generated note filename.
const source=join(dest,'source');
mkdirSync(source,{recursive:true});
cpSync(here,join(source,'promo/v2'),{recursive:true});
cpSync(join(here,'../vendor/bibibobo'),join(source,'promo/vendor/bibibobo'),{recursive:true});
cpSync(scene,join(source,'motion/sidelyric-v2'),{recursive:true});
cpSync(assets,join(source,'public/sidelyric-v2'),{recursive:true});
mkdirSync(join(source,'motion/disney-momo'),{recursive:true});
for(const name of ['engine.js','renderer.js'])
  copyFileSync(join(app,'motion/disney-momo',name),join(source,'motion/disney-momo',name));
copyFileSync(join(here,'README.md'),join(dest,'README.md'));
