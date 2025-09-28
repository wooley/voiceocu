import React, { useState, useEffect } from 'react';
import { Sound } from '../../App';

interface DetailsPanelProps {
  sound: Sound | null;
  onChangeName: (id: string, name: string) => void;
}

function DetailsPanel({ sound, onChangeName }: DetailsPanelProps) {
  const [name, setName] = useState('');

  useEffect(() => {
    setName(sound?.name || '');
  }, [sound]);

  if (!sound) {
    return <div style={{ opacity: 0.8 }}>Select an item to see details</div>;
  }

  return (
    <div>
      <h3 style={{ marginTop: 0 }}>Details</h3>
      <div style={{ display: 'grid', gap: '0.5rem' }}>
        <label>
          <span style={{ display: 'block', opacity: 0.8 }}>Name</span>
          <input 
            value={name} 
            onChange={(e) => setName(e.target.value)} 
            onBlur={() => onChangeName(sound.id, name)}
            style={{ width: '100%' }}
          />
        </label>
        <div>
          <div style={{ opacity: 0.8 }}>File Name</div>
          <div>{sound.fileName}</div>
        </div>
        {(sound.artist || sound.album) && (
          <div>
            <div style={{ opacity: 0.8 }}>Tags</div>
            <div style={{ display: 'grid', gap: 4 }}>
              {sound.artist && <div>Artist: {sound.artist}</div>}
              {sound.album && <div>Album: {sound.album}</div>}
            </div>
          </div>
        )}
        {sound.relativePath && (
          <div>
            <div style={{ opacity: 0.8 }}>Relative Path</div>
            <div>{sound.relativePath}</div>
          </div>
        )}
        {sound.dir && (
          <div>
            <div style={{ opacity: 0.8 }}>Directory</div>
            <div>{sound.dir}</div>
          </div>
        )}
        {(typeof sound.bitrateKbps === 'number' || typeof sound.year === 'number' || typeof sound.trackNumber === 'number') && (
          <div>
            <div style={{ opacity: 0.8 }}>Technical</div>
            <div style={{ display: 'grid', gap: 4 }}>
              {typeof sound.bitrateKbps === 'number' && <div>Bitrate: {sound.bitrateKbps} kbps</div>}
              {typeof sound.year === 'number' && <div>Year: {sound.year}</div>}
              {typeof sound.trackNumber === 'number' && <div>Track: {sound.trackNumber}</div>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default DetailsPanel;


