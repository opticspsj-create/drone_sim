import * as THREE from 'three';
import { EnvironmentTheme } from '../types/drone';

export interface FlightRing {
  id: string;
  mesh: THREE.Group;
  position: THREE.Vector3;
  radius: number;
  isPassed: boolean;
  order: number;
}

export class GhibliWorld {
  public group: THREE.Group;
  public rings: FlightRing[] = [];
  public landingPadPos = new THREE.Vector3(0, 0, 0);
  public floatingIslandPadPos = new THREE.Vector3(-28, 16.5, 42);
  public hotAirBalloonPos = new THREE.Vector3(35, 15, -45);
  public windmillBlades: THREE.Group | null = null;
  public airshipPropeller: THREE.Mesh | null = null;
  public hotAirBalloonGroup: THREE.Group | null = null;

  // Animated scenery elements
  private birdsGroup: THREE.Group | null = null;
  private birdWings: { left: THREE.Mesh; right: THREE.Mesh; speed: number; phase: number }[] = [];
  private chimneySmoke: THREE.Points | null = null;
  private smokeCount = 35;
  private fireflies: THREE.Points | null = null;
  private fireflyCount = 180;
  private waterMesh: THREE.Mesh | null = null;
  private cottageWindowMat: THREE.MeshBasicMaterial | null = null;
  private floatingPetals: THREE.Points | null = null;
  private petalGeo: THREE.BufferGeometry | null = null;
  private petalCount = 350;
  private currentTheme: EnvironmentTheme = 'day';

  constructor() {
    this.group = new THREE.Group();
    this.createTerrain();
    this.createLandingPad();
    this.createWindmill();
    this.createCozyCottage();
    this.createGhibliLake();
    this.createFloatingIsland();
    this.createHotAirBalloon();
    this.createFlockOfBirds();
    this.createAnimeTrees();
    this.createFlowerPatches();
    this.createChimneySmoke();
    this.createFireflies();
    this.createFloatingPetals();
    this.createFlightMissionRings();
  }

  /**
   * Smooth analytical ground height function
   */
  public static getTerrainHeight(x: number, z: number): number {
    const distFromCenter = Math.sqrt(x * x + z * z);
    if (distFromCenter < 12) {
      return 0; // Flat landing clearing
    }

    // Lake depression around (x: 28, z: 32)
    const distToLake = Math.sqrt((x - 28) ** 2 + (z - 32) ** 2);
    if (distToLake < 14) {
      return -0.8; // Lake basin
    }

    // Blend into undulating hills
    const blend = Math.min(1, (distFromCenter - 12) / 10);
    const wave1 = Math.sin(x * 0.035) * Math.cos(z * 0.03) * 3.2;
    const wave2 = Math.sin(x * 0.07 + 1.2) * Math.sin(z * 0.06) * 1.4;
    const hillRise = Math.max(0, (distFromCenter - 30) * 0.04);

    return (wave1 + wave2 + hillRise) * blend;
  }

  private createTerrain() {
    const size = 320;
    const segments = 120;
    const terrainGeo = new THREE.PlaneGeometry(size, size, segments, segments);
    terrainGeo.rotateX(-Math.PI / 2);

    const pos = terrainGeo.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    const colorLow = new THREE.Color(0x6aa84f); // Rich grass green
    const colorMid = new THREE.Color(0x8fce00); // Sunny meadow green
    const colorHigh = new THREE.Color(0xb6d7a8); // Pale hill crest
    const colorPath = new THREE.Color(0xe2cfb5); // Warm sand trail
    const colorSand = new THREE.Color(0xd7c49e); // Lake shore sand

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = GhibliWorld.getTerrainHeight(x, z);
      pos.setY(i, y);

      const dist = Math.sqrt(x * x + z * z);
      const distToLake = Math.sqrt((x - 28) ** 2 + (z - 32) ** 2);
      const vertexColor = new THREE.Color();

      if (distToLake < 16) {
        vertexColor.copy(colorSand);
      } else if (dist < 10) {
        vertexColor.copy(colorMid).lerp(colorPath, 0.25);
      } else {
        const heightNorm = Math.min(1, Math.max(0, (y + 1) / 6));
        if (heightNorm < 0.5) {
          vertexColor.copy(colorLow).lerp(colorMid, heightNorm * 2);
        } else {
          vertexColor.copy(colorMid).lerp(colorHigh, (heightNorm - 0.5) * 2);
        }
      }

      const noise = (Math.sin(x * 0.2) + Math.cos(z * 0.2)) * 0.04;
      vertexColor.offsetHSL(noise, noise * 0.5, noise * 0.5);

      colors[i * 3] = vertexColor.r;
      colors[i * 3 + 1] = vertexColor.g;
      colors[i * 3 + 2] = vertexColor.b;
    }

    terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    terrainGeo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.85,
      metalness: 0.05,
    });

    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.receiveShadow = true;
    this.group.add(terrainMesh);
  }

  private createLandingPad() {
    const padGroup = new THREE.Group();
    padGroup.position.set(0, 0.02, 0);

    const woodGeo = new THREE.CylinderGeometry(3.2, 3.4, 0.1, 32);
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0xc89d6c,
      roughness: 0.7,
      metalness: 0.05,
    });
    const woodMesh = new THREE.Mesh(woodGeo, woodMat);
    woodMesh.receiveShadow = true;
    padGroup.add(woodMesh);

    const ringGeo = new THREE.RingGeometry(2.2, 2.5, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffe066,
      side: THREE.DoubleSide,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.position.y = 0.06;
    padGroup.add(ringMesh);

    const hBarMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const hBar1 = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 1.8), hBarMat);
    hBar1.rotateX(-Math.PI / 2);
    hBar1.position.set(-0.55, 0.062, 0);
    padGroup.add(hBar1);

    const hBar2 = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 1.8), hBarMat);
    hBar2.rotateX(-Math.PI / 2);
    hBar2.position.set(0.55, 0.062, 0);
    padGroup.add(hBar2);

    const hCross = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.35), hBarMat);
    hCross.rotateX(-Math.PI / 2);
    hCross.position.set(0, 0.062, 0);
    padGroup.add(hCross);

    // Windsock
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 3.2, 8),
      new THREE.MeshStandardMaterial({ color: 0x555555, metalness: 0.5 })
    );
    pole.position.set(3.8, 1.6, 2.5);
    pole.castShadow = true;
    padGroup.add(pole);

    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.25, 1.1, 12, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xff5533, roughness: 0.6 })
    );
    cone.position.set(4.3, 3.0, 2.5);
    cone.rotation.z = Math.PI * 0.45;
    cone.castShadow = true;
    padGroup.add(cone);

    this.group.add(padGroup);
    this.landingPadPos.set(0, 0.08, 0);
  }

  private createWindmill() {
    const x = -38;
    const z = -42;
    const y = GhibliWorld.getTerrainHeight(x, z);

    const windmill = new THREE.Group();
    windmill.position.set(x, y, z);

    const towerGeo = new THREE.CylinderGeometry(2.4, 3.8, 11, 16);
    const towerMat = new THREE.MeshStandardMaterial({
      color: 0xf7ede2,
      roughness: 0.8,
    });
    const tower = new THREE.Mesh(towerGeo, towerMat);
    tower.position.y = 5.5;
    tower.castShadow = true;
    tower.receiveShadow = true;
    windmill.add(tower);

    const roofGeo = new THREE.ConeGeometry(2.9, 3.2, 16);
    const roofMat = new THREE.MeshStandardMaterial({
      color: 0xd95d39,
      roughness: 0.6,
    });
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.y = 12.4;
    roof.castShadow = true;
    windmill.add(roof);

    this.windmillBlades = new THREE.Group();
    this.windmillBlades.position.set(0, 10.2, 2.6);

    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 0.4, 0.5, 12),
      new THREE.MeshStandardMaterial({ color: 0x4a3b32 })
    );
    hub.rotation.x = Math.PI / 2;
    this.windmillBlades.add(hub);

    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0xeddcd2,
      roughness: 0.6,
      side: THREE.DoubleSide,
    });

    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2;
      const bladeArm = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 7.5, 0.08),
        new THREE.MeshStandardMaterial({ color: 0x664422 })
      );
      bladeArm.position.y = 3.6;

      const canvasVane = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 5.2), bladeMat);
      canvasVane.position.set(0.6, 4.2, 0.02);

      const bladeAssembly = new THREE.Group();
      bladeAssembly.add(bladeArm);
      bladeAssembly.add(canvasVane);
      bladeAssembly.rotation.z = angle;

      this.windmillBlades.add(bladeAssembly);
    }

    windmill.add(this.windmillBlades);
    this.group.add(windmill);
  }

  private createCozyCottage() {
    const x = -15;
    const z = -28;
    const y = GhibliWorld.getTerrainHeight(x, z);

    const cottage = new THREE.Group();
    cottage.position.set(x, y, z);
    cottage.rotation.y = 0.5;

    const wallGeo = new THREE.BoxGeometry(6.5, 4.0, 5.0);
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xfff3e0,
      roughness: 0.8,
    });
    const walls = new THREE.Mesh(wallGeo, wallMat);
    walls.position.y = 2.0;
    walls.castShadow = true;
    walls.receiveShadow = true;
    cottage.add(walls);

    const roofGeo = new THREE.ConeGeometry(4.8, 3.0, 4);
    roofGeo.rotateY(Math.PI / 4);
    const roofMat = new THREE.MeshStandardMaterial({
      color: 0xb05d3b,
      roughness: 0.6,
    });
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.y = 4.8;
    roof.scale.set(1.2, 1, 1.4);
    roof.castShadow = true;
    cottage.add(roof);

    const chimney = new THREE.Mesh(
      new THREE.BoxGeometry(0.8, 3.6, 0.8),
      new THREE.MeshStandardMaterial({ color: 0x8d99ae, roughness: 0.9 })
    );
    chimney.position.set(1.8, 4.5, 1.0);
    chimney.castShadow = true;
    cottage.add(chimney);

    const door = new THREE.Mesh(
      new THREE.PlaneGeometry(1.2, 2.0),
      new THREE.MeshStandardMaterial({ color: 0x5a3d28, roughness: 0.7 })
    );
    door.position.set(0, 1.0, 2.52);
    cottage.add(door);

    this.cottageWindowMat = new THREE.MeshBasicMaterial({ color: 0xffdd88 });
    const windowMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), this.cottageWindowMat);
    windowMesh.position.set(1.8, 2.2, 2.52);
    cottage.add(windowMesh);

    this.group.add(cottage);
  }

  private createGhibliLake() {
    // Beautiful scenic lake with wooden pier and rowing boat
    const lakeGroup = new THREE.Group();
    lakeGroup.position.set(28, -0.15, 32);

    // Water disc
    const waterGeo = new THREE.CircleGeometry(13.5, 32);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      roughness: 0.1,
      metalness: 0.1,
      transmission: 0.6,
      transparent: true,
      opacity: 0.85,
    });
    this.waterMesh = new THREE.Mesh(waterGeo, waterMat);
    lakeGroup.add(this.waterMesh);

    // Wooden Pier extending into the lake
    const pierGeo = new THREE.BoxGeometry(1.6, 0.25, 6.5);
    const pierMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.7 });
    const pier = new THREE.Mesh(pierGeo, pierMat);
    pier.position.set(0, 0.18, 5.0);
    pier.castShadow = true;
    lakeGroup.add(pier);

    // Wooden rowboat tied to pier
    const boat = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.5, 2.8),
      new THREE.MeshStandardMaterial({ color: 0xb5651d, roughness: 0.6 })
    );
    boat.position.set(2.2, 0.05, 5.5);
    boat.rotation.y = 0.35;
    boat.castShadow = true;
    lakeGroup.add(boat);

    // Pier Lantern
    const lanternPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 1.8, 8),
      new THREE.MeshStandardMaterial({ color: 0x333333 })
    );
    lanternPole.position.set(0.65, 1.0, 2.0);
    lakeGroup.add(lanternPole);

    const lanternGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffd166 })
    );
    lanternGlow.position.set(0.65, 1.8, 2.0);
    lakeGroup.add(lanternGlow);

    this.group.add(lakeGroup);
  }

  private createFloatingIsland() {
    // Ancient Laputa-style floating rock island high above the hills
    const island = new THREE.Group();
    island.position.copy(this.floatingIslandPadPos);

    // Inverted rocky cone base
    const rockGeo = new THREE.ConeGeometry(5.5, 7.5, 8);
    rockGeo.rotateX(Math.PI);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x5c677d, roughness: 0.9 });
    const rock = new THREE.Mesh(rockGeo, rockMat);
    rock.position.y = -3.5;
    rock.castShadow = true;
    island.add(rock);

    // Grassy top cap
    const topCap = new THREE.Mesh(
      new THREE.CylinderGeometry(5.2, 5.4, 0.6, 16),
      new THREE.MeshStandardMaterial({ color: 0x70e000, roughness: 0.7 })
    );
    topCap.position.y = 0.2;
    topCap.receiveShadow = true;
    island.add(topCap);

    // Ancient Torii / Stone Arch
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0xd00000, roughness: 0.5 });
    const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 2.8, 8), pillarMat);
    p1.position.set(-1.4, 1.6, 0);
    island.add(p1);

    const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 2.8, 8), pillarMat);
    p2.position.set(1.4, 1.6, 0);
    island.add(p2);

    const crossbeam = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.3, 0.35), pillarMat);
    crossbeam.position.set(0, 3.0, 0);
    island.add(crossbeam);

    // Mini landing helipad on the floating island
    const islandPad = new THREE.Mesh(
      new THREE.RingGeometry(1.2, 1.5, 24),
      new THREE.MeshBasicMaterial({ color: 0xffd166, side: THREE.DoubleSide })
    );
    islandPad.rotateX(-Math.PI / 2);
    islandPad.position.y = 0.52;
    island.add(islandPad);

    this.group.add(island);
  }

  private createHotAirBalloon() {
    // Steampunk Ghibli Hot Air Balloon cruising at altitude 15m
    this.hotAirBalloonGroup = new THREE.Group();
    this.hotAirBalloonGroup.position.copy(this.hotAirBalloonPos);

    // Teardrop balloon envelope
    const balloonGeo = new THREE.SphereGeometry(4.5, 20, 16);
    balloonGeo.scale(1.0, 1.35, 1.0);
    const balloonMat = new THREE.MeshStandardMaterial({
      color: 0xef233c,
      roughness: 0.5,
    });
    const balloon = new THREE.Mesh(balloonGeo, balloonMat);
    balloon.castShadow = true;
    this.hotAirBalloonGroup.add(balloon);

    // Wicker Basket
    const basketGeo = new THREE.BoxGeometry(1.6, 1.2, 1.6);
    const basketMat = new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.8 });
    const basket = new THREE.Mesh(basketGeo, basketMat);
    basket.position.y = -6.2;
    basket.castShadow = true;
    this.hotAirBalloonGroup.add(basket);

    // Suspension ropes
    const ropeMat = new THREE.MeshBasicMaterial({ color: 0x333333 });
    const ropeAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
    ropeAngles.forEach((a) => {
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 3.8, 4), ropeMat);
      rope.position.set(Math.cos(a) * 0.7, -4.2, Math.sin(a) * 0.7);
      this.hotAirBalloonGroup!.add(rope);
    });

    // Turning small propeller on the balloon gondola
    this.airshipPropeller = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.08, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x222222 })
    );
    this.airshipPropeller.position.set(0, -6.2, -1.0);
    this.hotAirBalloonGroup.add(this.airshipPropeller);

    this.group.add(this.hotAirBalloonGroup);
  }

  private createFlockOfBirds() {
    // Flock of white stylized gulls/birds flying in a gentle circuit
    this.birdsGroup = new THREE.Group();
    this.birdsGroup.position.set(0, 12, 0);

    const birdCount = 7;
    const bodyGeo = new THREE.ConeGeometry(0.18, 0.8, 6);
    bodyGeo.rotateX(Math.PI / 2);
    const wingGeo = new THREE.PlaneGeometry(0.65, 0.25);
    const birdMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });

    for (let i = 0; i < birdCount; i++) {
      const bird = new THREE.Group();
      // Form a V-formation offset
      const angle = (i / birdCount) * Math.PI * 0.4 - Math.PI * 0.2;
      const dist = 3.5 + (i % 3) * 1.5;
      bird.position.set(Math.sin(angle) * dist, (i % 2) * 0.5, Math.cos(angle) * dist);

      const body = new THREE.Mesh(bodyGeo, birdMat);
      bird.add(body);

      const leftWing = new THREE.Mesh(wingGeo, birdMat);
      leftWing.position.set(-0.35, 0, 0);
      bird.add(leftWing);

      const rightWing = new THREE.Mesh(wingGeo, birdMat);
      rightWing.position.set(0.35, 0, 0);
      bird.add(rightWing);

      this.birdWings.push({
        left: leftWing,
        right: rightWing,
        speed: 7.5 + Math.random() * 2,
        phase: i * 0.4,
      });

      this.birdsGroup.add(bird);
    }

    this.group.add(this.birdsGroup);
  }

  private createChimneySmoke() {
    // Rising soft puff particles from cottage chimney
    const positions = new Float32Array(this.smokeCount * 3);
    for (let i = 0; i < this.smokeCount; i++) {
      positions[i * 3] = -13.2 + (Math.random() - 0.5) * 0.4;
      positions[i * 3 + 1] = 6.5 + (i / this.smokeCount) * 8;
      positions[i * 3 + 2] = -27.0 + (Math.random() - 0.5) * 0.4;
    }

    const smokeGeo = new THREE.BufferGeometry();
    smokeGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const smokeMat = new THREE.PointsMaterial({
      color: 0xe2eafc,
      size: 0.8,
      transparent: true,
      opacity: 0.35,
    });

    this.chimneySmoke = new THREE.Points(smokeGeo, smokeMat);
    this.group.add(this.chimneySmoke);
  }

  private createFireflies() {
    // Glowing magical firefly swarm that twinkles and hovers
    const positions = new Float32Array(this.fireflyCount * 3);
    for (let i = 0; i < this.fireflyCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const r = 5 + Math.random() * 50;
      positions[i * 3] = Math.cos(angle) * r;
      positions[i * 3 + 1] = 0.5 + Math.random() * 4.5;
      positions[i * 3 + 2] = Math.sin(angle) * r;
    }

    const fireflyGeo = new THREE.BufferGeometry();
    fireflyGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const fireflyMat = new THREE.PointsMaterial({
      color: 0x99ff66,
      size: 0.45,
      transparent: true,
      opacity: 0, // Visible primarily in night theme
      blending: THREE.AdditiveBlending,
    });

    this.fireflies = new THREE.Points(fireflyGeo, fireflyMat);
    this.group.add(this.fireflies);
  }

  private createAnimeTrees() {
    const treeCoords = [
      { x: -18, z: -16, s: 1.1 },
      { x: -24, z: -12, s: 0.9 },
      { x: -30, z: -20, s: 1.3 },
      { x: 22, z: 18, s: 1.2 },
      { x: 26, z: 24, s: 1.0 },
      { x: 16, z: 28, s: 0.8 },
      { x: -25, z: 25, s: 1.1 },
      { x: -32, z: 32, s: 1.4 },
      { x: 42, z: -40, s: 1.3 },
      { x: 48, z: -32, s: 1.1 },
      { x: -50, z: 10, s: 1.5 },
      { x: 52, z: 15, s: 1.2 },
    ];

    const trunkGeo = new THREE.CylinderGeometry(0.3, 0.55, 3.5, 8);
    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0x6f4e37,
      roughness: 0.85,
    });

    const foliageColors = [0x588157, 0x3a5a40, 0x84a98c, 0xa3b18a];

    treeCoords.forEach((coord, idx) => {
      const y = GhibliWorld.getTerrainHeight(coord.x, coord.z);
      const tree = new THREE.Group();
      tree.position.set(coord.x, y, coord.z);
      tree.scale.setScalar(coord.s);

      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 1.75;
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      tree.add(trunk);

      const foliageMat = new THREE.MeshStandardMaterial({
        color: foliageColors[idx % foliageColors.length],
        roughness: 0.75,
        flatShading: true,
      });

      const crownClusters = [
        { x: 0, y: 4.2, z: 0, r: 1.8 },
        { x: 0.8, y: 3.6, z: 0.4, r: 1.3 },
        { x: -0.7, y: 3.8, z: -0.3, r: 1.4 },
        { x: 0.2, y: 4.8, z: -0.4, r: 1.2 },
      ];

      crownClusters.forEach((cl) => {
        const clusterMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(cl.r, 1), foliageMat);
        clusterMesh.position.set(cl.x, cl.y, cl.z);
        clusterMesh.castShadow = true;
        clusterMesh.receiveShadow = true;
        tree.add(clusterMesh);
      });

      this.group.add(tree);
    });
  }

  private createFlowerPatches() {
    const flowerCount = 200;
    const flowerGeo = new THREE.CircleGeometry(0.18, 5);
    flowerGeo.rotateX(-Math.PI / 2);

    const flowerMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
    });

    const instancedFlowers = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
    const dummy = new THREE.Object3D();
    const colors = [new THREE.Color(0xff4d6d), new THREE.Color(0xffbe0b), new THREE.Color(0xffffff), new THREE.Color(0x3a86ff)];

    for (let i = 0; i < flowerCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 5 + Math.random() * 55;
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;
      const y = GhibliWorld.getTerrainHeight(x, z) + 0.08;

      dummy.position.set(x, y, z);
      dummy.rotation.y = Math.random() * Math.PI * 2;
      dummy.scale.setScalar(0.7 + Math.random() * 0.6);
      dummy.updateMatrix();

      instancedFlowers.setMatrixAt(i, dummy.matrix);
      instancedFlowers.setColorAt(i, colors[i % colors.length]);
    }

    instancedFlowers.computeBoundingSphere();
    this.group.add(instancedFlowers);
  }

  private createFloatingPetals() {
    const positions = new Float32Array(this.petalCount * 3);
    const velocities = new Float32Array(this.petalCount * 3);

    for (let i = 0; i < this.petalCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 120;
      positions[i * 3 + 1] = 1 + Math.random() * 22;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 120;

      velocities[i * 3] = 0.8 + Math.random() * 1.2;
      velocities[i * 3 + 1] = (Math.random() - 0.5) * 0.3;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.6;
    }

    this.petalGeo = new THREE.BufferGeometry();
    this.petalGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.petalGeo.setAttribute('velocity', new THREE.BufferAttribute(velocities, 3));

    const petalMat = new THREE.PointsMaterial({
      color: 0xffeef2,
      size: 0.28,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
    });

    this.floatingPetals = new THREE.Points(this.petalGeo, petalMat);
    this.group.add(this.floatingPetals);
  }

  private createFlightMissionRings() {
    // 8 Diverse Mission Ring Checkpoints
    const ringConfigs: {
      id: string;
      pos: THREE.Vector3;
      radius: number;
      order: number;
      rotY?: number;
    }[] = [
      // M1: Hover Ring above Helipad
      { id: 'hover_ring', pos: new THREE.Vector3(0, 2.5, 0), radius: 1.8, order: 0 },
      // M2: Low Meadow Corridor (Straight forward flight)
      { id: 'corridor_1', pos: new THREE.Vector3(0, 2.8, -12), radius: 2.2, order: 1 },
      { id: 'corridor_2', pos: new THREE.Vector3(0, 3.4, -25), radius: 2.2, order: 2 },
      { id: 'corridor_3', pos: new THREE.Vector3(0, 4.0, -40), radius: 2.4, order: 3 },
      // M3: Windmill Slalom (Curved flight around turning windmill)
      { id: 'slalom_1', pos: new THREE.Vector3(-14, 5.5, -35), radius: 2.6, order: 4 },
      { id: 'slalom_2', pos: new THREE.Vector3(-28, 6.8, -42), radius: 2.6, order: 5 },
      { id: 'slalom_3', pos: new THREE.Vector3(-42, 8.0, -28), radius: 2.8, order: 6 },
      // M4: Hot Air Balloon Scout (3 Golden Rings circling outside the hot air balloon at (35, 15, -45))
      { id: 'balloon_1', pos: new THREE.Vector3(26.5, 14.0, -38.5), radius: 3.0, order: 7, rotY: Math.PI * 0.25 },
      { id: 'balloon_2', pos: new THREE.Vector3(44.5, 15.2, -43.0), radius: 3.0, order: 7, rotY: -Math.PI * 0.15 },
      { id: 'balloon_3', pos: new THREE.Vector3(33.5, 16.0, -54.5), radius: 3.0, order: 7, rotY: Math.PI * 0.55 },
      // M5: Night Firefly Lake Tour (Above shimmering lake)
      { id: 'lake_1', pos: new THREE.Vector3(20, 3.2, 22), radius: 2.4, order: 8 },
      { id: 'lake_2', pos: new THREE.Vector3(28, 2.8, 32), radius: 2.4, order: 9 },
      { id: 'lake_3', pos: new THREE.Vector3(34, 3.6, 40), radius: 2.4, order: 10 },
      // M7: Floating Laputa Island Approach (High altitude precision approach)
      { id: 'island_ring', pos: new THREE.Vector3(-28, 18.0, 42), radius: 2.8, order: 12 },
    ];

    const torusGeo = new THREE.TorusGeometry(1.8, 0.09, 12, 32);
    const balloonTorusGeo = new THREE.TorusGeometry(1.8, 0.13, 14, 36);

    ringConfigs.forEach((cfg) => {
      const isBalloonRing = cfg.id.startsWith('balloon_');
      const ringGroup = new THREE.Group();
      ringGroup.position.copy(cfg.pos);
      if (cfg.rotY !== undefined) {
        ringGroup.rotation.y = cfg.rotY;
      }

      const ringMat = new THREE.MeshStandardMaterial({
        color: isBalloonRing ? 0xffd54f : 0xffc107,
        emissive: 0xffa000,
        emissiveIntensity: isBalloonRing ? 0.7 : 0.45,
        roughness: 0.2,
        metalness: 0.8,
      });

      const ringMesh = new THREE.Mesh(isBalloonRing ? balloonTorusGeo : torusGeo, ringMat);
      ringMesh.scale.setScalar(cfg.radius / 1.8);
      ringGroup.add(ringMesh);

      const innerGlowGeo = new THREE.CircleGeometry(cfg.radius * 0.95, 24);
      const innerGlowMat = new THREE.MeshBasicMaterial({
        color: 0xffea00,
        transparent: true,
        opacity: isBalloonRing ? 0.24 : 0.15,
        side: THREE.DoubleSide,
      });
      const innerGlow = new THREE.Mesh(innerGlowGeo, innerGlowMat);
      ringGroup.add(innerGlow);

      this.group.add(ringGroup);

      this.rings.push({
        id: cfg.id,
        mesh: ringGroup,
        position: cfg.pos.clone(),
        radius: cfg.radius,
        isPassed: false,
        order: cfg.order,
      });
    });
  }

  public setTheme(theme: EnvironmentTheme) {
    this.currentTheme = theme;

    if (theme === 'day') {
      if (this.cottageWindowMat) this.cottageWindowMat.color.setHex(0xffdd88);
      if (this.fireflies) (this.fireflies.material as THREE.PointsMaterial).opacity = 0;
      if (this.waterMesh) (this.waterMesh.material as THREE.MeshPhysicalMaterial).color.setHex(0x38bdf8);
    } else if (theme === 'sunset') {
      if (this.cottageWindowMat) this.cottageWindowMat.color.setHex(0xff9944);
      if (this.fireflies) (this.fireflies.material as THREE.PointsMaterial).opacity = 0.35;
      if (this.waterMesh) (this.waterMesh.material as THREE.MeshPhysicalMaterial).color.setHex(0xfb8b24);
    } else {
      // Night
      if (this.cottageWindowMat) this.cottageWindowMat.color.setHex(0xffea79);
      if (this.fireflies) (this.fireflies.material as THREE.PointsMaterial).opacity = 0.85;
      if (this.waterMesh) (this.waterMesh.material as THREE.MeshPhysicalMaterial).color.setHex(0x0f4c5c);
    }
  }

  public resetMissionRings() {
    this.rings.forEach((ring) => {
      ring.isPassed = false;
      ring.mesh.children.forEach((c) => {
        if (c instanceof THREE.Mesh) {
          if (c.material instanceof THREE.MeshStandardMaterial) {
            c.material.color.setHex(0xffc107);
            c.material.emissive.setHex(0xffa000);
          }
        }
      });
    });
  }

  public update(dt: number, time: number) {
    // 1. Gently turn windmill blades
    if (this.windmillBlades) {
      this.windmillBlades.rotation.z += 0.45 * dt;
    }

    // 2. Animate Hot Air Balloon gentle bobbing and propeller
    if (this.hotAirBalloonGroup) {
      this.hotAirBalloonGroup.position.y = this.hotAirBalloonPos.y + Math.sin(time * 0.8) * 0.8;
      this.hotAirBalloonGroup.rotation.y = Math.sin(time * 0.3) * 0.15;
    }
    if (this.airshipPropeller) {
      this.airshipPropeller.rotation.x += 18.0 * dt;
    }

    // 3. Animate Flock of Birds circling flight and wing flapping
    if (this.birdsGroup) {
      const flightSpeed = time * 0.35;
      const orbitR = 38;
      this.birdsGroup.position.set(
        Math.cos(flightSpeed) * orbitR,
        12.0 + Math.sin(flightSpeed * 1.5) * 2.0,
        Math.sin(flightSpeed) * orbitR
      );
      this.birdsGroup.rotation.y = -flightSpeed + Math.PI / 2;

      this.birdWings.forEach((bw) => {
        const flap = Math.sin(time * bw.speed + bw.phase) * 0.45;
        bw.left.rotation.z = flap;
        bw.right.rotation.z = -flap;
      });
    }

    // 4. Animate Chimney Smoke rising
    if (this.chimneySmoke) {
      const positions = (this.chimneySmoke.geometry.attributes.position as THREE.BufferAttribute);
      for (let i = 0; i < this.smokeCount; i++) {
        let y = positions.getY(i) + dt * 1.2;
        let x = positions.getX(i) + Math.sin(time + i) * 0.015;
        if (y > 15.0) {
          y = 6.5;
          x = -13.2 + (Math.random() - 0.5) * 0.3;
        }
        positions.setY(i, y);
        positions.setX(i, x);
      }
      positions.needsUpdate = true;
    }

    // 5. Fireflies twinkle and dance
    if (this.fireflies && this.currentTheme === 'night') {
      const pos = (this.fireflies.geometry.attributes.position as THREE.BufferAttribute);
      for (let i = 0; i < this.fireflyCount; i++) {
        let y = pos.getY(i) + Math.sin(time * 2.5 + i) * 0.015;
        let x = pos.getX(i) + Math.cos(time * 1.8 + i) * 0.015;
        pos.setY(i, Math.max(0.5, Math.min(5.0, y)));
        pos.setX(i, x);
      }
      pos.needsUpdate = true;
    }

    // 6. Floating dandelion seeds / petals
    if (this.floatingPetals && this.petalGeo) {
      const posAttr = this.petalGeo.attributes.position;
      const velAttr = this.petalGeo.attributes.velocity;

      for (let i = 0; i < this.petalCount; i++) {
        let x = posAttr.getX(i);
        let y = posAttr.getY(i);
        let z = posAttr.getZ(i);

        x += velAttr.getX(i) * dt;
        y += Math.sin(time * 1.5 + i) * 0.02;
        z += velAttr.getZ(i) * dt;

        if (x > 60) x = -60;
        if (x < -60) x = 60;
        if (z > 60) z = -60;
        if (z < -60) z = 60;

        posAttr.setXYZ(i, x, y, z);
      }
      posAttr.needsUpdate = true;
    }

    // 7. Ring pulse & bobbing
    this.rings.forEach((ring, idx) => {
      if (!ring.isPassed) {
        ring.mesh.position.y = ring.position.y + Math.sin(time * 2.0 + idx * 0.8) * 0.12;
      }
    });
  }
}
