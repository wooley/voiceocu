import React, { useEffect, useRef, useState } from 'react';

interface WaveformPreviewProps {
  url?: string;
  height?: number;
  seconds?: number; // only draw first N seconds
}

function drawPeaksToCanvas(canvas: HTMLCanvasElement, audioBuffer: AudioBuffer) {
  const { width, height } = canvas;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#0b1223';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#60a5fa';
  ctx.lineWidth = 1;

  const channelData = audioBuffer.getChannelData(0);
  const samplesPerPixel = Math.max(1, Math.floor(channelData.length / width));
  ctx.beginPath();
  for (let x = 0; x < width; x++) {
    const start = x * samplesPerPixel;
    let min = 1.0;
    let max = -1.0;
    for (let i = 0; i < samplesPerPixel; i++) {
      const v = channelData[start + i] || 0;
      if (v < min) min = v;
      if (v > max) max = v;
    }
    const y1 = ((1 - max) * 0.5) * height;
    const y2 = ((1 - min) * 0.5) * height;
    ctx.moveTo(x + 0.5, y1);
    ctx.lineTo(x + 0.5, y2);
  }
  ctx.stroke();
}

const WaveformPreview: React.FC<WaveformPreviewProps> = ({ url, height = 54, seconds = 3 }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let abort = false;
    async function render() {
      if (!url || !canvasRef.current) return;
      try {
        setError(null);
        const response = await fetch(url);
        const arrayBuffer = await response.arrayBuffer();
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
        if (!abort && canvasRef.current) {
          const canvas = canvasRef.current;
          // ensure width for crisp lines
          canvas.width = canvas.clientWidth * window.devicePixelRatio;
          canvas.height = height * window.devicePixelRatio;
          canvas.style.height = `${height}px`;
          // trim to first N seconds by creating a temporary buffer view
          const sampleRate = audioBuffer.sampleRate;
          const maxSamples = Math.min(audioBuffer.length, Math.floor(sampleRate * seconds));
          const trimmed = new AudioBuffer({ length: maxSamples, numberOfChannels: audioBuffer.numberOfChannels, sampleRate });
          for (let ch = 0; ch < audioBuffer.numberOfChannels; ch++) {
            trimmed.copyToChannel(audioBuffer.getChannelData(ch).slice(0, maxSamples), ch);
          }
          drawPeaksToCanvas(canvas, trimmed);
          audioCtx.close();
        }
      } catch (e) {
        setError('waveform-failed');
      }
    }
    render();
    return () => { abort = true; };
  }, [url, height, seconds]);

  return (
    <div style={{ width: '100%' }}>
      <canvas ref={canvasRef} style={{ width: '100%', display: 'block', borderRadius: 6, background: '#0b1223' }} />
      {error && <div style={{ fontSize: 12, color: '#9aa4b2', marginTop: 4 }}>No preview</div>}
    </div>
  );
};

export default WaveformPreview;


