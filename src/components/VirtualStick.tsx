import React, { useRef, useState, useEffect, useCallback } from 'react';
import { StickInput } from '../types/drone';

interface VirtualStickProps {
  label: string;
  subLabel: string;
  directions: {
    up: string;
    down: string;
    left: string;
    right: string;
  };
  onChange: (input: StickInput) => void;
  colorScheme?: 'teal' | 'amber';
  isTablet?: boolean;
}

export const VirtualStick: React.FC<VirtualStickProps> = ({
  label,
  subLabel,
  directions,
  onChange,
  colorScheme = 'teal',
  isTablet = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [knobPos, setKnobPos] = useState({ x: 0, y: 0 });
  const [isEngaged, setIsEngaged] = useState(false);
  const activeTouchIdRef = useRef<number | null>(null);

  // Scaled radius: Reduced by 50% for tablet landscape ergonomics
  const radius = isTablet ? 42 : 54; // Max radius in pixels (tablet 50% reduced)
  const deadzone = 0.08;

  const handlePointerDown = (clientX: number, clientY: number, touchId?: number) => {
    if (!containerRef.current) return;
    activeTouchIdRef.current = touchId !== undefined ? touchId : -1;
    setIsEngaged(true);

    try {
      if ('vibrate' in navigator) {
        navigator.vibrate(10);
      }
    } catch {
      // Haptics optional
    }

    updateStickPosition(clientX, clientY);
  };

  const updateStickPosition = useCallback(
    (clientX: number, clientY: number) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      let dx = clientX - centerX;
      let dy = clientY - centerY;

      const distance = Math.sqrt(dx * dx + dy * dy);
      if (distance > radius) {
        dx = (dx / distance) * radius;
        dy = (dy / distance) * radius;
      }

      setKnobPos({ x: dx, y: dy });

      // Normalized coordinates -1.0 to 1.0 (inverted Y so UP is positive)
      let normX = dx / radius;
      let normY = -dy / radius;

      // Apply deadzone
      if (Math.abs(normX) < deadzone) normX = 0;
      if (Math.abs(normY) < deadzone) normY = 0;

      onChange({ x: normX, y: normY });
    },
    [radius, deadzone, onChange]
  );

  const resetStick = useCallback(() => {
    activeTouchIdRef.current = null;
    setIsEngaged(false);
    setKnobPos({ x: 0, y: 0 });
    onChange({ x: 0, y: 0 });
  }, [onChange]);

  // Touch event listeners
  const onTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (activeTouchIdRef.current !== null) return;
    const touch = e.changedTouches[0];
    handlePointerDown(touch.clientX, touch.clientY, touch.identifier);
  };

  const onTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (activeTouchIdRef.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      if (touch.identifier === activeTouchIdRef.current) {
        updateStickPosition(touch.clientX, touch.clientY);
        break;
      }
    }
  };

  const onTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (activeTouchIdRef.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === activeTouchIdRef.current) {
        resetStick();
        break;
      }
    }
  };

  // Mouse event listeners for desktop
  const onMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    handlePointerDown(e.clientX, e.clientY);

    const onMouseMove = (ev: MouseEvent) => {
      updateStickPosition(ev.clientX, ev.clientY);
    };

    const onMouseUp = () => {
      resetStick();
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  // Subtle, light accent styling
  const accentBorder = colorScheme === 'teal' ? 'border-emerald-500/25' : 'border-amber-500/25';
  const knobIdleGlow =
    colorScheme === 'teal'
      ? 'bg-emerald-500/35 border-emerald-300/50 text-white'
      : 'bg-amber-500/35 border-amber-300/50 text-white';
  const knobActiveGlow =
    colorScheme === 'teal'
      ? 'bg-emerald-500/75 border-white ring-2 ring-emerald-400/50 text-white'
      : 'bg-amber-500/75 border-white ring-2 ring-amber-400/50 text-white';

  return (
    <div className="flex flex-col items-center select-none touch-control-area">
      {/* Stick Directional Base: Light & Translucent */}
      <div
        ref={containerRef}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onTouchCancel={resetStick}
        onMouseDown={onMouseDown}
        className={`relative ${
          isTablet ? 'w-24 h-24 sm:w-28 sm:h-28' : 'w-32 h-32 sm:w-36 sm:h-36'
        } rounded-full bg-slate-950/25 backdrop-blur-[2px] border ${accentBorder} flex items-center justify-center cursor-pointer shadow-lg transition-all duration-300 ${
          isEngaged
            ? 'opacity-85 sm:opacity-95 ring-2 ring-white/35 bg-slate-950/45 scale-[1.02]'
            : 'opacity-40 sm:opacity-50 hover:opacity-75'
        }`}
        style={{ touchAction: 'none' }}
      >
        {/* Direction Labels for kids/beginners: Soft and discreet (50% compact on tablet) */}
        <span
          className={`absolute ${isTablet ? 'top-1 text-[8px] sm:text-[9px]' : 'top-2 text-[10px]'} font-bold text-amber-200/75 pointer-events-none drop-shadow-sm`}
        >
          ▲ {directions.up}
        </span>
        <span
          className={`absolute ${isTablet ? 'bottom-1 text-[8px] sm:text-[9px]' : 'bottom-2 text-[10px]'} font-medium text-white/50 pointer-events-none drop-shadow-sm`}
        >
          ▼ {directions.down}
        </span>
        <span
          className={`absolute ${isTablet ? 'left-1 text-[8px] sm:text-[9px]' : 'left-2 text-[10px]'} font-medium text-white/50 pointer-events-none drop-shadow-sm`}
        >
          ◀ {directions.left}
        </span>
        <span
          className={`absolute ${isTablet ? 'right-1 text-[8px] sm:text-[9px]' : 'right-2 text-[10px]'} font-medium text-white/50 pointer-events-none drop-shadow-sm`}
        >
          {directions.right} ▶
        </span>

        {/* Center Crosshair guides */}
        <div className="absolute w-full h-[1px] bg-white/10 pointer-events-none" />
        <div className="absolute h-full w-[1px] bg-white/10 pointer-events-none" />
        <div
          className={`absolute ${
            isTablet ? 'w-12 h-12' : 'w-16 h-16'
          } rounded-full border border-white/10 pointer-events-none`}
        />

        {/* Thumb Knob: Translucent Pill (50% smaller on tablet) */}
        <div
          className={`${
            isTablet ? 'w-10 h-10 sm:w-11 sm:h-11' : 'w-13 h-13 sm:w-14 sm:h-14'
          } rounded-full ${
            isEngaged ? knobActiveGlow : knobIdleGlow
          } border backdrop-blur-sm shadow-md flex items-center justify-center font-bold text-xs pointer-events-none transition-transform duration-75`}
          style={{
            transform: `translate(${knobPos.x}px, ${knobPos.y}px)`,
          }}
        >
          <div
            className={`${
              isTablet ? 'w-2.5 h-2.5' : 'w-3.5 h-3.5'
            } rounded-full bg-white/30 ring-1 ring-white/50`}
          />
        </div>
      </div>

      {/* Stick Description Label: Subtle & clean */}
      <div className="mt-1 text-center transition-opacity duration-300 opacity-60 hover:opacity-100">
        <span
          className={`${
            isTablet ? 'text-[10px] sm:text-[11px] font-semibold' : 'text-xs font-semibold'
          } text-white/80 drop-shadow-sm`}
        >
          {label}
        </span>
        <span
          className={`${
            isTablet ? 'text-[8px] sm:text-[9px]' : 'text-[9px]'
          } block text-emerald-200/70 font-normal`}
        >
          {subLabel}
        </span>
      </div>
    </div>
  );
};
