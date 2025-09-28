
import React from 'react';
import { Sound } from '../../App';
import './SoundItem.css';
import WaveformPreview from './WaveformPreview';

interface SoundItemProps {
  sound: Sound;
  onRemove: (id: string) => void;
  onUpdateUrl: (id: string, url: string) => void;
}

function SoundItem({ sound, onRemove, onUpdateUrl }: SoundItemProps) {
  const [needsReload, setNeedsReload] = React.useState(!sound.url);

  const openFilePicker = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'audio/*,.wav,.mp3,.flac';
    input.onchange = (e: Event) => {
      const target = e.target as HTMLInputElement;
      const file = target.files?.[0];
      if (file && (file.name === sound.fileName || confirm(`File name doesn't match. Use "${file.name}" instead?`))) {
        const newUrl = URL.createObjectURL(file);
        onUpdateUrl(sound.id, newUrl);
        setNeedsReload(false);
      }
      // Cleanup
      document.body.removeChild(input);
    };
    document.body.appendChild(input);
    input.click();
  };

  // Card no longer responsible for playback

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    onRemove(sound.id);
  };

  return (
    <div className="sound-item">
      <div style={{ position: 'relative' }}>
        <WaveformPreview url={sound.url} />
        <div style={{ position: 'absolute', top: 6, left: 6, display: 'flex', gap: 6 }}>
          {sound.ext && <span style={{ fontSize: 12, padding: '2px 6px', background: '#0f172a', border: '1px solid #2a2f37', borderRadius: 6, color: '#cbd5e1' }}>{(sound.ext || '').toUpperCase()}</span>}
          {typeof sound.durationSec === 'number' && <span style={{ fontSize: 12, padding: '2px 6px', background: '#0f172a', border: '1px solid #2a2f37', borderRadius: 6, color: '#cbd5e1' }}>{Math.round(sound.durationSec)}s</span>}
          {typeof sound.sizeBytes === 'number' && <span style={{ fontSize: 12, padding: '2px 6px', background: '#0f172a', border: '1px solid #2a2f37', borderRadius: 6, color: '#cbd5e1' }}>{(sound.sizeBytes/1024).toFixed(0)} KB</span>}
        </div>
      </div>
      <div className="sound-info">
        <h3 className="sound-name">{sound.name}</h3>
        <p className="sound-filename">File: {sound.relativePath || sound.fileName}</p>
        {needsReload && <p className="reload-hint">File needs to be reloaded for this session.</p>}
      </div>
      <div className="sound-controls">
        <button className="remove-btn" onClick={handleRemove}>🗑️ Remove</button>
      </div>
    </div>
  );
}

export default SoundItem;
