import React, { useEffect, useRef, useState } from 'react';
import { Sound } from '../../App';
import { transcodeToMp3IfNeeded } from '../../utils/transcode';
import { persistence } from '../../utils/persistence';

interface PlayerBarProps {
  current: Sound | null;
  onPrev?: () => void;
  onNext?: (opts?: { shuffle?: boolean; loop?: boolean }) => void;
}

function formatTime(sec: number) {
  if (!isFinite(sec)) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

const PlayerBar: React.FC<PlayerBarProps> = ({ current, onPrev, onNext }) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  useEffect(() => {
    setIsPlaying(false);
    setProgress(0);
    // auto play when selection changes and has url
    if (audioRef.current && current) {
      (async () => {
        try {
          let srcUrl = current.url;
          if (!srcUrl) {
            // Try to resolve from bound directory handle
            try {
              const dir = await persistence.getHandle?.('boundDir');
              if (dir && current.relativePath) {
                const fileHandle = await dir.getFileHandle(current.relativePath);
                const file = await fileHandle.getFile();
                srcUrl = URL.createObjectURL(file);
              }
            } catch {}
          }
          if (!srcUrl) return;
          const playUrl = await transcodeToMp3IfNeeded(srcUrl, current.ext);
          audioRef.current!.src = playUrl;
          await audioRef.current!.play();
          setIsPlaying(true);
        } catch {
          setIsPlaying(false);
        }
      })();
    }
  }, [current?.id]);

  const toggle = async () => {
    if (!audioRef.current || !current?.url) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      await audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const onTimeUpdate = () => {
    if (audioRef.current) setProgress(audioRef.current.currentTime);
  };

  const onLoaded = () => {
    if (audioRef.current) setDuration(audioRef.current.duration || 0);
  };

  const seek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = parseFloat(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = v;
    }
    setProgress(v);
  };

  const [loop, setLoop] = useState(false);
  const [shuffle, setShuffle] = useState(false);

  return (
    <div style={{ position: 'fixed', left: 16, right: 16, bottom: 12, background: '#10141a', border: '1px solid #2a2f37', borderRadius: 10, padding: '0.5rem', display: 'grid', gridTemplateColumns: '1fr auto auto', gap: '0.5rem', zIndex: 1000, boxShadow: '0 6px 24px rgba(0,0,0,0.35)' }}>
      <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#cbd5e1' }}>
        {current ? current.name : 'No selection'}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button onClick={() => onPrev && onPrev()} disabled={!current?.url} style={{ padding: '0.4rem 0.8rem', background: '#0f172a', color: '#cbd5e1', border: '1px solid #2a2f37', borderRadius: 8, cursor: 'pointer' }}>⏮️</button>
        <button onClick={toggle} disabled={!current?.url} style={{ padding: '0.4rem 0.8rem', background: '#0f172a', color: '#cbd5e1', border: '1px solid #2a2f37', borderRadius: 8, cursor: 'pointer' }}>
          {isPlaying ? '⏸️' : '▶️'}
        </button>
        <button onClick={() => onNext && onNext({ shuffle, loop })} disabled={!current?.url} style={{ padding: '0.4rem 0.8rem', background: '#0f172a', color: '#cbd5e1', border: '1px solid #2a2f37', borderRadius: 8, cursor: 'pointer' }}>⏭️</button>
        <div style={{ color: '#9aa4b2', minWidth: 48, textAlign: 'right' }}>{formatTime(progress)}</div>
        <input type="range" min={0} max={duration || 0} step={0.01} value={Math.min(progress, duration || 0)} onChange={seek} style={{ width: 300 }} />
        <div style={{ color: '#9aa4b2', minWidth: 48 }}>{formatTime(duration)}</div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <button onClick={() => setLoop(v => !v)} style={{ padding: '0.2rem 0.6rem', background: loop ? '#0b1223' : '#0f172a', color: '#cbd5e1', border: '1px solid #2a2f37', borderRadius: 8 }}>⟲</button>
        <button onClick={() => setShuffle(v => !v)} style={{ padding: '0.2rem 0.6rem', background: shuffle ? '#0b1223' : '#0f172a', color: '#cbd5e1', border: '1px solid #2a2f37', borderRadius: 8 }}>🔀</button>
        <span style={{ color: '#9aa4b2' }}>Vol</span>
        <input type="range" min={0} max={1} step={0.05} value={volume} onChange={(e) => setVolume(parseFloat(e.target.value))} />
      </div>
      <audio ref={audioRef} src={current?.url || ''} onTimeUpdate={onTimeUpdate} onLoadedMetadata={onLoaded} onEnded={() => { setIsPlaying(false); onNext && onNext({ shuffle, loop }); }} />
    </div>
  );
};

export default PlayerBar;


