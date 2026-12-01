import * as THREE from 'three';
import { ControllerState, DroneSettings, DroneTelemetry } from '../types/drone';

export interface DronePhysicsState {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  rotation: THREE.Euler; // pitch (x), yaw (y), roll (z)
  angularVelocity: THREE.Vector3;
  isFlying: boolean;
  isLanded: boolean;
  isCrashed: boolean;
  propellerSpeed: number; // 0 to 1
  battery: number;
}

export class DronePhysics {
  public state: DronePhysicsState;
  private settings: DroneSettings;
  private homePosition = new THREE.Vector3(0, 0.25, 0);
  private targetHoverAltitude = 2.5;
  private isAutoLanding = false;
  private isAutoTakingOff = false;
  public isReturningToHome = false;
  public flightTime = 0;
  public readonly MAX_FLIGHT_TIME = 300; // 5 minutes max in seconds

  // Physical constants
  private readonly MAX_HORIZONTAL_SPEED = 12.0; // m/s (~43 km/h)
  private readonly MAX_CLIMB_SPEED = 4.0; // m/s
  private readonly MAX_TILT_ANGLE = 0.38; // ~22 degrees max tilt
  private readonly GRAVITY = 9.81;

  constructor(settings: DroneSettings) {
    this.settings = settings;
    this.state = {
      position: this.homePosition.clone(),
      velocity: new THREE.Vector3(0, 0, 0),
      rotation: new THREE.Euler(0, 0, 0, 'YXZ'),
      angularVelocity: new THREE.Vector3(0, 0, 0),
      isFlying: false,
      isLanded: true,
      isCrashed: false,
      propellerSpeed: 0,
      battery: 100,
    };
  }

  public updateSettings(settings: DroneSettings) {
    this.settings = settings;
  }

  public resetToHome() {
    this.state.position.copy(this.homePosition);
    this.state.velocity.set(0, 0, 0);
    this.state.rotation.set(0, 0, 0);
    this.state.angularVelocity.set(0, 0, 0);
    this.state.isFlying = false;
    this.state.isLanded = true;
    this.state.isCrashed = false;
    this.state.propellerSpeed = 0;
    this.state.battery = 100;
    this.flightTime = 0;
    this.isAutoLanding = false;
    this.isAutoTakingOff = false;
    this.isReturningToHome = false;
  }

  public resetFlightTime() {
    this.flightTime = 0;
    this.state.battery = 100;
  }

  public triggerTakeoff() {
    if (!this.state.isFlying) {
      this.state.isFlying = true;
      this.state.isLanded = false;
      this.isAutoTakingOff = true;
      this.isAutoLanding = false;
      this.isReturningToHome = false;
      this.targetHoverAltitude = 2.5;
    }
  }

  public triggerLanding() {
    if (this.state.isFlying) {
      this.isAutoLanding = true;
      this.isAutoTakingOff = false;
      this.isReturningToHome = false;
    }
  }

  public triggerRTH() {
    if (!this.state.isFlying) {
      this.resetToHome();
      return;
    }
    this.isReturningToHome = !this.isReturningToHome;
    if (this.isReturningToHome) {
      this.isAutoLanding = false;
      this.isAutoTakingOff = false;
    }
  }

  public cancelRTH() {
    this.isReturningToHome = false;
  }

