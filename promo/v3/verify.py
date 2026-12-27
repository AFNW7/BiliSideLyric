"""Decode the delivered movie, audit image/audio continuity and make the board from encoded frames."""
import sys
import json
import hashlib
import subprocess
import re
from pathlib import Path
from PIL import Image, ImageFont, ImageDraw
import numpy as np
from imageio_ffmpeg import get_ffmpeg_exe

dest, temp = map(Path, sys.argv[1:3])
movie = dest / 'SideLyric-Promo-V3.mp4'
ff = get_ffmpeg_exe()
# Remotion's AAC can include leading/trailing packet padding. Mux the original master once.
if len(sys.argv)>3:
    mixpath = Path(sys.argv[3])/'mix.wav'
    subprocess.run([ff,'-v','error','-y','-i',temp/'visual.mp4','-i',mixpath,
                    '-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-ar','48000','-b:a','256k',
                    '-t','48','-movflags','+faststart','-metadata','title=旁白 SideLyric · 我的 AI 我来定',
                    '-metadata','artist=SideLyric',movie],check=True)
ffprobe = next(Path('node_modules/.pnpm').glob('@remotion+compositor-win32-x64-msvc@*/node_modules/@remotion/compositor-win32-x64-msvc/ffprobe.exe'))
meta = json.loads(subprocess.check_output([ffprobe, '-v','error','-show_streams','-show_format','-of','json',movie]))
video = next(s for s in meta['streams'] if s['codec_type']=='video')
audio = next(s for s in meta['streams'] if s['codec_type']=='audio')
assert (video['width'], video['height'], video['codec_name'], video['pix_fmt']) == (1920,1080,'h264','yuv420p')
assert video['r_frame_rate']=='30/1' and int(video['nb_frames'])==1440
assert audio['codec_name']=='aac' and audio['channels']==2
assert all(abs(float(s['duration'])-48)<.002 for s in (audio,video,meta['format']))
with Image.open(dest/'cover.png') as cover:
    assert cover.size==(1920,1080)
    cover.verify()
data = json.loads((dest/'timeline.json').read_text(encoding='utf8'))
srt = (dest/'captions.srt').read_text(encoding='utf8').strip().split('\n\n')
assert len(srt)==15 and [c.splitlines()[-1] for c in srt]==[s['line'] for s in data['shots']]
keys = [63,146,217,282,361,450,552,620,737,816,944,1093,1190,1230,1411]
review = Image.new('RGB',(320*6,180*15),'#051421')
cards, variations, luma, previous = {}, [], [], None
process = subprocess.Popen([ff,'-v','error','-xerror','-i',movie,'-an','-vf','scale=640:360:flags=lanczos',
                            '-pix_fmt','rgb24','-f','rawvideo','pipe:1'],stdout=subprocess.PIPE)
for i in range(1440):
    pixels = process.stdout.read(640*360*3)
    im = Image.frombytes('RGB',(640,360),pixels)
    small = np.asarray(im.convert('L').resize((128,72)),dtype=np.float32)
    luma.append(float(small.mean()))
    assert luma[-1]>4 and small.max()>15, 'blank frame '+str(i)
    if previous is not None:
        variations.append(float(abs(small-previous).mean()))
    previous = small
    if i in keys:
        cards[i]=im
    if i%16==0:
        review.paste(im.resize((320,180)),(i//16%6*320,i//16//6*180))
assert not process.stdout.read(1) and process.wait()==0
review.save(temp/'check-90.jpg',quality=94)
def decode_audio(path):
    pcm = subprocess.check_output([ff,'-v','error','-i',path,'-vn','-ac','1','-ar','44100','-f','f32le','pipe:1'])
    return np.frombuffer(pcm,dtype='<f4')[:48*44100]
mix, fish = decode_audio(movie), decode_audio(dest/'fish.wav')
assert len(mix)==len(fish)==48*44100 and np.max(np.abs(mix))<.99
correlations = []
for shot in data['shots']:
    bounds = slice(shot['voice']*1470,(shot['endFrame']-2)*1470)
    a,b=mix[bounds],fish[bounds]
    r=float(np.corrcoef(a,b)[0,1])
    assert r>.52,(shot['id'],r)
    correlations.append(round(r,3))
ebur = subprocess.run([ff,'-hide_banner','-i',movie,'-vn','-af','ebur128=peak=true','-f','null','-'],
                      capture_output=True,check=True).stderr.decode('utf8',errors='replace').split('Summary:')[-1]
loudness=float(re.search(r'I:\s+(-?[\d.]+) LUFS',ebur)[1])
peak=float(re.search(r'Peak:\s+(-?[\d.]+) dBFS',ebur)[1])
assert -21<loudness<-11 and peak<-.4

def font(size,bold=True):
    return ImageFont.truetype('C:/Windows/Fonts/'+('msyhbd.ttc' if bold else 'msyh.ttc'),size)
mint,cream,muted = '#9af2d9','#fff9ec','#abbecc'
board=Image.new('RGB',(2112,2532),'#071421')
draw=ImageDraw.Draw(board)
draw.text((62,46),'我的 AI 我来定',font=font(52),fill=cream)
draw.text((490,69),'旁白 SideLyric    /    AI 功能加长版',font=font(31),fill=mint)
draw.text((2045,77),'48 秒    ·    1080p    ·    30 FPS',font=font(25,False),fill=muted,anchor='ra')
draw.line((62,151,2048,151),fill='#204353',width=2)
for n,(key,shot) in enumerate(zip(keys,data['shots'])):
    x,y=64+n%3*672,188+n//3*466
    board.paste(cards[key],(x,y))
    start=shot['startFrame']/30
    clock=f'{int(start):02d}'+('.5' if start%1 else '')+'s'
    color='#ffaf79' if n<2 else mint
    draw.text((x+2,y+381),clock,font=font(26),fill=color)
    draw.text((x+113,y+376),shot['line'],font=font(min(32,505//len(shot['line']))),fill=cream)
board.save(dest/'storyboard.png')
report={'frames':len(luma),'seconds':video['duration'],'dimensions':'1920x1080','fps':30,'video':'H.264 yuv420p',
        'audio':'AAC stereo','audioDuration':audio['duration'],'LUFS':loudness,'dBTP':peak,
        'fishCorrelationPerShot':correlations,'previewFrames':keys,
        'largestFrameChanges':sorted(range(1,1440),key=lambda n:-variations[n-1])[:12],
        'sha256':hashlib.sha256(movie.read_bytes()).hexdigest()}
(dest/'verification.json').write_text(json.dumps(report,indent=2),encoding='utf8')
print(json.dumps(report))
