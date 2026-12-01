import * as THREE from 'three';

export type GiftTargetKind =
  | 'gift_red'
  | 'balloon_rainbow'
  | 'gift_gold'
  | 'balloon_pink'
  | 'gift_mint'
  | 'balloon_sky'
  | 'gift_purple'
  | 'balloon_orange'
  | 'gift_ruby'
  | 'balloon_emerald'
  | 'boss_gift';

export interface GiftTargetItem {
  id: string;
  kind: GiftTargetKind;
  label: string;
  emoji: string;
  isBoss: boolean;
  hp: number;
  maxHp: number;
  group: THREE.Group;
  bodyGroup: THREE.Group;
  orbitCenter: THREE.Vector3;
  orbitRadiusX: number;
  orbitRadiusZ: number;
  orbitSpeed: number;
  phase: number;
  position: THREE.Vector3;
  radius: number;
  isActive: boolean;
  isHit: boolean;
  hitAnimTimer: number;
  flashTimer: number;
  haloMesh: THREE.Mesh;
}

interface Projectile {
  mesh: THREE.Group;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  life: number;
}

interface FireworkParticle {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
  isFirework: boolean;
}

export interface GiftBossCallbacks {
  onWaveTargetHit: (target: GiftTargetItem, waveHitsCount: number, waveTotal: number) => void;
  onBossSpawned: (boss: GiftTargetItem) => void;
  onBossHit: (boss: GiftTargetItem, remainingHp: number, maxHp: number) => void;
  onBossDefeated: (boss: GiftTargetItem) => void;
}

const _tempVec = new THREE.Vector3();
const _targetDir = new THREE.Vector3();

/**
 * Builds a multi-part 3D Gift Box with ribbon wrap, bow loops, and optional golden boss crown
 */
function buildGiftBoxMesh(
  boxColor: number,
  ribbonColor: number,
  size: number,
  isBoss: boolean
): THREE.Group {
  const boxGroup = new THREE.Group();

  const boxGeo = new THREE.BoxGeometry(size, size * 0.9, size);
  const boxMat = new THREE.MeshStandardMaterial({
    color: boxColor,
    emissive: boxColor,
    emissiveIntensity: isBoss ? 0.25 : 0.16,
    roughness: 0.35,
    metalness: 0.12,
  });
  const box = new THREE.Mesh(boxGeo, boxMat);
  boxGroup.add(box);

  // Box lid overhanging slightly
  const lidGeo = new THREE.BoxGeometry(size * 1.07, size * 0.2, size * 1.07);
  const lid = new THREE.Mesh(lidGeo, boxMat);
  lid.position.y = size * 0.42;
  boxGroup.add(lid);

  const ribbonMat = new THREE.MeshStandardMaterial({
    color: ribbonColor,
    emissive: ribbonColor,
    emissiveIntensity: isBoss ? 0.45 : 0.28,
    roughness: 0.22,
    metalness: 0.55,
  });

  // Crossed satin ribbons
  const rib1Geo = new THREE.BoxGeometry(size * 1.09, size * 0.98, size * 0.18);
  const rib1 = new THREE.Mesh(rib1Geo, ribbonMat);
  rib1.position.y = size * 0.04;
  boxGroup.add(rib1);

  const rib2Geo = new THREE.BoxGeometry(size * 0.18, size * 0.98, size * 1.09);
  const rib2 = new THREE.Mesh(rib2Geo, ribbonMat);
  rib2.position.y = size * 0.04;
  boxGroup.add(rib2);

  // Top Bow Loops
  const bowGeo = new THREE.TorusGeometry(size * 0.2, size * 0.055, 10, 20);
  const leftBow = new THREE.Mesh(bowGeo, ribbonMat);
  leftBow.position.set(-size * 0.18, size * 0.62, 0);
  leftBow.rotation.z = 0.45;
  boxGroup.add(leftBow);

  const rightBow = new THREE.Mesh(bowGeo, ribbonMat);
  rightBow.position.set(size * 0.18, size * 0.62, 0);
  rightBow.rotation.z = -0.45;
  boxGroup.add(rightBow);

  // Boss Crown floating above giant boss box
  if (isBoss) {
    const crownGroup = new THREE.Group();
    crownGroup.position.y = size * 0.95;

    const crownMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.65,
      metalness: 0.8,
      roughness: 0.18,
    });
    const bandGeo = new THREE.CylinderGeometry(size * 0.28, size * 0.24, size * 0.16, 16);
    crownGroup.add(new THREE.Mesh(bandGeo, crownMat));

    const spikeGeo = new THREE.ConeGeometry(size * 0.09, size * 0.24, 6);
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(spikeGeo, crownMat);
      spike.position.set(Math.cos(ang) * size * 0.22, size * 0.16, Math.sin(ang) * size * 0.22);
      crownGroup.add(spike);
    }
    boxGroup.add(crownGroup);
  }

  return boxGroup;
}

