import React, { useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CameraViewMode, ControllerState, DroneSettings, DroneTelemetry, EnvironmentTheme, MissionTargetGuidance } from '../types/drone';
import { DronePhysics } from '../utils/dronePhysics';
import { DroneModel } from './DroneModel';
import { GhibliWorld } from './GhibliWorld';
import { GhibliSky } from './GhibliSky';
import { GroundShadow } from './GroundShadow';
import { FoodShootingManager } from './FoodTargets';
import { GiftBossShootingManager } from './GiftBossTargets';
import { soundEngine } from '../utils/audio';

interface SimulationCanvasProps {
  controllerState: ControllerState;
  droneSettings: DroneSettings;
  cameraMode: CameraViewMode;
  environmentTheme: EnvironmentTheme;
  currentMissionIndex: number;
  missionResetKey?: number;
  isMissionCompleted?: boolean;
  onRingPassed: (ringId: string) => void;
  onFoodTargetHit?: (targetId: string, label: string, emoji: string) => void;
  onGiftWaveHit?: (targetId: string, label: string, emoji: string, waveHits: number, waveTotal: number) => void;
  onBossSpawned?: () => void;
  onBossHit?: (remainingHp: number, maxHp: number) => void;
  onBossDefeated?: () => void;
  onAimLockChange?: (locked: boolean) => void;
  onTelemetryUpdate: (telemetry: DroneTelemetry) => void;
  onTargetDirectionUpdate: (angleDeg: number) => void;
  onTargetGuidanceUpdate?: (guidance: MissionTargetGuidance) => void;
  physicsRef: React.MutableRefObject<DronePhysics | null>;
  captureTriggerRef: React.MutableRefObject<(() => string) | null>;
  shootTriggerRef?: React.MutableRefObject<(() => void) | null>;
}

