import React, { useState, useRef, useEffect, useCallback } from 'react';
import confetti from 'canvas-confetti';
import { CameraViewMode, ControllerState, DronePhoto, DroneSettings, DroneTelemetry, EnvironmentTheme, MissionProgress, MissionTargetGuidance } from './types/drone';
import { MISSIONS } from './utils/missions';
import { soundEngine } from './utils/audio';
import { DronePhysics } from './utils/dronePhysics';
import { SimulationCanvas } from './components/SimulationCanvas';
import { VirtualStick } from './components/VirtualStick';
import { DroneHUD } from './components/DroneHUD';
import { MissionCard } from './components/MissionCard';
import { TutorialModal } from './components/TutorialModal';
import { PhotoAlbumModal } from './components/PhotoAlbumModal';
import { SettingsModal } from './components/SettingsModal';
import { Sparkles, Award, ArrowRight, Clock, Home, Timer, Trophy } from 'lucide-react';

const BEST_CLEAR_TIME_STORAGE_KEY = 'ghibli_drone_best_clear_ms_v1';

function formatClockDuration(ms: number): string {
  const totalTenths = Math.max(0, Math.round(ms / 100));
  const mins = Math.floor(totalTenths / 600);
  const secs = ((totalTenths % 600) / 10).toFixed(1).padStart(4, '0');
  return `${String(mins).padStart(2, '0')}:${secs}`;
}

function formatKoreanDuration(ms: number): string {
  const totalTenths = Math.max(0, Math.round(ms / 100));
  const mins = Math.floor(totalTenths / 600);
  const secs = ((totalTenths % 600) / 10).toFixed(1);
  return mins > 0 ? `${mins}분 ${secs}초` : `${secs}초`;
}