/**
 * Builds a colorful glossy 3D Balloon with rainbow stripes, knot, dangling string, and star charm
 */
function buildBalloonMesh(primaryColor: number, stripeColor: number, scale: number): THREE.Group {
  const balloonGroup = new THREE.Group();

  // Main plump balloon ovoid
  const sphereGeo = new THREE.SphereGeometry(scale, 24, 20);
  sphereGeo.scale(1, 1.18, 1);
  const sphereMat = new THREE.MeshStandardMaterial({
    color: primaryColor,
    emissive: primaryColor,
    emissiveIntensity: 0.22,
    roughness: 0.18,
    metalness: 0.15,
  });
  const balloon = new THREE.Mesh(sphereGeo, sphereMat);
  balloon.position.y = scale * 0.35;
  balloonGroup.add(balloon);

  // Decorative bright equator stripe band
  const bandGeo = new THREE.TorusGeometry(scale * 0.98, scale * 0.11, 10, 28);
  bandGeo.rotateX(Math.PI / 2);
  const bandMat = new THREE.MeshStandardMaterial({
    color: stripeColor,
    emissive: stripeColor,
    emissiveIntensity: 0.35,
    roughness: 0.25,
  });
  const band = new THREE.Mesh(bandGeo, bandMat);
  band.position.y = scale * 0.35;
  balloonGroup.add(band);

  // Top highlight star
  const topStar = new THREE.Mesh(
    new THREE.OctahedronGeometry(scale * 0.24, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 0.6,
    })
  );
  topStar.position.y = scale * 1.65;
  balloonGroup.add(topStar);

  // Knot cone at bottom
  const knot = new THREE.Mesh(new THREE.ConeGeometry(scale * 0.18, scale * 0.28, 10), sphereMat);
  knot.position.y = -scale * 0.88;
  balloonGroup.add(knot);

  // Dangling string + little gift charm
  const stringGeo = new THREE.CylinderGeometry(0.03, 0.03, scale * 1.2, 6);
  const stringMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
  const stringMesh = new THREE.Mesh(stringGeo, stringMat);
  stringMesh.position.y = -scale * 1.5;
  balloonGroup.add(stringMesh);

  const charm = new THREE.Mesh(
    new THREE.BoxGeometry(scale * 0.42, scale * 0.36, scale * 0.42),
    bandMat
  );
  charm.position.y = -scale * 2.15;
  balloonGroup.add(charm);

  return balloonGroup;
}

export class GiftBossShootingManager {
  public group: THREE.Group;
  public targets: GiftTargetItem[] = [];
  private bossTarget: GiftTargetItem | null = null;
  private projectiles: Projectile[] = [];
  private particles: FireworkParticle[] = [];

  private sharedProjCoreGeo: THREE.SphereGeometry;
  private sharedProjCoreMat: THREE.MeshStandardMaterial;
  private sharedProjHaloGeo: THREE.SphereGeometry;
  private sharedProjHaloMat: THREE.MeshBasicMaterial;
  private sharedParticleGeo: THREE.DodecahedronGeometry;
  private sharedSparkleGeo: THREE.OctahedronGeometry;

  private isActive = false;
  private waveCompleted = false;
  private bossDefeated = false;

