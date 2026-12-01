import React, { useState } from 'react';
import { CameraViewMode, DeviceMode, DroneTelemetry, EnvironmentTheme, MissionTargetGuidance } from '../types/drone';
import {
  Camera,
  Compass,
  Volume2,
  VolumeX,
  HelpCircle,
  Settings as SettingsIcon,
  RotateCcw,
  Sparkles,
  PlaneTakeoff,
  PlaneLanding,
  Crosshair,
  Image as ImageIcon,
  Smartphone,
  Tablet,
  Sun,
  Moon,
  Sunset,
  Home,
  Clock,
  ChevronDown,
  ChevronUp,
  ArrowRight,
} from 'lucide-react';

interface DroneHUDProps {
  telemetry: DroneTelemetry;
  cameraMode: CameraViewMode;
  deviceMode: DeviceMode;
  onDeviceModeChange: (mode: DeviceMode) => void;
  environmentTheme: EnvironmentTheme;
  onThemeChange: (theme: EnvironmentTheme) => void;
  onCameraToggle: () => void;
  onTakeoffLanding: () => void;
  onResetHome: () => void;
  onTriggerRTH: () => void;
  onTakePhoto: () => void;
  onOpenPhotos: () => void;
  photoCount: number;
  onOpenHelp: () => void;
  onOpenSettings: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  targetDirectionAngle?: number; // angle to target in degrees
  targetGuidance?: MissionTargetGuidance;
  isCurrentMissionCompleted?: boolean;
  onNextMission?: () => void;
  isShootingMission?: boolean;
  isAimLocked?: boolean;
  onShoot?: () => void;
  foodHitsCount?: number;
  foodTargetsTotal?: number;
  shootingStatusText?: string;
  missionOverlay?: React.ReactNode;
}

