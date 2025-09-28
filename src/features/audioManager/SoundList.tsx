
import React from 'react';
import SoundItem from './SoundItem';
import { Sound } from '../../App';
import './SoundList.css';

interface SoundListProps {
  sounds: Sound[];
  onRemove: (id: string) => void;
  onUpdateUrl: (id: string, url: string) => void;
  search: string;
  totalSounds: number;
  onSelect: (id: string) => void;
  selectedId: string | null;
}

function SoundList({ sounds, onRemove, onUpdateUrl, search, totalSounds, onSelect, selectedId }: SoundListProps) {
  const displayCount = search ? `${sounds.length} of ${totalSounds}` : `${sounds.length}`;
  const [page, setPage] = React.useState(1);
  const pageSize = 24;
  const totalPages = Math.max(1, Math.ceil(sounds.length / pageSize));
  const current = sounds.slice((page - 1) * pageSize, page * pageSize);
  React.useEffect(() => {
    setPage(1);
  }, [search, totalSounds, sounds]);

  return (
    <div className="sound-list">
      <h2>Your Audio Library ({displayCount})</h2>
      {current.length > 0 ? (
        <div className={`sounds-grid ${search ? 'search-mode' : ''}`}>
          {current.map(sound => (
            <div key={sound.id} onClick={() => onSelect(sound.id)} style={{ outline: sound.id === selectedId ? '2px solid #4facfe' : 'none', borderRadius: '8px' }}>
              <SoundItem 
                sound={sound} 
                onRemove={onRemove}
                onUpdateUrl={onUpdateUrl}
              />
            </div>
          ))}
        </div>
      ) : (
        <p className="no-sounds">No sounds to display. {search ? 'Try a different search.' : 'Add some files first!'}</p>
      )}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 12 }}>
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>Prev</button>
          <span style={{ color: '#9aa4b2' }}>{page} / {totalPages}</span>
          <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>Next</button>
        </div>
      )}
    </div>
  );
}

export default SoundList;
