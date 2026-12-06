"use client";

import { usePlayer } from "./PlayerContext";

export function PlayerBar() {
  const { currentTrack, isPlaying, togglePlay } = usePlayer();

  return (
    <div className="h-24 bg-neutral-950 border-t border-neutral-900 px-6 flex items-center justify-between z-50">
      {/* Left: Track Info */}
      <div className="flex items-center gap-4 w-1/3">
        <div className="w-14 h-14 bg-gradient-to-br from-emerald-900 to-neutral-800 rounded-md shadow-lg flex items-center justify-center">
          {currentTrack ? "💿" : ""}
        </div>
        <div className="min-w-0">
          <div className="font-semibold text-white truncate text-sm">
            {currentTrack ? currentTrack.title : "Nothing playing"}
          </div>
          <div className="text-xs text-neutral-400 truncate mt-0.5">
            {currentTrack ? currentTrack.artist_name : "Select a track"}
          </div>
        </div>
      </div>

      {/* Center: Controls */}
      <div className="flex flex-col items-center justify-center w-1/3 gap-2">
        <div className="flex items-center gap-6">
          <button className="text-neutral-400 hover:text-white transition-colors">⏮</button>
          <button 
            onClick={togglePlay}
            className="w-10 h-10 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 transition-transform"
          >
            {isPlaying ? "⏸" : "▶"}
          </button>
          <button className="text-neutral-400 hover:text-white transition-colors">⏭</button>
        </div>
        
        {/* Fake Progress Bar */}
        <div className="w-full max-w-md flex items-center gap-2 text-xs text-neutral-500 font-mono">
          <span>0:00</span>
          <div className="h-1 flex-1 bg-neutral-800 rounded-full overflow-hidden">
            <div className="h-full bg-emerald-500 w-0"></div>
          </div>
          <span>--:--</span>
        </div>
      </div>

      {/* Right: Volume */}
      <div className="flex items-center justify-end gap-3 w-1/3">
        <span className="text-neutral-400 text-sm">🔊</span>
        <div className="w-24 h-1 bg-neutral-800 rounded-full overflow-hidden">
          <div className="h-full bg-white w-1/2"></div>
        </div>
      </div>
    </div>
  );
}