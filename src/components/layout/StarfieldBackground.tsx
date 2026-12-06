'use client';

import React from 'react';

// 36 lightweight stars (cut DOM/compositor cost in half while preserving night-sky feel)
const STARS = Array.from({ length: 36 }, (_, i) => {
  const x = ((i * 41.7 + 9) % 100).toFixed(2);
  const y = ((i * 59.3 + 5) % 100).toFixed(2);
  const size = i % 9 === 0 ? 2.5 : i % 3 === 0 ? 1.8 : 1.2;
  const duration = (3.5 + (i % 5) * 1.1).toFixed(1);
  const delay = ((i * 0.55) % 6).toFixed(2);
  const tint = i % 5 === 0 ? '#a5f3fc' : i % 7 === 0 ? '#c4b5fd' : '#f8fafc';
  return { id: i, x, y, size, duration, delay, tint };
});

export function StarfieldBackground() {
  return (
    <div
      aria-hidden="true"
      style={{ contain: 'strict' }}
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none"
    >
      {/* Pure radial-gradient Obsidian Aurora glows (zero GPU blur-[130px] overhead) */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(680px circle at 22% 6%, rgba(99,102,241,0.16), transparent 65%), radial-gradient(560px circle at 84% 32%, rgba(6,182,212,0.11), transparent 66%), radial-gradient(520px circle at 50% 96%, rgba(244,63,94,0.06), transparent 68%)',
        }}
      />

      {STARS.map((star) => (
        <span
          key={star.id}
          className="animate-twinkle absolute rounded-full"
          style={
            {
              left: `${star.x}%`,
              top: `${star.y}%`,
              width: `${star.size}px`,
              height: `${star.size}px`,
              backgroundColor: star.tint,
              '--twinkle-duration': `${star.duration}s`,
              '--twinkle-delay': `${star.delay}s`,
            } as React.CSSProperties
          }
        />
      ))}

      <span
        className="animate-shooting-star absolute top-[14%] right-[18%] h-[1.5px] w-28 rounded-full bg-gradient-to-l from-sky-200 via-sky-300/60 to-transparent"
        style={{ animationDelay: '2s' }}
      />
    </div>
  );
}
