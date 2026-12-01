import React, { useState, useRef, useEffect, useCallback } from 'react';
import { MissionGoal, MissionProgress, MissionTargetGuidance } from '../types/drone';
import {
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Target,
  GripHorizontal,
  LayoutGrid,
  Navigation,
  RotateCcw,
} from 'lucide-react';

export type MissionCardPosition = 'top-center' | 'top-left' | 'top-right' | 'bottom-dock' | 'custom';

interface MissionCardProps {
  mission: MissionGoal;
  progress: MissionProgress;
  totalMissions: number;
  missionIndex: number;
  onSelectMission: (index: number) => void;
  onRestartMissions?: () => void;
  hoverTimerSeconds: number;
  deviceMode?: 'phone' | 'tablet';
  targetGuidance?: MissionTargetGuidance;
  onNextMission?: () => void;
}

export const MissionCard: React.FC<MissionCardProps> = ({
  mission,
  progress,
  totalMissions,
  missionIndex,
  onSelectMission,
  onRestartMissions,
  hoverTimerSeconds,
  deviceMode = 'phone',
  targetGuidance,
  onNextMission,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [positionPreset, setPositionPreset] = useState<MissionCardPosition>('top-center');
  const [customCoord, setCustomCoord] = useState<{ x: number; y: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // 2-second auto-hide / re-show on mission change (both phone & tablet modes)
  const [isAutoHidden, setIsAutoHidden] = useState(false);
  const autoHideTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setIsAutoHidden(false);
    if (autoHideTimerRef.current) window.clearTimeout(autoHideTimerRef.current);
    // Display for 2 seconds when entering or changing mission, then auto-hide
    autoHideTimerRef.current = window.setTimeout(() => {
      setIsAutoHidden(true);
    }, 2000);

    return () => {
      if (autoHideTimerRef.current) window.clearTimeout(autoHideTimerRef.current);
    };
  }, [missionIndex]);

  const handleShowAgain = () => {
    setIsAutoHidden(false);
    if (autoHideTimerRef.current) window.clearTimeout(autoHideTimerRef.current);
    autoHideTimerRef.current = window.setTimeout(() => {
      setIsAutoHidden(true);
    }, 2500);
  };

  const cardRef = useRef<HTMLDivElement>(null);
  const dragStartRef = useRef<{ startX: number; startY: number; initialCardX: number; initialCardY: number }>({
    startX: 0,
    startY: 0,
    initialCardX: 0,
    initialCardY: 0,
  });

  // Cycle preset locations: top-center -> top-left -> top-right -> bottom-dock -> top-center
  const cyclePreset = () => {
    setCustomCoord(null);
    setPositionPreset((prev) => {
      if (prev === 'top-center') return 'top-left';
      if (prev === 'top-left') return 'top-right';
      if (prev === 'top-right') return 'bottom-dock';
      return 'top-center';
    });
  };

  const presetLabels: Record<MissionCardPosition, string> = {
    'top-center': '상단 중앙',
    'top-left': '좌측 상단',
    'top-right': '우측 상단',
    'bottom-dock': '하단 도킹',
    'custom': '자유 위치',
  };

  // Drag start handler (touch or mouse)
  const handleDragStart = (clientX: number, clientY: number) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    dragStartRef.current = {
      startX: clientX,
      startY: clientY,
      initialCardX: rect.left,
      initialCardY: rect.top,
    };
    setIsDragging(true);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Only drag from handle
    e.stopPropagation();
    handleDragStart(e.clientX, e.clientY);
  };

  // Drag move & end global listeners
  useEffect(() => {
    if (!isDragging) return;

    const handlePointerMove = (e: PointerEvent) => {
      const dx = e.clientX - dragStartRef.current.startX;
      const dy = e.clientY - dragStartRef.current.startY;

      const cardWidth = cardRef.current?.offsetWidth || 340;
      const cardHeight = cardRef.current?.offsetHeight || 80;

      // Clamp within screen boundaries
      const clampedX = Math.max(12, Math.min(window.innerWidth - cardWidth - 12, dragStartRef.current.initialCardX + dx));
      const clampedY = Math.max(50, Math.min(window.innerHeight - cardHeight - 20, dragStartRef.current.initialCardY + dy));

      setCustomCoord({ x: clampedX, y: clampedY });
      setPositionPreset('custom');
    };

    const handlePointerUp = () => {
      setIsDragging(false);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [isDragging]);

  // Compute progress label
  let progressText = '';
  let progressPercent = 0;

  if (mission.type === 'takeoff_hover') {
    const required = mission.hoverTimeRequired || 4;
    progressText = `${hoverTimerSeconds.toFixed(1)}s / ${required}s`;
    progressPercent = Math.min(100, (hoverTimerSeconds / required) * 100);
  } else if (
    mission.type === 'fly_rings' ||
    mission.type === 'slalom_wind' ||
    mission.type === 'balloon_scout' ||
    mission.type === 'night_tour'
  ) {
    const passed = progress.ringsPassed;
    const total = mission.ringsRequired || 1;
    progressText = `${passed} / ${total} 게이트`;
    progressPercent = Math.min(100, (passed / total) * 100);
  } else if (mission.type === 'food_shooting') {
    const hits = progress.ringsPassed;
    const total = mission.targetsRequired || 5;
    progressText = `${hits} / ${total} 개`;
    progressPercent = Math.min(100, (hits / total) * 100);
  } else if (mission.type === 'gift_boss_shooting') {
    const waveTotal = mission.targetsRequired || 10;
    const step = progress.ringsPassed; // 0..waveTotal for wave, waveTotal + 1 for boss defeated
    const total = waveTotal + 1;
    progressText = step < waveTotal ? `${step} / ${waveTotal} 타겟` : progress.completed ? '👑 보스 격파!' : '👑 보스전!';
    progressPercent = Math.min(100, (step / total) * 100);
  } else if (mission.type === 'precision_land') {
    progressText = progress.completed ? '착륙 성공' : '표적 접근 중';
    progressPercent = progress.completed ? 100 : 45;
  } else {
    progressText = `${progress.ringsPassed} / 3 장`;
    progressPercent = Math.min(100, (progress.ringsPassed / 3) * 100);
  }

  // Positioning style: top presets flow inside HUD top stack (never overlapping top bar!),
  // while bottom-dock and custom dragged coordinates use absolute positioning.
  let containerStyle: React.CSSProperties = {};
  let wrapperClasses = 'relative w-full flex justify-center pointer-events-none z-20';
  let cardWidthClasses = 'w-[96%] max-w-sm sm:max-w-md';

  if (customCoord && positionPreset === 'custom') {
    containerStyle = {
      position: 'absolute',
      left: `${customCoord.x}px`,
      top: `${customCoord.y}px`,
      transform: 'none',
      zIndex: 30,
    };
    wrapperClasses = 'pointer-events-auto';
    cardWidthClasses = 'w-[92vw] max-w-sm sm:max-w-md';
  } else if (positionPreset === 'top-left') {
    wrapperClasses = 'relative w-full flex justify-start pointer-events-none z-20';
  } else if (positionPreset === 'top-right') {
    wrapperClasses = 'relative w-full flex justify-end pointer-events-none z-20';
  } else if (positionPreset === 'bottom-dock') {
    wrapperClasses = 'absolute bottom-20 sm:bottom-24 left-1/2 -translate-x-1/2 w-[94%] max-w-sm sm:max-w-md flex justify-center pointer-events-none z-20';
    cardWidthClasses = 'w-full';
  }

  // When card is auto-hidden after 2 seconds (in both phone and tablet modes):
  // Render a sleek, non-intrusive floating pill row below the top bar so it NEVER overlaps device tabs
  if (isAutoHidden) {
    const isTablet = deviceMode === 'tablet';
    return (
      <div className="relative w-full flex flex-wrap items-center justify-center gap-2 z-20 pointer-events-none select-none animate-in fade-in zoom-in-95 duration-200">
        <button
          onClick={handleShowAgain}
          className={`pointer-events-auto bg-slate-950/75 hover:bg-slate-950/90 backdrop-blur-md border border-amber-300/50 rounded-full ${
            isTablet ? 'px-4 py-2 text-sm gap-2.5' : 'px-3 py-1.5 text-xs gap-2'
          } text-white shadow-xl flex items-center transition-all active:scale-95 group`}
          title="터치하여 미션 목표와 상세 안내 다시 확인하기"
        >
          <span className={`${isTablet ? 'w-2 h-2' : 'w-1.5 h-1.5'} rounded-full bg-amber-400 group-hover:animate-ping`} />
          <span className={`font-black text-amber-300 ${isTablet ? 'text-sm' : 'text-[11px]'}`}>M{missionIndex + 1}</span>
          <span className={`text-white/90 ${isTablet ? 'text-sm' : 'text-[11px]'} font-bold truncate max-w-[110px] sm:max-w-xs`}>
            {mission.title.replace(/^M\d+\.\s*/, '')}
          </span>
          {targetGuidance && (
            <div className="flex items-center gap-1.5 pl-1.5 border-l border-white/20">
              <div
                className={`${isTablet ? 'w-4.5 h-4.5' : 'w-3.5 h-3.5'} flex items-center justify-center transition-transform duration-100`}
                style={{ transform: `rotate(${targetGuidance.angleDeg}deg)` }}
              >
                <span className={`${isTablet ? 'text-xs' : 'text-[10px]'} text-amber-300 font-black`}>▲</span>
              </div>
              <span className={`${isTablet ? 'text-sm' : 'text-[11px]'} font-mono font-bold text-amber-200`}>
                {targetGuidance.distance > 0 ? `${targetGuidance.distance.toFixed(0)}m` : '도착'}
              </span>
              <span className={`${isTablet ? 'text-xs' : 'text-[10px]'} text-emerald-300 font-bold hidden xs:inline`}>
                {targetGuidance.directionText}
              </span>
            </div>
          )}
          <span className={`text-amber-200/70 ${isTablet ? 'text-xs' : 'text-[10px]'} ml-0.5`}>미션보기 ▾</span>
        </button>

        {onRestartMissions && (
          <button
            onClick={onRestartMissions}
            className={`pointer-events-auto bg-slate-950/75 hover:bg-rose-950/90 backdrop-blur-md border border-white/20 hover:border-rose-400/60 rounded-full ${
              isTablet ? 'px-3.5 py-2 text-sm gap-1.5' : 'px-2.5 py-1.5 text-[11px] gap-1'
            } text-slate-200 hover:text-white shadow-xl flex items-center transition-all active:scale-95 font-bold`}
            title="진행 중인 미션을 종료하고 M1부터 처음 다시 시작하기"
          >
            <RotateCcw className={`${isTablet ? 'w-4 h-4' : 'w-3 h-3'} text-amber-300`} />
            <span>처음부터</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className={wrapperClasses}>
      <div
        ref={cardRef}
        style={containerStyle}
        className={`${cardWidthClasses} pointer-events-auto select-none transition-shadow animate-in fade-in slide-in-from-top-2 duration-300 ${
          isDragging ? 'opacity-90 scale-[1.02] shadow-2xl ring-2 ring-amber-400' : ''
        }`}
      >
        <div className="bg-slate-950/85 backdrop-blur-md border border-amber-300/40 rounded-2xl px-3 py-2 text-white shadow-xl transition-all [word-break:keep-all]">
        {/* Main Row: Drag Handle, Badge, Title & Compact Progress */}
        <div className="flex items-center justify-between gap-1.5">
          {/* Left: Drag Handle, Mission Pill & Title */}
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            {/* Drag Handle (Touch & Mouse Draggable) */}
            <div
              onPointerDown={handlePointerDown}
              className="cursor-grab active:cursor-grabbing p-1 -ml-1 text-slate-400 hover:text-amber-300 touch-none flex items-center justify-center rounded-lg hover:bg-white/10 transition-colors"
              title="터치 또는 마우스로 드래그하여 원하는 위치로 자유롭게 이동"
            >
              <GripHorizontal className="w-4 h-4" />
            </div>

            <span className="shrink-0 bg-amber-400 text-slate-950 font-black text-[11px] px-1.5 py-0.5 rounded-md shadow-sm">
              M{missionIndex + 1}
            </span>

            {progress.completed ? (
              <span className="shrink-0 flex items-center gap-0.5 text-[11px] font-extrabold text-emerald-400 bg-emerald-500/20 px-1.5 py-0.5 rounded-md border border-emerald-400/40">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" /> 완료
              </span>
            ) : null}

            <h3 className="text-xs sm:text-sm font-black text-white truncate drop-shadow">
              {mission.title.replace(/^M\d+\.\s*/, '')}
            </h3>
          </div>

          {/* Right: Progress & Controls */}
          <div className="flex items-center gap-1 shrink-0">
            {/* Numeric Progress Pill */}
            <div className="bg-slate-900 border border-white/20 rounded-lg px-2 py-0.5 text-right">
              <span className="text-[11px] font-mono font-black text-emerald-300 tabular-nums">
                {progressText}
              </span>
            </div>

            {/* Quick Position Preset Switcher */}
            <button
              onClick={cyclePreset}
              className={`${deviceMode === 'tablet' ? 'p-1.5' : 'p-1'} rounded-md text-amber-300 hover:text-white hover:bg-white/10 transition-colors flex items-center gap-0.5`}
              title={`현재 위치: ${presetLabels[positionPreset]} (클릭하여 상단/좌/우/하단으로 변경)`}
            >
              <LayoutGrid className={deviceMode === 'tablet' ? 'w-4.5 h-4.5' : 'w-3.5 h-3.5'} />
            </button>

            {/* Prev / Next mission buttons */}
            <button
              onClick={() => onSelectMission(Math.max(0, missionIndex - 1))}
              disabled={missionIndex === 0}
              className={`${deviceMode === 'tablet' ? 'p-1.5' : 'p-1'} rounded-md text-slate-300 hover:text-white hover:bg-white/10 disabled:opacity-25 disabled:pointer-events-none transition-colors`}
              title="이전 미션"
            >
              <ChevronLeft className={deviceMode === 'tablet' ? 'w-4.5 h-4.5' : 'w-3.5 h-3.5'} />
            </button>
            <button
              onClick={() => onSelectMission(Math.min(totalMissions - 1, missionIndex + 1))}
              disabled={missionIndex === totalMissions - 1}
              className={`${deviceMode === 'tablet' ? 'p-1.5' : 'p-1'} rounded-md text-slate-300 hover:text-white hover:bg-white/10 disabled:opacity-25 disabled:pointer-events-none transition-colors`}
              title="다음 미션"
            >
              <ChevronRight className={deviceMode === 'tablet' ? 'w-4.5 h-4.5' : 'w-3.5 h-3.5'} />
            </button>

            {/* Restart from M1 button */}
            {onRestartMissions && (
              <button
                onClick={onRestartMissions}
                className={`${deviceMode === 'tablet' ? 'px-2.5 py-1.5 text-xs' : 'px-1.5 py-1 text-[10px]'} rounded-md text-amber-300 hover:text-white hover:bg-rose-500/25 transition-colors flex items-center gap-1 font-bold`}
                title="미션을 M1부터 처음 다시 시작하기"
              >
                <RotateCcw className={deviceMode === 'tablet' ? 'w-4 h-4' : 'w-3 h-3'} />
                <span className="hidden xs:inline">처음</span>
              </button>
            )}

            {/* Collapse toggle button */}
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className={`${deviceMode === 'tablet' ? 'p-1.5' : 'p-1'} rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors`}
              title={isCollapsed ? '미션 내용 자세히 보기' : '미션 내용 접기'}
            >
              {isCollapsed ? (
                <ChevronDown className={`${deviceMode === 'tablet' ? 'w-4.5 h-4.5' : 'w-3.5 h-3.5'} text-amber-300`} />
              ) : (
                <ChevronUp className={deviceMode === 'tablet' ? 'w-4.5 h-4.5' : 'w-3.5 h-3.5'} />
              )}
            </button>
          </div>
        </div>

        {/* Progress bar line */}
        <div className="w-full h-1.5 rounded-full bg-slate-800 border border-white/15 overflow-hidden mt-1.5">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-400 via-emerald-400 to-teal-300 transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Expanded Details: Short Goal & Hint & Real-time Waypoint Guidance */}
        {!isCollapsed && (
          <div className="mt-2 pt-1.5 border-t border-white/10 flex flex-col gap-1.5 text-[11px] leading-tight">
            {/* Goal Line */}
            <div className="flex items-center gap-1.5 text-slate-200">
              <Target className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="font-extrabold text-white">{mission.description}</span>
            </div>

            {/* Hint Line */}
            <div className="flex items-center gap-1.5 text-amber-200/90">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="font-medium text-amber-100">{mission.hint}</span>
            </div>

            {/* Real-time Arrow Waypoint Guidance Line */}
            {targetGuidance && (
              <div className="flex items-center justify-between bg-amber-950/35 border border-amber-400/30 rounded-xl px-2.5 py-1.5 mt-0.5">
                <div className="flex items-center gap-1.5">
                  <div
                    className="w-5 h-5 rounded-full bg-amber-400/25 border border-amber-400/70 flex items-center justify-center transition-transform duration-100 shadow-sm shrink-0"
                    style={{ transform: `rotate(${targetGuidance.angleDeg}deg)` }}
                  >
                    <span className="text-[11px] text-amber-300 font-black">▲</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[9px] text-amber-300/80 font-bold">목표 안내 화살표</span>
                    <span className="text-[11px] font-extrabold text-white">
                      {targetGuidance.targetName}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-right shrink-0">
                  <span className="text-xs font-mono font-black text-amber-300">
                    {targetGuidance.distance > 0 ? `${targetGuidance.distance.toFixed(0)}m` : '도착'}
                  </span>
                  <span
                    className={`text-[10px] font-black px-1.5 py-0.5 rounded-md ${
                      Math.abs(((targetGuidance.angleDeg % 360) + 540) % 360 - 180) <= 20
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                        : 'bg-amber-500/20 text-amber-200 border border-amber-400/30'
                    }`}
                  >
                    {targetGuidance.directionText}
                  </span>
                </div>
              </div>
            )}

            {/* Next Mission Button if completed */}
            {progress.completed && missionIndex < totalMissions - 1 && onNextMission && (
              <button
                onClick={onNextMission}
                className="mt-1 w-full py-1.5 px-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-md active:scale-95 animate-pulse"
              >
                <span>🎉 단계 완료! 다음 미션(M{missionIndex + 2})으로 이동하기</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>
      </div>
    </div>
  );
};
