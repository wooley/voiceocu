
import React, { useState, useRef } from 'react';
import { parseBlob } from 'music-metadata-browser';
import './AddSoundForm.css';

interface AddSoundFormProps {
  onAdd: (name: string, url: string, fileName: string, relativePath?: string, meta?: { mime?: string; sizeBytes?: number; durationSec?: number; ext?: string; title?: string; artist?: string; album?: string; bitrateKbps?: number; year?: number; trackNumber?: number }) => void;
}

function AddSoundForm({ onAdd }: AddSoundFormProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [progress, setProgress] = useState<{done: number; total: number}>({ done: 0, total: 0 });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const SUPPORTED_EXT = new Set(['wav', 'mp3', 'flac', 'ogg', 'm4a', 'aac', 'wma']);
  const getExt = (name: string) => name.toLowerCase().split('.').pop() || '';

  const getDurationWithTimeout = async (url: string, mime: string): Promise<number | undefined> => {
    try {
      const a = document.createElement('audio');
      if (!a.canPlayType) return undefined;
      const basic = mime && a.canPlayType(mime);
      if (!basic) return undefined; // browser不支持则跳过
      a.src = url;
      return await Promise.race<number | undefined>([
        new Promise<number>((resolve) => {
          a.onloadedmetadata = () => resolve(a.duration || 0);
          a.onerror = () => resolve(undefined);
        }),
        new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), 1500)),
      ]);
    } catch {
      return undefined;
    }
  };

  async function processInBatches<T>(items: T[], concurrency: number, worker: (item: T, idx: number) => Promise<void>) {
    setProgress({ done: 0, total: items.length });
    let idx = 0; let active = 0; let done = 0;
    return new Promise<void>((resolve) => {
      const next = () => {
        while (active < concurrency && idx < items.length) {
          const cur = idx; const item = items[idx++];
          active++;
          worker(item, cur).finally(() => {
            active--; done++; setProgress({ done, total: items.length });
            if (done === items.length) resolve(); else next();
          });
        }
      };
      next();
    });
  }

  const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setIsAdding(true);
    let addedCount = 0;

    await processInBatches(files, 6, async (file) => {
      const ext = getExt(file.name);
      const isLikelyAudio = file.type.startsWith('audio/') || SUPPORTED_EXT.has(ext);
      if (!isLikelyAudio) return;
      const soundName = file.name.replace(/\.[^/.]+$/, '');
      const blobUrl = URL.createObjectURL(file);
      const durationSec = SUPPORTED_EXT.has(ext) ? await getDurationWithTimeout(blobUrl, file.type) : undefined;
      let title: string | undefined, artist: string | undefined, album: string | undefined;
      let bitrateKbps: number | undefined, year: number | undefined, trackNumber: number | undefined;
      try {
        const metadata = await Promise.race([
          parseBlob(file, { duration: false }),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500)),
        ]);
        if (metadata) {
          const mm: any = metadata;
          const c = mm.common || {};
          const f = mm.format || {};
          title = c.title;
          artist = Array.isArray(c.artist) ? c.artist.join(', ') : c.artist;
          album = c.album;
          year = c.year;
          trackNumber = typeof c.track === 'object' ? c.track.no : c.track;
          bitrateKbps = f.bitrate ? Math.round((f.bitrate as number) / 1000) : undefined;
        }
      } catch {}
      onAdd(title || soundName, blobUrl, file.name, undefined, { mime: file.type, sizeBytes: file.size, durationSec, ext, title, artist, album, bitrateKbps, year, trackNumber });
      addedCount++;
    });

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    console.log(`Added ${addedCount} audio files.`);
    setIsAdding(false);
    setProgress({ done: 0, total: 0 });
  };

  const handleDirectory = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setIsAdding(true);
    let addedCount = 0;

    await processInBatches(files, 6, async (file) => {
      const ext = getExt(file.name);
      const isLikelyAudio = file.type.startsWith('audio/') || SUPPORTED_EXT.has(ext);
      if (!isLikelyAudio) return;
      const rel = (file as any).webkitRelativePath as string | undefined;
      const normalizedRel = rel ? rel.replace(/\\/g, '/') : undefined;
      const soundName = normalizedRel
        ? normalizedRel.replace(/^.*\//, '').replace(/\.[^/.]+$/, '')
        : file.name.replace(/\.[^/.]+$/, '');
      const blobUrl = URL.createObjectURL(file);
      const durationSec = SUPPORTED_EXT.has(ext) ? await getDurationWithTimeout(blobUrl, file.type) : undefined;
      let title: string | undefined, artist: string | undefined, album: string | undefined;
      let bitrateKbps: number | undefined, year: number | undefined, trackNumber: number | undefined;
      try {
        const metadata = await Promise.race([
          parseBlob(file, { duration: false }),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500)),
        ]);
        if (metadata) {
          const mm: any = metadata;
          const c = mm.common || {};
          const f = mm.format || {};
          title = c.title;
          artist = Array.isArray(c.artist) ? c.artist.join(', ') : c.artist;
          album = c.album;
          year = c.year;
          trackNumber = typeof c.track === 'object' ? c.track.no : c.track;
          bitrateKbps = f.bitrate ? Math.round((f.bitrate as number) / 1000) : undefined;
        }
      } catch {}
      onAdd(title || soundName, blobUrl, file.name, normalizedRel, { mime: file.type, sizeBytes: file.size, durationSec, ext, title, artist, album, bitrateKbps, year, trackNumber });
      addedCount++;
    });

    if (folderInputRef.current) {
      folderInputRef.current.value = '';
    }

    console.log(`Added ${addedCount} audio files from directory.`);
    setIsAdding(false);
    setProgress({ done: 0, total: 0 });
  };

  const handleFolderClick = () => {
    folderInputRef.current?.click();
  };

  const bindDirectory = async () => {
    try {
      // @ts-ignore
      const dirHandle = await (window as any).showDirectoryPicker();
      await (window as any).navigator.storage?.persist?.();
      // store handle for later
      // @ts-ignore
      const { persistence } = await import('../../utils/persistence');
      await persistence.setHandle?.('boundDir', dirHandle);
      alert('Directory bound successfully. Files will be loaded on demand.');
    } catch {}
  };

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,.wav,.mp3,.flac"
        multiple
        onChange={handleFiles}
        style={{ display: 'none' }}
        disabled={isAdding}
      />
      <input
        ref={folderInputRef}
        type="file"
        // @ts-expect-error: non-standard webkitdirectory attribute supported by Chromium/Edge
        webkitdirectory=""
        // @ts-expect-error: non-standard directory attribute for some browsers
        directory=""
        accept="audio/*,.wav,.mp3,.flac"
        onChange={handleDirectory}
        style={{ display: 'none' }}
        disabled={isAdding}
      />
      <div className="add-sound-form">
        <div className="form-instructions">
          <p>Select files or import an entire folder of audio (WAV, MP3, FLAC).</p>
          <p>Files are available this session; metadata persists for quick reloading.</p>
        </div>
        <button 
          type="button" 
          className="add-button" 
          onClick={handleButtonClick}
          disabled={isAdding}
        >
          {isAdding ? 'Processing Files...' : '📁 Browse Local Audio Files'}
        </button>
        <div style={{ height: '0.75rem' }} />
        <button 
          type="button" 
          className="add-button" 
          onClick={handleFolderClick}
          disabled={isAdding}
        >
          {isAdding ? 'Processing Folder...' : '📂 Import From Folder'}
        </button>
        <div style={{ height: '0.75rem' }} />
        <button 
          type="button" 
          className="add-button" 
          onClick={bindDirectory}
          disabled={isAdding}
        >
          🔗 Bind Directory (persistent)
        </button>
        {isAdding && (
          <p className="adding-status">
            Adding your files... {progress.done}/{progress.total}
          </p>
        )}
      </div>
    </>
  );
}

export default AddSoundForm;