  /**
   * Main Physics Tick
   */
  public update(dt: number, controller: ControllerState, terrainHeightFunc: (x: number, z: number) => number) {
    // Clamp delta time to avoid physics exploding on tab switch
    const clampedDt = Math.min(dt, 0.05);

    // 5-Minute Max Flight Time calculation and synchronized battery drain
    if (this.state.isFlying) {
      this.flightTime = Math.min(this.MAX_FLIGHT_TIME, this.flightTime + clampedDt);
      // Synchronized battery: 100% at 0s down to 0% at 300s (5 minutes)
      this.state.battery = Math.max(0, Math.round(100 - (this.flightTime / this.MAX_FLIGHT_TIME) * 100));

      // Auto RTH when 5-minute flight time limit is reached
      if (this.flightTime >= this.MAX_FLIGHT_TIME && !this.isReturningToHome && !this.isAutoLanding) {
        this.isReturningToHome = true;
      }
    }

    // Determine Mode 1 vs Mode 2 inputs
    let throttleInput = 0;
    let yawInput = 0;
    let pitchInput = 0;
    let rollInput = 0;

    if (this.settings.controlMode === 'mode2') {
      // Standard Mode 2: Left = Throttle(Y) & Yaw(X), Right = Pitch(Y) & Roll(X)
      throttleInput = controller.leftStick.y;
      yawInput = controller.leftStick.x;
      pitchInput = controller.rightStick.y;
      rollInput = controller.rightStick.x;
    } else {
      // Mode 1: Right = Throttle(Y) & Roll(X), Left = Pitch(Y) & Yaw(X)
      throttleInput = controller.rightStick.y;
      rollInput = controller.rightStick.x;
      pitchInput = controller.leftStick.y;
      yawInput = controller.leftStick.x;
    }

    // Manual stick pilot override cancels autonomous RTH
    const isManualInputActive =
      Math.abs(throttleInput) > 0.35 ||
      Math.abs(yawInput) > 0.35 ||
      Math.abs(pitchInput) > 0.35 ||
      Math.abs(rollInput) > 0.35;
    if (this.isReturningToHome && isManualInputActive) {
      this.isReturningToHome = false;
    }

    // Autonomous Return-to-Home (RTH) Autopilot
    if (this.isReturningToHome && this.state.isFlying) {
      const dx = this.homePosition.x - this.state.position.x;
      const dz = this.homePosition.z - this.state.position.z;
      const horizDist = Math.sqrt(dx * dx + dz * dz);
      const safeTransitAlt = 3.6;

      if (this.state.position.y < safeTransitAlt - 0.25) {
        // Climb to safe transit clearance altitude first
        throttleInput = 0.6;
        pitchInput = 0;
        rollInput = 0;
      } else if (horizDist > 0.9) {
        // Steer heading towards home position
        const targetHeading = Math.atan2(dx, dz);
        let headingDiff = targetHeading - this.state.rotation.y;
        while (headingDiff > Math.PI) headingDiff -= Math.PI * 2;
        while (headingDiff < -Math.PI) headingDiff += Math.PI * 2;
        yawInput = -Math.max(-1, Math.min(1, headingDiff * 2.2));

        // Pitch forward smoothly towards home
        pitchInput = Math.min(0.65, horizDist * 0.15 + 0.3);
        rollInput = 0;
        throttleInput = this.state.position.y < safeTransitAlt ? 0.2 : 0;
      } else {
        // Directly over landing pad: slow horizontal drift and descend gently
        this.state.velocity.x *= 0.82;
        this.state.velocity.z *= 0.82;
        throttleInput = -0.38;
        pitchInput = 0;
        rollInput = 0;
        yawInput = 0;
      }
    }

    // Apply sensitivity curve
    const sens = this.settings.controlSensitivity;
    pitchInput *= sens;
    rollInput *= sens;
    yawInput *= sens;

    // Handle auto-takeoff sequence
    if (this.isAutoTakingOff) {
      if (this.state.position.y < this.targetHoverAltitude - 0.1) {
        throttleInput = 0.65;
      } else {
        this.isAutoTakingOff = false;
      }
    }

    // Handle auto-landing sequence
    if (this.isAutoLanding) {
      throttleInput = -0.45;
      pitchInput *= 0.2;
      rollInput *= 0.2;
      yawInput *= 0.2;
    }

    // Check if user pushes throttle up when on ground
    if (this.state.isLanded && throttleInput > 0.25) {
      this.state.isFlying = true;
      this.state.isLanded = false;
      this.isAutoLanding = false;
    }

    // Update propeller RPM
    const targetPropSpeed = this.state.isFlying ? 0.7 + Math.max(0, throttleInput) * 0.3 : 0;
    this.state.propellerSpeed = THREE.MathUtils.damp(this.state.propellerSpeed, targetPropSpeed, 8, clampedDt);

    const terrainY = terrainHeightFunc(this.state.position.x, this.state.position.z) + 0.25;

    if (!this.state.isFlying) {
      // On ground at rest
      this.state.position.y = THREE.MathUtils.damp(this.state.position.y, terrainY, 10, clampedDt);
      this.state.velocity.set(0, 0, 0);
      this.state.rotation.x = THREE.MathUtils.damp(this.state.rotation.x, 0, 8, clampedDt);
      this.state.rotation.z = THREE.MathUtils.damp(this.state.rotation.z, 0, 8, clampedDt);
      return;
    }

    // Yaw rotation (heading)
    const yawSpeed = 2.4; // rad/s
    this.state.rotation.y += -yawInput * yawSpeed * clampedDt;

    // Target tilt angles based on pitch & roll inputs
    // Pitch forward = positive Y input = negative tilt along X axis in Three.js
    const targetPitch = -pitchInput * this.MAX_TILT_ANGLE;
    const targetRoll = -rollInput * this.MAX_TILT_ANGLE;

    // Damping towards target tilt angles (self-leveling)
    this.state.rotation.x = THREE.MathUtils.damp(this.state.rotation.x, targetPitch, 9, clampedDt);
    this.state.rotation.z = THREE.MathUtils.damp(this.state.rotation.z, targetRoll, 9, clampedDt);

    // Compute drone direction vectors
    const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.state.rotation.y);
    const right = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.state.rotation.y);

    // Horizontal acceleration from tilt
    const accelForward = forward.multiplyScalar(pitchInput * 18.0);
    const accelRight = right.multiplyScalar(rollInput * 18.0);

    // Apply horizontal acceleration
    this.state.velocity.x += (accelForward.x + accelRight.x) * clampedDt;
    this.state.velocity.z += (accelForward.z + accelRight.z) * clampedDt;

    // Air drag / resistance
    const horizontalDrag = 2.4;
    this.state.velocity.x *= Math.max(0, 1 - horizontalDrag * clampedDt);
    this.state.velocity.z *= Math.max(0, 1 - horizontalDrag * clampedDt);

    // Clamp horizontal speed
    const horizSpeed = Math.sqrt(this.state.velocity.x ** 2 + this.state.velocity.z ** 2);
    if (horizSpeed > this.MAX_HORIZONTAL_SPEED) {
      const scale = this.MAX_HORIZONTAL_SPEED / horizSpeed;
      this.state.velocity.x *= scale;
      this.state.velocity.z *= scale;
    }

    // Vertical flight dynamics: Altitude Hold vs Raw Throttle
    if (this.settings.autoAltitudeHold && !this.isAutoLanding) {
      // Beginner friendly: stick controls vertical climb/sink rate, center holds current altitude
      const targetClimbRate = throttleInput * this.MAX_CLIMB_SPEED;
      this.state.velocity.y = THREE.MathUtils.damp(this.state.velocity.y, targetClimbRate, 5.0, clampedDt);
    } else {
      // Manual throttle
      const upwardThrust = (throttleInput + 0.5) * this.GRAVITY * 1.8;
      const verticalAccel = upwardThrust - this.GRAVITY;
      this.state.velocity.y += verticalAccel * clampedDt;
      this.state.velocity.y *= Math.max(0, 1 - 1.5 * clampedDt);
    }

    // Integrate position
    this.state.position.x += this.state.velocity.x * clampedDt;
    this.state.position.y += this.state.velocity.y * clampedDt;
    this.state.position.z += this.state.velocity.z * clampedDt;

    // Gentle boundaries limit (peaceful invisible valley breeze pushes drone back)
    const distanceFromCenter = Math.sqrt(this.state.position.x ** 2 + this.state.position.z ** 2);
    const maxFlightRadius = 140;
    if (distanceFromCenter > maxFlightRadius) {
      const pushFactor = (distanceFromCenter - maxFlightRadius) * 0.15;
      this.state.velocity.x -= (this.state.position.x / distanceFromCenter) * pushFactor;
      this.state.velocity.z -= (this.state.position.z / distanceFromCenter) * pushFactor;
    }

    // Ceiling limit (e.g., max legal beginner altitude 25m)
    if (this.state.position.y > 28) {
      this.state.position.y = 28;
      this.state.velocity.y = Math.min(0, this.state.velocity.y);
    }

    // Ground contact / landing check
    if (this.state.position.y <= terrainY) {
      this.state.position.y = terrainY;

      // Soft touchdown vs crash
      if (Math.abs(this.state.velocity.y) > 6.0 || Math.abs(this.state.rotation.x) > 0.5 || Math.abs(this.state.rotation.z) > 0.5) {
        // Crash / hard hit
        this.state.isCrashed = true;
        this.state.velocity.set(0, 0, 0);
      } else {
        // Normal touchdown
        if (throttleInput <= -0.1 || this.isAutoLanding || this.isReturningToHome) {
          this.state.isFlying = false;
          this.state.isLanded = true;
          this.isAutoLanding = false;
          this.isReturningToHome = false;
        }
        this.state.velocity.y = 0;
      }
    }
  }

  public getTelemetry(targetPos?: THREE.Vector3): DroneTelemetry {
    const horizSpeedKmh = Math.sqrt(this.state.velocity.x ** 2 + this.state.velocity.z ** 2) * 3.6;
    const distHome = this.state.position.distanceTo(this.homePosition);
    const distTarget = targetPos ? this.state.position.distanceTo(targetPos) : 0;

    let headingDeg = ((-this.state.rotation.y * 180) / Math.PI) % 360;
    if (headingDeg < 0) headingDeg += 360;

    return {
      altitude: Math.max(0, this.state.position.y - 0.25),
      speed: horizSpeedKmh,
      verticalSpeed: this.state.velocity.y,
      pitch: (this.state.rotation.x * 180) / Math.PI,
      roll: (this.state.rotation.z * 180) / Math.PI,
      yaw: headingDeg,
      battery: Math.round(this.state.battery),
      flightTime: Math.round(this.flightTime),
      maxFlightTime: this.MAX_FLIGHT_TIME,
      isReturningToHome: this.isReturningToHome,
      distanceToHome: distHome,
      distanceToTarget: distTarget,
      isFlying: this.state.isFlying,
      isCrashed: this.state.isCrashed,
      collisionWarning: this.state.position.y < 0.6 && this.state.isFlying,
    };
  }
}
