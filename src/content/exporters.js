function clock(seconds) {
  const milliseconds = Math.max(0, Math.round(Number(seconds) * 1000));
  const hours = Math.floor(milliseconds / 3600000);
  const minutes = Math.floor((milliseconds % 3600000) / 60000);
  const secondsPart = Math.floor((milliseconds % 60000) / 1000);
  const fraction = milliseconds % 1000;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secondsPart).padStart(2, '0')},${String(fraction).padStart(3, '0')}`;
}

export function formatSRT(cues) {
  return cues.map((cue, index) => `${index + 1}\n${clock(cue.from)} --> ${clock(cue.to)}\n${cue.content}\n`).join('\n');
}

export function formatText(cues) {
  return `${cues.map(cue => cue.content).join('\n')}\n`;
}

function safeName(title) {
  return (title || 'SideLyric 字幕').replace(/[\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 100) || 'SideLyric 字幕';
}

export function downloadSubtitle(cues, title, format = 'srt') {
  if (!Array.isArray(cues) || !cues.length) throw new Error('当前没有可下载的字幕');
  const timed = format !== 'text';
  const content = timed ? formatSRT(cues) : formatText(cues);
  const extension = timed ? 'srt' : 'txt';
  const blob = new Blob([`\uFEFF${content}`], { type: `${timed ? 'application/x-subrip' : 'text/plain'};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeName(title)}.${extension}`;
  link.style.display = 'none';
  document.body.append(link);
  link.click();
  setTimeout(() => { link.remove(); URL.revokeObjectURL(url); }, 1000);
}
