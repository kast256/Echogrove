"use client";

import { usePlayer } from "./PlayerContext";

function formatTime(seconds: number) {
  if (isNaN(seconds)) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function PlayerBar() {
  const { currentTrack, isPlaying, togglePlay, progress, duration, seek } = usePlayer();

  return (
    <div className="h-24 bg-neutral-950 border-t border-neutral-900 px-6 flex items-center justify-between z-50">
      {/* Left: Track Info */}
      <div className="flex items-center gap-4 w-1/3">
        <div className="w-14 h-14 bg-gradient-to-br from-emerald-900 to-neutral-800 rounded-md shadow-lg flex items-center justify-center">
          {currentTrack ? <svg className="w-6 h-6 text-emerald-500" fill="currentColor" viewBox="0 0 24 24"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg> : ""}
        </div>
        <div className="min-w-0">
          <div className="font-semibold text-white truncate text-sm">{currentTrack ? currentTrack.title : "Nothing playing"}</div>
          <div className="text-xs text-neutral-400 truncate mt-0.5">{currentTrack ? currentTrack.artist_name : "Select a track"}</div>
        </div>
      </div>

      {/* Center: Controls & Progress */}
      <div className="flex flex-col items-center justify-center w-1/3 gap-2">
        <div className="flex items-center gap-6">
          <button className="text-neutral-400 hover:text-white transition-colors"><svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/></svg></button>
          <button onClick={togglePlay} className="w-10 h-10 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 transition-transform">
            {isPlaying ? <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg> : <svg className="w-5 h-5 ml-1" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>}
          </button>
          <button className="text-neutral-400 hover:text-white transition-colors"><svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg></button>
        </div>
        
        <div className="w-full max-w-md flex items-center gap-2 text-xs text-neutral-500 font-mono">
          <span>{formatTime(progress)}</span>
          <div 
            className="h-1 flex-1 bg-neutral-800 rounded-full cursor-pointer relative group"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const percent = (e.clientX - rect.left) / rect.width;
              seek(percent * duration);
            }}
          >
            <div 
              className="h-full bg-emerald-500 rounded-full absolute top-0 left-0" 
              style={{ width: `${(progress / duration) * 100 || 0}%` }}
            ></div>
            <div 
              className="w-3 h-3 bg-white rounded-full absolute top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity"
              style={{ left: `calc(${(progress / duration) * 100 || 0}% - 6px)` }}
            ></div>
          </div>
          <span>{formatTime(duration)}</span>
        </div>
      </div>

      {/* Right: Volume */}
      <div className="flex items-center justify-end gap-3 w-1/3">
        <span className="text-neutral-400"><svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg></span>
        <div className="w-24 h-1 bg-neutral-800 rounded-full overflow-hidden">
          <div className="h-full bg-white w-1/2"></div>
        </div>
      </div>
    </div>
  );
}