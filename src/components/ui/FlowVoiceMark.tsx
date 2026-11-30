'use client';

import React, { useEffect, useRef, useState } from 'react';

interface FlowVoiceMarkProps {
  className?: string;
  height?: number;
}

export default function FlowVoiceMark({ className = '', height = 36 }: FlowVoiceMarkProps) {
  const [phase, setPhase] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Continuous fluid audio traveling flow
  useEffect(() => {
    let animId: number;
    let lastTime = performance.now();

    const loop = (currentTime: number) => {
      const dt = (currentTime - lastTime) / 1000;
      lastTime = currentTime;
      // Fluid phase propagation representing live sound streaming through
      setPhase((prev) => (prev + dt * 4.5) % (Math.PI * 2));
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, []);

  // 7 sleek bars inspired by the Wispr Flow audio logo
  const barCount = 7;
  const restingHeights = [0.95, 0.42, 0.72, 0.38, 0.85, 0.45, 0.95];

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setHoverIndex(Math.floor(ratio * barCount));
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setHoverIndex(null);
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer select-none py-1 transition-all duration-300 ${
        isHovered ? 'scale-110' : 'scale-100'
      } ${className}`}
      style={{ height: `${height}px` }}
      title="Interactive Voice Wave"
    >
      {restingHeights.map((base, i) => {
        // Traveling flow wave (rippling from left to right)
        const travelingWave = Math.sin(phase - i * 0.95);
        // Base dynamic calculation: traveling flow wave modulation
        const flowFactor = 0.55 + 0.45 * Math.abs(travelingWave);

        // Hover Effect: Bars dramatically enlarge upwards and downwards
        let hoverFactor = 1;
        if (isHovered) {
          if (hoverIndex !== null) {
            const dist = Math.abs(i - hoverIndex);
            // Strong enlargement around the cursor
            hoverFactor = 1.35 + Math.max(0, 1 - dist / 2.2) * 0.65;
          } else {
            hoverFactor = 1.4;
          }
        }

        // Final calculated height percentage
        const finalHeight = Math.min(
          100,
          Math.max(22, base * flowFactor * hoverFactor * 100)
        );

        return (
          <div
            key={i}
            className="flex items-center justify-center h-full transition-transform duration-100"
            style={{ width: `${Math.max(4.5, height * 0.14)}px` }}
          >
            <div
              className={`w-full rounded-full transition-all duration-100 ease-out ${
                isHovered
                  ? 'bg-black shadow-[0_0_8px_rgba(0,0,0,0.5)]'
                  : 'bg-[#1a1a1a]'
              }`}
              style={{
                height: `${finalHeight}%`,
                transform: isHovered && hoverIndex === i ? 'scaleY(1.1) scaleX(1.2)' : 'scale(1)',
              }}
            />
          </div>
        );
      })}
    </div>
  );
}
