import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  Compass,
  Moon,
  Navigation,
  Pause,
  Play,
  RotateCcw,
  Ship,
  Sun,
  Waves,
  Wind,
} from 'lucide-react';
import { MarineWeather, Vessel } from '../types/port';
import { useLanguage } from '../i18n/LanguageContext';

interface Maritime3DVesselViewerProps {
  vessel: Vessel;
  weather?: MarineWeather;
}

type AtmosphereMode = 'auto' | 'day' | 'night';

function createSculptedHullGeometry(
  length: number,
  beam: number,
  depth: number
): THREE.BufferGeometry {
  const halfL = length / 2;
  const halfB = beam / 2;

  const shape = new THREE.Shape();
  shape.moveTo(0, -halfL);
  shape.bezierCurveTo(halfB * 0.92, -halfL * 0.85, halfB, -halfL * 0.2, halfB, halfL * 0.35);
  shape.bezierCurveTo(halfB * 0.88, halfL * 0.78, halfB * 0.35, halfL * 0.96, 0, halfL);
  shape.bezierCurveTo(-halfB * 0.35, halfL * 0.96, -halfB * 0.88, halfL * 0.78, -halfB, halfL * 0.35);
  shape.bezierCurveTo(-halfB, -halfL * 0.2, -halfB * 0.92, -halfL * 0.85, 0, -halfL);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.22,
    bevelSize: 0.18,
    bevelSegments: 4,
    curveSegments: 24,
  });

  geo.rotateX(Math.PI / 2);
  geo.rotateY(Math.PI);
  geo.computeVertexNormals();
  return geo;
}

