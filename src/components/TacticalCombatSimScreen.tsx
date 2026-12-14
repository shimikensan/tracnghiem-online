import React, { useEffect, useRef, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { UserCandidate } from '../types/quiz';
import {
  C2AlertItem,
  DroneFlightStatus,
  FrequencyBands,
  LatLngPoint,
  TacticalDeviceData,
  TacticalDeviceType,
  TacticalScenarioRecord,
} from '../types/tactical';
import {
  deleteTacticalScenarioFromFirestore,
  fetchTacticalScenariosFromFirestore,
  saveTacticalScenarioToFirestore,
} from '../services/firebase';
import {
  ArrowLeft,
  BookOpen,
  Crosshair,
  FolderOpen,
  MapPin,
  Plus,
  Radio,
  RotateCcw,
  Save,
  ShieldAlert,
  Sliders,
  Trash2,
  X,
  Check,
  Navigation,
  ExternalLink,
  Box,
} from 'lucide-react';

interface Props {
  candidate: UserCandidate;
  onBackToModeSelect: () => void;
  onSwitchTo3D?: () => void;
}

type MapToolMode =
  | 'NONE'
  | 'PLACE_DRONE'
  | 'PLACE_TARGET'
  | 'PLACE_DEVICE'
  | 'ANNOTATE'
  | 'DRAW'
  | 'MEASURE'
  | 'SET_LANDING';

interface DevicePaletteItem {
  type: TacticalDeviceType;
  color: string;
  name: string;
  label: string;
  shape: 'square' | 'triangle' | 'circle';
  category: 'detect' | 'suppress';
  highlightClass?: string;
}

const DEVICE_PALETTE: DevicePaletteItem[] = [
  {
    type: 'radar',
    color: '#10b981',
    name: 'Radar AESA',
    label: 'Radar Mảng pha (AESA)',
    shape: 'square',
    category: 'detect',
  },
  {
    type: 'rf',
    color: '#3b82f6',
    name: 'Sensor RF',
    label: 'Cảm biến vô tuyến RF (TDOA)',
    shape: 'square',
    category: 'detect',
  },
  {
    type: 'camera',
    color: '#eab308',
    name: 'Hệ thống Camera',
    label: 'Camera EO/IR',
    shape: 'triangle',
    category: 'detect',
  },
  {
    type: 'jamming',
    color: '#ef4444',
    name: 'Máy phát nhiễu RF',
    label: 'Máy phát nhiễu RF',
    shape: 'circle',
    category: 'suppress',
  },
  {
    type: 'jammer_gun',
    color: '#f97316',
    name: 'Súng gây nhiễu RF',
    label: 'Gây nhiễu RF định hướng',
    shape: 'triangle',
    category: 'suppress',
    highlightClass: 'border-orange-500/50 bg-orange-500/10',
  },
  {
    type: 'spoofing',
    color: '#f43f5e',
    name: 'Spoofing GNSS',
    label: 'Giả lập GNSS',
    shape: 'circle',
    category: 'suppress',
  },
  {
    type: 'takeover',
    color: '#a855f7',
    name: 'Take-over Control',
    label: 'Chiếm quyền điều khiển',
    shape: 'circle',
    category: 'suppress',
    highlightClass: 'border-purple-500/50 bg-purple-500/10',
  },
];

const THEORY_TABS = [
  { id: 'theory', label: 'Tổng quan C-UAS', path: '/uavjamming/theory.html' },
  { id: 'dronedji', label: 'Cấu tạo Drone', path: '/uavjamming/dronedji.html' },
  { id: 'classific', label: 'Tín hiệu 2.4 GHz', path: '/uavjamming/classific.html' },
  { id: 'radar', label: 'Radar AESA', path: '/uavjamming/Radar.html' },
  { id: 'radar2', label: 'Băng tần Radar', path: '/uavjamming/radar2.html' },
  { id: 'jamming', label: 'Hành vi gây nhiễu', path: '/uavjamming/jamming.html' },
  { id: 'aoa', label: 'AOA vs TDOA', path: '/uavjamming/AOAvsTDOA.html' },
  { id: 'rf', label: 'Anten RF C-UAS', path: '/uavjamming/RF.html' },
];

const DEFAULT_TARGET: LatLngPoint = { lat: 21.0367, lng: 105.8347 };

// Built-in preset scenario for quick demonstration
const PRESET_BADINH_SCENARIO: TacticalScenarioRecord = {
  id: 'preset_badinh_cuas',
  name: 'Phương án mẫu: Bảo vệ mục tiêu trọng yếu Ba Đình (Đa lớp)',
  missionTarget: { lat: 21.0367, lng: 105.8347 },
  createdBy: 'Đại úy Nguyễn Văn Biên (Mẫu chuẩn)',
  createdAt: '2026-01-01T08:00:00.000Z',
  devices: [
    {
      id: 'preset_radar_1',
      type: 'radar',
      name: 'Radar AESA',
      color: '#10b981',
      latlng: { lat: 21.0372, lng: 105.8345 },
      radius: 1800,
      heading: 0,
      beamwidth: 360,
      bands: null,
      landingPoint: null,
    },
    {
      id: 'preset_rf_1',
      type: 'rf',
      name: 'Sensor RF',
      color: '#3b82f6',
      latlng: { lat: 21.0362, lng: 105.8358 },
      radius: 2200,
      heading: 0,
      beamwidth: 360,
      bands: null,
      landingPoint: null,
    },
    {
      id: 'preset_cam_1',
      type: 'camera',
      name: 'Hệ thống Camera',
      color: '#eab308',
      latlng: { lat: 21.0371, lng: 105.8351 },
      radius: 1400,
      heading: 45,
      beamwidth: 35,
      bands: null,
      landingPoint: null,
    },
    {
      id: 'preset_jam_1',
      type: 'jamming',
      name: 'Máy phát nhiễu RF',
      color: '#ef4444',
      latlng: { lat: 21.0385, lng: 105.8325 },
      radius: 900,
      heading: 0,
      beamwidth: 360,
      bands: { '2.4': true, '5.8': true, GNSS: true },
      landingPoint: null,
    },
    {
      id: 'preset_takeover_1',
      type: 'takeover',
      name: 'Take-over Control',
      color: '#a855f7',
      latlng: { lat: 21.0355, lng: 105.8385 },
      radius: 850,
      heading: 0,
      beamwidth: 360,
      bands: null,
      landingPoint: { lat: 21.0342, lng: 105.8405 },
    },
  ],
};

function createSectorPoints(
  c: LatLngPoint,
  r: number,
  h: number,
  b: number
): [number, number][] {
  const pts: [number, number][] = [[c.lat, c.lng]];
  for (let i = 0; i <= 24; i++) {
    const ang = h - b / 2 + (b * i) / 24;
    const rad = ((ang - 90) * Math.PI) / 180;
    pts.push([
      c.lat + (r / 111320) * Math.sin(-rad),
      c.lng + (r / (111320 * Math.cos((c.lat * Math.PI) / 180))) * Math.cos(-rad),
    ]);
  }
  pts.push([c.lat, c.lng]);
  return pts;
}

function getDirection(pos: LatLngPoint, target: LatLngPoint): string {
  const y = pos.lat - target.lat;
  const x = pos.lng - target.lng;
  const angle = Math.atan2(y, x) * (180 / Math.PI);
  if (angle >= -22.5 && angle < 22.5) return 'ĐÔNG';
  if (angle >= 22.5 && angle < 67.5) return 'ĐÔNG BẮC';
  if (angle >= 67.5 && angle < 112.5) return 'BẮC';
  if (angle >= 112.5 && angle < 157.5) return 'TÂY BẮC';
  if (angle >= 157.5 || angle < -157.5) return 'TÂY';
  if (angle >= -157.5 && angle < -112.5) return 'TÂY NAM';
  if (angle >= -112.5 && angle < -67.5) return 'NAM';
  if (angle >= -67.5 && angle < -22.5) return 'ĐÔNG NAM';
  return 'KĐ';
}

interface InternalDevice extends TacticalDeviceData {
  marker: L.Marker;
  visual: L.Polygon | L.Circle;
  landingMarker?: L.Marker | null;
}

interface InternalDrone {
  id: string;
  pos: LatLngPoint;
  startPos: LatLngPoint;
  status: DroneFlightStatus;
  finished: boolean;
  targetLanding: LatLngPoint | null;
  drift: { x: number; y: number };
  marker: L.CircleMarker;
}

export const TacticalCombatSimScreen: React.FC<Props> = ({
  candidate,
  onBackToModeSelect,
  onSwitchTo3D,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  // Mutable simulation refs for high-frequency 100ms physics engine
  const missionTargetRef = useRef<LatLngPoint>({ ...DEFAULT_TARGET });
  const targetMarkerRef = useRef<L.Marker | null>(null);
  const devicesRef = useRef<InternalDevice[]>([]);
  const dronesRef = useRef<InternalDrone[]>([]);
  const annotationsRef = useRef<{ id: string; latlng: LatLngPoint; text: string; marker: L.Marker }[]>([]);
  const protectionZonesRef = useRef<{ points: LatLngPoint[]; polygon: L.Polygon }[]>([]);
  const measurementsRef = useRef<L.Layer[]>([]);
  const drawPointsRef = useRef<LatLngPoint[]>([]);
  const tempPolylineRef = useRef<L.Polyline | null>(null);

  // Interactive modes
  const [currentMode, setCurrentMode] = useState<MapToolMode>('NONE');
  const currentModeRef = useRef<MapToolMode>('NONE');
  currentModeRef.current = currentMode;

  const pendingDeviceRef = useRef<{ type: TacticalDeviceType | 'target_point'; color: string; name: string } | null>(null);
  const activeLandingDevIdRef = useRef<string | null>(null);

  // Selected device for inspector card
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);
  const [selectedDeviceSnap, setSelectedDeviceSnap] = useState<TacticalDeviceData | null>(null);

  // Swarm HUD state
  const [swarmTotal, setSwarmTotal] = useState(0);
  const [swarmDetected, setSwarmDetected] = useState(0);
  const [c2Alerts, setC2Alerts] = useState<C2AlertItem[]>([]);
  const [toolHint, setToolHint] = useState<string>('');
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'info' | 'success' | 'error' } | null>(null);

  // Modals
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);
  const [activeTheoryTab, setActiveTheoryTab] = useState(THEORY_TABS[0].id);

  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [scenarioNameInput, setScenarioNameInput] = useState('');
  const [isSavingScenario, setIsSavingScenario] = useState(false);

  const [isManagerOpen, setIsManagerOpen] = useState(false);
  const [savedScenarios, setSavedScenarios] = useState<TacticalScenarioRecord[]>([]);
  const [loadingScenarios, setLoadingScenarios] = useState(false);

  const [pendingAnnotationLatLng, setPendingAnnotationLatLng] = useState<LatLngPoint | null>(null);
  const [annotationTextInput, setAnnotationTextInput] = useState('');

  const showToast = useCallback((text: string, type: 'info' | 'success' | 'error' = 'info') => {
    setToastMsg({ text, type });
    window.setTimeout(() => setToastMsg(null), 3500);
  }, []);

  const syncSelectedSnap = useCallback((id: string | null) => {
    if (!id) {
      setSelectedDeviceSnap(null);
      return;
    }
    const found = devicesRef.current.find((d) => d.id === id);
    if (!found) {
      setSelectedDeviceSnap(null);
      return;
    }
    setSelectedDeviceSnap({
      id: found.id,
      type: found.type,
      name: found.name,
      color: found.color,
      latlng: { ...found.latlng },
      radius: found.radius,
      heading: found.heading,
      beamwidth: found.beamwidth,
      bands: found.bands ? { ...found.bands } : null,
      landingPoint: found.landingPoint ? { ...found.landingPoint } : null,
    });
  }, []);

  const resetToolMode = useCallback(() => {
    setCurrentMode('NONE');
    currentModeRef.current = 'NONE';
    setToolHint('');
    pendingDeviceRef.current = null;
    activeLandingDevIdRef.current = null;
    if (tempPolylineRef.current && mapRef.current) {
      mapRef.current.removeLayer(tempPolylineRef.current);
      tempPolylineRef.current = null;
    }
    drawPointsRef.current = [];
  }, []);

  // Update protected mission target marker on map
  const updateMissionTarget = useCallback((latlng: LatLngPoint, panTo = false) => {
    const map = mapRef.current;
    if (!map) return;
    if (targetMarkerRef.current) {
      map.removeLayer(targetMarkerRef.current);
    }
    missionTargetRef.current = { lat: latlng.lat, lng: latlng.lng };
    const m = L.marker([latlng.lat, latlng.lng], {
      icon: L.divIcon({
        className: 'custom-target-icon',
        html: `<div style="background:#10b981; border:2px solid white; width:20px; height:20px; border-radius:50%; box-shadow:0 0 18px #10b981;" class="animate-pulse"></div>`,
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      }),
    }).addTo(map);
    m.bindTooltip('Mục tiêu bảo vệ trọng yếu', { direction: 'top' });
    targetMarkerRef.current = m;
    if (panTo) map.panTo([latlng.lat, latlng.lng]);
  }, []);

  // Create a UAV intruder at map coordinate
  const createUAV = useCallback((p: LatLngPoint) => {
    const map = mapRef.current;
    if (!map) return;
    const marker = L.circleMarker([p.lat, p.lng], {
      radius: 7,
      fillColor: '#ef4444',
      color: '#ffffff',
      weight: 1.5,
      fillOpacity: 0.9,
    }).addTo(map);

    dronesRef.current.push({
      id: 'uav_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      pos: { lat: p.lat, lng: p.lng },
      startPos: { lat: p.lat, lng: p.lng },
      status: 'NORMAL',
      finished: false,
      targetLanding: null,
      drift: {
        x: (Math.random() - 0.5) * 0.0006,
        y: (Math.random() - 0.5) * 0.0006,
      },
      marker,
    });
  }, []);

  // Spawn 5 UAVs from multiple perimeter directions for fast simulation testing
  const spawnSwarmWave = useCallback(() => {
    const t = missionTargetRef.current;
    const offsets = [
      { dLat: 0.011, dLng: -0.012 },
      { dLat: 0.013, dLng: 0.008 },
      { dLat: -0.009, dLng: 0.014 },
      { dLat: -0.012, dLng: -0.010 },
      { dLat: 0.004, dLng: -0.015 },
    ];
    offsets.forEach((o) => {
      createUAV({ lat: t.lat + o.dLat, lng: t.lng + o.dLng });
    });
    showToast('Đã thả bầy 5 UAV xâm nhập từ các hướng vào mục tiêu!', 'info');
  }, [createUAV, showToast]);

  // Add a C-UAS device onto the map
  const addDeviceToMap = useCallback(
    (
      latlng: LatLngPoint,
      data: { type: TacticalDeviceType; color: string; name: string },
      presetConfig?: Partial<TacticalDeviceData>
    ) => {
      const map = mapRef.current;
      if (!map) return;

      const id = presetConfig?.id || 'dev-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5);
      const isDir = data.type === 'jammer_gun' || data.type === 'camera';
      const radius = presetConfig?.radius ?? (data.type === 'camera' ? 1200 : 1000);
      const heading = presetConfig?.heading ?? 0;
      const beamwidth = presetConfig?.beamwidth ?? (data.type === 'camera' ? 35 : 45);
      const bands: FrequencyBands | null =
        presetConfig?.bands !== undefined
          ? presetConfig.bands
          : data.type === 'jamming' || data.type === 'jammer_gun'
          ? { '2.4': true, '5.8': true, GNSS: true }
          : data.type === 'spoofing'
          ? { GNSS: true }
          : null;
      const landingPoint = presetConfig?.landingPoint ?? null;

      const icon = L.divIcon({
        className: 'custom-div-icon',
        html: isDir
          ? `<div style="width:0;height:0;border-left:8px solid transparent;border-right:8px solid transparent;border-bottom:16px solid ${data.color};transform:rotate(${heading}deg);filter:drop-shadow(0 0 4px ${data.color});"></div>`
          : `<div style="background-color:${data.color};width:16px;height:16px;border-radius:50%;border:2px solid white;box-shadow:0 0 10px ${data.color};"></div>`,
        iconSize: [16, 16],
        iconAnchor: [8, 8],
      });

      const marker = L.marker([latlng.lat, latlng.lng], { icon, draggable: true }).addTo(map);
      marker.bindTooltip(data.name, { direction: 'top', offset: [0, -8] });

      const visual = isDir
        ? L.polygon(createSectorPoints(latlng, radius, heading, beamwidth), {
            color: data.color,
            fillColor: data.color,
            fillOpacity: 0.2,
            weight: 1.5,
            interactive: false,
          }).addTo(map)
        : L.circle([latlng.lat, latlng.lng], {
            color: data.color,
            fillColor: data.color,
            fillOpacity: 0.14,
            radius,
            weight: 1.5,
            interactive: false,
          }).addTo(map);

      let landingMarker: L.Marker | null = null;
      if (landingPoint) {
        landingMarker = L.marker([landingPoint.lat, landingPoint.lng], {
          icon: L.divIcon({
            className: 'custom-landing-icon',
            html: `<div style="background:${data.color}; border:2px solid white; color:white; font-weight:bold; font-size:9px; width:18px; height:18px; display:flex; align-items:center; justify-content:center; transform:rotate(45deg); box-shadow:0 0 8px ${data.color};">H</div>`,
            iconSize: [18, 18],
            iconAnchor: [9, 9],
          }),
        }).addTo(map);
      }

      const deviceObj: InternalDevice = {
        id,
        type: data.type,
        name: data.name,
        color: data.color,
        latlng: { lat: latlng.lat, lng: latlng.lng },
        radius,
        heading,
        beamwidth,
        bands,
        landingPoint,
        marker,
        visual,
        landingMarker,
      };

      marker.on('drag', (e: any) => {
        const nextPos = e.target.getLatLng();
        deviceObj.latlng = { lat: nextPos.lat, lng: nextPos.lng };
        if (isDir) {
          (deviceObj.visual as L.Polygon).setLatLngs(
            createSectorPoints(deviceObj.latlng, deviceObj.radius, deviceObj.heading, deviceObj.beamwidth)
          );
        } else {
          (deviceObj.visual as L.Circle).setLatLng([nextPos.lat, nextPos.lng]);
        }
      });

      marker.on('click', (ev: any) => {
        L.DomEvent.stopPropagation(ev);
        setSelectedDeviceId(id);
        syncSelectedSnap(id);
      });

      devicesRef.current.push(deviceObj);
      setSelectedDeviceId(id);
      syncSelectedSnap(id);
    },
    [syncSelectedSnap]
  );

  const setDeviceLandingPoint = useCallback(
    (latlng: LatLngPoint) => {
      const map = mapRef.current;
      const devId = activeLandingDevIdRef.current;
      if (!map || !devId) return;
      const dev = devicesRef.current.find((d) => d.id === devId);
      if (dev) {
        if (dev.landingMarker) map.removeLayer(dev.landingMarker);
        dev.landingPoint = { lat: latlng.lat, lng: latlng.lng };
        dev.landingMarker = L.marker([latlng.lat, latlng.lng], {
          icon: L.divIcon({
            className: 'custom-landing-icon',
            html: `<div style="background:${dev.color}; border:2px solid white; color:white; font-weight:bold; font-size:9px; width:18px; height:18px; display:flex; align-items:center; justify-content:center; transform:rotate(45deg); box-shadow:0 0 8px ${dev.color};">H</div>`,
            iconSize: [18, 18],
            iconAnchor: [9, 9],
          }),
        }).addTo(map);
        syncSelectedSnap(devId);
        showToast('Đã thiết lập tọa độ hạ cánh bắt giữ UAV!', 'success');
      }
      resetToolMode();
    },
    [resetToolMode, showToast, syncSelectedSnap]
  );

  // Clear entire tactical map
  const clearMap = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;

    dronesRef.current.forEach((d) => map.removeLayer(d.marker));
    dronesRef.current = [];

    devicesRef.current.forEach((d) => {
      map.removeLayer(d.visual);
      map.removeLayer(d.marker);
      if (d.landingMarker) map.removeLayer(d.landingMarker);
    });
    devicesRef.current = [];

    annotationsRef.current.forEach((a) => map.removeLayer(a.marker));
    annotationsRef.current = [];

    protectionZonesRef.current.forEach((z) => map.removeLayer(z.polygon));
    protectionZonesRef.current = [];

    measurementsRef.current.forEach((m) => map.removeLayer(m));
    measurementsRef.current = [];

    setSelectedDeviceId(null);
    setSelectedDeviceSnap(null);
    setSwarmTotal(0);
    setSwarmDetected(0);
    setC2Alerts([]);
    resetToolMode();
  }, [resetToolMode]);

  // Device parameter update handlers
  const handleRemoveDevice = (id: string) => {
    const map = mapRef.current;
    if (!map) return;
    const idx = devicesRef.current.findIndex((x) => x.id === id);
    if (idx !== -1) {
      const dev = devicesRef.current[idx];
      map.removeLayer(dev.visual);
      map.removeLayer(dev.marker);
      if (dev.landingMarker) map.removeLayer(dev.landingMarker);
      devicesRef.current.splice(idx, 1);
      if (selectedDeviceId === id) {
        setSelectedDeviceId(null);
        setSelectedDeviceSnap(null);
      }
    }
  };

  const handleUpdateRange = (id: string, val: number) => {
    const d = devicesRef.current.find((x) => x.id === id);
    if (!d) return;
    d.radius = val;
    if (d.type === 'jammer_gun' || d.type === 'camera') {
      (d.visual as L.Polygon).setLatLngs(createSectorPoints(d.latlng, d.radius, d.heading, d.beamwidth));
    } else {
      (d.visual as L.Circle).setRadius(d.radius);
    }
    syncSelectedSnap(id);
  };

  const handleUpdateHeading = (id: string, val: number) => {
    const d = devicesRef.current.find((x) => x.id === id);
    if (!d) return;
    d.heading = val;
    (d.visual as L.Polygon).setLatLngs(createSectorPoints(d.latlng, d.radius, d.heading, d.beamwidth));
    const el = d.marker.getElement();
    if (el && el.firstElementChild) {
      (el.firstElementChild as HTMLElement).style.transform = `rotate(${val}deg)`;
    }
    syncSelectedSnap(id);
  };

  const handleUpdateBeamwidth = (id: string, val: number) => {
    const d = devicesRef.current.find((x) => x.id === id);
    if (!d) return;
    d.beamwidth = val;
    (d.visual as L.Polygon).setLatLngs(createSectorPoints(d.latlng, d.radius, d.heading, d.beamwidth));
    syncSelectedSnap(id);
  };

  const handleUpdateBand = (id: string, band: keyof FrequencyBands, checked: boolean) => {
    const d = devicesRef.current.find((x) => x.id === id);
    if (!d) return;
    if (!d.bands) d.bands = {};
    d.bands[band] = checked;
    syncSelectedSnap(id);
  };

  // Initialize Leaflet Map + Swarm Engine Loop
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [DEFAULT_TARGET.lat, DEFAULT_TARGET.lng],
      zoom: 15,
      zoomControl: false,
      doubleClickZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    L.control.zoom({ position: 'bottomright' }).addTo(map);
    mapRef.current = map;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(mapContainerRef.current);

    // Initial protected mission target marker
    updateMissionTarget(DEFAULT_TARGET, false);

    // Map click handler based on active mode
    map.on('click', (e: L.LeafletMouseEvent) => {
      const mode = currentModeRef.current;
      const latlng = { lat: e.latlng.lat, lng: e.latlng.lng };

      if (mode === 'PLACE_DRONE') {
        createUAV(latlng);
      } else if (mode === 'PLACE_TARGET') {
        updateMissionTarget(latlng, true);
        resetToolMode();
      } else if (mode === 'PLACE_DEVICE' && pendingDeviceRef.current) {
        if (pendingDeviceRef.current.type === 'target_point') {
          updateMissionTarget(latlng, true);
        } else {
          addDeviceToMap(latlng, {
            type: pendingDeviceRef.current.type,
            color: pendingDeviceRef.current.color,
            name: pendingDeviceRef.current.name,
          });
        }
        resetToolMode();
      } else if (mode === 'ANNOTATE') {
        setPendingAnnotationLatLng(latlng);
        setAnnotationTextInput('');
      } else if (mode === 'DRAW') {
        drawPointsRef.current.push(latlng);
        if (tempPolylineRef.current) map.removeLayer(tempPolylineRef.current);
        tempPolylineRef.current = L.polyline(
          drawPointsRef.current.map((p): L.LatLngTuple => [p.lat, p.lng]),
          { color: '#ef4444', dashArray: '5, 10', weight: 2 }
        ).addTo(map);
      } else if (mode === 'MEASURE') {
        drawPointsRef.current.push(latlng);
        if (tempPolylineRef.current) map.removeLayer(tempPolylineRef.current);
        const poly = L.polyline(
          drawPointsRef.current.map((p): L.LatLngTuple => [p.lat, p.lng]),
          { color: '#f59e0b', weight: 2.5 }
        ).addTo(map);
        tempPolylineRef.current = poly;

        let totalDist = 0;
        for (let i = 1; i < drawPointsRef.current.length; i++) {
          totalDist += map.distance(
            [drawPointsRef.current[i - 1].lat, drawPointsRef.current[i - 1].lng],
            [drawPointsRef.current[i].lat, drawPointsRef.current[i].lng]
          );
        }
        const label = L.marker([latlng.lat, latlng.lng], {
          icon: L.divIcon({
            className: 'tactical-measure-label',
            html: `${totalDist.toFixed(0)} m`,
          }),
        }).addTo(map);
        measurementsRef.current.push(label);
      } else if (mode === 'SET_LANDING') {
        setDeviceLandingPoint(latlng);
      }
    });

    map.on('dblclick', () => {
      const mode = currentModeRef.current;
      if (mode === 'DRAW' && drawPointsRef.current.length >= 3) {
        const pts = [...drawPointsRef.current];
        const poly = L.polygon(
          pts.map((p): L.LatLngTuple => [p.lat, p.lng]),
          { color: '#ef4444', fillColor: '#ef4444', fillOpacity: 0.16, weight: 2 }
        ).addTo(map);
        protectionZonesRef.current.push({ points: pts, polygon: poly });
        resetToolMode();
        showToast('Đã khoanh vùng cấm bay / vùng đỏ!', 'info');
      } else if (mode === 'MEASURE') {
        if (tempPolylineRef.current) {
          measurementsRef.current.push(tempPolylineRef.current);
          tempPolylineRef.current = null;
        }
        drawPointsRef.current = [];
        setCurrentMode('NONE');
        currentModeRef.current = 'NONE';
        setToolHint('');
      }
    });

    // Helper: check detection and electronic warfare suppression against a UAV position
    const checkJamming = (pos: LatLngPoint) => {
      const detectedBy: string[] = [];
      let jam24 = false;
      let jam58 = false;
      let jamGNSS = false;
      let takenOver = false;
      let spoofed = false;
      let targetPos: LatLngPoint | null = null;

      devicesRef.current.forEach((d) => {
        const dist = map.distance([pos.lat, pos.lng], [d.latlng.lat, d.latlng.lng]);
        const isDir = d.type === 'jammer_gun' || d.type === 'camera';
        let inRange = false;

        if (isDir && dist <= d.radius) {
          const dx = pos.lng - d.latlng.lng;
          const dy = pos.lat - d.latlng.lat;
          const angle = (90 - (Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
          let diff = Math.abs(angle - d.heading);
          if (diff > 180) diff = 360 - diff;
          if (diff <= d.beamwidth / 2) inRange = true;
        } else if (!isDir) {
          inRange = dist <= d.radius;
        }

        if (inRange) {
          if (d.type === 'radar' || d.type === 'rf' || d.type === 'camera') {
            detectedBy.push(d.name);
          }
          if (d.type === 'takeover') {
            takenOver = true;
            targetPos = d.landingPoint;
          } else if (d.type === 'spoofing') {
            spoofed = true;
          }
          if (d.bands) {
            if (d.bands['2.4']) jam24 = true;
            if (d.bands['5.8']) jam58 = true;
            if (d.bands.GNSS) jamGNSS = true;
          }
        }
      });

      return { detectedBy, jam24, jam58, jamGNSS, takenOver, spoofed, targetPos };
    };

    // Core Swarm Simulation Loop (100ms tick)
    const swarmTimer = window.setInterval(() => {
      const missionPt = missionTargetRef.current;

      // 1. Slew-to-Cue: Find UAVs detected by Radar or RF Sensor to orient Camera EO/IR automatically
      const cuedUAVs = dronesRef.current.filter((uav) => {
        if (uav.finished) return false;
        return devicesRef.current.some(
          (d) =>
            (d.type === 'radar' || d.type === 'rf') &&
            map.distance([uav.pos.lat, uav.pos.lng], [d.latlng.lat, d.latlng.lng]) <= d.radius
        );
      });

      devicesRef.current.forEach((cam) => {
        if (cam.type === 'camera' && cuedUAVs.length > 0) {
          let nearest: InternalDrone | null = null;
          let minDist = Infinity;
          cuedUAVs.forEach((uav) => {
            const dist = map.distance([uav.pos.lat, uav.pos.lng], [cam.latlng.lat, cam.latlng.lng]);
            if (dist < minDist) {
              minDist = dist;
              nearest = uav;
            }
          });
          if (nearest) {
            const targetUav = nearest as InternalDrone;
            const dx = targetUav.pos.lng - cam.latlng.lng;
            const dy = targetUav.pos.lat - cam.latlng.lat;
            const targetHeading = (90 - (Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
            let diff = targetHeading - cam.heading;
            while (diff < -180) diff += 360;
            while (diff > 180) diff -= 360;

            const speed = 6;
            if (Math.abs(diff) <= speed) {
              cam.heading = targetHeading;
            } else {
              cam.heading = (cam.heading + Math.sign(diff) * speed + 360) % 360;
            }
            (cam.visual as L.Polygon).setLatLngs(
              createSectorPoints(cam.latlng, cam.radius, cam.heading, cam.beamwidth)
            );
            const el = cam.marker.getElement();
            if (el && el.firstElementChild) {
              (el.firstElementChild as HTMLElement).style.transform = `rotate(${cam.heading}deg)`;
            }
          }
        }
      });

      // 2. Update Drones kinematics & EW status
      let detectedCount = 0;
      const alerts: C2AlertItem[] = [];

      dronesRef.current.forEach((uav, idx) => {
        if (uav.finished) return;
        const jam = checkJamming(uav.pos);
        const direction = getDirection(uav.pos, missionPt);
        let moveTarget: LatLngPoint | null = missionPt;
        let speed = 0.0006;

        if (uav.status === 'CAPTURED' && uav.targetLanding) {
          moveTarget = uav.targetLanding;
          speed = 0.0008;
        } else if (jam.takenOver) {
          uav.status = 'CAPTURED';
          uav.targetLanding = jam.targetPos;
          moveTarget = jam.targetPos || missionPt;
        } else if (jam.spoofed || jam.jam24) {
          uav.status = jam.spoofed ? 'SPOOFED' : 'RTH';
          moveTarget = uav.startPos;
        } else if (jam.jamGNSS) {
          uav.status = 'ATTI';
          uav.pos.lat += uav.drift.y;
          uav.pos.lng += uav.drift.x;
        } else {
          uav.status = 'NORMAL';
          moveTarget = missionPt;
        }

        if (moveTarget && uav.status !== 'ATTI') {
          const dx = moveTarget.lat - uav.pos.lat;
          const dy = moveTarget.lng - uav.pos.lng;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist > 0.0001) {
            uav.pos.lat += (dx / dist) * speed;
            uav.pos.lng += (dy / dist) * speed;
          }
        }

        uav.marker.setLatLng([uav.pos.lat, uav.pos.lng]);
        // Color-code UAV dot by flight status
        const markerColor =
          uav.status === 'CAPTURED'
            ? '#a855f7'
            : uav.status === 'SPOOFED'
            ? '#f43f5e'
            : uav.status === 'RTH'
            ? '#f59e0b'
            : uav.status === 'ATTI'
            ? '#eab308'
            : '#ef4444';
        uav.marker.setStyle({ fillColor: markerColor });

        if (jam.detectedBy.length > 0) {
          detectedCount++;
          alerts.push({
            uavIndex: idx + 1,
            direction,
            status: uav.status,
            sensors: Array.from(new Set(jam.detectedBy)),
            jam24: jam.jam24,
            jam58: jam.jam58,
            jamGNSS: jam.jamGNSS,
          });
        }

        if (moveTarget && map.distance([uav.pos.lat, uav.pos.lng], [moveTarget.lat, moveTarget.lng]) < 15) {
          uav.finished = true;
          map.removeLayer(uav.marker);
        }
      });

      const activeTotal = dronesRef.current.filter((d) => !d.finished).length;
      setSwarmTotal(activeTotal);
      setSwarmDetected(detectedCount);
      setC2Alerts(alerts);
    }, 100);

    return () => {
      window.clearInterval(swarmTimer);
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, [addDeviceToMap, createUAV, resetToolMode, setDeviceLandingPoint, showToast, updateMissionTarget]);

  // Drag & Drop handlers from Sidebar to Map
  const handleDragStart = (
    e: React.DragEvent,
    type: TacticalDeviceType | 'target_point',
    color: string,
    name: string
  ) => {
    e.dataTransfer.setData('application/json', JSON.stringify({ type, color, name }));
  };

  const handlePaletteClick = (item: { type: TacticalDeviceType | 'target_point'; color: string; name: string }) => {
    resetToolMode();
    pendingDeviceRef.current = item;
    setCurrentMode('PLACE_DEVICE');
    currentModeRef.current = 'PLACE_DEVICE';
    setToolHint(`Đang chọn [${item.name}]: Click vào bản đồ để đặt vị trí.`);
  };

  const handleMapDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const map = mapRef.current;
    const container = mapContainerRef.current;
    if (!map || !container) return;

    try {
      const raw = e.dataTransfer.getData('application/json');
      if (!raw) return;
      const data = JSON.parse(raw) as {
        type: TacticalDeviceType | 'target_point';
        color: string;
        name: string;
      };
      const rect = container.getBoundingClientRect();
      const latlngPt = map.containerPointToLatLng(L.point(e.clientX - rect.left, e.clientY - rect.top));
      const latlng = { lat: latlngPt.lat, lng: latlngPt.lng };

      if (data.type === 'target_point') {
        updateMissionTarget(latlng, true);
      } else {
        addDeviceToMap(latlng, {
          type: data.type,
          color: data.color,
          name: data.name,
        });
      }
    } catch {
      // ignore invalid drag payload
    }
  };

  // Tool toggles
  const toggleDronePlacement = () => {
    if (currentMode === 'PLACE_DRONE') {
      resetToolMode();
    } else {
      resetToolMode();
      setCurrentMode('PLACE_DRONE');
      currentModeRef.current = 'PLACE_DRONE';
      setToolHint('CLICK LIÊN TỤC LÊN BẢN ĐỒ ĐỂ THẢ UAV BẦY ĐÀN.');
    }
  };

  const toggleDrawMode = () => {
    if (currentMode === 'DRAW') {
      if (drawPointsRef.current.length >= 3 && mapRef.current) {
        const pts = [...drawPointsRef.current];
        const poly = L.polygon(
          pts.map((p): L.LatLngTuple => [p.lat, p.lng]),
          { color: '#ef4444', fillColor: '#ef4444', fillOpacity: 0.16, weight: 2 }
        ).addTo(mapRef.current);
        protectionZonesRef.current.push({ points: pts, polygon: poly });
      }
      resetToolMode();
    } else {
      resetToolMode();
      setCurrentMode('DRAW');
      currentModeRef.current = 'DRAW';
      setToolHint('VẼ VÙNG ĐỎ: CLICK CÁC ĐỈNH, DOUBLE-CLICK ĐỂ KHÉP KÍN VÙNG CẤM.');
    }
  };

  const toggleAnnotateMode = () => {
    if (currentMode === 'ANNOTATE') {
      resetToolMode();
    } else {
      resetToolMode();
      setCurrentMode('ANNOTATE');
      currentModeRef.current = 'ANNOTATE';
      setToolHint('CHÚ THÍCH: CLICK LÊN BẢN ĐỒ ĐỂ GẮN NHÃN GHI CHÚ CHIẾN THUẬT.');
    }
  };

  const toggleMeasureMode = () => {
    if (currentMode === 'MEASURE') {
      if (tempPolylineRef.current) {
        measurementsRef.current.push(tempPolylineRef.current);
        tempPolylineRef.current = null;
      }
      drawPointsRef.current = [];
      setCurrentMode('NONE');
      currentModeRef.current = 'NONE';
      setToolHint('');
    } else {
      resetToolMode();
      setCurrentMode('MEASURE');
      currentModeRef.current = 'MEASURE';
      setToolHint('THƯỚC ĐO CỰ LY: CLICK CÁC ĐIỂM ĐỂ ĐO KHOẢNG CÁCH, DOUBLE-CLICK KẾT THÚC.');
    }
  };

  const handleConfirmAnnotation = (e: React.FormEvent) => {
    e.preventDefault();
    const map = mapRef.current;
    if (!map || !pendingAnnotationLatLng || !annotationTextInput.trim()) {
      setPendingAnnotationLatLng(null);
      resetToolMode();
      return;
    }
    const text = annotationTextInput.trim();
    const m = L.marker([pendingAnnotationLatLng.lat, pendingAnnotationLatLng.lng], {
      icon: L.divIcon({
        className: 'custom-annotation-icon',
        html: `<div style="background:rgba(15,23,42,0.92); border:1px solid #eab308; color:#eab308; padding:2px 8px; border-radius:4px; font-size:10px; font-weight:bold; white-space:nowrap; transform:translate(-50%,-100%); margin-top:-8px;">${text}</div>`,
      }),
    }).addTo(map);
    annotationsRef.current.push({
      id: 'ann_' + Date.now(),
      latlng: pendingAnnotationLatLng,
      text,
      marker: m,
    });
    setPendingAnnotationLatLng(null);
    setAnnotationTextInput('');
    resetToolMode();
  };

  // Save Scenario
  const handleSaveScenario = async (e: React.FormEvent) => {
    e.preventDefault();
    if (devicesRef.current.length === 0) {
      showToast('Vui lòng triển khai ít nhất 1 khí tài trước khi lưu phương án.', 'error');
      return;
    }
    setIsSavingScenario(true);
    try {
      const payload: TacticalScenarioRecord = {
        name: scenarioNameInput.trim() || `Phương án ngày ${new Date().toLocaleDateString('vi-VN')}`,
        missionTarget: { ...missionTargetRef.current },
        devices: devicesRef.current.map((d) => ({
          id: d.id,
          type: d.type,
          name: d.name,
          color: d.color,
          latlng: d.latlng,
          radius: d.radius,
          heading: d.heading,
          beamwidth: d.beamwidth,
          bands: d.bands,
          landingPoint: d.landingPoint,
        })),
        protectionZones: protectionZonesRef.current.map((z) => z.points),
        annotations: annotationsRef.current.map((a) => ({
          id: a.id,
          latlng: a.latlng,
          text: a.text,
        })),
        createdBy: `${candidate.rank} ${candidate.fullName} (${candidate.unit})`,
        createdAt: new Date().toISOString(),
      };
      const res = await saveTacticalScenarioToFirestore(payload);
      setIsSaveModalOpen(false);
      setScenarioNameInput('');
      showToast(
        res.mode === 'firestore'
          ? `Đã lưu phương án "${payload.name}" lên cơ sở dữ liệu Firestore!`
          : `Đã lưu phương án "${payload.name}" vào bộ nhớ máy.`,
        'success'
      );
    } catch (err: any) {
      showToast('Lỗi lưu phương án: ' + err.message, 'error');
    } finally {
      setIsSavingScenario(false);
    }
  };

  // Load Scenario List
  const openScenarioManager = async () => {
    setIsManagerOpen(true);
    setLoadingScenarios(true);
    try {
      const res = await fetchTacticalScenariosFromFirestore();
      setSavedScenarios(res.scenarios);
    } finally {
      setLoadingScenarios(false);
    }
  };

  const deployScenarioOnMap = (scen: TacticalScenarioRecord) => {
    const map = mapRef.current;
    if (!map) return;
    clearMap();
    updateMissionTarget(scen.missionTarget || DEFAULT_TARGET, true);

    (scen.devices || []).forEach((dev) => {
      addDeviceToMap(
        dev.latlng,
        {
          type: dev.type,
          color:
            dev.color ||
            (dev.type === 'radar'
              ? '#10b981'
              : dev.type === 'rf'
              ? '#3b82f6'
              : dev.type === 'camera'
              ? '#eab308'
              : dev.type === 'jamming'
              ? '#ef4444'
              : dev.type === 'jammer_gun'
              ? '#f97316'
              : dev.type === 'spoofing'
              ? '#f43f5e'
              : '#a855f7'),
          name: dev.name,
        },
        dev
      );
    });

    (scen.protectionZones || []).forEach((pts) => {
      if (pts.length >= 3) {
        const poly = L.polygon(
          pts.map((p): L.LatLngTuple => [p.lat, p.lng]),
          { color: '#ef4444', fillColor: '#ef4444', fillOpacity: 0.16, weight: 2 }
        ).addTo(map);
        protectionZonesRef.current.push({ points: pts, polygon: poly });
      }
    });

    (scen.annotations || []).forEach((ann) => {
      const m = L.marker([ann.latlng.lat, ann.latlng.lng], {
        icon: L.divIcon({
          className: 'custom-annotation-icon',
          html: `<div style="background:rgba(15,23,42,0.92); border:1px solid #eab308; color:#eab308; padding:2px 8px; border-radius:4px; font-size:10px; font-weight:bold; white-space:nowrap; transform:translate(-50%,-100%); margin-top:-8px;">${ann.text}</div>`,
        }),
      }).addTo(map);
      annotationsRef.current.push({ ...ann, marker: m });
    });

    setSelectedDeviceId(null);
    setSelectedDeviceSnap(null);
    setIsManagerOpen(false);
    showToast(`Đã triển khai phương án "${scen.name}" lên bản đồ!`, 'success');
  };

  const handleDeleteScenario = async (id?: string) => {
    if (!id) return;
    if (!confirm('Đồng chí có chắc chắn muốn XÓA phương án này? Thao tác không thể hoàn tác.')) return;
    await deleteTacticalScenarioFromFirestore(id);
    setSavedScenarios((prev) => prev.filter((s) => s.id !== id));
    showToast('Đã xóa phương án khỏi cơ sở dữ liệu.', 'info');
  };

  const activeTheoryObj = THEORY_TABS.find((t) => t.id === activeTheoryTab) || THEORY_TABS[0];

  return (
    <div className="flex flex-col h-screen bg-[#020617] text-slate-100 overflow-hidden select-none">
      {/* Top Tactical Command Header */}
      <div className="px-3 py-1.5 border-b border-slate-800 bg-slate-900 flex flex-wrap xl:flex-nowrap items-center justify-between gap-2 shrink-0 shadow-lg">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBackToModeSelect}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-slate-200 transition cursor-pointer shrink-0 whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại</span>
          </button>

          {onSwitchTo3D && (
            <button
              type="button"
              onClick={onSwitchTo3D}
              title="Chuyển nhanh sang Mô phỏng tác chiến 3D"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-[11px] font-semibold text-sky-300 transition cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Box className="w-3.5 h-3.5" />
              <span>3D</span>
            </button>
          )}

          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-extrabold text-emerald-400 uppercase tracking-wide italic truncate">
              PHẦN MỀM MÔ PHỎNG TÁC CHIẾN UAV 2D
            </h2>
            <p className="text-[9px] text-slate-400 uppercase font-medium truncate hidden 2xl:block">
              Tác giả: Đại úy Nguyễn Văn Biên P7/K01 | Quản lý vùng trời tầm thấp
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap xl:flex-nowrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveTheoryTab('theory');
              setIsTheoryOpen(true);
            }}
            className="px-2.5 py-1 bg-amber-700 hover:bg-amber-600 rounded-md text-[11px] border border-amber-500 font-bold uppercase text-white shadow cursor-pointer flex items-center gap-1 whitespace-nowrap"
          >
            <BookOpen className="w-3 h-3" />
            <span>Lý thuyết</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (devicesRef.current.length === 0) {
                showToast('Hãy kéo thả ít nhất 1 khí tài lên bản đồ trước khi lưu.', 'error');
                return;
              }
              setIsSaveModalOpen(true);
            }}
            className="px-2.5 py-1 bg-blue-900 hover:bg-blue-800 rounded-md text-[11px] border border-blue-700 font-bold uppercase text-white cursor-pointer flex items-center gap-1 whitespace-nowrap"
          >
            <Save className="w-3 h-3" />
            <span>Lưu phương án</span>
          </button>

          <button
            type="button"
            onClick={openScenarioManager}
            className="px-2.5 py-1 bg-emerald-900 hover:bg-emerald-800 rounded-md text-[11px] border border-emerald-700 font-bold uppercase text-white cursor-pointer flex items-center gap-1 whitespace-nowrap"
          >
            <FolderOpen className="w-3 h-3" />
            <span>Xem phương án</span>
          </button>

          <button
            type="button"
            onClick={openScenarioManager}
            className="px-2.5 py-1 bg-slate-700 hover:bg-slate-600 rounded-md text-[11px] border border-slate-500 font-bold uppercase text-white cursor-pointer hidden sm:flex items-center gap-1 whitespace-nowrap"
          >
            <Sliders className="w-3 h-3" />
            <span>Quản lý phương án</span>
          </button>

          <button
            type="button"
            onClick={clearMap}
            className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 rounded-md text-[11px] border border-slate-600 font-bold uppercase text-slate-200 cursor-pointer flex items-center gap-1 whitespace-nowrap"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Xóa tất cả</span>
          </button>

          <button
            type="button"
            onClick={toggleDronePlacement}
            className={`px-3 py-1 rounded-md text-[11px] border font-bold uppercase cursor-pointer flex items-center gap-1 transition whitespace-nowrap ${
              currentMode === 'PLACE_DRONE'
                ? 'bg-red-600 border-red-400 text-white shadow-lg shadow-red-600/30'
                : 'bg-red-900 hover:bg-red-800 border-red-700 text-red-100'
            }`}
          >
            <Crosshair className="w-3 h-3" />
            <span>{currentMode === 'PLACE_DRONE' ? 'Đang thả UAV (Dừng)' : 'Giả lập UAV xâm nhập'}</span>
          </button>
        </div>
      </div>

      {/* Main Split Body: Compact Sidebar (No vertical scroll) + Maximized Leaflet Map */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Left Tactical Sidebar */}
        <aside className="w-60 xl:w-64 bg-slate-900/95 border-r border-slate-700/80 p-2 flex flex-col justify-between gap-1.5 overflow-y-auto shrink-0">
          <div className="flex flex-col gap-2">
            {/* Giám sát bầy đàn */}
            <div className="bg-black/45 p-2 rounded-lg border border-blue-900/60 space-y-1.5">
              <h3 className="text-[10px] font-bold text-blue-400 uppercase tracking-widest text-center border-b border-blue-900/40 pb-0.5">
                Giám sát bầy đàn
              </h3>
              <div className="grid grid-cols-2 gap-1.5">
                <div className="bg-slate-950/70 rounded px-2 py-1 flex flex-col items-center border border-slate-800/80">
                  <span className="text-[9px] text-slate-400 uppercase font-bold leading-tight text-center">
                    UAV giả lập
                  </span>
                  <span className="text-base font-bold text-red-500 font-mono tabular-nums leading-tight">
                    {String(swarmTotal).padStart(2, '0')}
                  </span>
                </div>
                <div className="bg-slate-950/70 rounded px-2 py-1 flex flex-col items-center border border-slate-800/80">
                  <span className="text-[9px] text-slate-400 uppercase font-bold leading-tight text-center">
                    Bị bám bắt
                  </span>
                  <span className="text-base font-bold text-emerald-500 font-mono tabular-nums leading-tight">
                    {String(swarmDetected).padStart(2, '0')}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={spawnSwarmWave}
                className="w-full py-1 rounded-md bg-red-950/70 hover:bg-red-900/80 border border-red-700/60 text-[10px] font-bold uppercase text-red-300 flex items-center justify-center gap-1 cursor-pointer transition"
              >
                <Plus className="w-3 h-3" />
                <span>Thả nhanh bầy 5 UAV</span>
              </button>
            </div>

            {/* Mục tiêu bảo vệ */}
            <div>
              <h3 className="text-[10px] font-bold text-emerald-400 uppercase mb-1 border-b border-emerald-900/50 pb-0.5 tracking-widest text-center">
                Mục tiêu bảo vệ
              </h3>
              <div
                draggable
                onDragStart={(e) => handleDragStart(e, 'target_point', '#10b981', 'Khu vực trọng yếu')}
                onClick={() => handlePaletteClick({ type: 'target_point', color: '#10b981', name: 'Vị trí cần bảo vệ' })}
                className="px-2 py-1.5 border border-emerald-500/50 bg-emerald-500/5 hover:bg-emerald-500/15 rounded-md cursor-grab active:cursor-grabbing transition"
                title="Kéo thả hoặc click rồi bấm lên bản đồ"
              >
                <div className="flex items-center gap-2 text-[10px] font-bold uppercase text-emerald-400">
                  <div className="w-3.5 h-3.5 border-2 border-emerald-500 rounded-full flex items-center justify-center shrink-0">
                    <div className="w-1 h-1 bg-emerald-500 rounded-full" />
                  </div>
                  <span className="truncate">Vị trí cần bảo vệ</span>
                </div>
              </div>
            </div>

            {/* Phát hiện (Hỗ trợ điện tử) */}
            <div>
              <h3 className="text-[10px] font-bold text-blue-400 uppercase mb-1 border-b border-blue-900/50 pb-0.5 tracking-widest text-center">
                Phát hiện (Hỗ trợ điện tử)
              </h3>
              <div className="space-y-1">
                {DEVICE_PALETTE.filter((i) => i.category === 'detect').map((item) => (
                  <div
                    key={item.type}
                    draggable
                    onDragStart={(e) => handleDragStart(e, item.type, item.color, item.name)}
                    onClick={() => handlePaletteClick(item)}
                    className="px-2 py-1.5 border border-slate-700 hover:border-blue-500/60 hover:bg-blue-500/10 rounded-md cursor-grab active:cursor-grabbing transition"
                    title="Kéo thả lên bản đồ hoặc click để chọn vị trí đặt"
                  >
                    <div className="flex items-center gap-2 text-[10px] uppercase font-bold" style={{ color: item.color }}>
                      {item.shape === 'triangle' ? (
                        <div
                          className="w-0 h-0 shrink-0"
                          style={{
                            borderLeft: '5px solid transparent',
                            borderRight: '5px solid transparent',
                            borderBottom: `10px solid ${item.color}`,
                          }}
                        />
                      ) : (
                        <div className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: item.color }} />
                      )}
                      <span className="truncate">{item.label}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Chế áp (Tấn công điện tử) */}
            <div>
              <h3 className="text-[10px] font-bold text-red-400 uppercase mb-1 border-b border-red-900/50 pb-0.5 tracking-widest text-center">
                Chế áp (Tấn công điện tử)
              </h3>
              <div className="space-y-1">
                {DEVICE_PALETTE.filter((i) => i.category === 'suppress').map((item) => (
                  <div
                    key={item.type}
                    draggable
                    onDragStart={(e) => handleDragStart(e, item.type, item.color, item.name)}
                    onClick={() => handlePaletteClick(item)}
                    className={`px-2 py-1.5 border rounded-md cursor-grab active:cursor-grabbing transition hover:brightness-125 ${
                      item.highlightClass || 'border-slate-700 hover:bg-red-500/10'
                    }`}
                    title="Kéo thả lên bản đồ hoặc click để chọn vị trí đặt"
                  >
                    <div className="flex items-center gap-2 text-[10px] uppercase font-bold" style={{ color: item.color }}>
                      {item.shape === 'triangle' ? (
                        <div
                          className="w-0 h-0 shrink-0"
                          style={{
                            borderLeft: '5px solid transparent',
                            borderRight: '5px solid transparent',
                            borderBottom: `10px solid ${item.color}`,
                          }}
                        />
                      ) : (
                        <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                      )}
                      <span className="truncate">{item.label}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Công cụ Map */}
          <div className="pt-1 border-t border-slate-800/80">
            <h3 className="text-[10px] font-bold text-emerald-400 uppercase mb-1 tracking-widest text-center">
              Công cụ Map
            </h3>
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={toggleDrawMode}
                className={`py-1 px-1.5 border rounded-md text-[10px] uppercase font-bold transition cursor-pointer ${
                  currentMode === 'DRAW'
                    ? 'bg-red-900 border-red-500 text-white'
                    : 'border-slate-700 hover:bg-slate-800 text-slate-300'
                }`}
              >
                {currentMode === 'DRAW' ? 'Hoàn tất' : 'Vẽ vùng đỏ'}
              </button>
              <button
                type="button"
                onClick={toggleAnnotateMode}
                className={`py-1 px-1.5 border rounded-md text-[10px] uppercase font-bold transition cursor-pointer ${
                  currentMode === 'ANNOTATE'
                    ? 'bg-red-900 border-red-500 text-white'
                    : 'border-slate-700 hover:bg-slate-800 text-slate-300'
                }`}
              >
                Chú thích
              </button>
              <button
                type="button"
                onClick={toggleMeasureMode}
                className={`col-span-2 py-1 px-1.5 border rounded-md text-[10px] uppercase font-bold transition cursor-pointer ${
                  currentMode === 'MEASURE'
                    ? 'bg-red-900 border-red-500 text-white'
                    : 'border-slate-700 hover:bg-slate-800 text-slate-300'
                }`}
              >
                {currentMode === 'MEASURE' ? 'Kết thúc đo cự ly' : 'Thước đo cự ly'}
              </button>
            </div>
          </div>
        </aside>

        {/* Map Canvas Viewport */}
        <div
          className="flex-1 p-1 bg-slate-950 relative overflow-hidden"
          onDrop={handleMapDrop}
          onDragOver={(e) => e.preventDefault()}
        >
          <div
            ref={mapContainerRef}
            className="w-full h-full rounded-lg border border-slate-800 tactical-leaflet-container"
          />

          {/* C2 Intelligence Alert Box */}
          {c2Alerts.length > 0 && (
            <div className="absolute top-6 left-6 p-3.5 bg-slate-900/95 border border-red-500 rounded-xl z-[900] shadow-2xl w-80 max-w-[90vw]">
              <h4 className="text-xs font-bold text-red-400 uppercase flex items-center gap-2 mb-2 border-b border-slate-800 pb-1.5">
                <ShieldAlert className="w-4 h-4 text-red-500 shrink-0" />
                <span>Hệ thống C2 Intelligence</span>
              </h4>
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {c2Alerts.map((item) => (
                  <div key={item.uavIndex} className="p-2 bg-black/40 border border-slate-800 rounded-lg">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-[11px] font-bold text-red-400 font-mono uppercase">
                        UAV #{item.uavIndex} [HƯỚNG {item.direction}]
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 bg-emerald-950 border border-emerald-700 text-emerald-300 rounded font-bold">
                        {item.status}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-300 font-semibold">
                      Cảm biến: <span className="text-sky-400">{item.sensors.join(', ')}</span>
                    </div>
                    <div className="text-[9px] text-slate-400 font-mono mt-0.5">
                      SÓNG: VID {item.jam58 ? '🔴' : '🟢'} | NAV {item.jamGNSS ? '🔴' : '🟢'} | Link{' '}
                      {item.jam24 ? '🔴' : '🟢'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Selected Device Inspector Card */}
          {selectedDeviceSnap && (
            <div className="absolute bottom-6 left-6 p-4 bg-slate-900/95 border border-cyan-500/40 rounded-xl z-[950] shadow-2xl w-72 text-xs">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
                <div className="flex items-center gap-2">
                  <Radio className="w-4 h-4" style={{ color: selectedDeviceSnap.color }} />
                  <span className="font-bold text-emerald-400 uppercase text-[11px]">
                    {selectedDeviceSnap.name}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleRemoveDevice(selectedDeviceSnap.id)}
                    className="px-2 py-0.5 rounded bg-red-950 hover:bg-red-900 border border-red-800 text-red-400 text-[10px] font-bold cursor-pointer"
                  >
                    Gỡ bỏ
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDeviceId(null);
                      setSelectedDeviceSnap(null);
                    }}
                    className="p-0.5 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Range */}
              <div className="space-y-1 mb-3">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-400">Tầm xa hoạt động:</span>
                  <span className="font-mono font-bold text-white">{selectedDeviceSnap.radius} m</span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={6000}
                  step={100}
                  value={selectedDeviceSnap.radius}
                  onChange={(e) => handleUpdateRange(selectedDeviceSnap.id, Number(e.target.value))}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>

              {/* Directional controls for Jammer Gun & Camera */}
              {(selectedDeviceSnap.type === 'jammer_gun' || selectedDeviceSnap.type === 'camera') && (
                <div className="space-y-2.5 pt-2 border-t border-slate-800 mb-3">
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-400">
                        {selectedDeviceSnap.type === 'camera' ? 'Hướng quan sát:' : 'Hướng bắn:'}
                      </span>
                      <span className="font-mono font-bold text-amber-300">
                        {Math.round(selectedDeviceSnap.heading)}°
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={360}
                      value={Math.round(selectedDeviceSnap.heading)}
                      onChange={(e) => handleUpdateHeading(selectedDeviceSnap.id, Number(e.target.value))}
                      className="w-full accent-amber-500 cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-400">
                        {selectedDeviceSnap.type === 'camera' ? 'Góc nhìn FOV:' : 'Góc mở:'}
                      </span>
                      <span className="font-mono font-bold text-amber-300">
                        {selectedDeviceSnap.beamwidth}°
                      </span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={90}
                      value={selectedDeviceSnap.beamwidth}
                      onChange={(e) => handleUpdateBeamwidth(selectedDeviceSnap.id, Number(e.target.value))}
                      className="w-full accent-amber-500 cursor-pointer"
                    />
                  </div>
                </div>
              )}

              {/* Frequency Bands */}
              {selectedDeviceSnap.bands && (
                <div className="pt-2 border-t border-slate-800 mb-3">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1.5">
                    Dải tần chế áp:
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['2.4', '5.8', 'GNSS'] as const).map((b) => {
                      if (selectedDeviceSnap.bands && !(b in selectedDeviceSnap.bands)) return null;
                      return (
                        <label
                          key={b}
                          className="flex items-center gap-1.5 text-[11px] bg-slate-800 px-2 py-1 rounded cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={Boolean(selectedDeviceSnap.bands?.[b])}
                            onChange={(e) =>
                              handleUpdateBand(selectedDeviceSnap.id, b, e.target.checked)
                            }
                            className="accent-red-500"
                          />
                          <span className="font-mono">{b}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Takeover Landing Point */}
              {selectedDeviceSnap.type === 'takeover' && (
                <button
                  type="button"
                  onClick={() => {
                    resetToolMode();
                    activeLandingDevIdRef.current = selectedDeviceSnap.id;
                    setCurrentMode('SET_LANDING');
                    currentModeRef.current = 'SET_LANDING';
                    setToolHint('CHỌN TỌA ĐỘ HẠ CÁNH BẮT GIỮ UAV TRÊN BẢN ĐỒ.');
                  }}
                  className="w-full py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold uppercase text-[11px] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>
                    {selectedDeviceSnap.landingPoint
                      ? 'Đổi điểm hạ cánh bắt giữ'
                      : 'Chọn điểm hạ cánh bắt giữ'}
                  </span>
                </button>
              )}
            </div>
          )}

          {/* Active Tool Hint Banner */}
          {toolHint && (
            <div className="absolute bottom-8 right-14 px-4 py-2.5 bg-emerald-700/95 text-white font-bold rounded-xl shadow-2xl z-[1000] text-xs border border-emerald-400 flex items-center gap-3">
              <span>{toolHint}</span>
              <button
                type="button"
                onClick={resetToolMode}
                className="px-2 py-0.5 rounded bg-black/30 hover:bg-black/50 text-[10px] cursor-pointer"
              >
                Hủy
              </button>
            </div>
          )}

          {/* Toast Notification */}
          {toastMsg && (
            <div
              className={`absolute top-6 right-6 px-4 py-2.5 rounded-xl shadow-2xl z-[1100] text-xs font-semibold border flex items-center gap-2 ${
                toastMsg.type === 'success'
                  ? 'bg-emerald-950/95 border-emerald-500 text-emerald-200'
                  : toastMsg.type === 'error'
                  ? 'bg-rose-950/95 border-rose-500 text-rose-200'
                  : 'bg-slate-900/95 border-cyan-500 text-cyan-200'
              }`}
            >
              <span>{toastMsg.text}</span>
            </div>
          )}
        </div>
      </div>

      {/* Annotation Input Modal */}
      {pendingAnnotationLatLng &&
        createPortal(
          <div className="fixed inset-0 z-[1200] bg-slate-950/75 flex items-center justify-center p-4">
            <form
              onSubmit={handleConfirmAnnotation}
              className="w-full max-w-sm bg-slate-900 border border-amber-500/40 rounded-2xl p-5 shadow-2xl space-y-4"
            >
              <h4 className="text-sm font-bold text-amber-400 flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                <span>Thêm chú thích chiến thuật</span>
              </h4>
              <input
                type="text"
                autoFocus
                value={annotationTextInput}
                onChange={(e) => setAnnotationTextInput(e.target.value)}
                placeholder="Ví dụ: Hướng tiếp cận chính, Tổ chốt 1..."
                className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPendingAnnotationLatLng(null);
                    resetToolMode();
                  }}
                  className="px-3.5 py-2 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold cursor-pointer"
                >
                  Gắn nhãn
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}

      {/* Save Scenario Modal */}
      {isSaveModalOpen &&
        createPortal(
          <div className="fixed inset-0 z-[1200] bg-slate-950/75 flex items-center justify-center p-4">
            <form
              onSubmit={handleSaveScenario}
              className="w-full max-w-md bg-slate-900 border border-blue-500/40 rounded-2xl p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h4 className="text-sm font-bold text-blue-400 uppercase flex items-center gap-2">
                  <Save className="w-4 h-4" />
                  <span>Lưu Phương Án Tác Chiến</span>
                </h4>
                <button
                  type="button"
                  onClick={() => setIsSaveModalOpen(false)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Tên phương án / Kịch bản phòng thủ:
                </label>
                <input
                  type="text"
                  autoFocus
                  required
                  value={scenarioNameInput}
                  onChange={(e) => setScenarioNameInput(e.target.value)}
                  placeholder="Ví dụ: Phương án bảo vệ Khu Ba Đình - 3 lớp"
                  className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-blue-500"
                />
                <p className="text-[11px] text-slate-400 mt-2">
                  Đang ghi nhận <strong className="text-emerald-400">{devicesRef.current.length}</strong> khí tài trên bản đồ. Dữ liệu được lưu vào cơ sở dữ liệu Firestore.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsSaveModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={isSavingScenario}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{isSavingScenario ? 'Đang lưu...' : 'Xác nhận lưu'}</span>
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}

      {/* Scenario Manager Modal */}
      {isManagerOpen &&
        createPortal(
          <div className="fixed inset-0 z-[1200] bg-slate-950/80 flex items-center justify-center p-4">
            <div className="w-full max-w-3xl bg-slate-900 border border-emerald-500/40 rounded-2xl p-6 shadow-2xl flex flex-col max-h-[85vh]">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
                <div>
                  <h3 className="text-base font-bold text-emerald-400 uppercase tracking-wider">
                    Danh mục &amp; Quản lý Phương án C-UAS
                  </h3>
                  <p className="text-xs text-slate-400">
                    Triển khai lại hoặc quản lý các phương án bố trí khí tài đã lưu
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsManagerOpen(false)}
                  className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                {/* Built-in Sample Preset */}
                <div className="p-4 rounded-xl bg-emerald-950/25 border border-emerald-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      Phương án mẫu tích hợp
                    </span>
                    <h4 className="text-sm font-bold text-white mt-1.5">{PRESET_BADINH_SCENARIO.name}</h4>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Khí tài triển khai: <strong className="text-emerald-400">{PRESET_BADINH_SCENARIO.devices.length}</strong> (Radar AESA, RF TDOA, Camera EO/IR, Jammer RF, Take-over)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deployScenarioOnMap(PRESET_BADINH_SCENARIO)}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase cursor-pointer shrink-0"
                  >
                    Triển khai Map
                  </button>
                </div>

                {loadingScenarios ? (
                  <div className="py-10 text-center text-xs text-slate-400">
                    Đang tải danh sách phương án từ cơ sở dữ liệu...
                  </div>
                ) : savedScenarios.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-500 border border-slate-800 rounded-xl">
                    Chưa có phương án tự lưu nào trong cơ sở dữ liệu. Hãy bố trí khí tài trên bản đồ và bấm "Lưu phương án".
                  </div>
                ) : (
                  savedScenarios.map((scen) => (
                    <div
                      key={scen.id}
                      className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/80 hover:border-blue-500/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition"
                    >
                      <div>
                        <h4 className="text-sm font-bold text-sky-400">{scen.name}</h4>
                        <div className="flex flex-wrap gap-4 mt-1.5 text-[11px] text-slate-400">
                          <span>
                            Ngày lưu:{' '}
                            {scen.createdAt
                              ? new Date(scen.createdAt).toLocaleString('vi-VN')
                              : 'N/A'}
                          </span>
                          <span>
                            Khí tài triển khai:{' '}
                            <strong className="text-emerald-400">{scen.devices?.length || 0}</strong>
                          </span>
                          {scen.createdBy && <span>Người lập: {scen.createdBy}</span>}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => deployScenarioOnMap(scen)}
                          className="px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-[11px] font-bold uppercase cursor-pointer"
                        >
                          Triển khai Map
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteScenario(scen.id)}
                          className="px-3 py-2 rounded-lg bg-red-900/80 hover:bg-red-800 text-red-100 text-[11px] font-bold uppercase cursor-pointer flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Xóa</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Theory & 7 Technical Modules Modal */}
      {isTheoryOpen &&
        createPortal(
          <div className="fixed inset-0 z-[1300] bg-slate-950 flex flex-col">
            <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0 shadow-lg">
              <div className="flex flex-wrap items-center gap-1.5">
                {THEORY_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTheoryTab(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      activeTheoryTab === tab.id
                        ? 'bg-amber-600 text-white'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={activeTheoryObj.path}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 text-xs font-semibold flex items-center gap-1"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Mở tab riêng</span>
                </a>
                <button
                  type="button"
                  onClick={() => setIsTheoryOpen(false)}
                  className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                  <span>Đóng về Bản đồ</span>
                </button>
              </div>
            </div>

            <iframe
              key={activeTheoryObj.path}
              src={activeTheoryObj.path}
              title={activeTheoryObj.label}
              className="w-full flex-1 border-0 bg-[#020617]"
            />
          </div>,
          document.body
        )}
    </div>
  );
};
