'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { cn } from '@/lib/utils';
import type { Locale } from '@/types';

interface Trailer {
  id: string;
  title: string;
  youtubeId: string;
  duration: number; // seconds
  releaseDate: string;
  description: string;
}

interface Annotation {
  id: string;
  time: number;
  x: number;
  y: number;
  label: string;
  type: 'easter_egg' | 'character' | 'location' | 'vehicle' | 'detail';
}

const TRAILERS: Trailer[] = [
  {
    id: 'trailer1',
    title: 'GTA VI — Trailer 1 (December 2023)',
    youtubeId: 'QdBZExpgErs',
    duration: 91,
    releaseDate: '2023-12-05',
    description: 'The first official trailer for GTA VI, introducing Lucia and Jason in Vice City.',
  },
  {
    id: 'trailer2',
    title: 'GTA VI — Trailer 2 (May 2025)',
    youtubeId: 'w2y4fzCCVek',
    duration: 180,
    releaseDate: '2025-05-06',
    description: 'The second official trailer with extended gameplay and story reveals.',
  },
];

const ANNOTATION_TYPES: { key: Annotation['type']; label: string; color: string; emoji: string }[] = [
  { key: 'easter_egg', label: 'Easter Egg', color: '#ffd37a', emoji: '🥚' },
  { key: 'character',  label: 'Character',  color: '#5df2ff', emoji: '👤' },
  { key: 'location',  label: 'Location',   color: '#22c55e', emoji: '📍' },
  { key: 'vehicle',   label: 'Vehicle',    color: '#ff7d66', emoji: '🚗' },
  { key: 'detail',    label: 'Detail',     color: '#a78bfa', emoji: '🔍' },
];

interface Props {
  locale: Locale;
}

