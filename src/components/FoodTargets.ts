import * as THREE from 'three';

export type FoodKind = 'pizza' | 'burger' | 'donut' | 'chicken' | 'cake';

export interface FoodTargetItem {
  id: string;
  kind: FoodKind;
  label: string;
  emoji: string;
  group: THREE.Group;
  basePosition: THREE.Vector3;
  position: THREE.Vector3;
  radius: number;
  isHit: boolean;
  hitAnimTimer: number;
  haloMesh: THREE.Mesh;
  orbitStar: THREE.Mesh;
}

interface Projectile {
  mesh: THREE.Group;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  life: number;
}

interface HitParticle {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  life: number;
  maxLife: number;
}

const _tempVec = new THREE.Vector3();
const _targetDir = new THREE.Vector3();

/**
 * Procedural CanvasTexture generator for playful, expressive food target illustrations
 * Zero external image dependencies - 100% crisp Canvas 2D artwork in SRGBColorSpace.
 */
function createFoodCardTexture(kind: FoodKind, label: string, maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;

  // 1. Cheerful target bullseye background
  const bgColors: Record<FoodKind, [string, string]> = {
    pizza: ['#fff7ed', '#fed7aa'],
    burger: ['#fefce8', '#fde047'],
    donut: ['#fdf2f8', '#fbcfe8'],
    chicken: ['#fffbeb', '#fcd34d'],
    cake: ['#fef2f2', '#fecaca'],
  };
  const [innerBg, outerBg] = bgColors[kind];
  const grad = ctx.createRadialGradient(cx, cy, 40, cx, cy, 250);
  grad.addColorStop(0, innerBg);
  grad.addColorStop(1, outerBg);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Target concentric rings
  ctx.strokeStyle = 'rgba(239, 68, 68, 0.25)';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(cx, cy, 222, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, 180, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.translate(cx, cy - 22);

  // 2. Draw custom cute food illustration
  if (kind === 'pizza') {
    // Crust arc
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.moveTo(0, 125);
    ctx.lineTo(-115, -95);
    ctx.quadraticCurveTo(0, -145, 115, -95);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#78350f';
    ctx.stroke();

    // Melted cheese triangle
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(0, 115);
    ctx.lineTo(-92, -70);
    ctx.quadraticCurveTo(0, -108, 92, -70);
    ctx.closePath();
    ctx.fill();

    // Pepperoni slices
    const peps = [
      { x: -35, y: -35, r: 20 },
      { x: 35, y: -38, r: 22 },
      { x: 0, y: 25, r: 21 },
      { x: -18, y: -70, r: 14 },
    ];
    peps.forEach((p) => {
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 3;
      ctx.stroke();
    });

    // Cute smiling face
    drawCuteFace(ctx, 0, -5);
  } else if (kind === 'burger') {
    // Bottom bun
    ctx.fillStyle = '#d97706';
    roundRect(ctx, -105, 42, 210, 46, 22);
    ctx.fill();
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Patty
    ctx.fillStyle = '#7c2d12';
    roundRect(ctx, -114, 14, 228, 34, 16);
    ctx.fill();
    ctx.stroke();

    // Melted cheese slice
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(-110, 16);
    ctx.lineTo(110, 16);
    ctx.lineTo(75, 42);
    ctx.lineTo(0, 22);
    ctx.lineTo(-65, 44);
    ctx.closePath();
    ctx.fill();

    // Lettuce waves
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    for (let x = -112; x <= 112; x += 28) {
      ctx.arc(x, 6, 18, 0, Math.PI * 2);
    }
    ctx.fill();

    // Tomato slice
    ctx.fillStyle = '#ef4444';
    roundRect(ctx, -98, -20, 196, 20, 10);
    ctx.fill();

    // Top bun
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(0, -16, 105, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Sesame seeds
    ctx.fillStyle = '#fef3c7';
    [
      [-50, -65],
      [-15, -82],
      [35, -75],
      [62, -52],
      [-70, -42],
    ].forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.ellipse(sx, sy, 8, 4, 0.3, 0, Math.PI * 2);
      ctx.fill();
    });

    drawCuteFace(ctx, 0, -45);
  } else if (kind === 'donut') {
    // Dough ring
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(0, 0, 112, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#92400e';
    ctx.stroke();

    // Pink strawberry frosting
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.arc(0, -4, 98, 0, Math.PI * 2);
    ctx.fill();

    // Center donut hole
    ctx.fillStyle = innerBg;
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Colorful sprinkles
    const sprinkleColors = ['#ef4444', '#3b82f6', '#22c55e', '#facc15', '#ffffff'];
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const r = 64 + (i % 2) * 18;
      ctx.save();
      ctx.translate(Math.cos(ang) * r, Math.sin(ang) * r);
      ctx.rotate(ang + 0.6);
      ctx.fillStyle = sprinkleColors[i % sprinkleColors.length];
      roundRect(ctx, -10, -4, 20, 8, 4);
      ctx.fill();
      ctx.restore();
    }

    drawCuteFace(ctx, 0, -68);
  } else if (kind === 'chicken') {
    ctx.save();
    ctx.rotate(-0.35);

    // Bone handle
    ctx.fillStyle = '#fefce8';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 6;
    roundRect(ctx, 30, -16, 85, 32, 12);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(112, -14, 16, 0, Math.PI * 2);
    ctx.arc(112, 14, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crispy golden drumstick meat
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.ellipse(-28, 0, 84, 62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Highlight crunch spots
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.ellipse(-45, -22, 34, 18, -0.2, 0, Math.PI * 2);
    ctx.fill();

    drawCuteFace(ctx, -35, 5);
    ctx.restore();
  } else {
    // Strawberry shortcake slice
    // Cake sponge base
    ctx.fillStyle = '#fde68a';
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-98, 68);
    ctx.lineTo(105, 68);
    ctx.lineTo(105, -36);
    ctx.lineTo(-98, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Strawberry jam middle stripe
    ctx.fillStyle = '#fb7185';
    ctx.fillRect(-94, 24, 195, 14);

    // Whipped cream top
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-102, 6);
    ctx.lineTo(108, -36);
    ctx.lineTo(65, -72);
    ctx.lineTo(-102, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Big bright strawberry on top
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.arc(15, -78, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#881337';
    ctx.lineWidth = 5;
    ctx.stroke();

    // Strawberry green leaves
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.ellipse(15, -110, 22, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    drawCuteFace(ctx, 12, 16);
  }

  ctx.restore();

  // 3. Bold Korean Label Ribbon at bottom
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  roundRect(ctx, cx - 120, size - 102, 240, 56, 28);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#fbbf24';
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, size - 74);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.max(1, maxAnisotropy);
  texture.needsUpdate = true;
  return texture;
}

function drawCuteFace(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);

  // Eyes
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(-20, -4, 7, 0, Math.PI * 2);
  ctx.arc(20, -4, 7, 0, Math.PI * 2);
  ctx.fill();

  // Eye sparkles
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-22, -6, 2.5, 0, Math.PI * 2);
  ctx.arc(18, -6, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Rosy cheeks
  ctx.fillStyle = 'rgba(244, 63, 94, 0.45)';
  ctx.beginPath();
  ctx.ellipse(-32, 6, 8, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(32, 6, 8, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Happy smile
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 2, 11, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  ctx.restore();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class FoodShootingManager {
  public group: THREE.Group;
  public targets: FoodTargetItem[] = [];
  private projectiles: Projectile[] = [];
  private particles: HitParticle[] = [];

  private textures: THREE.Texture[] = [];
  private sharedProjCoreGeo: THREE.SphereGeometry;
  private sharedProjCoreMat: THREE.MeshStandardMaterial;
  private sharedProjHaloGeo: THREE.SphereGeometry;
  private sharedProjHaloMat: THREE.MeshBasicMaterial;
  private sharedParticleGeo: THREE.DodecahedronGeometry;

  private isActive = false;

  constructor(maxAnisotropy = 4) {
    this.group = new THREE.Group();
    this.group.visible = false;

    this.sharedProjCoreGeo = new THREE.SphereGeometry(0.24, 14, 14);
    this.sharedProjCoreMat = new THREE.MeshStandardMaterial({
      color: 0xffeb3b,
      emissive: 0xff5722,
      emissiveIntensity: 1.4,
      roughness: 0.2,
      metalness: 0.1,
    });

    this.sharedProjHaloGeo = new THREE.SphereGeometry(0.42, 12, 12);
    this.sharedProjHaloMat = new THREE.MeshBasicMaterial({
      color: 0xff9800,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
    });

    this.sharedParticleGeo = new THREE.DodecahedronGeometry(0.2, 0);

    this.createTargets(maxAnisotropy);
  }

  private createTargets(maxAnisotropy: number) {
    const configs: { id: string; kind: FoodKind; label: string; emoji: string; pos: THREE.Vector3 }[] = [
      { id: 'food_pizza', kind: 'pizza', label: '치즈 피자', emoji: '🍕', pos: new THREE.Vector3(-9, 4.5, -16) },
      { id: 'food_burger', kind: 'burger', label: '점보 버거', emoji: '🍔', pos: new THREE.Vector3(10, 5.5, -22) },
      { id: 'food_donut', kind: 'donut', label: '딸기 도넛', emoji: '🍩', pos: new THREE.Vector3(0, 7.2, -30) },
      { id: 'food_chicken', kind: 'chicken', label: '황금 치킨', emoji: '🍗', pos: new THREE.Vector3(-15, 6.0, -28) },
      { id: 'food_cake', kind: 'cake', label: '생크림 케이크', emoji: '🍰', pos: new THREE.Vector3(13, 4.8, -13) },
    ];

    const rimGeo = new THREE.TorusGeometry(1.75, 0.13, 12, 36);
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.35,
      metalness: 0.75,
      roughness: 0.25,
    });

    const discGeo = new THREE.CircleGeometry(1.68, 36);
    const backingGeo = new THREE.CylinderGeometry(1.7, 1.7, 0.12, 36);
    backingGeo.rotateX(Math.PI / 2);
    const backingMat = new THREE.MeshStandardMaterial({
      color: 0xfffbeb,
      roughness: 0.6,
      metalness: 0.1,
    });

    const starGeo = new THREE.OctahedronGeometry(0.28, 0);
    const starMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.7,
      metalness: 0.6,
      roughness: 0.2,
    });

    const haloGeo = new THREE.RingGeometry(1.95, 2.15, 32);

    configs.forEach((cfg) => {
      const targetGroup = new THREE.Group();
      targetGroup.position.copy(cfg.pos);

      const tex = createFoodCardTexture(cfg.kind, cfg.label, maxAnisotropy);
      this.textures.push(tex);

      const faceMat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.45,
        metalness: 0.05,
      });

      // Part 1: Backing plate
      const backing = new THREE.Mesh(backingGeo, backingMat);
      targetGroup.add(backing);

      // Part 2: Front & back illustrated discs
      const frontDisc = new THREE.Mesh(discGeo, faceMat);
      frontDisc.position.z = 0.07;
      targetGroup.add(frontDisc);

      const backDisc = new THREE.Mesh(discGeo, faceMat);
      backDisc.rotation.y = Math.PI;
      backDisc.position.z = -0.07;
      targetGroup.add(backDisc);

      // Part 3: Golden arcade target torus frame
      const rim = new THREE.Mesh(rimGeo, rimMat);
      targetGroup.add(rim);

      // Part 4: Orbiting mini star accent
      const orbitStar = new THREE.Mesh(starGeo, starMat);
      orbitStar.position.set(2.15, 0, 0);
      targetGroup.add(orbitStar);

      // Part 5: Glowing target lock halo
      const haloMat = new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
      });
      const haloMesh = new THREE.Mesh(haloGeo, haloMat);
      targetGroup.add(haloMesh);

      this.group.add(targetGroup);

      this.targets.push({
        id: cfg.id,
        kind: cfg.kind,
        label: cfg.label,
        emoji: cfg.emoji,
        group: targetGroup,
        basePosition: cfg.pos.clone(),
        position: cfg.pos.clone(),
        radius: 1.85,
        isHit: false,
        hitAnimTimer: 0,
        haloMesh,
        orbitStar,
      });
    });
  }

  public setActive(active: boolean) {
    this.isActive = active;
    this.group.visible = active;
  }

  public resetTargets() {
    this.targets.forEach((t) => {
      t.isHit = false;
      t.hitAnimTimer = 0;
      t.group.visible = true;
      t.group.scale.setScalar(1);
      t.position.copy(t.basePosition);
      t.group.position.copy(t.basePosition);
    });
    // Clear active projectiles & particles
    this.projectiles.forEach((p) => this.group.remove(p.mesh));
    this.projectiles = [];
    this.particles.forEach((p) => this.group.remove(p.mesh));
    this.particles = [];
  }

  public getFirstTargetPos(): THREE.Vector3 | undefined {
    return this.targets[0]?.basePosition;
  }

  public getNearestUnhitTarget(dronePos: THREE.Vector3): FoodTargetItem | undefined {
    let nearest: FoodTargetItem | undefined;
    let bestDist = Infinity;
    for (const t of this.targets) {
      if (t.isHit) continue;
      const d = dronePos.distanceTo(t.position);
      if (d < bestDist) {
        bestDist = d;
        nearest = t;
      }
    }
    return nearest;
  }

  /**
   * Checks if drone is roughly aimed at an unhit food target (for HUD crosshair lock-on indicator)
   */
  public hasAimLock(dronePos: THREE.Vector3, droneYaw: number): boolean {
    if (!this.isActive) return false;
    const fwdX = -Math.sin(droneYaw);
    const fwdZ = -Math.cos(droneYaw);

    for (const t of this.targets) {
      if (t.isHit) continue;
      _tempVec.copy(t.position).sub(dronePos);
      const dist = _tempVec.length();
      if (dist > 60) continue;
      const horizLen = Math.hypot(_tempVec.x, _tempVec.z) || 1;
      const dot = (_tempVec.x * fwdX + _tempVec.z * fwdZ) / horizLen;
      if (dot > 0.84) return true;
    }
    return false;
  }

  /**
   * Fire a glowing projectile from drone front toward facing direction (with friendly aim-assist cone)
   */
  public fireProjectile(dronePos: THREE.Vector3, droneYaw: number) {
    if (!this.isActive) return;

    const fwdX = -Math.sin(droneYaw);
    const fwdZ = -Math.cos(droneYaw);
    _targetDir.set(fwdX, 0, fwdZ).normalize();

    // Friendly Aim-Assist: if an unhit food target is within a generous ~32 deg forward cone, steer shot toward it
    let bestDot = 0.84;
    let lockedTarget: FoodTargetItem | null = null;
    for (const t of this.targets) {
      if (t.isHit) continue;
      _tempVec.copy(t.position).sub(dronePos);
      const dist = _tempVec.length();
      if (dist > 65 || dist < 0.5) continue;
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
    const core = new THREE.Mesh(this.sharedProjCoreGeo, this.sharedProjCoreMat);
    const halo = new THREE.Mesh(this.sharedProjHaloGeo, this.sharedProjHaloMat);
    projGroup.add(core);
    projGroup.add(halo);

    const startPos = dronePos.clone().addScaledVector(_targetDir, 0.7);
    projGroup.position.copy(startPos);
    this.group.add(projGroup);

    const speed = 44; // m/s fast arcade shot
    this.projectiles.push({
      mesh: projGroup,
      position: startPos,
      velocity: _targetDir.clone().multiplyScalar(speed),
      life: 1.8,
    });
  }

  private spawnHitBurst(center: THREE.Vector3) {
    const burstColors = [0xff5252, 0xffeb3b, 0x4caf50, 0x38bdf8, 0xf472b6];
    for (let i = 0; i < 14; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: burstColors[i % burstColors.length],
        emissive: burstColors[i % burstColors.length],
        emissiveIntensity: 0.6,
        roughness: 0.3,
      });
      const mesh = new THREE.Mesh(this.sharedParticleGeo, mat);
      mesh.position.copy(center);
      this.group.add(mesh);

      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.3) * Math.PI;
      const speed = 4 + Math.random() * 7;
      const vel = new THREE.Vector3(
        Math.cos(theta) * Math.cos(phi) * speed,
        Math.sin(phi) * speed + 2.5,
        Math.sin(theta) * Math.cos(phi) * speed
      );

      this.particles.push({
        mesh,
        velocity: vel,
        life: 0.75,
        maxLife: 0.75,
      });
    }
  }

  public update(
    dt: number,
    time: number,
    dronePos: THREE.Vector3,
    onHit: (target: FoodTargetItem) => void
  ) {
    if (!this.isActive) return;

    const nearest = this.getNearestUnhitTarget(dronePos);

    // 1. Animate floating food targets (gentle hover + billboard yaw facing toward drone)
    this.targets.forEach((t, idx) => {
      if (t.isHit) {
        if (t.group.visible) {
          t.hitAnimTimer += dt;
          const s = 1 + t.hitAnimTimer * 3.5;
          t.group.scale.setScalar(Math.max(0.01, s * (1 - t.hitAnimTimer * 3)));
          t.group.rotation.y += dt * 16;
          if (t.hitAnimTimer > 0.28) {
            t.group.visible = false;
          }
        }
        return;
      }

      // Gentle float & sway
      const hoverY = Math.sin(time * 2.1 + idx * 1.3) * 0.45;
      const swayX = Math.cos(time * 1.1 + idx * 1.7) * 0.65;
      t.position.set(t.basePosition.x + swayX, t.basePosition.y + hoverY, t.basePosition.z);
      t.group.position.copy(t.position);

      // Face toward drone for crisp readability
      t.group.lookAt(dronePos.x, t.position.y, dronePos.z);

      // Orbit mini star
      t.orbitStar.position.set(
        Math.cos(time * 2.8 + idx) * 2.15,
        Math.sin(time * 2.8 + idx) * 2.15,
        0.15
      );
      t.orbitStar.rotation.z = time * 3;

      // Highlight nearest target halo
      const haloMat = t.haloMesh.material as THREE.MeshBasicMaterial;
      if (nearest && nearest.id === t.id) {
        haloMat.color.setHex(0x10b981);
        haloMat.opacity = 0.75;
        t.haloMesh.scale.setScalar(1.0 + Math.sin(time * 6) * 0.08);
      } else {
        haloMat.color.setHex(0xfbbf24);
        haloMat.opacity = 0.35;
        t.haloMesh.scale.setScalar(1.0);
      }
    });

    // 2. Update active projectiles & check collisions
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.position.addScaledVector(p.velocity, dt);
      p.mesh.position.copy(p.position);
      p.mesh.rotation.y += dt * 10;

      let hitSomething = false;
      for (const t of this.targets) {
        if (t.isHit) continue;
        if (p.position.distanceTo(t.position) < t.radius * 1.35) {
          t.isHit = true;
          t.hitAnimTimer = 0;
          hitSomething = true;
          this.spawnHitBurst(t.position);
          onHit(t);
          break;
        }
      }

      if (hitSomething || p.life <= 0) {
        this.group.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    // 3. Update hit burst particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.velocity.y -= 9.5 * dt;
      pt.mesh.position.addScaledVector(pt.velocity, dt);
      pt.mesh.rotation.x += dt * 8;
      pt.mesh.rotation.y += dt * 8;
      const frac = Math.max(0.01, pt.life / pt.maxLife);
      pt.mesh.scale.setScalar(frac);

      if (pt.life <= 0) {
        this.group.remove(pt.mesh);
        (pt.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
      }
    }
  }

  public dispose() {
    this.textures.forEach((tex) => tex.dispose());
    this.sharedProjCoreGeo.dispose();
    this.sharedProjCoreMat.dispose();
    this.sharedProjHaloGeo.dispose();
    this.sharedProjHaloMat.dispose();
    this.sharedParticleGeo.dispose();
  }
}
