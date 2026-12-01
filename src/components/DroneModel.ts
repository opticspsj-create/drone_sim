import * as THREE from 'three';

export class DroneModel {
  public group: THREE.Group;
  private propellers: THREE.Group[] = [];
  private blurDiscs: THREE.Mesh[] = [];
  private gimbalCamera: THREE.Group;
  private frontLeds: THREE.PointLight[] = [];
  private propWashRing: THREE.Mesh;

  constructor() {
    this.group = new THREE.Group();

    // Drone Materials (Ghibli aesthetic: warm cream matte finish, brass & slate accents)
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xf5f2eb, // Warm Ghibli ivory/cream
      roughness: 0.35,
      metalness: 0.1,
    });

    const accentMat = new THREE.MeshStandardMaterial({
      color: 0x4d887a, // Sage teal Ghibli accent
      roughness: 0.4,
      metalness: 0.2,
    });

    const armMat = new THREE.MeshStandardMaterial({
      color: 0x2b3038, // Carbon matte dark slate
      roughness: 0.6,
      metalness: 0.4,
    });

    const motorMat = new THREE.MeshStandardMaterial({
      color: 0xd4a359, // Warm brass motor housing
      roughness: 0.25,
      metalness: 0.8,
    });

    const propMat = new THREE.MeshStandardMaterial({
      color: 0x333b48,
      roughness: 0.3,
      metalness: 0.1,
    });

    const blurDiscMat = new THREE.MeshBasicMaterial({
      color: 0x88bbbb,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const lensMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f2838,
      roughness: 0.1,
      metalness: 0.9,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
    });

    // 1. Primary Fuselage Body (Aerodynamic rounded pod)
    const bodyGeo = new THREE.CylinderGeometry(0.22, 0.28, 0.14, 16);
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    bodyMesh.position.y = 0.2;
    this.group.add(bodyMesh);

    // Top Dome / Canopy (Curved Ghibli bubble canopy)
    const domeGeo = new THREE.SphereGeometry(0.22, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const domeMesh = new THREE.Mesh(domeGeo, accentMat);
    domeMesh.position.y = 0.27;
    domeMesh.scale.set(0.9, 0.5, 1.1);
    domeMesh.castShadow = true;
    this.group.add(domeMesh);

    // Top GPS Puck & Power Button
    const gpsGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.02, 12);
    const gpsMesh = new THREE.Mesh(gpsGeo, armMat);
    gpsMesh.position.set(0, 0.34, 0.02);
    this.group.add(gpsMesh);

    // 2. Diagonal Arms (4 Arms in Quadcopter X-formation)
    const armGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.55, 8);
    armGeo.rotateZ(Math.PI / 2);

    const armAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
    const armDistance = 0.42;

    armAngles.forEach((angle, i) => {
      const arm = new THREE.Mesh(armGeo, armMat);
      arm.position.set(0, 0.19, 0);
      arm.rotation.y = angle;
      arm.castShadow = true;
      this.group.add(arm);

      // Motor Pod at end of arm
      const motorX = Math.cos(angle) * armDistance;
      const motorZ = Math.sin(angle) * armDistance;

      const motorPod = new THREE.Group();
      motorPod.position.set(motorX, 0.19, motorZ);

      // Motor base
      const motorBase = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 12), motorMat);
      motorBase.castShadow = true;
      motorPod.add(motorBase);

      // Motor top bell
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 12), accentMat);
      bell.position.y = 0.05;
      motorPod.add(bell);

      // Navigation LED light beneath motor pod
      const isFront = i === 0 || i === 3;
      const ledColor = isFront ? 0x22ee77 : 0xee3333; // Green front, Red rear
      const ledMat = new THREE.MeshBasicMaterial({ color: ledColor });
      const ledMesh = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), ledMat);
      ledMesh.position.y = -0.04;
      motorPod.add(ledMesh);

      const ledLight = new THREE.PointLight(ledColor, 0.6, 1.2);
      ledLight.position.y = -0.06;
      motorPod.add(ledLight);
      if (isFront) this.frontLeds.push(ledLight);

      // Propeller Assembly
      const propGroup = new THREE.Group();
      propGroup.position.set(0, 0.08, 0);

      // Center prop nut
      const propNut = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.04, 8), motorMat);
      propNut.position.y = 0.02;
      propGroup.add(propNut);

      // Two aerofoil blades
      const bladeGeo = new THREE.BoxGeometry(0.38, 0.005, 0.035);
      const bladeMesh = new THREE.Mesh(bladeGeo, propMat);
      bladeMesh.castShadow = true;
      propGroup.add(bladeMesh);

      motorPod.add(propGroup);
      this.propellers.push(propGroup);

      // Motion blur disc for high RPM
      const blurGeo = new THREE.CircleGeometry(0.2, 16);
      blurGeo.rotateX(-Math.PI / 2);
      const blurMesh = new THREE.Mesh(blurGeo, blurDiscMat);
      blurMesh.position.y = 0.085;
      motorPod.add(blurMesh);
      this.blurDiscs.push(blurMesh);

      // Landing leg skid beneath each motor
      const legGeo = new THREE.CylinderGeometry(0.012, 0.008, 0.16, 6);
      const leg = new THREE.Mesh(legGeo, armMat);
      leg.position.set(0, -0.08, 0);
      leg.rotation.z = Math.cos(angle) * 0.15;
      leg.rotation.x = -Math.sin(angle) * 0.15;
      motorPod.add(leg);

      // Rubber foot pad
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), bodyMat);
      foot.position.set(0, -0.15, 0);
      motorPod.add(foot);

      this.group.add(motorPod);
    });

    // 3. Front Gimbal Camera (FPV lens that looks forward)
    this.gimbalCamera = new THREE.Group();
    this.gimbalCamera.position.set(0, 0.15, -0.22);

    const gimbalArm = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.06, 8), armMat);
    gimbalArm.rotation.x = Math.PI / 2;
    this.gimbalCamera.add(gimbalArm);

    const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.07), armMat);
    camBody.position.z = -0.04;
    camBody.castShadow = true;
    this.gimbalCamera.add(camBody);

    const camLens = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 12), lensMat);
    camLens.rotation.x = Math.PI / 2;
    camLens.position.z = -0.075;
    this.gimbalCamera.add(camLens);

    this.group.add(this.gimbalCamera);

    // 4. Ground Prop Wash Ring (soft wind circle on ground below drone)
    const washGeo = new THREE.RingGeometry(0.2, 0.9, 24);
    washGeo.rotateX(-Math.PI / 2);
    const washMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.propWashRing = new THREE.Mesh(washGeo, washMat);
    this.propWashRing.position.y = -0.23;
    this.group.add(this.propWashRing);
  }

  /**
   * Update propeller spin animation and visual effects
   */
  public update(dt: number, propSpeed: number, altitude: number) {
    const spinSpeed = propSpeed * 45; // rad per frame

    this.propellers.forEach((prop, i) => {
      // Alternating CW and CCW rotation
      const dir = i % 2 === 0 ? 1 : -1;
      prop.rotation.y += spinSpeed * dir * dt;
    });

    // Motion blur transparency activates at higher prop speeds
    const blurOpacity = Math.max(0, (propSpeed - 0.3) * 0.5);
    this.blurDiscs.forEach((disc) => {
      (disc.material as THREE.MeshBasicMaterial).opacity = blurOpacity;
    });

    // Prop wash wind intensity when close to ground
    if (altitude < 4.0 && propSpeed > 0.2) {
      const washStrength = (1 - altitude / 4.0) * propSpeed * 0.35;
      (this.propWashRing.material as THREE.MeshBasicMaterial).opacity = washStrength;
      this.propWashRing.scale.setScalar(1 + altitude * 0.4);
    } else {
      (this.propWashRing.material as THREE.MeshBasicMaterial).opacity = 0;
    }
  }
}
