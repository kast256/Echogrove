"use client";

import { usePlayer } from "./PlayerContext";

export function PlayButton({ track }: { track: any }) {
  const { playTrack } = usePlayer();
  
  return (
    <button 
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        playTrack(track);
      }}
      className="absolute bottom-4 right-4 w-12 h-12 rounded-full bg-emerald-600 hover:bg-emerald-500 flex items-center justify-center text-white shadow-lg opacity-0 group-hover:opacity-100 transition-opacity z-10"
    >
      ▶
    </button>
  );
}