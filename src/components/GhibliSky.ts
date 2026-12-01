import * as THREE from 'three';
import { EnvironmentTheme } from '../types/drone';

export class GhibliSky {
  public group: THREE.Group;
  private clouds: THREE.Group[] = [];
  private skyMesh!: THREE.Mesh;
  private starfield!: THREE.Points;
  private moonGroup!: THREE.Group;
  private sunMesh!: THREE.Mesh;
  private cloudMat!: THREE.MeshStandardMaterial;
  private currentTheme: EnvironmentTheme = 'day';

  constructor() {
    this.group = new THREE.Group();
    this.createSkyDome();
    this.createSunAndMoon();
    this.createStarfield();
    this.createDistantMountains();
    this.createPuffyClouds();
    this.setTheme('day');
  }

  private createSkyTexture(theme: EnvironmentTheme): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    const grad = ctx.createLinearGradient(0, 0, 0, 256);

    if (theme === 'day') {
      grad.addColorStop(0.0, '#3a86c8'); // Deep Ghibli azure
      grad.addColorStop(0.35, '#62b6de'); // Bright summer sky
      grad.addColorStop(0.68, '#a0d6ed'); // Soft pastel blue
      grad.addColorStop(0.92, '#fef0d9'); // Warm golden horizon
      grad.addColorStop(1.0, '#b6d7a8');  // Hill mist
    } else if (theme === 'sunset') {
      grad.addColorStop(0.0, '#2e1f5e'); // Twilight indigo
      grad.addColorStop(0.3, '#7b2cbf'); // Rich magenta
      grad.addColorStop(0.6, '#e36414'); // Blazing amber
      grad.addColorStop(0.85, '#fb8b24'); // Golden apricot
      grad.addColorStop(1.0, '#f4a261');  // Warm horizon glow
    } else {
      // Night
      grad.addColorStop(0.0, '#040814'); // Cosmic deep black-blue
      grad.addColorStop(0.4, '#091326'); // Midnight indigo
      grad.addColorStop(0.7, '#132338'); // Deep teal haze
      grad.addColorStop(1.0, '#1c313a'); // Distant starlight mist
    }

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 16, 256);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createSkyDome() {
    const skyGeo = new THREE.SphereGeometry(260, 32, 24);
    skyGeo.scale(-1, 1, 1);

    const skyMat = new THREE.MeshBasicMaterial({
      map: this.createSkyTexture('day'),
      side: THREE.BackSide,
      depthWrite: false,
    });

    this.skyMesh = new THREE.Mesh(skyGeo, skyMat);
    this.group.add(this.skyMesh);
  }

  private createSunAndMoon() {
    // Sun
    const sunGeo = new THREE.CircleGeometry(12, 24);
    const sunMat = new THREE.MeshBasicMaterial({
      color: 0xfffae0,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    this.sunMesh = new THREE.Mesh(sunGeo, sunMat);
    this.sunMesh.position.set(40, 75, -120);
    this.group.add(this.sunMesh);

    // Crescent Moon
    this.moonGroup = new THREE.Group();
    this.moonGroup.position.set(-60, 80, -110);

    const moonBody = new THREE.Mesh(
      new THREE.SphereGeometry(7, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfff3b0 })
    );
    this.moonGroup.add(moonBody);

    const moonGlow = new THREE.Mesh(
      new THREE.SphereGeometry(9, 16, 16),
      new THREE.MeshBasicMaterial({
        color: 0xffea79,
        transparent: true,
        opacity: 0.25,
        depthWrite: false,
      })
    );
    this.moonGroup.add(moonGlow);

    this.group.add(this.moonGroup);
  }

  private createStarfield() {
    // Night Twinkling Starfield
    const starCount = 600;
    const starGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(starCount * 3);

    for (let i = 0; i < starCount; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = u * 2.0 * Math.PI;
      const phi = Math.acos(2.0 * v - 1.0);
      const r = 240;

      // Restrict mostly to upper hemisphere (sky)
      const y = Math.abs(r * Math.cos(phi)) + 15;
      const x = r * Math.sin(phi) * Math.cos(theta);
      const z = r * Math.sin(phi) * Math.sin(theta);

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
    }

    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const starMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 1.4,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    });

    this.starfield = new THREE.Points(starGeo, starMat);
    this.starfield.visible = false;
    this.group.add(this.starfield);
  }

  private createDistantMountains() {
    const mountainCount = 18;
    const mountainMat = new THREE.MeshBasicMaterial({
      color: 0x76a5af,
      fog: true,
    });

    const mountainGeo = new THREE.ConeGeometry(38, 45, 6);

    for (let i = 0; i < mountainCount; i++) {
      const angle = (i / mountainCount) * Math.PI * 2;
      const dist = 180 + Math.sin(i * 3) * 25;
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;
      const height = 35 + Math.cos(i * 2) * 15;

      const mountain = new THREE.Mesh(mountainGeo, mountainMat);
      mountain.position.set(x, height * 0.4 - 5, z);
      mountain.scale.set(1.4, height / 35, 1.4);
      mountain.rotation.y = Math.random() * Math.PI;
      this.group.add(mountain);
    }
  }

  private createPuffyClouds() {
    const cloudClusterCoords = [
      { x: -70, y: 35, z: -110, s: 1.4 },
      { x: 30, y: 40, z: -130, s: 1.8 },
      { x: 100, y: 32, z: -80, s: 1.3 },
      { x: -110, y: 38, z: 40, s: 1.6 },
      { x: 80, y: 45, z: 90, s: 1.5 },
      { x: -30, y: 42, z: 120, s: 1.2 },
    ];

    this.cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.95,
      metalness: 0.0,
      flatShading: true,
    });

    cloudClusterCoords.forEach((coord) => {
      const cloud = new THREE.Group();
      cloud.position.set(coord.x, coord.y, coord.z);
      cloud.scale.setScalar(coord.s);

      const sphereOffsets = [
        { x: 0, y: 0, z: 0, r: 8 },
        { x: -6, y: -1, z: 0, r: 6 },
        { x: 7, y: -2, z: 1, r: 5.5 },
        { x: 2, y: 3.5, z: -1, r: 6 },
        { x: -3, y: 2.5, z: 1, r: 5 },
      ];

      sphereOffsets.forEach((sph) => {
        const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(sph.r, 1), this.cloudMat);
        mesh.position.set(sph.x, sph.y, sph.z);
        cloud.add(mesh);
      });

      this.clouds.push(cloud);
      this.group.add(cloud);
    });
  }

  public setTheme(theme: EnvironmentTheme) {
    this.currentTheme = theme;
    const newTex = this.createSkyTexture(theme);
    (this.skyMesh.material as THREE.MeshBasicMaterial).map = newTex;
    (this.skyMesh.material as THREE.MeshBasicMaterial).needsUpdate = true;

    if (theme === 'day') {
      this.sunMesh.visible = true;
      this.sunMesh.position.set(40, 75, -120);
      (this.sunMesh.material as THREE.MeshBasicMaterial).color.setHex(0xfffae0);
      this.moonGroup.visible = false;
      this.starfield.visible = false;
      this.cloudMat.color.setHex(0xffffff);
    } else if (theme === 'sunset') {
      this.sunMesh.visible = true;
      this.sunMesh.position.set(-60, 20, -130);
      (this.sunMesh.material as THREE.MeshBasicMaterial).color.setHex(0xff7733);
      this.moonGroup.visible = false;
      this.starfield.visible = false;
      this.cloudMat.color.setHex(0xffb7b2); // Warm coral sunset clouds
    } else {
      // Night
      this.sunMesh.visible = false;
      this.moonGroup.visible = true;
      this.starfield.visible = true;
      this.cloudMat.color.setHex(0x1e2d42); // Moonlit dark navy clouds
    }
  }

  public update(dt: number, time: number) {
    // Drifting clouds
    this.clouds.forEach((cloud, i) => {
      cloud.position.x += (0.8 + i * 0.15) * dt;
      if (cloud.position.x > 160) {
        cloud.position.x = -160;
      }
    });

    // Star twinkle effect at night
    if (this.currentTheme === 'night' && this.starfield) {
      (this.starfield.material as THREE.PointsMaterial).size = 1.3 + Math.sin(time * 3) * 0.3;
    }
  }
}