export default function TrailerAnalyzer({ locale }: Props) {
  const [activeTrailer, setActiveTrailer] = useState(TRAILERS[0]);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [addingAnnotation, setAddingAnnotation] = useState(false);
  const [pendingAnnotation, setPendingAnnotation] = useState<Partial<Annotation> | null>(null);
  const [selectedAnnotation, setSelectedAnnotation] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const panStart = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  const forumBase = locale === 'es' ? 'foro' : 'forum';

  function formatTime(secs: number) {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  function handleContainerClick(e: React.MouseEvent<HTMLDivElement>) {
    if (!addingAnnotation || !pendingAnnotation) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setPendingAnnotation(prev => ({ ...prev, x, y }));
  }

  function saveAnnotation() {
    if (!pendingAnnotation?.label || pendingAnnotation.x === undefined || pendingAnnotation.y === undefined) return;
    const annotation: Annotation = {
      id: crypto.randomUUID(),
      time: currentTime,
      x: pendingAnnotation.x,
      y: pendingAnnotation.y,
      label: pendingAnnotation.label,
      type: (pendingAnnotation.type as Annotation['type']) ?? 'detail',
    };
    setAnnotations(prev => [...prev, annotation]);
    setPendingAnnotation(null);
    setAddingAnnotation(false);
  }

  function deleteAnnotation(id: string) {
    setAnnotations(prev => prev.filter(a => a.id !== id));
    setSelectedAnnotation(null);
  }

  const visibleAnnotations = annotations.filter(a => Math.abs(a.time - currentTime) < 3);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      {/* Main viewer */}
      <div className="xl:col-span-2 space-y-4">
        {/* Trailer selector */}
        <div className="flex gap-2 flex-wrap">
          {TRAILERS.map(trailer => (
            <button
              key={trailer.id}
              onClick={() => { setActiveTrailer(trailer); setCurrentTime(0); }}
              className={cn(
                'px-4 py-2 rounded-full text-sm font-mono tracking-wider border transition-all',
                activeTrailer.id === trailer.id
                  ? 'bg-neon-yellow/10 border-neon-yellow/40 text-neon-yellow'
                  : 'border-white/10 text-ink-muted hover:border-white/20',
              )}
            >
              {trailer.id === 'trailer1' ? '🎬 Trailer 1' : '🎬 Trailer 2'}
            </button>
          ))}
        </div>

        {/* Video container */}
        <div
          ref={containerRef}
          className="relative rounded-2xl overflow-hidden aspect-video bg-bg-deep border border-white/10 cursor-crosshair"
          onClick={handleContainerClick}
          style={{ transform: `scale(${zoom}) translate(${pan.x}px, ${pan.y}px)`, transition: isPanning ? 'none' : 'transform 0.2s' }}
        >
          <iframe
            src={`https://www.youtube.com/embed/${activeTrailer.youtubeId}?enablejsapi=1&modestbranding=1&rel=0`}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            title={activeTrailer.title}
          />

          {/* Annotation pins */}
          {visibleAnnotations.map(ann => {
            const typeInfo = ANNOTATION_TYPES.find(t => t.key === ann.type) ?? ANNOTATION_TYPES[4];
            return (
              <button
                key={ann.id}
                onClick={e => { e.stopPropagation(); setSelectedAnnotation(ann.id); }}
                className="absolute -translate-x-1/2 -translate-y-1/2 z-10 group"
                style={{ left: `${ann.x}%`, top: `${ann.y}%` }}
                title={ann.label}
              >
                <span
                  className="w-6 h-6 rounded-full border-2 flex items-center justify-center text-xs animate-pulse"
                  style={{ backgroundColor: `${typeInfo.color}30`, borderColor: typeInfo.color }}
                >
                  {typeInfo.emoji}
                </span>
                <span
                  className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 whitespace-nowrap text-[0.65rem] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
                  style={{ backgroundColor: typeInfo.color, color: '#08131a' }}
                >
                  {ann.label}
                </span>
              </button>
            );
          })}

          {/* Pending annotation crosshair */}
          {addingAnnotation && pendingAnnotation?.x !== undefined && (
            <div
              className="absolute -translate-x-1/2 -translate-y-1/2 z-20 w-6 h-6 rounded-full border-2 border-neon-cyan bg-neon-cyan/20"
              style={{ left: `${pendingAnnotation.x}%`, top: `${pendingAnnotation.y}%` }}
            />
          )}
        </div>

        {/* Scrubber */}
        <div className="glass rounded-xl border border-white/10 p-4">
          <div className="flex items-center gap-3 mb-3">
            <span className="font-mono text-sm text-neon-cyan tabular-nums">{formatTime(currentTime)}</span>
            <input
              type="range"
              min={0}
              max={activeTrailer.duration}
              value={currentTime}
              onChange={e => setCurrentTime(parseFloat(e.target.value))}
              className="flex-1 h-2 rounded-full appearance-none bg-white/10 accent-neon-yellow cursor-pointer"
            />
            <span className="font-mono text-sm text-ink-muted tabular-nums">{formatTime(activeTrailer.duration)}</span>
          </div>

          {/* Timeline markers */}
          <div className="relative h-6 bg-white/4 rounded-full overflow-hidden">
            {annotations.map(ann => {
              const typeInfo = ANNOTATION_TYPES.find(t => t.key === ann.type) ?? ANNOTATION_TYPES[4];
              return (
                <button
                  key={ann.id}
                  onClick={() => setCurrentTime(ann.time)}
                  className="absolute top-0 bottom-0 w-1 rounded-full cursor-pointer hover:w-2 transition-all"
                  style={{
                    left: `${(ann.time / activeTrailer.duration) * 100}%`,
                    backgroundColor: typeInfo.color,
                  }}
                  title={`${formatTime(ann.time)} — ${ann.label}`}
                />
              );
            })}
            {/* Current position */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-neon-cyan"
              style={{ left: `${(currentTime / activeTrailer.duration) * 100}%` }}
            />
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={() => { setAddingAnnotation(!addingAnnotation); setPendingAnnotation(addingAnnotation ? null : { type: 'detail' }); }}
            className={cn(
              'btn-ghost text-sm px-4 py-2',
              addingAnnotation && 'border-neon-cyan/60 text-neon-cyan bg-neon-cyan/8'
            )}
          >
            {addingAnnotation ? '✕ Cancel' : '📍 Add Annotation'}
          </button>
          <button onClick={() => setZoom(z => Math.min(3, z + 0.25))} className="btn-ghost text-sm px-3 py-2">🔍+</button>
          <button onClick={() => setZoom(z => Math.max(1, z - 0.25))} className="btn-ghost text-sm px-3 py-2">🔍−</button>
          <button onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }} className="text-xs text-ink-muted hover:text-neon-cyan transition-colors">Reset View</button>
          <span className="text-xs text-ink-muted ml-auto">Zoom: {zoom.toFixed(2)}x</span>
        </div>

        {/* Add annotation form */}
        {addingAnnotation && (
          <div className="glass rounded-xl border border-neon-cyan/20 p-4 space-y-3">
            <p className="text-sm text-ink-muted">
              {pendingAnnotation?.x !== undefined ? '✅ Position set. Fill in the details:' : '👆 Click on the video to place your annotation.'}
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-mono text-ink-muted mb-1">Type</label>
                <select
                  value={pendingAnnotation?.type ?? 'detail'}
                  onChange={e => setPendingAnnotation(prev => ({ ...prev, type: e.target.value as Annotation['type'] }))}
                  className="w-full bg-bg-card border border-white/10 rounded-lg px-3 py-2 text-sm text-ink focus:outline-none focus:border-neon-cyan/60"
                >
                  {ANNOTATION_TYPES.map(t => (
                    <option key={t.key} value={t.key}>{t.emoji} {t.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-mono text-ink-muted mb-1">Label</label>
                <input
                  type="text"
                  value={pendingAnnotation?.label ?? ''}
                  onChange={e => setPendingAnnotation(prev => ({ ...prev, label: e.target.value }))}
                  maxLength={80}
                  placeholder="What did you find?"
                  className="w-full bg-bg-card border border-white/10 rounded-lg px-3 py-2 text-sm text-ink focus:outline-none focus:border-neon-cyan/60"
                />
              </div>
            </div>
            <button
              onClick={saveAnnotation}
              disabled={!pendingAnnotation?.label || pendingAnnotation.x === undefined}
              className="btn-neon text-sm py-2 px-5"
            >
              Save Annotation
            </button>
          </div>
        )}
      </div>

      {/* Sidebar */}
      <aside className="space-y-5">
        {/* Trailer info */}
        <div className="glass rounded-xl border border-white/8 p-5">
          <h2 className="font-display text-lg tracking-wide text-neon-yellow mb-2">{activeTrailer.title}</h2>
          <p className="text-sm text-ink-muted mb-3">{activeTrailer.description}</p>
          <div className="text-xs text-ink-muted">Released {activeTrailer.releaseDate}</div>
        </div>

        {/* Annotations list */}
        <div className="glass rounded-xl border border-white/8 p-5">
          <h3 className="font-display text-lg tracking-wide text-neon-cyan mb-4">
            Your Annotations ({annotations.length})
          </h3>
          {annotations.length > 0 ? (
            <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
              {annotations.map(ann => {
                const typeInfo = ANNOTATION_TYPES.find(t => t.key === ann.type) ?? ANNOTATION_TYPES[4];
                return (
                  <div
                    key={ann.id}
                    className={cn(
                      'flex items-center gap-2 p-2.5 rounded-lg border border-white/6 cursor-pointer transition-colors',
                      selectedAnnotation === ann.id ? 'border-neon-cyan/40 bg-neon-cyan/5' : 'hover:border-white/12',
                    )}
                    onClick={() => { setCurrentTime(ann.time); setSelectedAnnotation(ann.id); }}
                  >
                    <span className="text-base shrink-0">{typeInfo.emoji}</span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-ink truncate">{ann.label}</div>
                      <div className="text-[0.6rem] text-ink-muted" style={{ color: typeInfo.color }}>
                        {typeInfo.label} · {formatTime(ann.time)}
                      </div>
                    </div>
                    <button
                      onClick={e => { e.stopPropagation(); deleteAnnotation(ann.id); }}
                      className="text-xs text-ink-muted hover:text-red-400 transition-colors shrink-0"
                    >
                      ×
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-ink-muted text-center py-3">
              No annotations yet. Click "Add Annotation" to start tagging the trailer.
            </p>
          )}
        </div>

        {/* Discussion link */}
        <div className="glass rounded-xl border border-neon-yellow/20 p-5 text-center">
          <h3 className="font-display text-lg text-neon-yellow mb-2">Discuss Your Finds</h3>
          <p className="text-sm text-ink-muted mb-3">Share your trailer discoveries with the community forum.</p>
          <a href={`/${locale}/${forumBase}/general`} className="btn-neon text-sm py-2 block">
            Open Forum Discussion
          </a>
        </div>

        {/* Tips */}
        <div className="glass rounded-xl border border-white/8 p-5">
          <h3 className="font-mono text-sm tracking-widest text-ink-muted uppercase mb-3">Tips</h3>
          <ul className="space-y-1.5 text-xs text-ink-muted">
            <li>🎬 Use the scrubber to jump to any moment</li>
            <li>📍 Click "Add Annotation" then click on the video</li>
            <li>🔍 Use zoom controls to inspect details</li>
            <li>🏷️ Timeline shows all your annotation markers</li>
            <li>💬 Share findings in the forum!</li>
          </ul>
        </div>
      </aside>
    </div>
  );
}
