export type TacticalDeviceType =
  | 'radar'
  | 'rf'
  | 'camera'
  | 'jamming'
  | 'jammer_gun'
  | 'spoofing'
  | 'takeover';

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export interface FrequencyBands {
  '2.4'?: boolean;
  '5.8'?: boolean;
  GNSS?: boolean;
}

export interface TacticalDeviceData {
  id: string;
  type: TacticalDeviceType;
  name: string;
  color: string;
  latlng: LatLngPoint;
  radius: number;
  heading: number;
  beamwidth: number;
  bands: FrequencyBands | null;
  landingPoint: LatLngPoint | null;
}

export interface TacticalAnnotation {
  id: string;
  latlng: LatLngPoint;
  text: string;
}

export interface TacticalScenarioRecord {
  id?: string;
  name: string;
  missionTarget: LatLngPoint;
  devices: TacticalDeviceData[];
  protectionZones?: LatLngPoint[][];
  annotations?: TacticalAnnotation[];
  createdBy?: string;
  createdAt?: string;
}

export type DroneFlightStatus = 'NORMAL' | 'RTH' | 'SPOOFED' | 'ATTI' | 'CAPTURED';

export interface C2AlertItem {
  uavIndex: number;
  direction: string;
  status: DroneFlightStatus;
  sensors: string[];
  jam24: boolean;
  jam58: boolean;
  jamGNSS: boolean;
}
