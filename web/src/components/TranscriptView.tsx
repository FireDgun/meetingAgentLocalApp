import type { Transcript } from "@shared/types";

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function TranscriptView({ transcript }: { transcript: Transcript }) {
  if (!transcript.segments || transcript.segments.length === 0) {
    return (
      <div className="glass-card p-5">
        <p className="text-sm text-gray-400 whitespace-pre-line">{transcript.full_text}</p>
      </div>
    );
  }

  return (
    <div className="glass-card p-5 space-y-3 max-h-[600px] overflow-y-auto">
      {transcript.segments.map((seg, i) => (
        <div key={i} className="flex gap-3 group">
          <span className="text-xs text-gray-600 font-mono w-12 shrink-0 pt-0.5">
            {formatTime(seg.start)}
          </span>
          <div className="min-w-0">
            {seg.speaker_label && (
              <span className="text-xs font-semibold text-accent mr-2">{seg.speaker_label}</span>
            )}
            <span className="text-sm text-gray-300">{seg.text}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
