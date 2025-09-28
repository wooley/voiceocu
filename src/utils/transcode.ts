// Dynamically import ffmpeg.wasm to avoid TS type issues and bundler path problems
let ffmpeg: any = null;
let ffmpegModule: any = null;
async function ensureFFmpeg() {
  if (!ffmpeg) {
    ffmpegModule = await import('@ffmpeg/ffmpeg');
    ffmpeg = ffmpegModule.createFFmpeg({ log: false });
    await ffmpeg.load();
  }
}

const cache: Map<string, string> = new Map();

export async function transcodeToMp3IfNeeded(inputUrl: string, ext?: string): Promise<string> {
  // If browser can play, skip
  const a = document.createElement('audio');
  if (a.canPlayType && (a.canPlayType('audio/mpeg') || a.canPlayType('audio/mp3'))) {
    if (ext && (ext.toLowerCase() === 'mp3' || ext.toLowerCase() === 'm4a' || ext.toLowerCase() === 'wav' || ext.toLowerCase() === 'ogg' || ext.toLowerCase() === 'aac')) {
      return inputUrl;
    }
  }

  // cache
  if (cache.has(inputUrl)) return cache.get(inputUrl)!;

  try {
    await ensureFFmpeg();
    const data = await ffmpegModule.fetchFile(inputUrl);
    ffmpeg.FS('writeFile', 'input', data);
    await ffmpeg.run('-i', 'input', '-acodec', 'libmp3lame', '-b:a', '192k', 'out.mp3');
    const out = ffmpeg.FS('readFile', 'out.mp3');
    const blob = new Blob([out.buffer], { type: 'audio/mpeg' });
    const url = URL.createObjectURL(blob);
    cache.set(inputUrl, url);
    return url;
  } catch (e) {
    console.error('Transcode failed, fallback to original url', e);
    return inputUrl;
  }
}


