
import React, { useState, useEffect, useCallback } from 'react';
import { nanoid } from 'nanoid';
import './App.css';
import { persistence } from './utils/persistence';
import AddSoundForm from './features/audioManager/AddSoundForm';
import SoundList from './features/audioManager/SoundList';
import DirectoryTree from './features/audioManager/DirectoryTree';
import DetailsPanel from './features/audioManager/DetailsPanel';
import PlayerBar from './features/audioManager/PlayerBar';

export interface Sound {
  id: string;
  name: string;
  fileName: string;
  url?: string;
  relativePath?: string;
  dir?: string;
  mime?: string;
  ext?: string;
  sizeBytes?: number;
  durationSec?: number;
  title?: string;
  artist?: string;
  album?: string;
  bitrateKbps?: number;
  year?: number;
  trackNumber?: number;
}

function App() {
  const [sounds, setSounds] = useState<Sound[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [currentFolder, setCurrentFolder] = useState<string>('');
  const [selectedSoundId, setSelectedSoundId] = useState<string | null>(null);
  const [hiddenDirs, setHiddenDirs] = useState<string[]>([]);

  const filteredSounds = sounds.filter(sound => {
    const matchesSearch = sound.name.toLowerCase().includes(search.toLowerCase());
    const dir = sound.dir || '';
    if (hiddenDirs.includes(dir)) return false;
    if (!currentFolder) return matchesSearch;
    return matchesSearch && (dir === currentFolder || dir.startsWith(currentFolder + '/'));
  });

  useEffect(() => {
    const loadSounds = async () => {
      try {
        const saved = await persistence.getItem('sounds');
        if (saved) {
          const loadedSounds: Omit<Sound, 'url'>[] = JSON.parse(saved);
          setSounds(loadedSounds.map(s => ({ ...s, url: undefined })));
        }
        const hidden = await persistence.getItem('hiddenDirs');
        if (hidden) setHiddenDirs(JSON.parse(hidden));
      } catch (error) {
        console.error('Failed to load sounds:', error);
      } finally {
        setIsLoading(false);
      }
    };
    loadSounds();
  }, []);

  useEffect(() => {
    if (!isLoading) {
      const saveSounds = async () => {
        try {
          const serializableSounds = sounds.map(({ url, ...sound }) => sound);
          await persistence.setItem('sounds', JSON.stringify(serializableSounds));
        } catch (error) {
          console.error('Failed to save sounds:', error);
        }
      };
      saveSounds();
    }
  }, [sounds, isLoading]);

  const addSound = useCallback(async (name: string, url: string, fileName: string, relativePath?: string, meta?: { mime?: string; sizeBytes?: number; durationSec?: number; ext?: string; title?: string; artist?: string; album?: string; bitrateKbps?: number; year?: number; trackNumber?: number }) => {
    const normalizedRelativePath = relativePath ? relativePath.replace(/\\/g, '/') : undefined;
    const dir = normalizedRelativePath ? normalizedRelativePath.replace(/\/[^/]*$/, '').replace(/\/$/, '') : '';
    const newSound: Sound = {
      id: nanoid(),
      name,
      fileName,
      url,
      relativePath: normalizedRelativePath,
      dir,
      mime: meta?.mime,
      sizeBytes: meta?.sizeBytes,
      durationSec: meta?.durationSec,
      ext: meta?.ext,
      bitrateKbps: meta?.bitrateKbps,
      year: meta?.year,
      trackNumber: meta?.trackNumber,
      title: meta?.title,
      artist: meta?.artist,
      album: meta?.album,
    };
    setSounds(prev => [...prev, newSound]);
    try {
      const resp = await fetch(url);
      const blob = await resp.blob();
      await persistence.setBlob(`sound:${newSound.id}`, blob);
    } catch {}
  }, []);

  const removeSound = useCallback((id: string) => {
    const soundToRemove = sounds.find(s => s.id === id);
    if (soundToRemove?.url && soundToRemove.url.startsWith('blob:')) {
      URL.revokeObjectURL(soundToRemove.url);
    }
    setSounds(prev => prev.filter(sound => sound.id !== id));
  }, [sounds]);

  const updateSoundUrl = useCallback((id: string, url: string) => {
    setSounds(prev => prev.map(sound => 
      sound.id === id ? { ...sound, url } : sound
    ));
  }, []);

  const selectedSound = selectedSoundId ? sounds.find(s => s.id === selectedSoundId) || null : null;
  const currentList = filteredSounds;
  const currentIndex = selectedSound ? currentList.findIndex(s => s.id === selectedSound.id) : -1;
  const selectByIndex = (idx: number) => {
    if (idx >= 0 && idx < currentList.length) setSelectedSoundId(currentList[idx].id);
  };
  const handlePrev = () => {
    if (currentIndex === -1) return;
    const next = currentIndex - 1;
    if (next >= 0) selectByIndex(next);
  };
  const handleNext = (opts?: { shuffle?: boolean; loop?: boolean }) => {
    if (currentList.length === 0) return;
    if (opts?.shuffle) {
      let r = Math.floor(Math.random() * currentList.length);
      if (currentIndex !== -1 && currentList.length > 1) {
        while (r === currentIndex) r = Math.floor(Math.random() * currentList.length);
      }
      selectByIndex(r);
      return;
    }
    const next = currentIndex + 1;
    if (next < currentList.length) selectByIndex(next);
    else if (opts?.loop) selectByIndex(0);
  };
  const handleSelect = (id: string) => {
    setSelectedSoundId(id);
  };

  if (isLoading) {
    return (
      <div className="app-loading">
        <div className="spinner"></div>
        <p>Loading Audio Manager...</p>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>🎵 Local Audio Manager</h1>
        <p>Intelligently manage and quickly search your local audio files (WAV, MP3, FLAC, etc.).</p>
      </header>
      <div className="app-shell">
        <aside className="sidebar" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <DirectoryTree 
            sounds={sounds}
            currentFolder={currentFolder}
            onChangeFolder={setCurrentFolder}
            hiddenDirs={hiddenDirs}
            onToggleHidden={(dir) => {
              setHiddenDirs(prev => {
                const next = prev.includes(dir) ? prev.filter(d => d !== dir) : [...prev, dir];
                persistence.setItem('hiddenDirs', JSON.stringify(next)).catch(()=>{});
                return next;
              });
            }}
          />
          <div style={{ marginTop: 'auto' }}>
            <AddSoundForm onAdd={addSound} />
          </div>
        </aside>
        <main className="content">
          <input
            type="text"
            className="search-bar"
            placeholder={`Search sounds... (${filteredSounds.length} of ${sounds.length})`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <SoundList 
            sounds={filteredSounds} 
            onRemove={removeSound}
            onUpdateUrl={updateSoundUrl}
            search={search}
            totalSounds={sounds.length}
            onSelect={handleSelect}
            selectedId={selectedSoundId}
          />
          <div style={{ marginTop: 12 }}>
            <PlayerBar current={selectedSound} onPrev={handlePrev} onNext={handleNext} />
          </div>
        </main>
        <aside className="details">
          <DetailsPanel 
            sound={selectedSound}
            onChangeName={(id, name) => setSounds(prev => prev.map(s => s.id === id ? { ...s, name } : s))}
          />
        </aside>
      </div>
      {sounds.length === 0 && !search && (
        <div className="app-empty">
          <p>No sounds loaded yet. Browse your local files to get started!</p>
        </div>
      )}
      {search && filteredSounds.length === 0 && (
        <div className="app-empty">
          <p>No sounds match your search: "{search}". Try adjusting your query.</p>
        </div>
      )}
    </div>
  );
}

export default App;