export const DroneHUD: React.FC<DroneHUDProps> = ({
  telemetry,
  cameraMode,
  deviceMode,
  onDeviceModeChange,
  environmentTheme,
  onThemeChange,
  onCameraToggle,
  onTakeoffLanding,
  onResetHome,
  onTriggerRTH,
  onTakePhoto,
  onOpenPhotos,
  photoCount,
  onOpenHelp,
  onOpenSettings,
  isMuted,
  onToggleMute,
  targetDirectionAngle = 0,
  targetGuidance,
  isCurrentMissionCompleted = false,
  onNextMission,
  isShootingMission = false,
  isAimLocked = false,
  onShoot,
  foodHitsCount = 0,
  foodTargetsTotal = 5,
  shootingStatusText,
  missionOverlay,
}) => {
  const cameraLabels: Record<CameraViewMode, string> = {
    follow: '3인칭 후방',
    fpv: '1인칭 FPV',
    topDown: '탑다운 조감',
    cinema: '시네마틱',
  };

  // 5-minute max flight time countdown
  const maxSec = telemetry.maxFlightTime || 300;
  const currentSec = telemetry.flightTime || 0;
  const remainingSec = Math.max(0, maxSec - currentSec);
  const flightMin = Math.floor(remainingSec / 60);
  const flightSec = remainingSec % 60;
  const formattedFlightTime = `${String(flightMin).padStart(2, '0')}:${String(flightSec).padStart(2, '0')}`;
  const isTimeUrgent = remainingSec < 60 && telemetry.isFlying;
  const [isTelemetryExpanded, setIsTelemetryExpanded] = useState(false);
  const [isDeviceTabExpanded, setIsDeviceTabExpanded] = useState(false);
  const [isThemeTabExpanded, setIsThemeTabExpanded] = useState(false);
  const [isCompassExpanded, setIsCompassExpanded] = useState(false);
  const [isToolsExpanded, setIsToolsExpanded] = useState(false);
  const isTablet = deviceMode === 'tablet';

  return (
    <div
      className={`absolute inset-0 pointer-events-none flex flex-col justify-between select-none z-10 max-w-full overflow-hidden ${
        isTablet
          ? 'pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] px-2.5 sm:px-4'
          : 'p-2 sm:p-3 md:p-5'
      }`}
    >
      {/* Top Area Stack: Single-Row Collapsible Tabs Bar + Mission Card Row + RTH Banner */}
      <div className="flex flex-col items-center gap-1.5 sm:gap-2 w-full max-w-full">
        {/* Top Single-Line Row: Every tab is individually foldable & aligned cleanly in 1 line */}
        <div className="flex flex-nowrap items-center justify-start sm:justify-between gap-1.5 pointer-events-auto w-full max-w-full overflow-x-auto whitespace-nowrap [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] pb-0.5">
          {/* 1. Flight Telemetry Tab (Foldable: 비행시간 · 고도 · 속도 · 배터리) */}
          <div className={`${isTablet ? 'h-12 px-3' : 'h-9 px-2'} flex items-center bg-slate-950/80 backdrop-blur-md border border-white/15 rounded-2xl text-white shadow-lg shrink-0 transition-all`}>
            {!isTelemetryExpanded ? (
              <button
                onClick={() => setIsTelemetryExpanded(true)}
                className={`flex items-center gap-1.5 ${isTablet ? 'text-sm' : 'text-[11px]'} font-bold hover:text-amber-200 transition-colors active:scale-95`}
                title="계측 정보 펼치기 (비행시간 · 고도 · 속도 · 배터리)"
              >
                <Clock className={`${isTablet ? 'w-4.5 h-4.5' : 'w-3.5 h-3.5'} shrink-0 ${isTimeUrgent ? 'text-rose-400 animate-pulse' : 'text-amber-300'}`} />
                <span className={`font-mono tabular-nums font-black ${isTimeUrgent ? 'text-rose-400 animate-pulse' : 'text-white'}`}>
                  {formattedFlightTime}
                </span>
                <span className="text-white/25">·</span>
                <span className="font-mono tabular-nums text-emerald-300 font-bold">
                  {telemetry.altitude.toFixed(1)}m
                </span>
                <ChevronDown className={`${isTablet ? 'w-4 h-4' : 'w-3 h-3'} text-slate-400 shrink-0`} />
              </button>
            ) : (
              <div className="flex items-center gap-2 sm:gap-2.5 animate-in fade-in zoom-in-95 duration-150">
                <div className="flex items-center gap-1">
                  <Clock className={`${isTablet ? 'w-4 h-4' : 'w-3 h-3'} ${isTimeUrgent ? 'text-rose-400 animate-pulse' : 'text-amber-300'}`} />
                  <span className={`${isTablet ? 'text-xs' : 'text-[10px]'} text-amber-300 font-semibold`}>시간</span>
                  <span className={`${isTablet ? 'text-sm' : 'text-xs'} font-bold font-mono tabular-nums ${isTimeUrgent ? 'text-rose-400 animate-pulse' : 'text-white'}`}>
                    {formattedFlightTime}
                  </span>
                </div>
                <div className="w-[1px] h-4 bg-white/20" />
                <div className="flex items-center gap-1">
                  <span className={`${isTablet ? 'text-xs' : 'text-[10px]'} text-emerald-300 font-semibold`}>고도</span>
                  <span className={`${isTablet ? 'text-sm' : 'text-xs'} font-bold font-mono tabular-nums`}>{telemetry.altitude.toFixed(1)}m</span>
                </div>
                <div className="w-[1px] h-4 bg-white/20" />
                <div className="flex items-center gap-1">
                  <span className={`${isTablet ? 'text-xs' : 'text-[10px]'} text-sky-300 font-semibold`}>속도</span>
                  <span className={`${isTablet ? 'text-sm' : 'text-xs'} font-bold font-mono tabular-nums`}>{telemetry.speed.toFixed(1)}km/h</span>
                </div>
                <div className="w-[1px] h-4 bg-white/20" />
                <div className="flex items-center gap-1">
                  <span className={`${isTablet ? 'text-xs' : 'text-[10px]'} text-amber-300 font-semibold`}>배터리</span>
                  <span className={`${isTablet ? 'text-sm' : 'text-xs'} font-mono font-bold ${telemetry.battery > 30 ? 'text-emerald-300' : 'text-rose-400'}`}>
                    {telemetry.battery}%
                  </span>
                </div>
                <button
                  onClick={() => setIsTelemetryExpanded(false)}
                  className={`${isTablet ? 'p-1.5' : 'p-1'} rounded-lg text-slate-400 hover:text-white hover:bg-white/15 transition-colors`}
                  title="계측 정보 접기"
                >
                  <ChevronUp className={isTablet ? 'w-4 h-4' : 'w-3 h-3'} />
                </button>
              </div>
            )}
          </div>

          {/* 2. Center Tabs: Device + Theme + Compass (all individually foldable) */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* 2-A. Device Switcher Tab (Foldable: 스마트폰 / 태블릿) */}
            <div className={`${isTablet ? 'h-12 p-1' : 'h-9 p-0.5'} flex items-center bg-slate-950/80 backdrop-blur-md border border-white/20 rounded-2xl shadow-lg shrink-0 transition-all`}>
              {!isDeviceTabExpanded ? (
                <button
                  onClick={() => setIsDeviceTabExpanded(true)}
                  className={`${isTablet ? 'px-3 py-1.5 text-sm' : 'px-2 py-1 text-[11px]'} rounded-xl font-bold transition-all flex items-center gap-1 text-slate-200 hover:text-white hover:bg-white/10 active:scale-95`}
                  title="기기 모드 탭 펼치기 (스마트폰 / 태블릿)"
                >
                  {deviceMode === 'phone' ? (
                    <>
                      <Smartphone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>폰</span>
                    </>
                  ) : (
                    <>
                      <Tablet className="w-4.5 h-4.5 text-emerald-400 shrink-0" />
                      <span>태블릿</span>
                    </>
                  )}
                  <ChevronDown className={`${isTablet ? 'w-4 h-4' : 'w-3 h-3'} text-slate-400 shrink-0`} />
                </button>
              ) : (
                <div className="flex items-center gap-0.5 animate-in fade-in zoom-in-95 duration-150">
                  <button
                    onClick={() => {
                      onDeviceModeChange('phone');
                      setIsDeviceTabExpanded(false);
                    }}
                    className={`${isTablet ? 'px-3 py-1.5 text-sm' : 'px-2 py-1 text-[11px]'} rounded-xl font-bold transition-all flex items-center gap-1 ${
                      deviceMode === 'phone'
                        ? 'bg-emerald-600 text-white shadow-md'
                        : 'text-slate-300 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <Smartphone className={isTablet ? 'w-4 h-4' : 'w-3 h-3'} />
                    <span>스마트폰</span>
                  </button>
                  <button
                    onClick={() => {
                      onDeviceModeChange('tablet');
                      setIsDeviceTabExpanded(false);
                    }}
                    className={`${isTablet ? 'px-3 py-1.5 text-sm' : 'px-2 py-1 text-[11px]'} rounded-xl font-bold transition-all flex items-center gap-1 ${
                      deviceMode === 'tablet'
                        ? 'bg-emerald-600 text-white shadow-md'
                        : 'text-slate-300 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <Tablet className={isTablet ? 'w-4 h-4' : 'w-3 h-3'} />
                    <span>태블릿</span>
                  </button>
                  <button
                    onClick={() => setIsDeviceTabExpanded(false)}
                    className={`${isTablet ? 'p-1.5' : 'p-1'} rounded-lg text-slate-400 hover:text-white hover:bg-white/15 transition-colors`}
                    title="기기 탭 접기"
                  >
                    <ChevronUp className={isTablet ? 'w-4 h-4' : 'w-3 h-3'} />
                  </button>
                </div>
              )}
            </div>

            {/* 2-B. Theme Switcher Tab (Foldable: 낮 / 노을 / 밤) */}
            <div className={`${isTablet ? 'h-12 p-1' : 'h-9 p-0.5'} flex items-center bg-slate-950/80 backdrop-blur-md border border-white/20 rounded-2xl shadow-lg shrink-0 transition-all`}>
              {!isThemeTabExpanded ? (
                <button
                  onClick={() => setIsThemeTabExpanded(true)}
                  className={`${isTablet ? 'px-3 py-1.5 text-sm' : 'px-2 py-1 text-[11px]'} rounded-xl font-bold transition-all flex items-center gap-1 text-slate-200 hover:text-white hover:bg-white/10 active:scale-95`}
                  title="배경 시간대 탭 펼치기 (낮 / 노을 / 밤)"
                >
                  {environmentTheme === 'day' && (
                    <>
                      <Sun className={`${isTablet ? 'w-4.5 h-4.5' : 'w-3.5 h-3.5'} text-amber-300 shrink-0`} />
                      <span>낮</span>
                    </>
                  )}
                  {environmentTheme === 'sunset' && (
                    <>
                      <Sunset className={`${isTablet ? 'w-4.5 h-4.5' : 'w-3.5 h-3.5'} text-orange-300 shrink-0`} />
                      <span>노을</span>
                    </>
                  )}
                  {environmentTheme === 'night' && (
                    <>
                      <Moon className={`${isTablet ? 'w-4.5 h-4.5' : 'w-3.5 h-3.5'} text-indigo-300 shrink-0`} />
                      <span>밤</span>
                    </>
                  )}
                  <ChevronDown className={`${isTablet ? 'w-4 h-4' : 'w-3 h-3'} text-slate-400 shrink-0`} />
                </button>
              ) : (
                <div className="flex items-center gap-0.5 animate-in fade-in zoom-in-95 duration-150">
                  <button
                    onClick={() => {
                      onThemeChange('day');
                      setIsThemeTabExpanded(false);
                    }}
                    className={`${isTablet ? 'px-3 py-1.5 text-sm' : 'px-2 py-1 text-[11px]'} rounded-xl font-bold transition-all flex items-center gap-1 ${
                      environmentTheme === 'day'
                        ? 'bg-amber-500 text-white shadow-md'
                        : 'text-slate-300 hover:text-white hover:bg-white/10'
                    }`}
                    title="화창한 지브리 낮 배경"
                  >
                    <Sun className={`${isTablet ? 'w-4 h-4' : 'w-3 h-3'} text-amber-200`} />
                    <span>낮</span>
                  </button>
                  <button
                    onClick={() => {
                      onThemeChange('sunset');
                      setIsThemeTabExpanded(false);
                    }}
                    className={`${isTablet ? 'px-3 py-1.5 text-sm' : 'px-2 py-1 text-[11px]'} rounded-xl font-bold transition-all flex items-center gap-1 ${
                      environmentTheme === 'sunset'
                        ? 'bg-orange-600 text-white shadow-md'
                        : 'text-slate-300 hover:text-white hover:bg-white/10'
                    }`}
                    title="노을 지는 황금빛 저녁 배경"
                  >
                    <Sunset className={`${isTablet ? 'w-4 h-4' : 'w-3 h-3'} text-orange-200`} />
                    <span>노을</span>
                  </button>
                  <button
                    onClick={() => {
                      onThemeChange('night');
                      setIsThemeTabExpanded(false);
                    }}
                    className={`${isTablet ? 'px-3 py-1.5 text-sm' : 'px-2 py-1 text-[11px]'} rounded-xl font-bold transition-all flex items-center gap-1 ${
                      environmentTheme === 'night'
                        ? 'bg-indigo-600 text-white shadow-md'
                        : 'text-slate-300 hover:text-white hover:bg-white/10'
                    }`}
                    title="반딧불이와 달빛 밤 배경"
                  >
                    <Moon className={`${isTablet ? 'w-4 h-4' : 'w-3 h-3'} text-indigo-200`} />
                    <span>밤</span>
                  </button>
                  <button
                    onClick={() => setIsThemeTabExpanded(false)}
                    className={`${isTablet ? 'p-1.5' : 'p-1'} rounded-lg text-slate-400 hover:text-white hover:bg-white/15 transition-colors`}
                    title="배경 탭 접기"
                  >
                    <ChevronUp className={isTablet ? 'w-4 h-4' : 'w-3 h-3'} />
                  </button>
                </div>
              )}
            </div>

            {/* 2-C. Target Waypoint Compass Tab (Foldable: 거리 / 상세 방향 안내) */}
            <button
              onClick={() => setIsCompassExpanded((prev) => !prev)}
              className={`${isTablet ? 'h-12 px-3.5 gap-2' : 'h-9 px-2.5 gap-1.5'} flex items-center bg-slate-950/85 hover:bg-slate-900 backdrop-blur-md border border-amber-400/50 rounded-2xl text-white shadow-lg shrink-0 transition-all active:scale-95`}
              title={`목표 방향 안내: ${targetGuidance?.targetName || '목표 지점'} (눌러서 방향 텍스트 접기/펼치기)`}
            >
              <div
                className={`${isTablet ? 'w-5 h-5' : 'w-4 h-4'} rounded-full bg-amber-400/25 border border-amber-400/70 flex items-center justify-center transition-transform duration-100 shadow-sm shrink-0`}
                style={{ transform: `rotate(${targetDirectionAngle}deg)` }}
              >
                <span className={`${isTablet ? 'text-xs' : 'text-[10px]'} text-amber-300 font-black`}>▲</span>
              </div>
              <span className={`${isTablet ? 'text-sm' : 'text-[11px]'} font-mono tabular-nums font-black text-amber-300`}>
                {telemetry.distanceToTarget > 0 ? `${telemetry.distanceToTarget.toFixed(0)}m` : '도착'}
              </span>
              {isCompassExpanded && targetGuidance?.directionText && (
                <span className={`${isTablet ? 'text-xs' : 'text-[10px]'} text-emerald-300 font-bold animate-in fade-in duration-150`}>
                  · {targetGuidance.directionText}
                </span>
              )}
              {isCompassExpanded ? (
                <ChevronUp className={`${isTablet ? 'w-4 h-4' : 'w-3 h-3'} text-slate-400 shrink-0`} />
              ) : (
                <ChevronDown className={`${isTablet ? 'w-4 h-4' : 'w-3 h-3'} text-slate-400 shrink-0`} />
              )}
            </button>
          </div>

          {/* 3. Right Quick Action Tabs: 1-Tap Camera Switcher + Foldable Tools Tab */}
          <div className={`${isTablet ? 'h-12 p-1.5 gap-1.5' : 'h-9 p-1 gap-1'} flex items-center shrink-0 bg-slate-950/80 backdrop-blur-md border border-white/20 rounded-2xl shadow-lg`}>
            {/* Quick Next Mission Button if completed */}
            {isCurrentMissionCompleted && onNextMission && (
              <button
                onClick={onNextMission}
                className={`${isTablet ? 'h-9 px-3 text-sm' : 'h-7 px-2 text-[11px]'} rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold flex items-center gap-1 shadow-md animate-pulse transition-all active:scale-95`}
                title="현재 단계 완료! 다음 미션 시작하기"
              >
                <Sparkles className={`${isTablet ? 'w-4 h-4' : 'w-3 h-3'} text-amber-300`} />
                <span>다음 ➔</span>
              </button>
            )}

            {/* Camera View Switcher (드론 인칭 시점 변경 - 항상 1탭 전환 가능) */}
            <button
              onClick={onCameraToggle}
              className={`${isTablet ? 'h-9 px-3.5 text-sm' : 'h-7 px-2 sm:px-2.5 text-[11px]'} rounded-xl bg-sky-950/70 hover:bg-sky-900/90 border border-sky-400/50 text-sky-200 font-bold flex items-center gap-1.5 transition-all active:scale-95 shrink-0`}
              title={`드론 인칭 시점 변경: 현재 ${cameraLabels[cameraMode]}`}
            >
              <Camera className={`${isTablet ? 'w-4.5 h-4.5' : 'w-3.5 h-3.5'} text-sky-300 shrink-0`} />
              <span className="font-semibold">{cameraLabels[cameraMode]}</span>
            </button>

            {/* Foldable Tools Tab (홈복귀 · 사진촬영 · 앨범 · 소리 · 가이드 · 설정) */}
            {!isToolsExpanded ? (
              <button
                onClick={() => setIsToolsExpanded(true)}
                className={`${isTablet ? 'h-9 px-3 text-sm' : 'h-7 px-2 text-[11px]'} rounded-xl bg-white/5 hover:bg-white/15 text-slate-200 hover:text-white font-bold flex items-center gap-1 transition-all active:scale-95`}
                title="도구 메뉴 펼치기 (홈복귀 · 사진 · 앨범 · 소리 · 가이드 · 설정)"
              >
                <SettingsIcon className={`${isTablet ? 'w-4.5 h-4.5' : 'w-3.5 h-3.5'} text-amber-300`} />
                <span>메뉴</span>
                {photoCount > 0 && (
                  <span className={`px-1.5 rounded-full bg-amber-500/30 text-amber-200 ${isTablet ? 'text-xs' : 'text-[9px]'} font-mono`}>
                    {photoCount}
                  </span>
                )}
                <ChevronDown className={`${isTablet ? 'w-4 h-4' : 'w-3 h-3'} text-slate-400`} />
              </button>
            ) : (
              <div className={`flex items-center ${isTablet ? 'gap-1.5' : 'gap-1'} animate-in fade-in zoom-in-95 duration-150`}>
                <button
                  onClick={onTriggerRTH}
                  className={`${isTablet ? 'h-9 px-3 text-sm' : 'h-7 px-2 text-[11px]'} rounded-xl font-bold flex items-center gap-1 transition-all active:scale-95 ${
                    telemetry.isReturningToHome
                      ? 'bg-emerald-600 text-white ring-2 ring-emerald-300 animate-pulse'
                      : 'bg-white/5 hover:bg-white/15 text-emerald-300 hover:text-white'
                  }`}
                  title="홈 위치로 자동 복귀 (RTH)"
                >
                  <Home className={`${isTablet ? 'w-4.5 h-4.5' : 'w-3.5 h-3.5'} text-emerald-300`} />
                  <span>{telemetry.isReturningToHome ? '복귀중' : '홈'}</span>
                </button>

                <button
                  onClick={onTakePhoto}
                  className={`${isTablet ? 'h-9 px-3 text-sm' : 'h-7 px-2 text-[11px]'} rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold flex items-center gap-1 transition-transform active:scale-90`}
                  title="항공 사진 촬영"
                >
                  <Crosshair className={`${isTablet ? 'w-4.5 h-4.5' : 'w-3.5 h-3.5'} text-amber-100`} />
                  <span>사진</span>
                </button>

                {photoCount > 0 && (
                  <button
                    onClick={onOpenPhotos}
                    className={`${isTablet ? 'h-9 px-3 text-sm' : 'h-7 px-2 text-[11px]'} rounded-xl bg-white/5 hover:bg-white/15 text-white font-medium flex items-center gap-1 transition-colors active:scale-95`}
                    title="촬영한 앨범 보기"
                  >
                    <ImageIcon className={`${isTablet ? 'w-4.5 h-4.5' : 'w-3.5 h-3.5'} text-amber-300`} />
                    <span className={`font-mono ${isTablet ? 'text-sm' : 'text-[11px]'} text-amber-300 font-bold`}>{photoCount}</span>
                  </button>
                )}

                <button
                  onClick={onToggleMute}
                  className={`${isTablet ? 'w-9 h-9' : 'w-7 h-7'} rounded-xl bg-white/5 hover:bg-white/15 text-white flex items-center justify-center transition-colors active:scale-95`}
                  title={isMuted ? '음소거 해제' : '음소거'}
                >
                  {isMuted ? (
                    <VolumeX className={`${isTablet ? 'w-4.5 h-4.5' : 'w-3.5 h-3.5'} text-rose-400`} />
                  ) : (
                    <Volume2 className={`${isTablet ? 'w-4.5 h-4.5' : 'w-3.5 h-3.5'} text-emerald-400`} />
                  )}
                </button>

                <button
                  onClick={onOpenHelp}
                  className={`${isTablet ? 'w-9 h-9' : 'w-7 h-7'} rounded-xl bg-white/5 hover:bg-white/15 text-white flex items-center justify-center transition-colors active:scale-95`}
                  title="조종법 설명서 다시보기"
                >
                  <HelpCircle className={`${isTablet ? 'w-4.5 h-4.5' : 'w-3.5 h-3.5'} text-amber-300`} />
                </button>

                <button
                  onClick={onOpenSettings}
                  className={`${isTablet ? 'w-9 h-9' : 'w-7 h-7'} rounded-xl bg-white/5 hover:bg-white/15 text-white flex items-center justify-center transition-colors active:scale-95`}
                  title="환경설정"
                >
                  <SettingsIcon className={`${isTablet ? 'w-4.5 h-4.5' : 'w-3.5 h-3.5'} text-slate-300`} />
                </button>

                <button
                  onClick={() => setIsToolsExpanded(false)}
                  className={`${isTablet ? 'p-1.5' : 'p-1'} rounded-lg text-slate-400 hover:text-white hover:bg-white/15 transition-colors`}
                  title="도구 메뉴 접기"
                >
                  <ChevronUp className={isTablet ? 'w-4 h-4' : 'w-3 h-3'} />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Mission Card / Auto-hidden Pill Row (positioned cleanly below Top Controls Bar) */}
        {missionOverlay}

        {/* Return to Home In-Flight Status Banner */}
        {telemetry.isReturningToHome && (
          <div className="bg-slate-950/90 backdrop-blur-md border-2 border-emerald-400 rounded-2xl px-4 py-2 text-white shadow-2xl flex items-center gap-3 z-30 animate-pulse pointer-events-auto max-w-[90vw]">
            <div className="w-3 h-3 rounded-full bg-emerald-400 animate-ping flex-shrink-0" />
            <Home className="w-4 h-4 text-emerald-300 flex-shrink-0" />
            <div className="flex flex-col">
              <span className="text-xs font-black text-emerald-200">
                홈으로 자동 복귀 중 (홈까지 {telemetry.distanceToHome.toFixed(1)}m)
              </span>
              <span className="text-[10px] text-slate-300 hidden xs:inline">
                출발 헬리패드로 안전하게 자동 착륙합니다 (조종 스틱을 움직이면 수동 전환)
              </span>
            </div>
            <button
              onClick={onTriggerRTH}
              className={`ml-2 ${isTablet ? 'px-3.5 py-1.5 text-sm' : 'px-2.5 py-1 text-[11px]'} rounded-xl bg-rose-600/80 hover:bg-rose-600 font-bold text-white shadow flex-shrink-0 transition-transform active:scale-95`}
            >
              취소
            </button>
          </div>
        )}

        {/* Simple Next Step Direction Indicator when mission completed */}
        {isCurrentMissionCompleted && onNextMission && (
          <div className="z-20 pointer-events-auto select-none animate-in fade-in slide-in-from-top-2 duration-200 w-auto max-w-[92%]">
            <button
              onClick={onNextMission}
              className="bg-slate-950/85 hover:bg-slate-900 border-2 border-emerald-400 rounded-full px-3.5 sm:px-4 py-1.5 sm:py-2 text-white shadow-2xl flex items-center gap-2.5 transition-all active:scale-95 group text-xs sm:text-sm"
              title="터치하여 다음 단계 미션으로 이동"
            >
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping shrink-0" />
              <div className="flex flex-col text-left">
                <span className="text-[10px] font-black text-emerald-400 uppercase tracking-wider">
                  미션 완료! 다음 단계 위치
                </span>
                <span className="text-white font-extrabold text-xs sm:text-sm truncate">
                  {targetGuidance?.targetName || '다음 미션'}
                </span>
              </div>

              <div className="flex items-center gap-1.5 bg-emerald-950/80 border border-emerald-400/60 rounded-xl px-2.5 py-1 shrink-0">
                <div
                  className="w-4 h-4 rounded-full bg-emerald-500/30 flex items-center justify-center transition-transform duration-100"
                  style={{ transform: `rotate(${targetDirectionAngle}deg)` }}
                >
                  <span className="text-xs text-emerald-300 font-black">▲</span>
                </div>
                <span className="font-mono font-black text-emerald-200 text-xs tabular-nums">
                  {targetGuidance?.distance ? `${targetGuidance.distance.toFixed(0)}m` : ''}
                </span>
                {targetGuidance?.directionText && (
                  <span className="text-[10px] text-emerald-300 font-bold hidden xs:inline">
                    ({targetGuidance.directionText})
                  </span>
                )}
              </div>

              <div className="bg-emerald-600 group-hover:bg-emerald-500 text-white font-black text-xs px-2.5 py-1 rounded-xl shadow-md flex items-center gap-1 shrink-0">
                <span>다음 단계 ➔</span>
              </div>
            </button>
          </div>
        )}
      </div>

      {/* Center FPV Crosshair (when in FPV mode and not in shooting mode) */}
      {cameraMode === 'fpv' && !isShootingMission && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none flex flex-col items-center opacity-70">
          <div className="w-14 h-14 border border-dashed border-emerald-400 rounded-full flex items-center justify-center">
            <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full" />
          </div>
          <span className="text-[10px] text-emerald-300 font-mono mt-1">FPV GIMBAL</span>
        </div>
      )}

      {/* Center Food Shooting Aim Reticle (when in Mission 6 Food Shooting Game) */}
      {isShootingMission && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none flex flex-col items-center transition-all duration-150">
          <div
            className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 flex items-center justify-center transition-all duration-150 ${
              isAimLocked
                ? 'border-emerald-400 bg-emerald-500/15 scale-110 shadow-[0_0_24px_rgba(52,211,153,0.65)]'
                : 'border-amber-300/70 border-dashed bg-slate-950/10'
            }`}
          >
            <div
              className={`w-2.5 h-2.5 rounded-full transition-colors ${
                isAimLocked ? 'bg-emerald-400 animate-ping' : 'bg-rose-400'
              }`}
            />
          </div>
          <div
            className={`mt-2 px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-black tracking-wide shadow-md backdrop-blur-sm border ${
              isAimLocked
                ? 'bg-emerald-600/90 border-emerald-300 text-white animate-pulse'
                : 'bg-slate-950/75 border-amber-300/40 text-amber-200'
            }`}
          >
            {isAimLocked
              ? `🎯 LOCK ON! 슈팅 발사 (${shootingStatusText || `${foodHitsCount}/${foodTargetsTotal}`})`
              : shootingStatusText || `🍔 음식 조준 중 (${foodHitsCount}/${foodTargetsTotal})`}
          </div>
        </div>
      )}

      {/* Bottom Center Utility Actions (Takeoff/Land, Return to Home, Reset) - Light & Subtle Glass */}
      <div className="flex items-center justify-center gap-2 sm:gap-3 pointer-events-auto pb-1 sm:pb-2 opacity-65 hover:opacity-100 transition-opacity duration-300">
        {/* Takeoff / Land Toggle Button */}
        <button
          onClick={onTakeoffLanding}
          className={`${
            isTablet ? 'h-11 sm:h-12 px-4 sm:px-5 text-sm sm:text-base' : 'h-9 sm:h-11 px-3.5 sm:px-5 text-xs sm:text-sm'
          } rounded-2xl font-bold text-white shadow-lg flex items-center gap-1.5 border backdrop-blur-sm transition-all active:scale-95 ${
            telemetry.isFlying
              ? 'bg-amber-600/60 hover:bg-amber-600/90 border-amber-300/40'
              : 'bg-emerald-600/60 hover:bg-emerald-600/90 border-emerald-300/40'
          }`}
        >
          {telemetry.isFlying ? (
            <>
              <PlaneLanding className={`${isTablet ? 'w-4.5 h-4.5' : 'w-3.5 h-3.5'} text-amber-200`} />
              <span>원터치 착륙</span>
            </>
          ) : (
            <>
              <PlaneTakeoff className={`${isTablet ? 'w-4.5 h-4.5' : 'w-3.5 h-3.5'} text-emerald-200`} />
              <span>원터치 이륙</span>
            </>
          )}
        </button>

        {/* Primary Home Button (원터치 자동 홈 복귀 RTH) */}
        <button
          onClick={onTriggerRTH}
          className={`${
            isTablet ? 'h-11 sm:h-12 px-4 sm:px-5 text-sm sm:text-base' : 'h-9 sm:h-11 px-3.5 sm:px-5 text-xs sm:text-sm'
          } rounded-2xl font-bold text-white shadow-lg flex items-center gap-1.5 border backdrop-blur-sm transition-all active:scale-95 ${
            telemetry.isReturningToHome
              ? 'bg-emerald-500/85 hover:bg-emerald-600 border-emerald-200 ring-4 ring-emerald-400/50 animate-pulse text-white'
              : 'bg-slate-950/45 hover:bg-slate-900/80 border-emerald-400/40 text-emerald-300 hover:text-white'
          }`}
          title="출발 위치로 자동 복귀하여 안전하게 착륙"
        >
          <Home className={`${isTablet ? 'w-4.5 h-4.5' : 'w-3.5 h-3.5'} text-emerald-300`} />
          <span>{telemetry.isReturningToHome ? '복귀 중... (취소)' : '홈버튼 (RTH)'}</span>
        </button>

        {/* Shooting Fire Button (visible during Mission 6 Food Shooting Game) */}
        {isShootingMission && onShoot && (
          <button
            onClick={onShoot}
            className={`${
              isTablet ? 'h-12 sm:h-13 px-5 sm:px-6 text-sm sm:text-base' : 'h-10 sm:h-12 px-4 sm:px-6 text-xs sm:text-sm'
            } rounded-2xl font-black text-white shadow-xl flex items-center gap-1.5 border-2 transition-all active:scale-90 ${
              isAimLocked
                ? 'bg-gradient-to-r from-emerald-500 to-teal-500 border-emerald-200 ring-4 ring-emerald-400/40 animate-pulse'
                : 'bg-gradient-to-r from-rose-500 via-orange-500 to-amber-500 hover:from-rose-400 hover:to-amber-400 border-amber-200/80 shadow-rose-600/30'
            }`}
            title="공중 음식 타겟을 향해 슈팅! (단축키 F 또는 Enter)"
          >
            <Crosshair className={`${isTablet ? 'w-5 h-5' : 'w-4 h-4'} text-white`} />
            <span>🎯 슈팅 발사</span>
          </button>
        )}

        {/* Instant Reset to Home Pad */}
        <button
          onClick={onResetHome}
          className={`${
            isTablet ? 'h-11 sm:h-12 px-3.5 sm:px-4 text-sm sm:text-base' : 'h-9 sm:h-11 px-3 sm:px-4 text-xs sm:text-sm'
          } rounded-2xl bg-slate-950/40 hover:bg-slate-900/75 backdrop-blur-sm border border-white/15 text-slate-300/80 hover:text-white font-semibold flex items-center gap-1.5 transition-colors shadow-md active:scale-95`}
          title="드론을 즉시 출발 위치로 재배치"
        >
          <RotateCcw className={`${isTablet ? 'w-4.5 h-4.5' : 'w-3.5 h-3.5'} text-slate-400`} />
          <span className="hidden xs:inline">원점 리셋</span>
        </button>
      </div>
    </div>
  );
};