export default function App() {
  // Screen state: Starts with the welcoming tutorial / control explanation screen
  const [isTutorialOpen, setIsTutorialOpen] = useState(true);
  const [isPhotoAlbumOpen, setIsPhotoAlbumOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isFlightTimeLimitModalOpen, setIsFlightTimeLimitModalOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  // Flight settings
  const [settings, setSettings] = useState<DroneSettings>({
    controlMode: 'mode2',
    deviceMode: typeof window !== 'undefined' && window.innerWidth >= 768 ? 'tablet' : 'phone',
    controlSensitivity: 1.0,
    autoAltitudeHold: true,
    soundVolume: 0.7,
    musicVolume: 0.45,
    showTouchRings: true,
    gyroTiltEnabled: false,
  });

  // Dual virtual joysticks state
  const [controllerState, setControllerState] = useState<ControllerState>({
    leftStick: { x: 0, y: 0 },
    rightStick: { x: 0, y: 0 },
    isTakeoffLandingPressed: false,
    emergencyStop: false,
  });

  // Telemetry state
  const [telemetry, setTelemetry] = useState<DroneTelemetry>({
    altitude: 0,
    speed: 0,
    verticalSpeed: 0,
    pitch: 0,
    roll: 0,
    yaw: 0,
    battery: 100,
    flightTime: 0,
    maxFlightTime: 300,
    isReturningToHome: false,
    distanceToHome: 0,
    distanceToTarget: 0,
    isFlying: false,
    isCrashed: false,
    collisionWarning: false,
  });

  const [cameraMode, setCameraMode] = useState<CameraViewMode>('follow');
  const [targetAngleDeg, setTargetAngleDeg] = useState(0);
  const [environmentTheme, setEnvironmentTheme] = useState<EnvironmentTheme>('day');
  const [targetGuidance, setTargetGuidance] = useState<MissionTargetGuidance | null>(null);

  // Missions state
  const [currentMissionIdx, setCurrentMissionIdx] = useState(0);
  const [missionResetKey, setMissionResetKey] = useState(0);
  const [hoverTimer, setHoverTimer] = useState(0);
  const [passedRingsSet, setPassedRingsSet] = useState<Set<string>>(new Set());
  const [hitFoodsSet, setHitFoodsSet] = useState<Set<string>>(new Set());
  const [hitGiftsCount, setHitGiftsCount] = useState(0);
  const [bossSpawned, setBossSpawned] = useState(false);
  const [bossHp, setBossHp] = useState(3);
  const [bossDefeated, setBossDefeated] = useState(false);
  const [isAimLocked, setIsAimLocked] = useState(false);
  const [completedMissionModal, setCompletedMissionModal] = useState<string | null>(null);
  const [missionNotice, setMissionNotice] = useState<{ title: string; subtitle: string } | null>(null);
  const [stageClearTimes, setStageClearTimes] = useState<Record<string, number>>({});
  const [recordedClearMs, setRecordedClearMs] = useState<number | null>(null);
  const [bestClearMs, setBestClearMs] = useState<number | null>(() => {
    try {
      const saved = window.localStorage.getItem(BEST_CLEAR_TIME_STORAGE_KEY);
      if (!saved) return null;
      const parsed = Number(saved);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
    } catch {
      return null;
    }
  });
  const [isNewBestRecord, setIsNewBestRecord] = useState(false);
  const [isFullRunClear, setIsFullRunClear] = useState(false);

  const noticeTimerRef = useRef<number | null>(null);
  const completedStagesRef = useRef<Set<string>>(new Set());
  const missionStartTimeRef = useRef<number | null>(null);
  const stageStartTimeRef = useRef<number | null>(null);
  const bossDefeatedTimeRef = useRef<number | null>(null);
  const awaitingGroundAfterResetRef = useRef<boolean>(false);
  const hasFlownInM7Ref = useRef(false);
  const telemetryRef = useRef(telemetry);
  telemetryRef.current = telemetry;

  const showNotice = useCallback((title: string, subtitle: string) => {
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    setMissionNotice({ title, subtitle });
    noticeTimerRef.current = window.setTimeout(() => {
      setMissionNotice(null);
    }, 3500);
  }, []);

  // Photos
  const [photos, setPhotos] = useState<DronePhoto[]>([]);

  // Refs for physics, photo capture, and shooting
  const physicsRef = useRef<DronePhysics | null>(null);
  const captureTriggerRef = useRef<(() => string) | null>(null);
  const shootTriggerRef = useRef<(() => void) | null>(null);

  // Audio start on first interaction
  const hasAudioStarted = useRef(false);
  const startAudioOnGesture = useCallback(() => {
    if (!hasAudioStarted.current) {
      hasAudioStarted.current = true;
      soundEngine.startPeacefulMusic();
      soundEngine.startMotor();
    }
  }, []);

  // Handle Mute toggle
  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      soundEngine.setVolumes(next ? 0 : settings.soundVolume, next ? 0 : settings.musicVolume);
      return next;
    });
  }, [settings]);

  // Update Settings
  const handleUpdateSettings = (newSettings: Partial<DroneSettings>) => {
    setSettings((prev) => {
      const updated = { ...prev, ...newSettings };
      if (!isMuted) {
        soundEngine.setVolumes(updated.soundVolume, updated.musicVolume);
      }
      return updated;
    });
  };

  // One-touch takeoff & landing
  const handleTakeoffLanding = useCallback(() => {
    startAudioOnGesture();
    soundEngine.playClick();
    if (!physicsRef.current) return;

    if (telemetry.isFlying) {
      physicsRef.current.triggerLanding();
    } else {
      physicsRef.current.triggerTakeoff();
    }
  }, [telemetry.isFlying, startAudioOnGesture]);

  // Reset to Home
  const handleResetHome = useCallback(() => {
    soundEngine.playClick();
    if (physicsRef.current) {
      physicsRef.current.resetToHome();
    }
  }, []);

  // Return to Home (RTH) Autopilot
  const handleTriggerRTH = useCallback(() => {
    startAudioOnGesture();
    soundEngine.playRTH();
    if (physicsRef.current) {
      physicsRef.current.triggerRTH();
    }
  }, [startAudioOnGesture]);

  // Camera Mode Toggle
  const handleCameraToggle = useCallback(() => {
    soundEngine.playClick();
    const modes: CameraViewMode[] = ['follow', 'fpv', 'topDown', 'cinema'];
    const nextIdx = (modes.indexOf(cameraMode) + 1) % modes.length;
    setCameraMode(modes[nextIdx]);
  }, [cameraMode]);

  // Photo Capture
  const handleTakePhoto = useCallback(() => {
    startAudioOnGesture();
    soundEngine.playCameraShutter();

    if (captureTriggerRef.current) {
      const dataUrl = captureTriggerRef.current();
      const locations = [
        '초록빛 들판 헬리패드',
        '풍차가 도는 바람의 언덕',
        '따뜻한 붉은 지붕 오두막',
        '하늘과 맞닿은 숲길 상공',
        '민들레 꽃씨가 날리는 초원',
      ];
      const loc = locations[Math.floor(Math.random() * locations.length)];

      const newPhoto: DronePhoto = {
        id: Date.now().toString(),
        dataUrl,
        timestamp: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
        title: `지브리 비행 풍경 #${photos.length + 1}`,
        locationName: loc,
      };

      setPhotos((prev) => [newPhoto, ...prev]);

      // If taking photo in general, celebrate subtly
      if (currentMissionIdx === 7) {
        confetti({ particleCount: 25, spread: 50, origin: { y: 0.6 } });
      }
    }
  }, [photos.length, currentMissionIdx, startAudioOnGesture]);

  const resetM8State = useCallback(() => {
    setHitGiftsCount(0);
    setBossSpawned(false);
    setBossHp(3);
    setBossDefeated(false);
    bossDefeatedTimeRef.current = null;
  }, []);

  const resetMissionTimers = useCallback(() => {
    missionStartTimeRef.current = null;
    stageStartTimeRef.current = null;
    bossDefeatedTimeRef.current = null;
    awaitingGroundAfterResetRef.current = telemetryRef.current.isFlying;
    setStageClearTimes({});
    setRecordedClearMs(null);
    setIsNewBestRecord(false);
    setIsFullRunClear(false);
  }, []);

  // Complete current stage and seamlessly flow to the next stage without interrupting flight
  const completeCurrentStage = useCallback(
    (stageIdx: number) => {
      const curMission = MISSIONS[stageIdx];
      if (!curMission || completedStagesRef.current.has(curMission.id)) return;
      completedStagesRef.current.add(curMission.id);

      const completionTime =
        stageIdx === MISSIONS.length - 1 && bossDefeatedTimeRef.current !== null
          ? bossDefeatedTimeRef.current
          : Date.now();
      if (missionStartTimeRef.current === null) {
        missionStartTimeRef.current = completionTime;
      }
      const stageStart = stageStartTimeRef.current ?? missionStartTimeRef.current;
      const stageDurationMs = Math.max(0, completionTime - stageStart);
      const cumulativeMs = Math.max(0, completionTime - missionStartTimeRef.current);

      setStageClearTimes((prev) => ({
        ...prev,
        [curMission.id]: stageDurationMs,
      }));

      soundEngine.playMissionComplete();

      if (stageIdx < MISSIONS.length - 1) {
        stageStartTimeRef.current = Date.now();
        confetti({ particleCount: 65, spread: 75, origin: { y: 0.65 } });
        const nextIdx = stageIdx + 1;
        const nextMission = MISSIONS[nextIdx];
        setCurrentMissionIdx(nextIdx);
        setHoverTimer(0);
        setIsAimLocked(false);
        if (nextIdx === 7) resetM8State();
        if (nextMission?.theme) {
          setEnvironmentTheme(nextMission.theme);
        }
        const nextTitle = nextMission.title.replace(/^M\d+\.\s*/, '');
        showNotice(
          `🎉 M${stageIdx + 1} 완료! (${formatKoreanDuration(stageDurationMs)} · 누적 ${formatClockDuration(cumulativeMs)})`,
          nextIdx === 5
            ? `바로 M${nextIdx + 1}. ${nextTitle} 연결! 음식 타겟을 조준하고 [🎯 슈팅] 버튼으로 맞추세요!`
            : nextIdx === 7
              ? `최종 M8. ${nextTitle}! 움직이는 선물상자·풍선을 맞추고 보스를 격파하세요!`
              : `바로 다음 단계 M${nextIdx + 1}. ${nextTitle}(으)로 이어집니다! 화살표(▲)를 따라 비행하세요.`
        );
      } else {
        const fullRun = MISSIONS.every((m) => completedStagesRef.current.has(m.id));
        setRecordedClearMs(cumulativeMs);
        setIsFullRunClear(fullRun);

        if (fullRun && (bestClearMs === null || cumulativeMs < bestClearMs)) {
          setIsNewBestRecord(true);
          setBestClearMs(cumulativeMs);
          try {
            window.localStorage.setItem(BEST_CLEAR_TIME_STORAGE_KEY, String(cumulativeMs));
          } catch {
            // Ignore storage quota errors
          }
        } else {
          setIsNewBestRecord(false);
        }

        confetti({ particleCount: 100, spread: 100, origin: { y: 0.6 } });
        setCompletedMissionModal(curMission.id);
      }
    },
    [showNotice, resetM8State, bestClearMs]
  );

  // Advance to next mission step handler (manual button)
  const handleAdvanceToNextMission = useCallback(() => {
    if (currentMissionIdx >= MISSIONS.length - 1) return;
    const nextIdx = currentMissionIdx + 1;
    stageStartTimeRef.current = Date.now();
    setCurrentMissionIdx(nextIdx);
    setHoverTimer(0);
    setPassedRingsSet(new Set());
    setHitFoodsSet(new Set());
    resetM8State();
    setIsAimLocked(false);
    setCompletedMissionModal(null);
    const nextTheme = MISSIONS[nextIdx]?.theme;
    if (nextTheme) {
      setEnvironmentTheme(nextTheme);
    }
    soundEngine.playClick();
    showNotice(
      `🚀 M${nextIdx + 1}. ${MISSIONS[nextIdx].title.replace(/^M\d+\.\s*/, '')} 시작!`,
      nextIdx === 5
        ? '공중에 뜬 재미있는 음식 타겟을 조준하고 [🎯 슈팅] 버튼으로 맞춰보세요!'
        : nextIdx === 7
          ? '움직이는 선물상자·풍선 10개를 맞추고 최종 보스 상자를 터트리세요!'
          : '안내 화살표(▲)를 따라 첫 번째 목표로 비행하세요.'
    );
  }, [currentMissionIdx, showNotice, resetM8State]);

  // Restart missions from M1 at any time during flight
  const handleRestartFromBeginning = useCallback(() => {
    soundEngine.playClick();
    completedStagesRef.current.clear();
    setCurrentMissionIdx(0);
    setMissionResetKey((k) => k + 1);
    setHoverTimer(0);
    setPassedRingsSet(new Set());
    setHitFoodsSet(new Set());
    resetM8State();
    resetMissionTimers();
    setIsAimLocked(false);
    setCompletedMissionModal(null);
    setEnvironmentTheme(MISSIONS[0]?.theme || 'day');
    physicsRef.current?.resetToHome();
    showNotice(
      '🔄 미션을 M1부터 처음 다시 시작합니다!',
      '출발 헬리패드에서 2.5m 상공으로 이륙해 1단계부터 연속 도전을 시작하세요.'
    );
  }, [showNotice, resetM8State, resetMissionTimers]);

  // Shoot food target projectile handler
  const handleShoot = useCallback(() => {
    startAudioOnGesture();
    shootTriggerRef.current?.();
  }, [startAudioOnGesture]);

  // Food target hit handler from Three.js scene (Mission 6)
  const handleFoodTargetHit = useCallback(
    (targetId: string, label: string, emoji: string) => {
      setHitFoodsSet((prev) => {
        if (prev.has(targetId)) return prev;
        const next = new Set(prev);
        next.add(targetId);
        const remaining = Math.max(0, 5 - next.size);
        if (remaining > 0) {
          showNotice(
            `${emoji} ${label} 명중! (${next.size}/5)`,
            `남은 음식 타겟 ${remaining}개를 화살표(▲)를 따라 찾아 슈팅하세요!`
          );
        }
        return next;
      });
    },
    [showNotice]
  );

  // Mission 8 Wave 1 moving gift/balloon target hit handler
  const handleGiftWaveHit = useCallback(
    (_targetId: string, label: string, emoji: string, waveHits: number, waveTotal: number) => {
      setHitGiftsCount(waveHits);
      if (waveHits < waveTotal) {
        showNotice(
          `${emoji} ${label} 명중! (${waveHits}/${waveTotal})`,
          `남은 움직이는 선물상자·풍선 ${waveTotal - waveHits}개를 맞추면 최종 보스가 등장합니다!`
        );
      }
    },
    [showNotice]
  );

  // Mission 8 Final Boss Gift Box spawn handler
  const handleBossSpawned = useCallback(() => {
    setBossSpawned(true);
    setBossHp(3);
    showNotice(
      '👑 최종 보스 [초대형 선물상자] 등장!!',
      '하늘에 나타난 황금 왕관 초대형 선물상자를 3번 명중시켜 대폭죽을 터트리세요!'
    );
  }, [showNotice]);

  // Mission 8 Boss non-lethal hit handler
  const handleBossHit = useCallback(
    (remainingHp: number, maxHp: number) => {
      setBossHp(remainingHp);
      showNotice(
        `💥 보스 선물상자 명중! (남은 HP ${remainingHp}/${maxHp})`,
        remainingHp === 1 ? '마지막 한 발! 터뜨리면 화려한 대폭죽이 시작됩니다!' : '계속 조준해서 슈팅하세요!'
      );
    },
    [showNotice]
  );

  // Mission 8 Final Boss Defeated -> Multi-wave Fireworks Celebration!
  const handleBossDefeated = useCallback(() => {
    bossDefeatedTimeRef.current = Date.now();
    setBossHp(0);
    setBossDefeated(true);
    showNotice(
      '🎇 보스 선물상자 대폭발! 밤하늘 불꽃축제!',
      '모든 선물상자와 최종 보스를 격파했습니다! 잠시 후 완료 축하창이 열립니다.'
    );

    // Multi-wave screen-wide celebratory fireworks confetti!
    const fireworkColors = ['#f43f5e', '#facc15', '#38bdf8', '#34d399', '#c084fc', '#ffffff'];
    confetti({ particleCount: 90, spread: 90, origin: { x: 0.5, y: 0.45 }, colors: fireworkColors });
    window.setTimeout(() => {
      confetti({ particleCount: 75, spread: 80, origin: { x: 0.25, y: 0.4 }, colors: fireworkColors });
    }, 300);
    window.setTimeout(() => {
      confetti({ particleCount: 75, spread: 80, origin: { x: 0.75, y: 0.4 }, colors: fireworkColors });
    }, 600);
    window.setTimeout(() => {
      confetti({ particleCount: 110, spread: 120, origin: { x: 0.5, y: 0.35 }, colors: fireworkColors });
    }, 950);
  }, [showNotice]);

  // Ring passed handler from Three.js scene
  const handleRingPassed = useCallback((ringId: string) => {
    setPassedRingsSet((prev) => {
      const next = new Set(prev);
      next.add(ringId);

      const curMission = MISSIONS[currentMissionIdx];
      if (curMission) {
        if (curMission.type === 'fly_rings') {
          const corridor = ['corridor_1', 'corridor_2', 'corridor_3'];
          const count = corridor.filter((id) => next.has(id)).length;
          if (count === 1) showNotice('✨ 1단계 관문 통과!', '안내 화살표(▲)를 따라 2호 관문으로 비행하세요.');
          else if (count === 2) showNotice('✨ 2단계 관문 통과!', '안내 화살표(▲)를 따라 마지막 관문으로 비행하세요.');
        } else if (curMission.type === 'slalom_wind') {
          const slalom = ['slalom_1', 'slalom_2', 'slalom_3'];
          const count = slalom.filter((id) => next.has(id)).length;
          if (count === 1) showNotice('✨ 풍차 1번 링 통과!', '안내 화살표(▲)를 따라 풍차 측면 2번 링으로 선회하세요.');
          else if (count === 2) showNotice('✨ 풍차 2번 링 통과!', '안내 화살표(▲)를 따라 탈출 3번 링으로 비행하세요.');
        } else if (curMission.type === 'balloon_scout') {
          const balloon = ['balloon_1', 'balloon_2', 'balloon_3'];
          const count = balloon.filter((id) => next.has(id)).length;
          if (count === 1) showNotice('✨ 열기구 1번 황금 링 통과!', '열기구 옆쪽 2번 황금 링으로 선회하세요.');
          else if (count === 2) showNotice('✨ 열기구 2번 황금 링 통과!', '열기구 주변 마지막 3번 황금 링으로 비행하세요.');
        } else if (curMission.type === 'night_tour') {
          const lake = ['lake_1', 'lake_2', 'lake_3'];
          const count = lake.filter((id) => next.has(id)).length;
          if (count === 1) showNotice('✨ 호숫가 1번 링 통과!', '안내 화살표(▲)를 따라 나룻배 상공으로 비행하세요.');
          else if (count === 2) showNotice('✨ 나룻배 2번 링 통과!', '안내 화살표(▲)를 따라 숲길 3번 링으로 비행하세요.');
        }
      }

      return next;
    });
  }, [currentMissionIdx, showNotice]);

  // Keyboard controls listener (W/S/A/D + Arrow Keys + Space + C + P + H + F/Enter)
  useEffect(() => {
    const activeKeys = new Set<string>();

    const updateFromKeys = () => {
      let leftX = 0;
      let leftY = 0;
      let rightX = 0;
      let rightY = 0;

      // Left stick (Throttle / Yaw) via W/S/A/D
      if (activeKeys.has('KeyW') || activeKeys.has('w')) leftY += 1;
      if (activeKeys.has('KeyS') || activeKeys.has('s')) leftY -= 1;
      if (activeKeys.has('KeyA') || activeKeys.has('a')) leftX -= 1;
      if (activeKeys.has('KeyD') || activeKeys.has('d')) leftX += 1;

      // Right stick (Pitch / Roll) via Arrow Keys
      if (activeKeys.has('ArrowUp')) rightY += 1;
      if (activeKeys.has('ArrowDown')) rightY -= 1;
      if (activeKeys.has('ArrowLeft')) rightX -= 1;
      if (activeKeys.has('ArrowRight')) rightX += 1;

      setControllerState((prev) => ({
        ...prev,
        leftStick: { x: leftX, y: leftY },
        rightStick: { x: rightX, y: rightY },
      }));
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      startAudioOnGesture();
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }

      if (e.code === 'Space') {
        handleTakeoffLanding();
        return;
      }
      if (e.code === 'KeyH') {
        handleTriggerRTH();
        return;
      }
      if (e.code === 'KeyC') {
        handleCameraToggle();
        return;
      }
      if (e.code === 'KeyP') {
        handleTakePhoto();
        return;
      }
      if (e.code === 'KeyF' || e.code === 'Enter') {
        handleShoot();
        return;
      }

      activeKeys.add(e.code);
      updateFromKeys();
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      activeKeys.delete(e.code);
      updateFromKeys();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [handleTakeoffLanding, handleTriggerRTH, handleCameraToggle, handleTakePhoto, handleShoot, startAudioOnGesture]);

  // Dedicated stable 200ms hover timer for Mission 1 (does not reset on 60fps telemetry updates)
  useEffect(() => {
    const curMission = MISSIONS[currentMissionIdx];
    if (!curMission || curMission.type !== 'takeoff_hover') return;

    const timer = window.setInterval(() => {
      const t = telemetryRef.current;
      if (t.isFlying && Math.abs(t.altitude - 2.5) < 1.0 && t.distanceToHome < 3.2) {
        setHoverTimer((prev) => Number((prev + 0.2).toFixed(2)));
      }
    }, 200);

    return () => window.clearInterval(timer);
  }, [currentMissionIdx]);

  // Start mission speedrun clock when takeoff/flight begins after tutorial
  useEffect(() => {
    if (awaitingGroundAfterResetRef.current) {
      if (!telemetry.isFlying) {
        awaitingGroundAfterResetRef.current = false;
      }
      return;
    }
    if (!isTutorialOpen && telemetry.isFlying && missionStartTimeRef.current === null) {
      const now = Date.now();
      missionStartTimeRef.current = now;
      stageStartTimeRef.current = now;
    }
  }, [telemetry.isFlying, isTutorialOpen]);

  // Track airborne status during Mission 7 so ground-start transitions don't falsely trigger landing completion
  useEffect(() => {
    if (currentMissionIdx !== 6) {
      hasFlownInM7Ref.current = false;
    } else if (telemetry.isFlying) {
      hasFlownInM7Ref.current = true;
    }
  }, [currentMissionIdx, telemetry.isFlying]);

  // Mission progress evaluation loop (seamless stage-by-stage continuous progression)
  useEffect(() => {
    const curMission = MISSIONS[currentMissionIdx];
    if (!curMission || completedStagesRef.current.has(curMission.id)) return;

    // Mission 1: Takeoff & Hovering check
    if (curMission.type === 'takeoff_hover') {
      if (hoverTimer >= (curMission.hoverTimeRequired || 4)) {
        completeCurrentStage(currentMissionIdx);
      }
      return;
    }

    // Mission 2: Forward meadow corridor rings
    if (curMission.type === 'fly_rings') {
      const corridorRings = ['corridor_1', 'corridor_2', 'corridor_3'];
      const passedCount = corridorRings.filter((id) => passedRingsSet.has(id)).length;
      if (passedCount >= 3) {
        completeCurrentStage(currentMissionIdx);
      }
      return;
    }

    // Mission 3: Slalom rings
    if (curMission.type === 'slalom_wind') {
      const slalomRings = ['slalom_1', 'slalom_2', 'slalom_3'];
      const passedCount = slalomRings.filter((id) => passedRingsSet.has(id)).length;
      if (passedCount >= 3) {
        completeCurrentStage(currentMissionIdx);
      }
      return;
    }

    // Mission 4: Hot Air Balloon Scout (3 rings around balloon)
    if (curMission.type === 'balloon_scout') {
      const balloonRings = ['balloon_1', 'balloon_2', 'balloon_3'];
      const passedCount = balloonRings.filter((id) => passedRingsSet.has(id)).length;
      if (passedCount >= 3) {
        completeCurrentStage(currentMissionIdx);
      }
      return;
    }

    // Mission 5: Night Firefly Lake Tour
    if (curMission.type === 'night_tour') {
      const lakeRings = ['lake_1', 'lake_2', 'lake_3'];
      const passedCount = lakeRings.filter((id) => passedRingsSet.has(id)).length;
      if (passedCount >= 3) {
        completeCurrentStage(currentMissionIdx);
      }
      return;
    }

    // Mission 6: Sky Food Shooting Mini-Game
    if (curMission.type === 'food_shooting') {
      const targetReq = curMission.targetsRequired || 5;
      if (hitFoodsSet.size >= targetReq) {
        completeCurrentStage(currentMissionIdx);
      }
      return;
    }

    // Mission 7: Floating Laputa Island Touchdown
    if (curMission.type === 'precision_land') {
      if (
        !telemetry.isFlying &&
        ((telemetry.altitude > 14.5 && telemetry.distanceToTarget < 4.5) ||
          (hasFlownInM7Ref.current && telemetry.altitude < 0.4 && telemetry.distanceToHome < 3.0))
      ) {
        completeCurrentStage(currentMissionIdx);
      }
      return;
    }

    // Mission 8: Moving Gift Box, Balloon & Final Boss Fireworks Shooting
    if (curMission.type === 'gift_boss_shooting') {
      if (bossDefeated) {
        const timer = window.setTimeout(() => {
          completeCurrentStage(currentMissionIdx);
        }, 1600);
        return () => window.clearTimeout(timer);
      }
    }
  }, [
    currentMissionIdx,
    hoverTimer,
    telemetry.isFlying,
    telemetry.altitude,
    telemetry.distanceToTarget,
    telemetry.distanceToHome,
    passedRingsSet,
    hitFoodsSet,
    bossDefeated,
    completeCurrentStage,
  ]);

  // Mission progress data
  const currentMission = MISSIONS[currentMissionIdx];
  const passedRingsInCorridor = ['corridor_1', 'corridor_2', 'corridor_3'].filter((id) =>
    passedRingsSet.has(id)
  ).length;
  const passedRingsInSlalom = ['slalom_1', 'slalom_2', 'slalom_3'].filter((id) =>
    passedRingsSet.has(id)
  ).length;
  const passedRingsInBalloon = ['balloon_1', 'balloon_2', 'balloon_3'].filter((id) =>
    passedRingsSet.has(id)
  ).length;
  const passedRingsInLake = ['lake_1', 'lake_2', 'lake_3'].filter((id) =>
    passedRingsSet.has(id)
  ).length;

  let currentRingsPassed = 0;
  if (currentMissionIdx === 1) currentRingsPassed = passedRingsInCorridor;
  else if (currentMissionIdx === 2) currentRingsPassed = passedRingsInSlalom;
  else if (currentMissionIdx === 3) currentRingsPassed = passedRingsInBalloon;
  else if (currentMissionIdx === 4) currentRingsPassed = passedRingsInLake;
  else if (currentMissionIdx === 5) currentRingsPassed = hitFoodsSet.size;
  else if (currentMissionIdx === 7) currentRingsPassed = bossDefeated ? 11 : hitGiftsCount;

  const missionProgress: MissionProgress = {
    missionId: currentMission.id,
    completed: completedMissionModal === currentMission.id,
    stars: 3,
    score: 100,
    currentStep: 1,
    hoverTimer: hoverTimer,
    ringsPassed: currentRingsPassed,
    totalRings: currentMission.targetsRequired || currentMission.ringsRequired || 3,
  };

  // Check 5-minute max flight time completion
  useEffect(() => {
    if (telemetry.flightTime >= 300 && !telemetry.isFlying && !isFlightTimeLimitModalOpen) {
      setIsFlightTimeLimitModalOpen(true);
      soundEngine.playWarning();
    }
  }, [telemetry.flightTime, telemetry.isFlying, isFlightTimeLimitModalOpen]);

  // Stick directional labels based on Mode 2 vs Mode 1
  const isMode2 = settings.controlMode === 'mode2';
  const leftStickLabels = isMode2
    ? {
        label: '왼손 조종 스틱 (모드 2)',
        sub: '고도 상승/하강 & 제자리 회전',
        directions: { up: '상승', down: '하강', left: '좌회전', right: '우회전' },
      }
    : {
        label: '왼손 조종 스틱 (모드 1)',
        sub: '전진/후진 & 제자리 회전',
        directions: { up: '전진', down: '후진', left: '좌회전', right: '우회전' },
      };

  const rightStickLabels = isMode2
    ? {
        label: '오른손 조종 스틱 (모드 2)',
        sub: '전진/후진 & 좌우 비행',
        directions: { up: '전진', down: '후진', left: '좌 이동', right: '우 이동' },
      }
    : {
        label: '오른손 조종 스틱 (모드 1)',
        sub: '고도 상승/하강 & 좌우 비행',
        directions: { up: '상승', down: '하강', left: '좌 이동', right: '우 이동' },
      };

  return (
    <div
      className="fixed inset-0 w-full h-[100dvh] max-h-full overflow-hidden bg-slate-900 select-none touch-none"
      onClick={startAudioOnGesture}
    >
      {/* 1. Three.js Ghibli Simulation Canvas */}
      <SimulationCanvas
        controllerState={controllerState}
        droneSettings={settings}
        cameraMode={cameraMode}
        environmentTheme={environmentTheme}
        currentMissionIndex={currentMissionIdx}
        missionResetKey={missionResetKey}
        isMissionCompleted={completedMissionModal === currentMission.id || missionProgress.completed}
        onRingPassed={handleRingPassed}
        onFoodTargetHit={handleFoodTargetHit}
        onGiftWaveHit={handleGiftWaveHit}
        onBossSpawned={handleBossSpawned}
        onBossHit={handleBossHit}
        onBossDefeated={handleBossDefeated}
        onAimLockChange={setIsAimLocked}
        onTelemetryUpdate={setTelemetry}
        onTargetDirectionUpdate={setTargetAngleDeg}
        onTargetGuidanceUpdate={setTargetGuidance}
        physicsRef={physicsRef}
        captureTriggerRef={captureTriggerRef}
        shootTriggerRef={shootTriggerRef}
      />

      {/* 2. Drone Telemetry HUD (with docked MissionCard row to prevent top-bar overlap) */}
      <DroneHUD
        telemetry={telemetry}
        cameraMode={cameraMode}
        deviceMode={settings.deviceMode}
        onDeviceModeChange={(mode) => handleUpdateSettings({ deviceMode: mode })}
        environmentTheme={environmentTheme}
        onThemeChange={setEnvironmentTheme}
        onCameraToggle={handleCameraToggle}
        onTakeoffLanding={handleTakeoffLanding}
        onResetHome={handleResetHome}
        onTriggerRTH={handleTriggerRTH}
        onTakePhoto={handleTakePhoto}
        onOpenPhotos={() => setIsPhotoAlbumOpen(true)}
        photoCount={photos.length}
        onOpenHelp={() => setIsTutorialOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        targetDirectionAngle={targetAngleDeg}
        targetGuidance={targetGuidance || undefined}
        isCurrentMissionCompleted={completedMissionModal === currentMission.id}
        onNextMission={handleAdvanceToNextMission}
        isShootingMission={currentMission.type === 'food_shooting' || currentMission.type === 'gift_boss_shooting'}
        isAimLocked={isAimLocked}
        onShoot={handleShoot}
        foodHitsCount={currentMission.type === 'gift_boss_shooting' ? hitGiftsCount : hitFoodsSet.size}
        foodTargetsTotal={currentMission.targetsRequired || 5}
        shootingStatusText={
          currentMission.type === 'gift_boss_shooting'
            ? bossSpawned
              ? `👑 최종 보스 상자 (HP ${bossHp}/3)`
              : `🎁 선물·풍선 조준 중 (${hitGiftsCount}/${currentMission.targetsRequired || 10})`
            : undefined
        }
        missionOverlay={
          <MissionCard
            mission={currentMission}
            progress={missionProgress}
            totalMissions={MISSIONS.length}
            missionIndex={currentMissionIdx}
            onSelectMission={(idx) => {
              completedStagesRef.current.delete(MISSIONS[idx]?.id);
              if (idx === 0) {
                completedStagesRef.current.clear();
                resetMissionTimers();
              } else {
                stageStartTimeRef.current = Date.now();
              }
              setCurrentMissionIdx(idx);
              setMissionResetKey((k) => k + 1);
              setHoverTimer(0);
              setPassedRingsSet(new Set());
              setHitFoodsSet(new Set());
              resetM8State();
              setIsAimLocked(false);
              setCompletedMissionModal(null);
              const mTheme = MISSIONS[idx]?.theme;
              if (mTheme) {
                setEnvironmentTheme(mTheme);
              }
            }}
            onRestartMissions={handleRestartFromBeginning}
            hoverTimerSeconds={hoverTimer}
            deviceMode={settings.deviceMode}
            targetGuidance={targetGuidance || undefined}
            onNextMission={handleAdvanceToNextMission}
          />
        }
      />

      {/* 4. Two-Handed Dual Joysticks (양손 구동 조종기 - 스마트폰 & 태블릿 버전 대응) */}
      <div
        className={`absolute ${
          settings.deviceMode === 'tablet'
            ? 'bottom-[max(0.5rem,env(safe-area-inset-bottom))] sm:bottom-[max(0.75rem,env(safe-area-inset-bottom))] px-4 sm:px-8 md:px-10'
            : 'bottom-3 sm:bottom-6 px-3 sm:px-8'
        } left-0 right-0 pointer-events-none flex justify-between items-end z-20 transition-all`}
      >
        {/* Left Thumb Virtual Stick */}
        <div className="pointer-events-auto">
          <VirtualStick
            label={leftStickLabels.label}
            subLabel={leftStickLabels.sub}
            directions={leftStickLabels.directions}
            colorScheme="teal"
            isTablet={settings.deviceMode === 'tablet'}
            onChange={(input) => {
              startAudioOnGesture();
              setControllerState((prev) => ({
                ...prev,
                leftStick: input,
              }));
            }}
          />
        </div>

        {/* Right Thumb Zone: Ergonomic Floating Shoot Button (Mission 6 & Mission 8) + Right Virtual Stick */}
        <div className="flex flex-col items-end gap-2.5 pointer-events-none">
          {(currentMission.type === 'food_shooting' || currentMission.type === 'gift_boss_shooting') && (
            <button
              onClick={handleShoot}
              className={`pointer-events-auto flex flex-col items-center justify-center rounded-full border-2 text-white font-black shadow-2xl transition-all active:scale-90 ${
                settings.deviceMode === 'tablet' ? 'w-[74px] h-[74px] sm:w-20 sm:h-20 text-xs sm:text-sm' : 'w-16 h-16 sm:w-20 sm:h-20 text-xs'
              } ${
                isAimLocked
                  ? 'bg-gradient-to-br from-emerald-400 to-teal-600 border-white ring-4 ring-emerald-400/50 animate-pulse'
                  : 'bg-gradient-to-br from-rose-500 via-orange-500 to-amber-500 border-amber-200/80 opacity-90 hover:opacity-100'
              }`}
              title="슈팅 발사 (단축키 F / Enter)"
            >
              <span className={settings.deviceMode === 'tablet' ? 'text-2xl leading-none' : 'text-lg sm:text-xl leading-none'}>🎯</span>
              <span className="mt-0.5 leading-none">슈팅</span>
            </button>
          )}
          <div className="pointer-events-auto">
            <VirtualStick
              label={rightStickLabels.label}
              subLabel={rightStickLabels.sub}
              directions={rightStickLabels.directions}
              colorScheme="amber"
              isTablet={settings.deviceMode === 'tablet'}
              onChange={(input) => {
                startAudioOnGesture();
                setControllerState((prev) => ({
                  ...prev,
                  rightStick: input,
                }));
              }}
            />
          </div>
        </div>
      </div>

      {/* 5. Mission Completion Celebration Modal */}
      {completedMissionModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md select-none animate-in fade-in duration-200">
          <div className="bg-gradient-to-b from-[#faf6ee] to-[#f4ede1] border-2 border-amber-300 rounded-3xl p-5 sm:p-6 max-w-sm sm:max-w-md w-full text-center shadow-2xl text-slate-800 animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto mb-3 shadow-inner ring-4 ring-amber-200/50">
              <Award className="w-9 h-9" />
            </div>

            <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400 text-amber-800 text-xs font-black mb-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>단계별 미션 완료! • MISSION COMPLETE</span>
            </div>

            <h3 className="text-xl font-black text-slate-900 mt-1">
              {currentMission.rewardBadge}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
              축하합니다! <b>{currentMission.title}</b> 단계를 완벽하게 완수하셨습니다.
            </p>

            {/* Next Mission Guidance Card */}
            {currentMissionIdx < MISSIONS.length - 1 ? (
              <div className="mt-4 p-3.5 bg-white/95 border border-emerald-400/40 rounded-2xl text-left shadow-sm">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">
                    다음 단계 미션 안내
                  </span>
                  <span className="text-[11px] font-mono font-bold text-slate-500">
                    Step {currentMissionIdx + 2} / {MISSIONS.length}
                  </span>
                </div>
                <h4 className="text-sm font-black text-slate-900">
                  {MISSIONS[currentMissionIdx + 1].title}
                </h4>
                <p className="text-xs text-slate-600 mt-0.5 leading-snug">
                  {MISSIONS[currentMissionIdx + 1].description}
                </p>
                <div className="mt-2.5 pt-2 border-t border-slate-200/80 flex items-center gap-1.5 text-[11px] text-amber-800 font-bold">
                  <span className="text-amber-500">💡</span>
                  <span>화면의 <b>안내 화살표(▲)</b>와 <b>3D 빛기둥</b>이 새 목표 위치를 안내합니다.</span>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-2.5">
                {recordedClearMs !== null && (
                  <div className="p-3.5 bg-white/95 border-2 border-amber-300/80 rounded-2xl shadow-sm">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="inline-flex items-center gap-1 text-[11px] font-black text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md">
                        <Timer className="w-3.5 h-3.5 text-amber-600" />
                        <span>{isFullRunClear ? '1~8단계 전체 완주 시간' : '미션 완료 기록 시간'}</span>
                      </span>
                      {isFullRunClear && isNewBestRecord ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-black text-rose-700 bg-rose-100 border border-rose-300 px-2 py-0.5 rounded-full animate-pulse">
                          <Trophy className="w-3 h-3 text-rose-600" /> 신기록 달성!
                        </span>
                      ) : isFullRunClear && bestClearMs !== null ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                          <Trophy className="w-3 h-3 text-amber-500" /> 최고 {formatClockDuration(bestClearMs)}
                        </span>
                      ) : null}
                    </div>

                    <div className="flex items-baseline justify-center gap-2 py-1">
                      <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                        {formatKoreanDuration(recordedClearMs)}
                      </span>
                      <span className="text-xs font-mono font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-md">
                        {formatClockDuration(recordedClearMs)}
                      </span>
                    </div>

                    <div className="mt-2 pt-2 border-t border-slate-200/80 grid grid-cols-4 gap-1 text-[10px]">
                      {MISSIONS.map((m, idx) => {
                        const ms = stageClearTimes[m.id];
                        return (
                          <div
                            key={m.id}
                            className="bg-slate-50 border border-slate-200/70 rounded-lg px-1.5 py-1 flex flex-col items-center"
                          >
                            <span className="font-black text-slate-500">M{idx + 1}</span>
                            <span className="font-mono font-bold text-slate-800">
                              {ms !== undefined ? `${(ms / 1000).toFixed(1)}s` : '-'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-2xl text-slate-700 text-xs font-medium">
                  🎉 모든 8개 비행 미션을 완수하셨습니다! 자유 비행과 항공 사진 촬영을 마음껏 즐겨보세요.
                </div>
              </div>
            )}

            <div className="mt-5 flex flex-col sm:flex-row gap-2">
              <button
                onClick={() => setCompletedMissionModal(null)}
                className="flex-1 py-2.5 px-3 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold transition-colors"
              >
                자유 비행 계속하기
              </button>
              <button
                onClick={() => {
                  completedStagesRef.current.clear();
                  setCurrentMissionIdx(0);
                  setMissionResetKey((k) => k + 1);
                  setHoverTimer(0);
                  setPassedRingsSet(new Set());
                  setHitFoodsSet(new Set());
                  resetM8State();
                  resetMissionTimers();
                  setIsAimLocked(false);
                  setCompletedMissionModal(null);
                  setEnvironmentTheme(MISSIONS[0]?.theme || 'day');
                  physicsRef.current?.resetToHome();
                }}
                className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs sm:text-sm font-black flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-700/30 transition-all active:scale-95"
              >
                <span>처음(M1)부터 다시 도전</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5-B. On-screen Non-blocking Step & Mission Advancement Toast Notification */}
      {missionNotice && (
        <div className="absolute bottom-20 sm:bottom-24 left-1/2 -translate-x-1/2 z-30 pointer-events-none select-none max-w-sm sm:max-w-md w-[88%] animate-in fade-in slide-in-from-bottom-3 duration-300">
          <div className="bg-slate-950/90 backdrop-blur-md border-2 border-amber-400/80 rounded-2xl px-4 py-2 text-white shadow-2xl text-center [word-break:keep-all]">
            <div className="flex items-center justify-center gap-1.5 text-xs sm:text-sm font-black text-amber-300">
              <Sparkles className="w-4 h-4 text-amber-400 animate-spin shrink-0" />
              <span>{missionNotice.title}</span>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-200 mt-0.5 font-medium leading-tight">
              {missionNotice.subtitle}
            </p>
          </div>
        </div>
      )}

      {/* 5-B. 5-Minute Flight Time Completed Modal */}
      {isFlightTimeLimitModalOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm select-none">
          <div className="bg-gradient-to-b from-[#faf6ee] to-[#f4ede1] border-2 border-amber-300 rounded-3xl p-6 max-w-sm w-full text-center shadow-2xl text-slate-800 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto mb-3 shadow-inner">
              <Clock className="w-9 h-9" />
            </div>

            <span className="text-xs font-bold text-amber-700 bg-amber-100 px-2.5 py-0.5 rounded-full">
              최대 비행시간 5분 완료
            </span>

            <h3 className="text-lg font-black text-slate-900 mt-2">
              안전하게 홈으로 복귀했습니다!
            </h3>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              정규 비행시간 <b>5분</b>을 모두 마쳤습니다.<br />
              배터리를 충전하고 새 비행을 준비해 보세요!
            </p>

            <div className="mt-5 flex flex-col gap-2">
              <button
                onClick={() => {
                  if (physicsRef.current) {
                    physicsRef.current.resetFlightTime();
                    physicsRef.current.triggerTakeoff();
                  }
                  setIsFlightTimeLimitModalOpen(false);
                }}
                className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-emerald-700/20 transition-all active:scale-95"
              >
                <span>⚡ 배터리 완충 & 다시 이륙하기</span>
              </button>
              <button
                onClick={() => {
                  if (physicsRef.current) {
                    physicsRef.current.resetToHome();
                  }
                  setIsFlightTimeLimitModalOpen(false);
                }}
                className="w-full py-2.5 px-3 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold transition-colors"
              >
                홈 착륙장에서 대기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. Initial Screen: Welcome & Flight Controls Tutorial Modal */}
      <TutorialModal
        isOpen={isTutorialOpen}
        onClose={() => setIsTutorialOpen(false)}
        onStartFlight={() => {
          setIsTutorialOpen(false);
          startAudioOnGesture();
        }}
        isInitialScreen={isTutorialOpen && !hasAudioStarted.current}
      />

      {/* 7. Captured Photos Postcard Album */}
      <PhotoAlbumModal
        isOpen={isPhotoAlbumOpen}
        onClose={() => setIsPhotoAlbumOpen(false)}
        photos={photos}
        onDeletePhoto={(id) => setPhotos((prev) => prev.filter((p) => p.id !== id))}
      />

      {/* 8. Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onResetMissions={() => {
          completedStagesRef.current.clear();
          setCurrentMissionIdx(0);
          setMissionResetKey((k) => k + 1);
          setHoverTimer(0);
          setPassedRingsSet(new Set());
          setHitFoodsSet(new Set());
          resetM8State();
          resetMissionTimers();
          setIsAimLocked(false);
          setCompletedMissionModal(null);
          setEnvironmentTheme(MISSIONS[0]?.theme || 'day');
        }}
      />
    </div>
  );
}