export const SimulationCanvas: React.FC<SimulationCanvasProps> = ({
  controllerState,
  droneSettings,
  cameraMode,
  environmentTheme,
  currentMissionIndex,
  missionResetKey = 0,
  isMissionCompleted = false,
  onRingPassed,
  onFoodTargetHit,
  onGiftWaveHit,
  onBossSpawned,
  onBossHit,
  onBossDefeated,
  onAimLockChange,
  onTelemetryUpdate,
  onTargetDirectionUpdate,
  onTargetGuidanceUpdate,
  physicsRef,
  captureTriggerRef,
  shootTriggerRef,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const worldRef = useRef<GhibliWorld | null>(null);
  const skyRef = useRef<GhibliSky | null>(null);
  const sunLightRef = useRef<THREE.DirectionalLight | null>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);
  const droneModelRef = useRef<DroneModel | null>(null);
  const foodManagerRef = useRef<FoodShootingManager | null>(null);
  const giftBossManagerRef = useRef<GiftBossShootingManager | null>(null);
  const resizeHandlerRef = useRef<(() => void) | null>(null);

  // References to keep render loop in sync without tearing down canvas
  const controllerStateRef = useRef(controllerState);
  controllerStateRef.current = controllerState;

  const droneSettingsRef = useRef(droneSettings);
  droneSettingsRef.current = droneSettings;

  const cameraModeRef = useRef(cameraMode);
  cameraModeRef.current = cameraMode;

  const missionIdxRef = useRef(currentMissionIndex);
  missionIdxRef.current = currentMissionIndex;

  const isMissionCompletedRef = useRef(isMissionCompleted);
  isMissionCompletedRef.current = isMissionCompleted;

  const guidanceCallbackRef = useRef(onTargetGuidanceUpdate);
  guidanceCallbackRef.current = onTargetGuidanceUpdate;

  const foodHitCallbackRef = useRef(onFoodTargetHit);
  foodHitCallbackRef.current = onFoodTargetHit;

  const aimLockCallbackRef = useRef(onAimLockChange);
  aimLockCallbackRef.current = onAimLockChange;

  const giftWaveHitRef = useRef(onGiftWaveHit);
  giftWaveHitRef.current = onGiftWaveHit;

  const bossSpawnedRef = useRef(onBossSpawned);
  bossSpawnedRef.current = onBossSpawned;

  const bossHitRef = useRef(onBossHit);
  bossHitRef.current = onBossHit;

  const bossDefeatedRef = useRef(onBossDefeated);
  bossDefeatedRef.current = onBossDefeated;

  const prevMissionIdxRef = useRef(currentMissionIndex);
  const prevResetKeyRef = useRef(missionResetKey);

  // Manage rings & shooting targets on mission transitions (preserve progress on continuous forward progression)
  useEffect(() => {
    const isManualReset = missionResetKey !== prevResetKeyRef.current;
    const isMovingBack = currentMissionIndex < prevMissionIdxRef.current;
    prevResetKeyRef.current = missionResetKey;
    prevMissionIdxRef.current = currentMissionIndex;

    if (worldRef.current && (isManualReset || isMovingBack)) {
      worldRef.current.resetMissionRings();
    }
    if (foodManagerRef.current) {
      if (isManualReset || isMovingBack || currentMissionIndex === 5) {
        foodManagerRef.current.resetTargets();
      }
      foodManagerRef.current.setActive(currentMissionIndex === 5);
    }
    if (giftBossManagerRef.current) {
      if (isManualReset || isMovingBack || currentMissionIndex === 7) {
        giftBossManagerRef.current.resetTargets();
      }
      giftBossManagerRef.current.setActive(currentMissionIndex === 7);
    }
  }, [currentMissionIndex, missionResetKey]);

  // Initialize Three.js scene once
  useEffect(() => {
    if (!mountRef.current) return;

    // 1. Detect software WebGL
    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    // 2. Initialize Renderer
    const container = mountRef.current;
    const rect = container.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width || container.clientWidth || window.innerWidth));
    const height = Math.max(1, Math.round(rect.height || container.clientHeight || window.innerHeight));

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true, // For photo snapshots
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 3. Initialize Scene & Fog
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.fog = new THREE.FogExp2(0xb6d7a8, 0.0065); // Soft Ghibli horizon haze

    // 4. Initialize Camera (adaptive FOV for tablet aspect ratios to avoid top/bottom cropping)
    const computeCameraFov = (aspect: number, isTablet: boolean): number => {
      if (!isTablet) return 60;
      if (aspect >= 1.25) {
        return Math.min(74, Math.max(64, 64 + (aspect - 1.33) * 14));
      }
      return Math.min(78, Math.max(64, 64 + (1.25 - aspect) * 20));
    };

    const initialAspect = width / height;
    const initialFov = computeCameraFov(initialAspect, droneSettingsRef.current.deviceMode === 'tablet');
    const camera = new THREE.PerspectiveCamera(initialFov, initialAspect, 0.1, 800);
    cameraRef.current = camera;
    camera.position.set(0, 3, 6);

    // 5. Studio Environment Map (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // 6. Balanced Lighting Rig
    const sunLight = new THREE.DirectionalLight(0xfff6dd, 2.2); // Warm golden sunlight
    sunLight.position.set(45, 70, 35);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 160;
    sunLight.shadow.camera.left = -40;
    sunLight.shadow.camera.right = 40;
    sunLight.shadow.camera.top = 40;
    sunLight.shadow.camera.bottom = -40;
    sunLight.shadow.bias = -0.0004;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const hemiLight = new THREE.HemisphereLight(0x88ccff, 0x66aa55, 1.1); // Sky blue to lush meadow fill
    scene.add(hemiLight);
    sunLightRef.current = sunLight;
    hemiLightRef.current = hemiLight;

    // 7. Assemble Ghibli Elements
    const sky = new GhibliSky();
    scene.add(sky.group);
    skyRef.current = sky;

    const world = new GhibliWorld();
    scene.add(world.group);
    worldRef.current = world;

    const droneModel = new DroneModel();
    scene.add(droneModel.group);
    droneModelRef.current = droneModel;

    // 8. Ground Projection Contact Shadow & Landing Guide
    const groundShadow = new GroundShadow();
    scene.add(groundShadow.mesh);

    // 8-B. Food Shooting Targets Manager (Mission 6)
    const foodManager = new FoodShootingManager(renderer.capabilities.getMaxAnisotropy());
    scene.add(foodManager.group);
    foodManagerRef.current = foodManager;
    foodManager.setActive(missionIdxRef.current === 5);

    // 8-C. Moving Gift Box, Balloon & Final Boss Fireworks Manager (Mission 8)
    const giftBossManager = new GiftBossShootingManager();
    scene.add(giftBossManager.group);
    giftBossManagerRef.current = giftBossManager;
    giftBossManager.setActive(missionIdxRef.current === 7);

    // 9. Physics Engine Instance
    const physics = new DronePhysics(droneSettingsRef.current);
    physicsRef.current = physics;

    // Photo Snapshot capture callback
    captureTriggerRef.current = () => {
      renderer.render(scene, camera);
      return renderer.domElement.toDataURL('image/jpeg', 0.88);
    };

    // Shoot projectile callback (handles both Mission 6 and Mission 8)
    if (shootTriggerRef) {
      shootTriggerRef.current = () => {
        soundEngine.playShoot();
        if (missionIdxRef.current === 5) {
          foodManager.fireProjectile(physics.state.position, physics.state.rotation.y);
        } else if (missionIdxRef.current === 7) {
          giftBossManager.fireProjectile(physics.state.position, physics.state.rotation.y);
        }
      };
    }

    // Pre-allocate math helpers for zero GC in render loop
    const _camTarget = new THREE.Vector3();
    const _camLook = new THREE.Vector3();
    const _targetRingPos = new THREE.Vector3();
    let prevTime = performance.now();
    let frameId = 0;
    let lastAimLock = false;

    // Continuous render loop with software-WebGL guard
    function tick() {
      const now = performance.now();
      const dt = Math.min((now - prevTime) / 1000, 0.05);
      prevTime = now;

      // Update Physics
      const controller = controllerStateRef.current;
      physics.updateSettings(droneSettingsRef.current);
      physics.update(dt, controller, GhibliWorld.getTerrainHeight);

      // Sound update: motor pitch & throttle
      const throttleVal =
        droneSettingsRef.current.controlMode === 'mode2'
          ? Math.max(0, controller.leftStick.y)
          : Math.max(0, controller.rightStick.y);
      soundEngine.updateMotor(throttleVal, physics.state.velocity.length(), physics.state.isFlying);

      // Sync 3D Drone Model with Physics
      droneModel.group.position.copy(physics.state.position);
      droneModel.group.rotation.copy(physics.state.rotation);
      droneModel.update(dt, physics.state.propellerSpeed, physics.state.position.y);

      // Update Ground Projection Shadow & Landing Target Ring
      const terrainHeightAtDrone = GhibliWorld.getTerrainHeight(physics.state.position.x, physics.state.position.z);
      const altitudeAboveGround = Math.max(0, physics.state.position.y - terrainHeightAtDrone);
      groundShadow.update(physics.state.position, physics.state.rotation.y, altitudeAboveGround);

      // Update World animations (windmill, clouds, birds, airship, fireflies, smoke)
      sky.update(dt, now * 0.001);
      world.update(dt, now * 0.001);

      const mIdx = missionIdxRef.current;
      const isFoodMission = mIdx === 5;
      const isGiftBossMission = mIdx === 7;
      foodManager.setActive(isFoodMission);
      giftBossManager.setActive(isGiftBossMission);

      if (isFoodMission) {
        foodManager.update(dt, now * 0.001, physics.state.position, (hitTarget) => {
          soundEngine.playTargetHit();
          foodHitCallbackRef.current?.(hitTarget.id, hitTarget.label, hitTarget.emoji);
        });
      }

      if (isGiftBossMission) {
        giftBossManager.update(dt, now * 0.001, physics.state.position, {
          onWaveTargetHit: (hitTarget, waveHits, waveTotal) => {
            soundEngine.playTargetHit();
            giftWaveHitRef.current?.(hitTarget.id, hitTarget.label, hitTarget.emoji, waveHits, waveTotal);
          },
          onBossSpawned: () => {
            soundEngine.playRingPass();
            bossSpawnedRef.current?.();
          },
          onBossHit: (_boss, remainingHp, maxHp) => {
            soundEngine.playTargetHit();
            bossHitRef.current?.(remainingHp, maxHp);
          },
          onBossDefeated: () => {
            soundEngine.playFireworks();
            bossDefeatedRef.current?.();
          },
        });
      }

      const currentAimLock = isFoodMission
        ? foodManager.hasAimLock(physics.state.position, physics.state.rotation.y)
        : isGiftBossMission
          ? giftBossManager.hasAimLock(physics.state.position, physics.state.rotation.y)
          : false;
      if (currentAimLock !== lastAimLock) {
        lastAimLock = currentAimLock;
        aimLockCallbackRef.current?.(currentAimLock);
      }

      // Check Mission Target & Rings for 8 Diverse Missions
      let activeTargetPos: THREE.Vector3 | undefined = undefined;
      let targetName = '목표 지점';
      let targetAlt = 2.5;

      if (isMissionCompletedRef.current && mIdx < 7) {
        // When current mission is completed, point direction directly to the NEXT mission's start location!
        const nextIdx = mIdx + 1;
        if (nextIdx === 1) {
          activeTargetPos = world.rings[1]?.position;
          targetName = '다음 단계: M2. 초원 아치 관문';
          targetAlt = 2.8;
        } else if (nextIdx === 2) {
          activeTargetPos = world.rings[4]?.position;
          targetName = '다음 단계: M3. 풍차 슬라롬 링';
          targetAlt = 5.5;
        } else if (nextIdx === 3) {
          activeTargetPos = world.rings.find((r) => r.id === 'balloon_1')?.position || world.hotAirBalloonPos;
          targetName = '다음 단계: M4. 상공 14m 열기구';
          targetAlt = 14.0;
        } else if (nextIdx === 4) {
          activeTargetPos = world.rings.find((r) => r.id === 'lake_1')?.position;
          targetName = '다음 단계: M5. 반딧불이 호수';
          targetAlt = 3.2;
        } else if (nextIdx === 5) {
          activeTargetPos = foodManager.getFirstTargetPos() || world.landingPadPos;
          targetName = '다음 단계: M6. 하늘 푸드 슈팅';
          targetAlt = 5.0;
        } else if (nextIdx === 6) {
          activeTargetPos = world.floatingIslandPadPos;
          targetName = '다음 단계: M7. 천공 부유섬 신단';
          targetAlt = 16.5;
        } else {
          activeTargetPos = world.landingPadPos;
          targetName = '다음 단계: M8. 자유 탐험';
          targetAlt = 5.0;
        }
      } else {
        if (mIdx === 0) {
          // Mission 1: Hover target ring (id: hover_ring)
          activeTargetPos = world.rings[0]?.position;
          targetName = '상공 2.5m 호버링 링';
          targetAlt = 2.5;
        } else if (mIdx === 1) {
          // Mission 2: Forward meadow corridor (ids: corridor_1, corridor_2, corridor_3)
          const unpassed = world.rings.find((r) => r.order >= 1 && r.order <= 3 && !r.isPassed);
          activeTargetPos = unpassed ? unpassed.position : world.rings[3]?.position;
          const order = unpassed ? unpassed.order : 3;
          targetName = `초원 아치 관문 ${order}호`;
          targetAlt = activeTargetPos ? activeTargetPos.y : 3.0;
        } else if (mIdx === 2) {
          // Mission 3: Windmill Slalom (ids: slalom_1, slalom_2, slalom_3)
          const unpassed = world.rings.find((r) => r.order >= 4 && r.order <= 6 && !r.isPassed);
          activeTargetPos = unpassed ? unpassed.position : world.rings[6]?.position;
          const step = unpassed ? unpassed.order - 3 : 3;
          targetName = `풍차 슬라롬 관문 ${step}호`;
          targetAlt = activeTargetPos ? activeTargetPos.y : 6.0;
        } else if (mIdx === 3) {
          // Mission 4: Hot Air Balloon Scout (3 surrounding golden rings: balloon_1, balloon_2, balloon_3)
          const balloonIds = ['balloon_1', 'balloon_2', 'balloon_3'];
          const unpassed = balloonIds
            .map((id) => world.rings.find((r) => r.id === id))
            .find((r) => r && !r.isPassed);
          activeTargetPos =
            unpassed
              ? unpassed.position
              : world.rings.find((r) => r.id === 'balloon_3')?.position || world.hotAirBalloonPos;
          const step = unpassed ? balloonIds.indexOf(unpassed.id) + 1 : 3;
          targetName = `열기구 주변 황금 링 ${step}호`;
          targetAlt = activeTargetPos ? activeTargetPos.y : 14.5;
        } else if (mIdx === 4) {
          // Mission 5: Night Firefly Lake (ids: lake_1, lake_2, lake_3)
          const unpassed = world.rings.find((r) => r.order >= 8 && r.order <= 10 && !r.isPassed);
          activeTargetPos = unpassed ? unpassed.position : world.rings.find((r) => r.id === 'lake_3')?.position;
          const step = unpassed ? unpassed.order - 7 : 3;
          targetName = `반딧불이 호수 관문 ${step}호`;
          targetAlt = activeTargetPos ? activeTargetPos.y : 3.0;
        } else if (mIdx === 5) {
          // Mission 6: Floating Food Shooting Game
          const nearestFood = foodManager.getNearestUnhitTarget(physics.state.position);
          activeTargetPos = nearestFood ? nearestFood.position : world.landingPadPos;
          targetName = nearestFood
            ? `${nearestFood.emoji} ${nearestFood.label} (조준 후 슈팅!)`
            : '모든 음식 타겟 명중 완료!';
          targetAlt = nearestFood ? nearestFood.position.y : 5.0;
        } else if (mIdx === 6) {
          // Mission 7: Floating Laputa Island Touchdown
          activeTargetPos = world.floatingIslandPadPos;
          targetName = '천공 부유섬 착륙 신단 (16.5m)';
          targetAlt = 16.5;
        } else {
          // Mission 8: Moving Gift Box, Balloon & Final Boss Fireworks Shooting
          const nearestGift = giftBossManager.getNearestActiveTarget(physics.state.position);
          activeTargetPos = nearestGift ? nearestGift.position : world.landingPadPos;
          targetName = nearestGift
            ? nearestGift.isBoss
              ? `👑 최종 보스 상자 (HP ${nearestGift.hp}/${nearestGift.maxHp})`
              : `${nearestGift.emoji} ${nearestGift.label} (조준 슈팅!)`
            : '🎇 최종 보스 폭죽 대성공!';
          targetAlt = nearestGift ? nearestGift.position.y : 10.0;
        }
      }

      // Check collision/passage with rings
      world.rings.forEach((ring) => {
        if (!ring.isPassed && physics.state.isFlying) {
          const dist = physics.state.position.distanceTo(ring.position);
          if (dist < ring.radius * 1.1) {
            ring.isPassed = true;
            // Visual feedback: ring turns vibrant emerald glow
            ring.mesh.children.forEach((c) => {
              if (c instanceof THREE.Mesh) {
                if (c.material instanceof THREE.MeshStandardMaterial) {
                  c.material.color.setHex(0x00ff88);
                  c.material.emissive.setHex(0x00cc66);
                }
              }
            });
            soundEngine.playRingPass();
            onRingPassed(ring.id);
          }
        }
      });

      // Target direction compass calculation & Guidance
      if (activeTargetPos) {
        _targetRingPos.copy(activeTargetPos).sub(physics.state.position);
        const targetAngleRad = Math.atan2(_targetRingPos.x, -_targetRingPos.z);
        let relAngleDeg = ((targetAngleRad - physics.state.rotation.y) * 180) / Math.PI;
        onTargetDirectionUpdate(relAngleDeg);

        if (guidanceCallbackRef.current) {
          const dist = physics.state.position.distanceTo(activeTargetPos);
          const norm = ((relAngleDeg % 360) + 540) % 360 - 180;
          let directionText = '전방 직진';
          if (Math.abs(norm) <= 20) directionText = '전방 직진';
          else if (norm > 20 && norm < 70) directionText = '우측 전방';
          else if (norm >= 70 && norm < 110) directionText = '우측 90° 회전';
          else if (norm >= 110 && norm < 160) directionText = '우측 후방';
          else if (norm < -20 && norm > -70) directionText = '좌측 전방';
          else if (norm <= -70 && norm > -110) directionText = '좌측 90° 회전';
          else if (norm <= -110 && norm > -160) directionText = '좌측 후방';
          else directionText = '기수 180° 선회';

          guidanceCallbackRef.current({
            targetName,
            distance: dist,
            angleDeg: relAngleDeg,
            altDiff: targetAlt - physics.state.position.y,
            directionText,
          });
        }
      }

      // Telemetry update
      const telem = physics.getTelemetry(activeTargetPos);
      onTelemetryUpdate(telem);

      // Camera view update
      const curCamMode = cameraModeRef.current;
      const dronePos = physics.state.position;
      const droneYaw = physics.state.rotation.y;

      if (curCamMode === 'follow') {
        // Smooth 3rd-person follow camera
        const followDist = 3.6;
        const followHeight = 1.4;
        const targetX = dronePos.x + Math.sin(droneYaw) * followDist;
        const targetZ = dronePos.z + Math.cos(droneYaw) * followDist;
        const targetY = Math.max(1.2, dronePos.y + followHeight);

        _camTarget.set(targetX, targetY, targetZ);
        camera.position.lerp(_camTarget, 0.12);

        _camLook.set(
          dronePos.x - Math.sin(droneYaw) * 1.5,
          dronePos.y + 0.5,
          dronePos.z - Math.cos(droneYaw) * 1.5
        );
        camera.lookAt(_camLook);
      } else if (curCamMode === 'fpv') {
        // 1st-person FPV Drone Gimbal camera
        const fpvOffset = new THREE.Vector3(0, 0.2, -0.3).applyEuler(physics.state.rotation);
        camera.position.copy(dronePos).add(fpvOffset);

        const lookDir = new THREE.Vector3(0, 0, -10).applyEuler(physics.state.rotation);
        camera.lookAt(camera.position.clone().add(lookDir));
      } else if (curCamMode === 'topDown') {
        // Top-down tactical aerial view
        camera.position.set(dronePos.x, dronePos.y + 14, dronePos.z);
        camera.lookAt(dronePos.x, dronePos.y, dronePos.z);
        camera.rotation.z = -droneYaw;
      } else {
        // Cinema orbit view
        const orbitRadius = 6.0;
        const orbitSpeed = now * 0.0004;
        camera.position.set(
          dronePos.x + Math.cos(orbitSpeed) * orbitRadius,
          Math.max(1.8, dronePos.y + 2.2),
          dronePos.z + Math.sin(orbitSpeed) * orbitRadius
        );
        camera.lookAt(dronePos.x, dronePos.y + 0.3, dronePos.z);
      }

      // Render Scene
      renderer.render(scene, camera);
      frameId = requestAnimationFrame(tick);
    }

    frameId = requestAnimationFrame(tick);

    // Resize handler (keeps exact canvas aspect ratio & tablet vertical framing on resize/rotation/browser chrome change)
    let orientationTimer: number | null = null;
    const handleResize = () => {
      if (!mountRef.current || !rendererRef.current || !cameraRef.current) return;
      const box = mountRef.current.getBoundingClientRect();
      const w = Math.round(box.width || mountRef.current.clientWidth);
      const h = Math.round(box.height || mountRef.current.clientHeight);
      if (w <= 0 || h <= 0) return;
      const aspect = w / h;
      const isTablet = droneSettingsRef.current.deviceMode === 'tablet';
      cameraRef.current.aspect = aspect;
      cameraRef.current.fov = computeCameraFov(aspect, isTablet);
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      rendererRef.current.setSize(w, h, false);
    };

    const handleOrientationChange = () => {
      handleResize();
      if (orientationTimer !== null) window.clearTimeout(orientationTimer);
      orientationTimer = window.setTimeout(handleResize, 250);
    };

    resizeHandlerRef.current = handleResize;
    handleResize();

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            handleResize();
          })
        : null;
    resizeObserver?.observe(container);

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleOrientationChange);
    window.visualViewport?.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(frameId);
      if (orientationTimer !== null) window.clearTimeout(orientationTimer);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleOrientationChange);
      window.visualViewport?.removeEventListener('resize', handleResize);
      resizeHandlerRef.current = null;
      foodManager.dispose();
      giftBossManager.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [
    onRingPassed,
    onTelemetryUpdate,
    onTargetDirectionUpdate,
    physicsRef,
    captureTriggerRef,
    shootTriggerRef,
  ]);

  // Dynamically update sky, world, lighting, and fog when environmentTheme changes
  useEffect(() => {
    if (!skyRef.current || !worldRef.current || !sceneRef.current) return;
    skyRef.current.setTheme(environmentTheme);
    worldRef.current.setTheme(environmentTheme);

    if (sunLightRef.current && hemiLightRef.current && sceneRef.current.fog) {
      if (environmentTheme === 'day') {
        sunLightRef.current.color.setHex(0xfff6dd);
        sunLightRef.current.intensity = 2.2;
        sunLightRef.current.position.set(45, 70, 35);
        hemiLightRef.current.color.setHex(0x88ccff);
        hemiLightRef.current.groundColor.setHex(0x66aa55);
        (sceneRef.current.fog as THREE.FogExp2).color.setHex(0xb6d7a8);
      } else if (environmentTheme === 'sunset') {
        sunLightRef.current.color.setHex(0xff7733);
        sunLightRef.current.intensity = 1.9;
        sunLightRef.current.position.set(-60, 25, -100);
        hemiLightRef.current.color.setHex(0xf4a261);
        hemiLightRef.current.groundColor.setHex(0x8b3a1d);
        (sceneRef.current.fog as THREE.FogExp2).color.setHex(0xd08c70);
      } else {
        // Night
        sunLightRef.current.color.setHex(0x7799bb);
        sunLightRef.current.intensity = 0.8;
        sunLightRef.current.position.set(-50, 75, -90);
        hemiLightRef.current.color.setHex(0x192a3e);
        hemiLightRef.current.groundColor.setHex(0x0e1722);
        (sceneRef.current.fog as THREE.FogExp2).color.setHex(0x132338);
      }
    }
  }, [environmentTheme]);

  // Re-sync camera FOV & viewport aspect ratio whenever switching between smartphone and tablet mode
  useEffect(() => {
    resizeHandlerRef.current?.();
  }, [droneSettings.deviceMode]);

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 w-full h-full overflow-hidden bg-[#a0d6ed]"
      style={{ touchAction: 'none' }}
    />
  );
};
