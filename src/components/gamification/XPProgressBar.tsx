interface Props {
  pct: number;
  showLabel?: boolean;
}

export default function XPProgressBar({ pct, showLabel }: Props) {
  const clamped = Math.min(100, Math.max(0, pct));

  return (
    <div className="relative h-2.5 rounded-full overflow-hidden bg-white/6" role="progressbar" aria-valuenow={clamped} aria-valuemin={0} aria-valuemax={100} aria-label={`XP progress: ${clamped}%`}>
      <div
        className="h-full rounded-full"
        style={{
          width: `${clamped}%`,
          background: 'linear-gradient(90deg, #5df2ff 0%, #ffd37a 44%, #ff7d66 100%)',
          boxShadow: clamped > 0 ? '0 0 8px rgba(93,242,255,0.35)' : 'none',
          transition: 'width 0.8s cubic-bezier(0.22,1,0.36,1)',
          willChange: 'width',
        }}
      />
    </div>
  );
}
