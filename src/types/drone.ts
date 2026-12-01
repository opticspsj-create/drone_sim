/**
 * Drone Simulator Types & Data Models
 */

export interface StickInput {
  x: number; // -1 (left) to +1 (right)
  y: number; // -1 (down) to +1 (up)
}

export interface ControllerState {
  // Mode 2 Standard:
  // Left: Throttle (y) & Yaw (x)
  // Right: Pitch (y) & Roll (x)
  leftStick: StickInput;
  rightStick: StickInput;
  isTakeoffLandingPressed: boolean;
  emergencyStop: boolean;
}

export type ControlMode = 'mode2' | 'mode1'; // mode2 is standard worldwide

export type DeviceMode = 'phone' | 'tablet';

export type EnvironmentTheme = 'day' | 'sunset' | 'night';

export type CameraViewMode = 'follow' | 'fpv' | 'topDown' | 'cinema';

export interface DroneTelemetry {
  altitude: number; // meters
  speed: number; // km/h
  verticalSpeed: number; // m/s
  pitch: number; // degrees
  roll: number; // degrees
  yaw: number; // degrees heading (0-360)
  battery: number; // percentage
  flightTime: number; // current flight time elapsed in seconds (0 to 300)
  maxFlightTime: number; // maximum flight duration in seconds (300 = 5 minutes)
  isReturningToHome: boolean; // whether RTH autopilot is active
  distanceToHome: number; // meters
  distanceToTarget: number; // meters
  isFlying: boolean;
  isCrashed: boolean;
  collisionWarning: boolean;
}

export interface MissionGoal {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  hint: string;
  type: 'takeoff_hover' | 'fly_rings' | 'slalom_wind' | 'balloon_scout' | 'night_tour' | 'food_shooting' | 'precision_land' | 'gift_boss_shooting';
  theme?: EnvironmentTheme;
  targetAltitude?: number;
  hoverTimeRequired?: number; // seconds
  ringsRequired?: number;
  targetsRequired?: number;
  landingRadius?: number; // meters
  rewardBadge: string;
}

export interface MissionProgress {
  missionId: string;
  completed: boolean;
  stars: number; // 1 to 3
  score: number;
  currentStep: number;
  hoverTimer: number;
  ringsPassed: number;
  totalRings: number;
}

export interface DronePhoto {
  id: string;
  dataUrl: string;
  timestamp: string;
  title: string;
  locationName: string;
}

export interface DroneSettings {
  controlMode: ControlMode;
  deviceMode: DeviceMode;
  controlSensitivity: number; // 0.5 to 1.5
  autoAltitudeHold: boolean; // Beginner friendly altitude lock
  soundVolume: number; // 0 to 1
  musicVolume: number; // 0 to 1
  showTouchRings: boolean;
  gyroTiltEnabled: boolean;
}

export interface MissionTargetGuidance {
  targetName: string;
  distance: number;
  angleDeg: number;
  altDiff: number;
  directionText: string;
}
