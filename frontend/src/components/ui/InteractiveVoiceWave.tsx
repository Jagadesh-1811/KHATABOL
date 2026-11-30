'use client';

import React, { useEffect, useRef, useState } from 'react';

interface VoiceWaveProps {
  className?: string;
  height?: number;
  colorMode?: 'blue' | 'black' | 'white';
}

export default function InteractiveVoiceWave({
  className = '',
  height = 90,
  colorMode = 'blue',
}: VoiceWaveProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [hoverXRatio, setHoverXRatio] = useState<number | null>(null);
  const [offset, setOffset] = useState(0);

  // Smooth continuous traveling wave motion
  useEffect(() => {
    let animId: number;
    let lastTime = performance.now();

    const loop = (currentTime: number) => {
      const dt = (currentTime - lastTime) / 1000;
      lastTime = currentTime;
      // Scrolls wave steadily across the timeline
      setOffset((prev) => (prev + dt * 0.8) % 100);
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, []);

  const barCount = 110;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setHoverXRatio(ratio);
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setHoverXRatio(null);
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`w-full flex items-center justify-between cursor-pointer select-none py-4 ${className}`}
      style={{ height: `${height}px` }}
    >
      {Array.from({ length: barCount }).map((_, i) => {
        const x = i / (barCount - 1); // 0 to 1

        // Traveling speech wave packet shape
        const packetCenter = (offset * 0.45) % 1.5 - 0.25;
        const distFromCenter = Math.abs(x - packetCenter);
        const packetEnv = Math.exp(-Math.pow(distFromCenter / 0.16, 2));

        // Periodic secondary packet
        const packetCenter2 = ((offset * 0.45) + 0.65) % 1.5 - 0.25;
        const dist2 = Math.abs(x - packetCenter2);
        const packetEnv2 = Math.exp(-Math.pow(dist2 / 0.13, 2)) * 0.55;

        // Base resting ripple
        const fineBars = Math.abs(Math.sin(i * 1.8 + offset * 3));
        const combinedPacket = Math.max(0.04, packetEnv * 0.95 + packetEnv2 * 0.6);

        // Individual bar height based on audio packet + harmonic jitter
        let baseHeight = combinedPacket * (0.6 + 0.4 * fineBars);
        baseHeight = Math.max(0.05, Math.min(1, baseHeight));

        // When hovered: enlarge the waves smoothly around mouse position
        let hoverMultiplier = 1;
        if (isHovered && hoverXRatio !== null) {
          const mouseDist = Math.abs(x - hoverXRatio);
          if (mouseDist < 0.22) {
            const spread = 1 - mouseDist / 0.22;
            hoverMultiplier = 1 + spread * 1.8; // Enlarges wave significantly on hover
          }
        }

        const finalHeightPercent = Math.min(98, Math.max(4, baseHeight * hoverMultiplier * 100));

        // Dynamic Bar Coloring based on mode
        let barColor = '';
        if (colorMode === 'black') {
          // Pure Black Wave Theme (for white background)
          if (finalHeightPercent > 55) {
            barColor = 'bg-black shadow-[0_0_10px_rgba(0,0,0,0.35)]';
          } else if (finalHeightPercent > 28) {
            barColor = 'bg-neutral-800';
          } else if (finalHeightPercent > 12) {
            barColor = 'bg-black/35';
          } else {
            barColor = 'bg-black/15';
          }
        } else if (colorMode === 'white') {
          // Pure White Wave Theme
          if (finalHeightPercent > 55) {
            barColor = 'bg-white shadow-[0_0_10px_rgba(255,255,255,0.7)]';
          } else if (finalHeightPercent > 28) {
            barColor = 'bg-white/80';
          } else if (finalHeightPercent > 12) {
            barColor = 'bg-white/40';
          } else {
            barColor = 'bg-white/15';
          }
        } else {
          // Electric Blue Theme
          if (finalHeightPercent > 55) {
            barColor = 'bg-gradient-to-t from-[#2563eb] via-[#38bdf8] to-white shadow-[0_0_8px_rgba(56,189,248,0.6)]';
          } else if (finalHeightPercent > 28) {
            barColor = 'bg-gradient-to-t from-[#1d4ed8]/80 to-[#93c5fd]';
          } else if (finalHeightPercent > 12) {
            barColor = 'bg-white/35';
          } else {
            barColor = 'bg-white/15';
          }
        }

        return (
          <div
            key={i}
            className="flex-1 flex items-center justify-center h-full px-[1px]"
          >
            <div
              className={`w-full max-w-[3px] rounded-full transition-all duration-75 ease-out ${barColor}`}
              style={{
                height: `${finalHeightPercent}%`,
              }}
            />
          </div>
        );
      })}
    </div>
  );
}