export const Maritime3DVesselViewer: React.FC<Maritime3DVesselViewerProps> = ({
  vessel,
  weather,
}) => {
  const { t, tx } = useLanguage();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  const [atmosphere, setAtmosphere] = useState<AtmosphereMode>('auto');
  const [motionPaused, setMotionPaused] = useState(false);

  const isNightScene =
    atmosphere === 'night' ||
    (atmosphere === 'auto' &&
      typeof document !== 'undefined' &&
      document.documentElement.classList.contains('dark'));

  const maritimeZoneLabel = vessel.maritimeSectorAr
    ? tx(vessel.maritimeSectorAr)
    : vessel.status === 'anchorage'
      ? t('منطقة مخطاف ميناء عدن (Anchorage)', 'Port of Aden Anchorage')
      : vessel.status === 'berthed'
        ? `${t('أرصفة ميناء عدن', 'Aden Port Berths')} (${tx(vessel.berthLabelAr)})`
        : vessel.routeCorridor === 'red_sea_jeddah'
          ? t('البحر الأحمر ومضيق باب المندب', 'Red Sea & Bab al-Mandab')
          : vessel.routeCorridor === 'china_india'
            ? t('بحر العرب ومدخل خليج عدن', 'Arabian Sea & Gulf of Aden Approach')
            : t('خليج عدن — المسار البحري نحو عدن', 'Gulf of Aden — Inbound Lane to Aden');

  useEffect(() => {
    const mount = containerRef.current;
    if (!mount) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const width = mount.clientWidth || 720;
    const height = mount.clientHeight || 390;

    const scene = new THREE.Scene();
    const skyColor = isNightScene ? 0x040d1b : 0x7ec8e3;
    const fogColor = isNightScene ? 0x061529 : 0x9ad1e5;
    scene.background = new THREE.Color(skyColor);
    scene.fog = new THREE.FogExp2(fogColor, isNightScene ? 0.0085 : 0.0065);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.2, 320);
    const sectorOffsetX =
      vessel.routeCorridor === 'red_sea_jeddah'
        ? -6
        : vessel.routeCorridor === 'china_india'
          ? 6
          : 0;
    camera.position.set(15 + sectorOffsetX, 8.2, 21);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = isNightScene ? 1.12 : 1.16;

    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI * 0.465;
    controls.minDistance = 7;
    controls.maxDistance = 58;
    controls.target.set(0, 1.4, -0.5);
    controlsRef.current = controls;

    const hemiLight = new THREE.HemisphereLight(
      isNightScene ? 0x60a5fa : 0xe0f7ff,
      isNightScene ? 0x030b16 : 0x0c4a6e,
      isNightScene ? 0.8 : 1.45
    );
    scene.add(hemiLight);

    const sunOrMoonLight = new THREE.DirectionalLight(
      isNightScene ? 0xbfdbfe : 0xfffbeb,
      isNightScene ? 1.15 : 2.5
    );
    sunOrMoonLight.position.set(22, 28, 16);
    sunOrMoonLight.castShadow = true;
    sunOrMoonLight.shadow.mapSize.width = 1024;
    sunOrMoonLight.shadow.mapSize.height = 1024;
    const d = 24;
    sunOrMoonLight.shadow.camera.left = -d;
    sunOrMoonLight.shadow.camera.right = d;
    sunOrMoonLight.shadow.camera.top = d;
    sunOrMoonLight.shadow.camera.bottom = -d;
    scene.add(sunOrMoonLight);

    const rimLight = new THREE.DirectionalLight(
      isNightScene ? 0x2dd4bf : 0x38bdf8,
      isNightScene ? 0.55 : 0.45
    );
    rimLight.position.set(-18, 10, -20);
    scene.add(rimLight);

    const seaGeo = new THREE.PlaneGeometry(240, 240, 110, 110);
    seaGeo.rotateX(-Math.PI / 2);
    const baseSeaPositions = seaGeo.attributes.position.array.slice() as Float32Array;
    const seaMat = new THREE.MeshStandardMaterial({
      color: isNightScene ? 0x06233b : 0x0369a1,
      roughness: isNightScene ? 0.22 : 0.3,
      metalness: isNightScene ? 0.72 : 0.35,
    });
    const seaMesh = new THREE.Mesh(seaGeo, seaMat);
    seaMesh.receiveShadow = true;
    scene.add(seaMesh);

    const vesselGroup = new THREE.Group();
    const headingRad = -((vessel.headingDeg || 0) * Math.PI) / 180;
    vesselGroup.rotation.y = headingRad;

    const isTanker =
      vessel.terminalId === 'oil_harbor' ||
      vessel.vesselTypeAr.includes('ناقل') ||
      vessel.vesselTypeAr.includes('بترول');

    const hullLength = 18.5;
    const hullBeam = 4.6;
    const hullDepth = 1.45;

    const lowerHullGeo = createSculptedHullGeometry(hullLength * 0.96, hullBeam * 0.94, 0.55);
    const lowerHullMat = new THREE.MeshStandardMaterial({
      color: 0x7f1d1d,
      roughness: 0.5,
      metalness: 0.35,
    });
    const lowerHullMesh = new THREE.Mesh(lowerHullGeo, lowerHullMat);
    lowerHullMesh.position.y = 0.55;
    lowerHullMesh.castShadow = true;
    lowerHullMesh.receiveShadow = true;
    vesselGroup.add(lowerHullMesh);

    const upperHullGeo = createSculptedHullGeometry(hullLength, hullBeam, hullDepth);
    const upperHullMat = new THREE.MeshStandardMaterial({
      color: isTanker ? 0x1e293b : 0x0f294a,
      roughness: 0.38,
      metalness: 0.45,
    });
    const upperHullMesh = new THREE.Mesh(upperHullGeo, upperHullMat);
    upperHullMesh.position.y = 1.75;
    upperHullMesh.castShadow = true;
    upperHullMesh.receiveShadow = true;
    vesselGroup.add(upperHullMesh);

    const bulbGeo = new THREE.SphereGeometry(0.95, 20, 16);
    bulbGeo.scale(0.85, 0.75, 1.6);
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0x991b1b,
      roughness: 0.45,
      metalness: 0.4,
    });
    const bulbMesh = new THREE.Mesh(bulbGeo, bulbMat);
    bulbMesh.position.set(0, 0.45, -hullLength * 0.47);
    vesselGroup.add(bulbMesh);

    const deckGeo = new THREE.BoxGeometry(hullBeam * 0.84, 0.14, hullLength * 0.84);
    const deckMat = new THREE.MeshStandardMaterial({
      color: isTanker ? 0x7c2d12 : 0x334155,
      roughness: 0.65,
      metalness: 0.25,
    });
    const deckMesh = new THREE.Mesh(deckGeo, deckMat);
    deckMesh.position.y = 1.86;
    deckMesh.receiveShadow = true;
    vesselGroup.add(deckMesh);

    const superWhiteMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.35,
      metalness: 0.15,
    });

    const tier1Geo = new THREE.BoxGeometry(3.3, 1.35, 3.2);
    const tier1 = new THREE.Mesh(tier1Geo, superWhiteMat);
    tier1.position.set(0, 2.55, 5.5);
    tier1.castShadow = true;
    vesselGroup.add(tier1);

    const tier2Geo = new THREE.BoxGeometry(3.0, 1.15, 2.6);
    const tier2 = new THREE.Mesh(tier2Geo, superWhiteMat);
    tier2.position.set(0, 3.75, 5.4);
    tier2.castShadow = true;
    vesselGroup.add(tier2);

    const bridgeCabGeo = new THREE.BoxGeometry(3.55, 0.95, 2.1);
    const bridgeCab = new THREE.Mesh(bridgeCabGeo, superWhiteMat);
    bridgeCab.position.set(0, 4.72, 5.2);
    bridgeCab.castShadow = true;
    vesselGroup.add(bridgeCab);

    const glassGeo = new THREE.BoxGeometry(3.62, 0.36, 2.16);
    const glassMat = new THREE.MeshStandardMaterial({
      color: isNightScene ? 0x38bdf8 : 0x0f172a,
      emissive: isNightScene ? 0x0284c7 : 0x000000,
      emissiveIntensity: isNightScene ? 1.15 : 0,
      roughness: 0.08,
      metalness: 0.85,
    });
    const bridgeGlass = new THREE.Mesh(glassGeo, glassMat);
    bridgeGlass.position.set(0, 4.82, 5.2);
    vesselGroup.add(bridgeGlass);

    const funnelGeo = new THREE.CylinderGeometry(0.45, 0.62, 1.85, 16);
    const funnelMat = new THREE.MeshStandardMaterial({
      color: isTanker ? 0xdc2626 : 0xd4af37,
      roughness: 0.4,
      metalness: 0.3,
    });
    const funnelMesh = new THREE.Mesh(funnelGeo, funnelMat);
    funnelMesh.position.set(0, 4.1, 7.2);
    funnelMesh.castShadow = true;
    vesselGroup.add(funnelMesh);

    const mastGeo = new THREE.CylinderGeometry(0.07, 0.11, 2.2, 10);
    const mastMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.5,
      roughness: 0.3,
    });
    const mastMesh = new THREE.Mesh(mastGeo, mastMat);
    mastMesh.position.set(0, 6.2, 5.2);
    vesselGroup.add(mastMesh);

    const radarGroup = new THREE.Group();
    radarGroup.position.set(0, 7.25, 5.2);
    const radarBarGeo = new THREE.BoxGeometry(1.85, 0.14, 0.22);
    const radarBarMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.25,
      metalness: 0.4,
    });
    radarGroup.add(new THREE.Mesh(radarBarGeo, radarBarMat));
    vesselGroup.add(radarGroup);

    const paletteHex = [0xd4af37, 0x0d9488, 0x2563eb, 0xe11d48, 0x0284c7, 0x475569];
    const boxMaterials = paletteHex.map(
      (hex) =>
        new THREE.MeshStandardMaterial({
          color: hex,
          roughness: 0.45,
          metalness: 0.25,
        })
    );
    const tankerBoxMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.38,
      metalness: 0.45,
    });

    const boxGeo = new THREE.BoxGeometry(1.08, 0.86, 2.35);
    const zRows = [-6.2, -3.7, -1.2, 1.3];
    const xCols = [-1.18, 0, 1.18];
    let seed = vessel.name.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    let idx = 0;

    zRows.forEach((zPos, rIdx) => {
      xCols.forEach((xPos, cIdx) => {
        seed = (seed * 31 + rIdx * 7 + cIdx * 13) % 997;
        const stackHeight = isTanker ? 1 : (seed % 2) + 1;
        for (let h = 0; h < stackHeight; h++) {
          const mat = isTanker
            ? tankerBoxMat
            : boxMaterials[(seed + h + cIdx) % boxMaterials.length];
          const mesh = new THREE.Mesh(boxGeo, mat);
          mesh.position.set(xPos, 2.35 + h * 0.9, zPos);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          vesselGroup.add(mesh);
          idx += 1;
        }
      });
    });
    void idx;

    const lightGeo = new THREE.SphereGeometry(0.15, 12, 12);
    const portLightMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const portLight = new THREE.Mesh(lightGeo, portLightMat);
    portLight.position.set(-2.15, 2.15, -3.2);
    vesselGroup.add(portLight);

    const stbdLightMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    const stbdLight = new THREE.Mesh(lightGeo, stbdLightMat);
    stbdLight.position.set(2.15, 2.15, -3.2);
    vesselGroup.add(stbdLight);

    const wakeGeo = new THREE.PlaneGeometry(3.8, 18, 12, 32);
    wakeGeo.rotateX(-Math.PI / 2);
    const wakeMat = new THREE.MeshBasicMaterial({
      color: isNightScene ? 0x7dd3fc : 0xffffff,
      transparent: true,
      opacity: isNightScene ? 0.22 : 0.36,
      depthWrite: false,
    });
    const wakeMesh = new THREE.Mesh(wakeGeo, wakeMat);
    wakeMesh.position.set(0, 0.06, hullLength * 0.5 + 8.5);
    vesselGroup.add(wakeMesh);

    scene.add(vesselGroup);

    const handleResize = () => {
      if (!mount) return;
      const w = mount.clientWidth || 720;
      const h = mount.clientHeight || 390;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(mount);

    let animId = 0;
    let time = 0;
    const waveAmp = Math.min(0.42, Math.max(0.14, (weather?.waveHeightMeters ?? 1.4) * 0.15));

    const animate = () => {
      const shouldRun = !motionPaused && !prefersReducedMotion && !document.hidden;
      if (shouldRun) {
        time += 0.022;
        radarGroup.rotation.y += 0.032;

        vesselGroup.position.y = Math.sin(time * 1.35) * (waveAmp * 0.42);
        vesselGroup.rotation.z = Math.sin(time * 1.05) * 0.03;
        vesselGroup.rotation.x = Math.cos(time * 0.85) * 0.018;

        const posAttr = seaGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < posAttr.count; i++) {
          const bx = baseSeaPositions[i * 3];
          const bz = baseSeaPositions[i * 3 + 2];
          posAttr.setY(
            i,
            Math.sin(bx * 0.16 + time * 2.0) * waveAmp +
              Math.cos(bz * 0.16 + time * 1.6) * (waveAmp * 0.72)
          );
        }
        posAttr.needsUpdate = true;

        wakeMat.opacity = (isNightScene ? 0.2 : 0.34) + Math.sin(time * 3.5) * 0.05;
      }

      controls.update();
      renderer.render(scene, camera);
      animId = window.requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      controls.dispose();
      seaGeo.dispose();
      seaMat.dispose();
      lowerHullGeo.dispose();
      lowerHullMat.dispose();
      upperHullGeo.dispose();
      upperHullMat.dispose();
      bulbGeo.dispose();
      bulbMat.dispose();
      deckGeo.dispose();
      deckMat.dispose();
      tier1Geo.dispose();
      tier2Geo.dispose();
      bridgeCabGeo.dispose();
      superWhiteMat.dispose();
      glassGeo.dispose();
      glassMat.dispose();
      funnelGeo.dispose();
      funnelMat.dispose();
      mastGeo.dispose();
      mastMat.dispose();
      radarBarGeo.dispose();
      radarBarMat.dispose();
      boxGeo.dispose();
      boxMaterials.forEach((m) => m.dispose());
      tankerBoxMat.dispose();
      lightGeo.dispose();
      portLightMat.dispose();
      stbdLightMat.dispose();
      wakeGeo.dispose();
      wakeMat.dispose();
      renderer.dispose();
    };
  }, [vessel, isNightScene, motionPaused, weather?.waveHeightMeters]);

  const handleResetCamera = () => {
    if (!cameraRef.current || !controlsRef.current) return;
    const sectorOffsetX =
      vessel.routeCorridor === 'red_sea_jeddah'
        ? -6
        : vessel.routeCorridor === 'china_india'
          ? 6
          : 0;
    cameraRef.current.position.set(15 + sectorOffsetX, 8.2, 21);
    controlsRef.current.target.set(0, 1.4, -0.5);
    controlsRef.current.update();
  };

  return (
    <div
      data-testid="vessel-3d-viewer"
      className="bg-[#06101F] border border-slate-800 dark:border-[#64FFDA]/18 rounded-xl overflow-hidden text-white"
    >
      {/* Top Bar: Sector & Controls */}
      <div className="px-4 py-3 bg-[#0A192F] border-b border-white/10 flex flex-wrap items-center justify-between gap-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <Navigation className="w-4 h-4 text-[#DFB55B]" />
          <span className="font-display font-bold text-white">
            {t('معاينة السفينة ثلاثية الأبعاد والبيئة البحرية (3D)', '3D Vessel & Maritime Environment View')}
          </span>
          <span className="text-slate-400">·</span>
          <span className="text-teal-300 font-semibold">{maritimeZoneLabel}</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              setAtmosphere((prev) =>
                prev === 'night' ? 'day' : prev === 'day' ? 'auto' : 'night'
              )
            }
            className="px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/15 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            {isNightScene ? (
              <Moon className="w-3.5 h-3.5 text-sky-300" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-[#DFB55B]" />
            )}
            <span>
              {atmosphere === 'auto'
                ? t('أجواء: تلقائي', 'Sky: Auto')
                : isNightScene
                  ? t('أجواء: ليلي بحري', 'Sky: Night Sea')
                  : t('أجواء: نهاري ساحلي', 'Sky: Coastal Day')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMotionPaused((p) => !p)}
            className="px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/15 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            {motionPaused ? (
              <>
                <Play className="w-3.5 h-3.5 text-emerald-400" />
                <span>{t('تشغيل الموج', 'Play Sea')}</span>
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5 text-[#DFB55B]" />
                <span>{t('تثبيت الموج', 'Pause Sea')}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleResetCamera}
            className="px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/15 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-teal-300" />
            <span>{t('إعادة تمركز الكاميرا', 'Reset View')}</span>
          </button>
        </div>
      </div>

      {/* Vessel & Cargo Summary Strip */}
      <div className="px-4 py-2.5 bg-[#081528] border-b border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px]">
        <div className="flex items-center gap-1.5 text-slate-200">
          <Ship className="w-3.5 h-3.5 text-[#DFB55B] shrink-0" />
          <span className="font-bold">{vessel.name}</span>
          <span className="font-mono-num text-slate-400">({vessel.shippingLine})</span>
        </div>
        <div className="text-slate-300 truncate">
          <span className="text-slate-400">{t('المغادرة:', 'Origin:')} </span>
          <span>{tx(vessel.originPortAr)}</span>
        </div>
        <div className="text-slate-300 truncate">
          <span className="text-slate-400">{t('الحمولة:', 'Cargo:')} </span>
          <span>{tx(vessel.cargoSummaryAr)}</span>
        </div>
      </div>

      {/* 3D Canvas Container */}
      <div className="relative w-full h-[350px] sm:h-[400px] select-none">
        <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

        <div className="pointer-events-none absolute top-3 start-3 flex flex-wrap items-center gap-2 text-[11px]">
          <span className="px-2.5 py-1 rounded-md bg-[#061121]/85 border border-white/15 font-mono-num text-slate-200">
            GPS: {vessel.lat.toFixed(3)}°N, {vessel.lon.toFixed(3)}°E
          </span>
          <span className="px-2.5 py-1 rounded-md bg-[#061121]/85 border border-white/15 font-mono-num text-[#DFB55B]">
            HDG {vessel.headingDeg}° · {vessel.speedKnots.toFixed(1)} kn
          </span>
        </div>

        <div className="pointer-events-none absolute bottom-3 end-3 flex flex-wrap items-center gap-2 text-[11px]">
          <span className="px-2.5 py-1 rounded-md bg-[#061121]/85 border border-white/15 inline-flex items-center gap-1 text-slate-200">
            <Wind className="w-3.5 h-3.5 text-[#DFB55B]" />
            <span className="font-mono-num">{weather?.windSpeedKnots ?? 14} kn</span>
          </span>
          <span className="px-2.5 py-1 rounded-md bg-[#061121]/85 border border-white/15 inline-flex items-center gap-1 text-sky-300">
            <Waves className="w-3.5 h-3.5" />
            <span className="font-mono-num">
              {(weather?.waveHeightMeters ?? 1.4).toFixed(1)}m
            </span>
          </span>
          <span className="px-2.5 py-1 rounded-md bg-[#061121]/85 border border-white/15 inline-flex items-center gap-1 text-teal-300">
            <Compass className="w-3.5 h-3.5" />
            <span>{tx(weather?.tideStateAr ?? 'مد بحري منتظم')}</span>
          </span>
        </div>
      </div>

      {/* Bottom Caption */}
      <div className="px-4 py-2.5 bg-[#0A192F]/90 border-t border-white/10 text-[11px] text-slate-300 flex flex-wrap items-center justify-between gap-2">
        <span>
          {t(
            'اسحب بالفأرة لتدوير الكاميرا حول السفينة، واستخدم عجلة الماوس للتقريب أو التبعيد.',
            'Drag to orbit around the vessel; scroll to zoom in or out.'
          )}
        </span>
        <span className="font-mono-num text-slate-400">
          {vessel.name} · IMO {vessel.imo}
        </span>
      </div>
    </div>
  );
};

export default Maritime3DVesselViewer;