  constructor() {
    this.group = new THREE.Group();
    this.group.visible = false;

    this.sharedProjCoreGeo = new THREE.SphereGeometry(0.26, 14, 14);
    this.sharedProjCoreMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf43f5e,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });

    this.sharedProjHaloGeo = new THREE.SphereGeometry(0.46, 12, 12);
    this.sharedProjHaloMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending,
    });

    this.sharedParticleGeo = new THREE.DodecahedronGeometry(0.24, 0);
    this.sharedSparkleGeo = new THREE.OctahedronGeometry(0.32, 0);

    this.createWaveAndBossTargets();
  }

  private createWaveAndBossTargets() {
    const waveConfigs: {
      id: string;
      kind: GiftTargetKind;
      label: string;
      emoji: string;
      center: THREE.Vector3;
      rx: number;
      rz: number;
      speed: number;
      phase: number;
      isBalloon: boolean;
      color1: number;
      color2: number;
    }[] = [
      {
        id: 'gift_red',
        kind: 'gift_red',
        label: '빨간 리본 선물상자',
        emoji: '🎁',
        center: new THREE.Vector3(-12, 8.5, -18),
        rx: 6.5,
        rz: 4.5,
        speed: 0.58,
        phase: 0,
        isBalloon: false,
        color1: 0xe11d48,
        color2: 0xfacc15,
      },
      {
        id: 'balloon_rainbow',
        kind: 'balloon_rainbow',
        label: '무지개 빛 풍선',
        emoji: '🎈',
        center: new THREE.Vector3(12, 10.5, -22),
        rx: 7.0,
        rz: 5.0,
        speed: 0.52,
        phase: 1.1,
        isBalloon: true,
        color1: 0x38bdf8,
        color2: 0xfde047,
      },
      {
        id: 'gift_gold',
        kind: 'gift_gold',
        label: '황금 별빛 선물상자',
        emoji: '🎁',
        center: new THREE.Vector3(0, 11.5, -34),
        rx: 9.0,
        rz: 5.0,
        speed: 0.5,
        phase: 2.2,
        isBalloon: false,
        color1: 0xf59e0b,
        color2: 0x10b981,
      },
      {
        id: 'balloon_pink',
        kind: 'balloon_pink',
        label: '핑크 파티 풍선',
        emoji: '🎈',
        center: new THREE.Vector3(-24, 9.5, -10),
        rx: 5.5,
        rz: 7.5,
        speed: 0.62,
        phase: 3.3,
        isBalloon: true,
        color1: 0xec4899,
        color2: 0xfef08a,
      },
      {
        id: 'gift_mint',
        kind: 'gift_mint',
        label: '민트 파스텔 선물상자',
        emoji: '🎁',
        center: new THREE.Vector3(22, 8.5, -10),
        rx: 6.0,
        rz: 6.0,
        speed: 0.56,
        phase: 4.4,
        isBalloon: false,
        color1: 0x14b8a6,
        color2: 0xf43f5e,
      },
      {
        id: 'balloon_sky',
        kind: 'balloon_sky',
        label: '하늘 구름 풍선',
        emoji: '🎈',
        center: new THREE.Vector3(-18, 9.2, 16),
        rx: 7.5,
        rz: 5.5,
        speed: 0.55,
        phase: 0.8,
        isBalloon: true,
        color1: 0x0ea5e9,
        color2: 0xffffff,
      },
      {
        id: 'gift_purple',
        kind: 'gift_purple',
        label: '보라 보석 선물상자',
        emoji: '🎁',
        center: new THREE.Vector3(18, 10.2, 18),
        rx: 6.5,
        rz: 6.5,
        speed: 0.6,
        phase: 1.9,
        isBalloon: false,
        color1: 0x8b5cf6,
        color2: 0xfbbf24,
      },
      {
        id: 'balloon_orange',
        kind: 'balloon_orange',
        label: '선셋 오렌지 풍선',
        emoji: '🎈',
        center: new THREE.Vector3(-2, 12.0, 26),
        rx: 8.5,
        rz: 4.5,
        speed: 0.5,
        phase: 2.9,
        isBalloon: true,
        color1: 0xf97316,
        color2: 0xfef08a,
      },
      {
        id: 'gift_ruby',
        kind: 'gift_ruby',
        label: '루비 하트 선물상자',
        emoji: '🎁',
        center: new THREE.Vector3(28, 7.8, 28),
        rx: 7.0,
        rz: 5.5,
        speed: 0.64,
        phase: 4.0,
        isBalloon: false,
        color1: 0xf43f5e,
        color2: 0xe0f2fe,
      },
      {
        id: 'balloon_emerald',
        kind: 'balloon_emerald',
        label: '에메랄드 별 풍선',
        emoji: '🎈',
        center: new THREE.Vector3(-22, 12.4, -30),
        rx: 6.5,
        rz: 6.0,
        speed: 0.54,
        phase: 5.2,
        isBalloon: true,
        color1: 0x10b981,
        color2: 0xfde047,
      },
    ];

    const smallHaloGeo = new THREE.RingGeometry(2.1, 2.35, 32);

    waveConfigs.forEach((cfg) => {
      const targetGroup = new THREE.Group();
      const bodyGroup = cfg.isBalloon
        ? buildBalloonMesh(cfg.color1, cfg.color2, 1.35)
        : buildGiftBoxMesh(cfg.color1, cfg.color2, 2.0, false);

      targetGroup.add(bodyGroup);

      const haloMat = new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
      });
      const haloMesh = new THREE.Mesh(smallHaloGeo, haloMat);
      targetGroup.add(haloMesh);

      targetGroup.position.copy(cfg.center);
      this.group.add(targetGroup);

      this.targets.push({
        id: cfg.id,
        kind: cfg.kind,
        label: cfg.label,
        emoji: cfg.emoji,
        isBoss: false,
        hp: 1,
        maxHp: 1,
        group: targetGroup,
        bodyGroup,
        orbitCenter: cfg.center.clone(),
        orbitRadiusX: cfg.rx,
        orbitRadiusZ: cfg.rz,
        orbitSpeed: cfg.speed,
        phase: cfg.phase,
        position: cfg.center.clone(),
        radius: 2.1,
        isActive: true,
        isHit: false,
        hitAnimTimer: 0,
        flashTimer: 0,
        haloMesh,
      });
    });

    // Final Boss: Giant Crowned Golden-Crimson Gift Box (hidden until Wave 1 is cleared)
    const bossGroup = new THREE.Group();
    const bossBody = buildGiftBoxMesh(0xdc2626, 0xfacc15, 3.8, true);
    bossGroup.add(bossBody);

    const bossHaloGeo = new THREE.RingGeometry(3.6, 4.05, 40);
    const bossHaloMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.7,
      side: THREE.DoubleSide,
    });
    const bossHalo = new THREE.Mesh(bossHaloGeo, bossHaloMat);
    bossGroup.add(bossHalo);

    const bossCenter = new THREE.Vector3(0, 12.0, -24);
    bossGroup.position.copy(bossCenter);
    bossGroup.visible = false;
    this.group.add(bossGroup);

    const bossItem: GiftTargetItem = {
      id: 'boss_gift',
      kind: 'boss_gift',
      label: '초대형 최종 보스 선물상자',
      emoji: '👑',
      isBoss: true,
      hp: 3,
      maxHp: 3,
      group: bossGroup,
      bodyGroup: bossBody,
      orbitCenter: bossCenter,
      orbitRadiusX: 9.0,
      orbitRadiusZ: 5.5,
      orbitSpeed: 0.32,
      phase: 0,
      position: bossCenter.clone(),
      radius: 3.4,
      isActive: false,
      isHit: false,
      hitAnimTimer: 0,
      flashTimer: 0,
      haloMesh: bossHalo,
    };

    this.bossTarget = bossItem;
    this.targets.push(bossItem);
  }

  public setActive(active: boolean) {
    this.isActive = active;
    this.group.visible = active;
  }

  public resetTargets() {
    this.waveCompleted = false;
    this.bossDefeated = false;

    this.targets.forEach((t) => {
      t.isHit = false;
      t.hitAnimTimer = 0;
      t.flashTimer = 0;
      t.hp = t.maxHp;
      t.group.scale.setScalar(1);
      t.position.copy(t.orbitCenter);
      t.group.position.copy(t.orbitCenter);
      if (t.isBoss) {
        t.isActive = false;
        t.group.visible = false;
      } else {
        t.isActive = true;
        t.group.visible = true;
      }
    });

    this.projectiles.forEach((p) => this.group.remove(p.mesh));
    this.projectiles = [];
    this.particles.forEach((p) => this.group.remove(p.mesh));
    this.particles = [];
  }

  public getFirstTargetPos(): THREE.Vector3 | undefined {
    return this.targets[0]?.orbitCenter;
  }

  public getNearestActiveTarget(dronePos: THREE.Vector3): GiftTargetItem | undefined {
    let nearest: GiftTargetItem | undefined;
    let bestDist = Infinity;
    for (const t of this.targets) {
      if (!t.isActive || t.isHit) continue;
      const d = dronePos.distanceTo(t.position);
      if (d < bestDist) {
        bestDist = d;
        nearest = t;
      }
    }
    return nearest;
  }

  public hasAimLock(dronePos: THREE.Vector3, droneYaw: number): boolean {
    if (!this.isActive) return false;
    const fwdX = -Math.sin(droneYaw);
    const fwdZ = -Math.cos(droneYaw);

    for (const t of this.targets) {
      if (!t.isActive || t.isHit) continue;
      _tempVec.copy(t.position).sub(dronePos);
      const dist = _tempVec.length();
      if (dist > 75) continue;
      const horizLen = Math.hypot(_tempVec.x, _tempVec.z) || 1;
      const dot = (_tempVec.x * fwdX + _tempVec.z * fwdZ) / horizLen;
      if (dot > (t.isBoss ? 0.8 : 0.83)) return true;
    }
    return false;
  }

  public fireProjectile(dronePos: THREE.Vector3, droneYaw: number) {
    if (!this.isActive) return;

    const fwdX = -Math.sin(droneYaw);
    const fwdZ = -Math.cos(droneYaw);
    _targetDir.set(fwdX, 0, fwdZ).normalize();

    let bestDot = 0.82;
    let lockedTarget: GiftTargetItem | null = null;
    for (const t of this.targets) {
      if (!t.isActive || t.isHit) continue;
      _tempVec.copy(t.position).sub(dronePos);
      const dist = _tempVec.length();
      if (dist > 80 || dist < 0.5) continue;
      const horizLen = Math.hypot(_tempVec.x, _tempVec.z) || 1;
      const dot = (_tempVec.x * fwdX + _tempVec.z * fwdZ) / horizLen;
      if (dot > bestDot) {
        bestDot = dot;
        lockedTarget = t;
      }
    }

    if (lockedTarget) {
      _targetDir.copy(lockedTarget.position).sub(dronePos).normalize();
    }

    const projGroup = new THREE.Group();
    projGroup.add(new THREE.Mesh(this.sharedProjCoreGeo, this.sharedProjCoreMat));
    projGroup.add(new THREE.Mesh(this.sharedProjHaloGeo, this.sharedProjHaloMat));

    const startPos = dronePos.clone().addScaledVector(_targetDir, 0.7);
    projGroup.position.copy(startPos);
    this.group.add(projGroup);

    this.projectiles.push({
      mesh: projGroup,
      position: startPos,
      velocity: _targetDir.clone().multiplyScalar(46),
      life: 2.0,
    });
  }

  private spawnHitBurst(center: THREE.Vector3, count = 16) {
    const burstColors = [0xf43f5e, 0xfacc15, 0x34d399, 0x38bdf8, 0xc084fc];
    for (let i = 0; i < count; i++) {
      const col = burstColors[i % burstColors.length];
      const mat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.8,
        roughness: 0.25,
      });
      const mesh = new THREE.Mesh(this.sharedParticleGeo, mat);
      mesh.position.copy(center);
      this.group.add(mesh);

      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.3) * Math.PI;
      const speed = 5 + Math.random() * 8;
      this.particles.push({
        mesh,
        velocity: new THREE.Vector3(
          Math.cos(theta) * Math.cos(phi) * speed,
          Math.sin(phi) * speed + 3.0,
          Math.sin(theta) * Math.cos(phi) * speed
        ),
        life: 0.85,
        maxLife: 0.85,
        gravity: 9.5,
        isFirework: false,
      });
    }
  }

  /**
   * Massive multi-cluster 3D Fireworks Explosion when the Final Boss Gift Box bursts!
   */
  private spawnGrandFireworks(center: THREE.Vector3) {
    const fireworkPalettes = [
      [0xf43f5e, 0xfb7185, 0xfef08a],
      [0x38bdf8, 0x818cf8, 0xffffff],
      [0xfacc15, 0xf97316, 0xfde047],
      [0x34d399, 0x2dd4bf, 0xfef08a],
    ];

    const subCenters = [
      center.clone(),
      center.clone().add(new THREE.Vector3(-6, 4.5, -2)),
      center.clone().add(new THREE.Vector3(6, 5.0, 2)),
      center.clone().add(new THREE.Vector3(0, 7.5, -4)),
    ];

    subCenters.forEach((origin, cIdx) => {
      const palette = fireworkPalettes[cIdx % fireworkPalettes.length];
      const count = cIdx === 0 ? 28 : 16;
      for (let i = 0; i < count; i++) {
        const col = palette[i % palette.length];
        const mat = new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 1.4,
          roughness: 0.15,
        });
        const mesh = new THREE.Mesh(
          i % 2 === 0 ? this.sharedSparkleGeo : this.sharedParticleGeo,
          mat
        );
        mesh.position.copy(origin);
        mesh.scale.setScalar(cIdx === 0 ? 1.5 : 1.2);
        this.group.add(mesh);

        const theta = (i / count) * Math.PI * 2 + Math.random() * 0.3;
        const phi = (Math.random() - 0.15) * Math.PI;
        const speed = 8 + Math.random() * 11;

        this.particles.push({
          mesh,
          velocity: new THREE.Vector3(
            Math.cos(theta) * Math.cos(phi) * speed,
            Math.sin(phi) * speed + 5.5,
            Math.sin(theta) * Math.cos(phi) * speed
          ),
          life: 1.9 + Math.random() * 0.8,
          maxLife: 2.7,
          gravity: 5.5,
          isFirework: true,
        });
      }
    });
  }

  public update(
    dt: number,
    time: number,
    dronePos: THREE.Vector3,
    callbacks: GiftBossCallbacks
  ) {
    if (!this.isActive) return;

    const nearest = this.getNearestActiveTarget(dronePos);

    // 1. Animate slowly moving gift boxes, balloons, and boss
    this.targets.forEach((t, idx) => {
      if (t.isHit) {
        if (t.group.visible) {
          t.hitAnimTimer += dt;
          const s = 1 + t.hitAnimTimer * (t.isBoss ? 5.0 : 3.2);
          t.group.scale.setScalar(Math.max(0.01, s * (1 - t.hitAnimTimer * 2.8)));
          t.group.rotation.y += dt * 15;
          if (t.hitAnimTimer > 0.32) {
            t.group.visible = false;
          }
        }
        return;
      }

      if (!t.isActive) return;

      // Smooth lively drifting path in the sky
      const ang = time * t.orbitSpeed + t.phase;
      const dx = Math.cos(ang) * t.orbitRadiusX;
      const dz = Math.sin(ang * (t.isBoss ? 2 : idx % 2 === 0 ? 1 : 1.5)) * t.orbitRadiusZ;
      const dy = Math.sin(time * 1.6 + idx * 0.9) * (t.isBoss ? 1.2 : 1.15);

      t.position.set(t.orbitCenter.x + dx, t.orbitCenter.y + dy, t.orbitCenter.z + dz);
      t.group.position.copy(t.position);

      // Gentle spin and playful bob tilt on the gift box / balloon body
      t.bodyGroup.rotation.y = time * (t.isBoss ? 0.65 : 0.95) + idx;
      t.bodyGroup.rotation.z = Math.sin(time * 1.9 + idx) * (t.isBoss ? 0.06 : 0.12);

      // Hit wobble & scale pulse when boss takes non-lethal damage
      if (t.flashTimer > 0) {
        t.flashTimer = Math.max(0, t.flashTimer - dt);
        const pulse = 1 + Math.sin(t.flashTimer * 35) * 0.14;
        t.group.scale.setScalar(pulse);
      } else if (t.isBoss) {
        // Gentle majestic breathing scale for Boss Gift Box
        t.group.scale.setScalar(1 + Math.sin(time * 3) * 0.04);
      }

      // Face halo toward drone
      t.haloMesh.lookAt(dronePos);
      const haloMat = t.haloMesh.material as THREE.MeshBasicMaterial;
      if (t.isBoss) {
        haloMat.color.setHex(t.hp === 1 ? 0xf43f5e : 0xfacc15);
        haloMat.opacity = 0.7 + Math.sin(time * 5) * 0.2;
      } else if (nearest && nearest.id === t.id) {
        haloMat.color.setHex(0x10b981);
        haloMat.opacity = 0.8;
      } else {
        haloMat.color.setHex(0xfbbf24);
        haloMat.opacity = 0.35;
      }
    });

    // 2. Update projectiles & check collisions
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.position.addScaledVector(p.velocity, dt);
      p.mesh.position.copy(p.position);
      p.mesh.rotation.y += dt * 10;

      let hitSomething = false;
      for (const t of this.targets) {
        if (!t.isActive || t.isHit) continue;
        if (p.position.distanceTo(t.position) < t.radius * 1.35) {
          hitSomething = true;

          if (!t.isBoss) {
            t.isHit = true;
            t.hitAnimTimer = 0;
            this.spawnHitBurst(t.position, 18);

            const waveHits = this.targets.filter((item) => !item.isBoss && item.isHit).length;
            const waveTotal = this.targets.filter((item) => !item.isBoss).length;
            callbacks.onWaveTargetHit(t, waveHits, waveTotal);

            // Spawn Final Giant Boss Gift Box once all Wave 1 moving targets are cleared!
            if (waveHits >= waveTotal && !this.waveCompleted && this.bossTarget) {
              this.waveCompleted = true;
              this.bossTarget.isActive = true;
              this.bossTarget.group.visible = true;
              this.bossTarget.flashTimer = 0.6;
              this.spawnHitBurst(this.bossTarget.position, 24);
              callbacks.onBossSpawned(this.bossTarget);
            }
          } else {
            // Boss Gift Box hit!
            t.hp = Math.max(0, t.hp - 1);
            t.flashTimer = 0.45;
            if (t.hp > 0) {
              this.spawnHitBurst(t.position, 22);
              callbacks.onBossHit(t, t.hp, t.maxHp);
            } else if (!this.bossDefeated) {
              this.bossDefeated = true;
              t.isHit = true;
              t.hitAnimTimer = 0;
              this.spawnGrandFireworks(t.position);
              callbacks.onBossDefeated(t);
            }
          }
          break;
        }
      }

      if (hitSomething || p.life <= 0) {
        this.group.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    // 3. Update hit bursts & grand fireworks particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.velocity.y -= pt.gravity * dt;
      if (pt.isFirework) {
        pt.velocity.multiplyScalar(1 - dt * 0.65); // gentle firework air drag
      }
      pt.mesh.position.addScaledVector(pt.velocity, dt);
      pt.mesh.rotation.x += dt * 7;
      pt.mesh.rotation.y += dt * 7;
      const frac = Math.max(0.01, pt.life / pt.maxLife);
      pt.mesh.scale.setScalar((pt.isFirework ? 1.45 : 1.0) * frac);

      if (pt.life <= 0) {
        this.group.remove(pt.mesh);
        (pt.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
      }
    }
  }

  public dispose() {
    this.sharedProjCoreGeo.dispose();
    this.sharedProjCoreMat.dispose();
    this.sharedProjHaloGeo.dispose();
    this.sharedProjHaloMat.dispose();
    this.sharedParticleGeo.dispose();
    this.sharedSparkleGeo.dispose();
  }
}
