import * as THREE from 'three';
import { GhibliWorld } from './GhibliWorld';

export class GroundShadow {
  public mesh: THREE.Group;
  private shadowPlane: THREE.Mesh;
  private landingTargetRing: THREE.Mesh;
  private verticalGuideLine: THREE.Line;
  private shadowMat: THREE.MeshBasicMaterial;
  private ringMat: THREE.MeshBasicMaterial;
  private lineMat: THREE.LineDashedMaterial;

  constructor() {
    this.mesh = new THREE.Group();

    // 1. Procedural Drone Silhouette Contact Shadow Texture (Canvas 2D)
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;

    ctx.clearRect(0, 0, 128, 128);

    // Center radial gradient for body
    const centerGrad = ctx.createRadialGradient(64, 64, 4, 64, 64, 56);
    centerGrad.addColorStop(0, 'rgba(25, 38, 25, 0.85)');
    centerGrad.addColorStop(0.35, 'rgba(30, 45, 30, 0.65)');
    centerGrad.addColorStop(0.7, 'rgba(40, 55, 40, 0.25)');
    centerGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.fillStyle = centerGrad;
    ctx.beginPath();
    ctx.arc(64, 64, 56, 0, Math.PI * 2);
    ctx.fill();

    // 4 Quadcopter Rotor Shadows
    const motorOffsets = [
      { x: 36, y: 36 },
      { x: 92, y: 36 },
      { x: 36, y: 92 },
      { x: 92, y: 92 },
    ];

    motorOffsets.forEach((pos) => {
      const grad = ctx.createRadialGradient(pos.x, pos.y, 2, pos.x, pos.y, 22);
      grad.addColorStop(0, 'rgba(20, 30, 20, 0.7)');
      grad.addColorStop(0.5, 'rgba(30, 40, 30, 0.35)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 22, 0, Math.PI * 2);
      ctx.fill();
    });

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;

    // Contact shadow plane
    const shadowGeo = new THREE.PlaneGeometry(1.6, 1.6);
    shadowGeo.rotateX(-Math.PI / 2);

    this.shadowMat = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    this.shadowPlane = new THREE.Mesh(shadowGeo, this.shadowMat);
    this.mesh.add(this.shadowPlane);

    // 2. Landing Assist Footprint Ring (Assists beginner kids with landing alignment)
    const ringGeo = new THREE.RingGeometry(0.7, 0.76, 32);
    ringGeo.rotateX(-Math.PI / 2);

    this.ringMat = new THREE.MeshBasicMaterial({
      color: 0x4ade80, // Soft emerald green guide
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    this.landingTargetRing = new THREE.Mesh(ringGeo, this.ringMat);
    this.mesh.add(this.landingTargetRing);

    // 3. Vertical Projection Laser / Altitude line from drone to shadow
    const lineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 2, 0),
    ]);

    this.lineMat = new THREE.LineDashedMaterial({
      color: 0x5eead4,
      dashSize: 0.25,
      gapSize: 0.15,
      transparent: true,
      opacity: 0.35,
    });

    this.verticalGuideLine = new THREE.Line(lineGeo, this.lineMat);
    this.verticalGuideLine.computeLineDistances();
    this.mesh.add(this.verticalGuideLine);
  }

  /**
   * Update shadow position, scale, and opacity based on drone position
   */
  public update(dronePos: THREE.Vector3, droneYaw: number, altitude: number) {
    const terrainY = GhibliWorld.getTerrainHeight(dronePos.x, dronePos.z);
    const groundY = terrainY + 0.04; // Sits slightly above ground to prevent z-fighting

    // Shadow moves with drone X and Z, anchored to terrain height
    this.shadowPlane.position.set(dronePos.x, groundY, dronePos.z);
    this.shadowPlane.rotation.y = droneYaw;

    // Contact shadow expands and softens as drone climbs
    const scaleFactor = Math.max(0.7, 1.0 + altitude * 0.18);
    this.shadowPlane.scale.set(scaleFactor, 1, scaleFactor);

    // Opacity fades smoothly with altitude
    const shadowOpacity = Math.max(0.12, 0.75 - altitude * 0.04);
    this.shadowMat.opacity = shadowOpacity;

    // Landing target ring: only visible when below 6 meters to keep screen clean
    this.landingTargetRing.position.set(dronePos.x, groundY + 0.01, dronePos.z);
    if (altitude < 6.0) {
      const ringOpacity = (1 - altitude / 6.0) * 0.6;
      this.ringMat.opacity = ringOpacity;
      this.landingTargetRing.scale.setScalar(1 + altitude * 0.08);
      this.landingTargetRing.visible = true;

      // Update vertical tether guide line
      const positions = (this.verticalGuideLine.geometry.attributes.position as THREE.BufferAttribute);
      positions.setXYZ(0, dronePos.x, groundY, dronePos.z);
      positions.setXYZ(1, dronePos.x, dronePos.y - 0.1, dronePos.z);
      positions.needsUpdate = true;
      this.verticalGuideLine.computeLineDistances();
      this.lineMat.opacity = (1 - altitude / 6.0) * 0.45;
      this.verticalGuideLine.visible = true;
    } else {
      this.ringMat.opacity = 0;
      this.landingTargetRing.visible = false;
      this.verticalGuideLine.visible = false;
    }
  }
}
