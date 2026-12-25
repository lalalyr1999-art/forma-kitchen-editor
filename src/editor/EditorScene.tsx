import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import { ContactShadows, Environment, Html, Lightformer, Line, OrbitControls, OrthographicCamera, PointerLockControls } from '@react-three/drei';
import * as THREE from 'three';
import { EditorObject, SelectionOutline } from './EditorObject';
import { getPlacement } from './placement';
import { createFloorTexture, createWallTexture } from './textures';
import { createStudioPipeline } from './renderPipeline';
import type { AlignmentGuide, CameraMode, KitchenObject, Placement, ProjectState, RoomConfig } from './types';

interface RoomProps {
  room: RoomConfig;
  blueprint?: boolean;
  layout?: ProjectState['layout'];
}

function Room({ room, blueprint = false, layout }: RoomProps) {
  const width = room.width / 100;
  const depth = room.depth / 100;
  const height = room.height / 100;
  const floorRoughness = room.floorMaterial === 'gloss' ? 0.2 : room.floorMaterial === 'stone' ? 0.42 : room.floorMaterial === 'matte' ? 0.88 : 0.78;
  const wallRoughness = room.wallMaterial === 'gloss' ? 0.24 : room.wallMaterial === 'stone' ? 0.48 : room.wallMaterial === 'wood' ? 0.65 : 0.9;
  const floorTexture = useMemo(() => createFloorTexture(room.floorTexture, room.floorColor), [room.floorTexture, room.floorColor]);
  const wallTexture = useMemo(() => createWallTexture(room.wallTexture, room.wallColor), [room.wallTexture, room.wallColor]);
  useEffect(() => {
    floorTexture.repeat.set(width / 1.5, depth / 1.5);
    wallTexture.repeat.set(width / 2, height / 2);
    return () => { floorTexture.dispose(); wallTexture.dispose(); };
  }, [floorTexture, wallTexture, width, depth, height]);
  const backWall = useRef<THREE.Mesh>(null);
  const leftWall = useRef<THREE.Mesh>(null);
  const rightWall = useRef<THREE.Mesh>(null);
  useFrame(({ camera }) => {
    if (backWall.current) backWall.current.visible = camera.position.z > -depth / 2 + 0.05;
    if (leftWall.current) leftWall.current.visible = camera.position.x > -width / 2 + 0.05;
    if (rightWall.current) rightWall.current.visible = camera.position.x < width / 2 - 0.05;
  });
  if (blueprint) {
    return (
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.012, 0]}>
        <planeGeometry args={[width, depth]} />
        <meshBasicMaterial color="#F8F6F1" />
      </mesh>
    );
  }
  return (
    <group>
      <mesh position={[0, -0.04, 0]} receiveShadow>
        <boxGeometry args={[width, 0.08, depth]} />
        <meshStandardMaterial color="#FFFFFF" map={floorTexture} roughness={floorRoughness} />
      </mesh>
      <mesh ref={backWall} position={[0, height / 2, -depth / 2]} receiveShadow>
        <boxGeometry args={[width, height, 0.08]} />
        <meshStandardMaterial color="#FFFFFF" map={wallTexture} roughness={wallRoughness} />
      </mesh>
      <mesh ref={leftWall} position={[-width / 2, height / 2, 0]} receiveShadow>
        <boxGeometry args={[0.08, height, depth]} />
        <meshStandardMaterial color="#FFFFFF" map={wallTexture} roughness={wallRoughness} />
      </mesh>
      {(room.shape === 'l' || layout === 'u') && (
        <mesh ref={rightWall} position={[width / 2, height / 2, 0]} receiveShadow>
          <boxGeometry args={[0.08, height, depth]} />
          <meshStandardMaterial color="#FFFFFF" map={wallTexture} roughness={wallRoughness} />
        </mesh>
      )}
      {room.showCeiling && (
        <mesh position={[0, height, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[width, depth]} />
          <meshStandardMaterial color={room.ceilingColor} side={THREE.DoubleSide} roughness={0.9} />
        </mesh>
      )}
      {room.underCabinetLight && <rectAreaLight position={[0, 1.5, -depth / 2 + 0.45]} rotation={[-Math.PI / 2, 0, 0]} width={3.2} height={0.35} intensity={2.2} color="#FFE4B8" />}
      {room.pendantLight && [-0.75, 0.75].map(x => (
        <group key={x} position={[x, 2.45, -0.55]}>
          <mesh position={[0, 0.25, 0]}><cylinderGeometry args={[0.012, 0.012, 0.5, 12]} /><meshStandardMaterial color="#4A4640" /></mesh>
          <mesh><coneGeometry args={[0.16, 0.2, 24]} /><meshStandardMaterial color="#8C7654" roughness={0.35} metalness={0.5} /></mesh>
          <pointLight position={[0, -0.08, 0]} intensity={0.65} color="#FFE3B4" distance={4} />
        </group>
      ))}
    </group>
  );
}

type PlanPoint = [number, number, number];

function PlanDimension({ start, end, tick, label, guides = [] }: { start: PlanPoint; end: PlanPoint; tick: [number, number]; label: string; guides?: [PlanPoint, PlanPoint][] }) {
  const middle: PlanPoint = [(start[0] + end[0]) / 2, start[1] + 0.015, (start[2] + end[2]) / 2];
  const tickStart: PlanPoint = [start[0] - tick[0] * 0.07, start[1], start[2] - tick[1] * 0.07];
  const tickEnd: PlanPoint = [start[0] + tick[0] * 0.07, start[1], start[2] + tick[1] * 0.07];
  const endTickStart: PlanPoint = [end[0] - tick[0] * 0.07, end[1], end[2] - tick[1] * 0.07];
  const endTickEnd: PlanPoint = [end[0] + tick[0] * 0.07, end[1], end[2] + tick[1] * 0.07];
  return (
    <group>
      <Line points={[start, end]} color="#716D65" lineWidth={1} />
      <Line points={[tickStart, tickEnd]} color="#716D65" lineWidth={1} />
      <Line points={[endTickStart, endTickEnd]} color="#716D65" lineWidth={1} />
      {guides.map((guide, index) => <Line key={index} points={guide} color="#716D65" lineWidth={0.7} transparent opacity={0.45} dashed dashSize={0.04} gapSize={0.035} />)}
      <Html center position={middle} zIndexRange={[8, 0]} style={{ pointerEvents: 'none' }}>
        <span className="plan-dimension-label">{label}</span>
      </Html>
    </group>
  );
}

function DesignPlan({ room, selected }: { room: RoomConfig; selected: KitchenObject[] }) {
  const width = room.width / 100;
  const depth = room.depth / 100;
  const y = 0.045;
  const border: PlanPoint[] = [
    [-width / 2, y, -depth / 2], [width / 2, y, -depth / 2],
    [width / 2, y, depth / 2], [-width / 2, y, depth / 2], [-width / 2, y, -depth / 2],
  ];
  return (
    <group>
      <Line points={border} color="#716D65" lineWidth={1.4} />
      <PlanDimension
        start={[-width / 2, y, depth / 2 + 0.42]}
        end={[width / 2, y, depth / 2 + 0.42]}
        tick={[0, 1]}
        label={`${room.width} см`}
        guides={[
          [[-width / 2, y, depth / 2], [-width / 2, y, depth / 2 + 0.52]],
          [[width / 2, y, depth / 2], [width / 2, y, depth / 2 + 0.52]],
        ]}
      />
      <PlanDimension
        start={[-width / 2 - 0.42, y, -depth / 2]}
        end={[-width / 2 - 0.42, y, depth / 2]}
        tick={[1, 0]}
        label={`${room.depth} см`}
        guides={[
          [[-width / 2, y, -depth / 2], [-width / 2 - 0.52, y, -depth / 2]],
          [[-width / 2, y, depth / 2], [-width / 2 - 0.52, y, depth / 2]],
        ]}
      />
      {selected.filter(object => !object.hidden).map(object => {
        const angle = object.rotation * Math.PI / 180;
        const cosine = Math.cos(angle);
        const sine = Math.sin(angle);
        const halfWidth = object.size[0] / 2;
        const halfDepth = object.size[2] / 2;
        const point = (x: number, z: number, offsetX = 0, offsetZ = 0): PlanPoint => [
          object.position[0] + cosine * x - sine * z + cosine * offsetX - sine * offsetZ,
          y + 0.02,
          object.position[2] + sine * x + cosine * z + sine * offsetX + cosine * offsetZ,
        ];
        const offset = 0.22;
        return (
          <group key={object.id}>
            <PlanDimension
              start={point(-halfWidth, -halfDepth, 0, -offset)}
              end={point(halfWidth, -halfDepth, 0, -offset)}
              tick={[-sine, cosine]}
              label={`${Math.round(object.size[0] * 100)} см`}
              guides={[
                [point(-halfWidth, -halfDepth), point(-halfWidth, -halfDepth, 0, -offset - 0.08)],
                [point(halfWidth, -halfDepth), point(halfWidth, -halfDepth, 0, -offset - 0.08)],
              ]}
            />
            <PlanDimension
              start={point(halfWidth, -halfDepth, offset, 0)}
              end={point(halfWidth, halfDepth, offset, 0)}
              tick={[cosine, sine]}
              label={`${Math.round(object.size[2] * 100)} см`}
              guides={[
                [point(halfWidth, -halfDepth), point(halfWidth, -halfDepth, offset + 0.08, 0)],
                [point(halfWidth, halfDepth), point(halfWidth, halfDepth, offset + 0.08, 0)],
              ]}
            />
          </group>
        );
      })}
    </group>
  );
}

interface CameraControlsProps {
  mode: CameraMode;
  resetKey: number;
  disabled: boolean;
  room: RoomConfig;
}

function CameraControls({ mode, resetKey, disabled, room }: CameraControlsProps) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const { camera, size } = useThree();
  const planZoom = Math.min(130, Math.max(32, Math.min((size.width - 100) / (room.width / 100), (size.height - 100) / (room.depth / 100))));
  useEffect(() => {
    if (mode === 'walk') return;
    if (mode === 'orbit') {
      camera.up.set(0, 1, 0);
      camera.position.set(6.2, 4.2, 7.4);
      controls.current?.target.set(0, 0.85, -0.45);
    } else {
      camera.up.set(0, 0, -1);
      camera.position.set(0, 10, 0);
      controls.current?.target.set(0, 0, 0);
    }
    controls.current?.update();
    controls.current?.saveState();
  }, [camera, mode]);
  useEffect(() => {
    if (resetKey > 0) controls.current?.reset();
  }, [resetKey]);
  if (mode === 'walk') return <WalkControls room={room} />;
  if (mode === 'top' || mode === 'design') {
    return (
      <OrthographicCamera makeDefault position={[0, 10, 0]} up={[0, 0, -1]} zoom={planZoom} near={0.01} far={100}>
        <OrbitControls ref={controls} makeDefault target={[0, 0, 0]} enabled={!disabled} enableRotate={false} enablePan minDistance={4} maxDistance={14} />
      </OrthographicCamera>
    );
  }
  return <OrbitControls ref={controls} makeDefault target={[0, 0.85, -0.45]} enabled={!disabled} enableDamping dampingFactor={0.07} minDistance={3.5} maxDistance={13} minPolarAngle={0.25} maxPolarAngle={1.48} minAzimuthAngle={-1.1} maxAzimuthAngle={1.25} />;
}

function WalkControls({ room }: { room: RoomConfig }) {
  const { camera } = useThree();
  const keys = useRef(new Set<string>());
  useEffect(() => {
    camera.position.set(0, 1.65, 2.2);
    camera.lookAt(0, 1.3, -1.5);
    const down = (event: KeyboardEvent) => keys.current.add(event.code);
    const up = (event: KeyboardEvent) => keys.current.delete(event.code);
    document.addEventListener('keydown', down);
    document.addEventListener('keyup', up);
    return () => {
      document.removeEventListener('keydown', down);
      document.removeEventListener('keyup', up);
    };
  }, [camera]);
  useFrame((_, delta) => {
    const speed = delta * 1.7;
    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    const right = new THREE.Vector3().crossVectors(forward, camera.up).normalize();
    if (keys.current.has('KeyW') || keys.current.has('ArrowUp')) camera.position.addScaledVector(forward, speed);
    if (keys.current.has('KeyS') || keys.current.has('ArrowDown')) camera.position.addScaledVector(forward, -speed);
    if (keys.current.has('KeyA') || keys.current.has('ArrowLeft')) camera.position.addScaledVector(right, -speed);
    if (keys.current.has('KeyD') || keys.current.has('ArrowRight')) camera.position.addScaledVector(right, speed);
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, -room.width / 200 + 0.25, room.width / 200 - 0.25);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, -room.depth / 200 + 0.25, room.depth / 200 - 0.25);
  });
  return <PointerLockControls makeDefault />;
}

function AlignmentGuides({ guides, room }: { guides: AlignmentGuide[]; room: RoomConfig }) {
  const unique = guides.filter((guide, index) => guides.findIndex(item => item.axis === guide.axis && Math.abs(item.value - guide.value) < 0.001) === index);
  return (
    <group>
      {unique.map((guide, index) => {
        const roomWidth = room.width / 100;
        const roomDepth = room.depth / 100;
        const points: PlanPoint[] = guide.axis === 'x'
          ? [[guide.value, 0.07, -roomDepth / 2], [guide.value, 0.07, roomDepth / 2]]
          : guide.axis === 'z'
            ? [[-roomWidth / 2, 0.07, guide.value], [roomWidth / 2, 0.07, guide.value]]
            : [[-roomWidth / 2, guide.value, 0], [roomWidth / 2, guide.value, 0]];
        return <Line key={`${guide.axis}-${index}`} points={points} color="#B08A50" lineWidth={1.4} dashed dashSize={0.08} gapSize={0.045} />;
      })}
    </group>
  );
}

interface Candidate {
  object: KitchenObject;
  placement: Placement;
}


function StudioPipeline({ enabled }: { enabled: boolean }) {
  const { gl, scene, camera, size } = useThree();
  const pipeline = useMemo(() => createStudioPipeline(gl, scene, camera, size.width, size.height), [camera, gl, scene]);
  useEffect(() => {
    pipeline.resize(size.width, size.height);
  }, [pipeline, size.height, size.width]);
  useEffect(() => () => pipeline.dispose(), [pipeline]);
  useFrame(() => {
    if (enabled) pipeline.composer.render();
    else gl.render(scene, camera);
  }, 1);
  return null;
}

function ExportBridge({ register }: { register: (exporter: (() => string | null) | null) => void }) {
  const { gl, scene, camera, size } = useThree();
  useEffect(() => {
    register(() => {
      const ratio = gl.getPixelRatio();
      const shadows: { shadow: THREE.LightShadow; size: number }[] = [];
      const selection: THREE.Object3D[] = [];
      scene.traverse(object => {
        if (object instanceof THREE.DirectionalLight) shadows.push({ shadow: object.shadow, size: object.shadow.mapSize.x });
        if (object.name === 'selection-outline') selection.push(object);
      });
      selection.forEach(object => { object.visible = false; });
      let pipeline: ReturnType<typeof createStudioPipeline> | null = null;
      try {
        const shadowSize = Math.min(4096, gl.capabilities.maxTextureSize);
        shadows.forEach(({ shadow }) => {
          shadow.mapSize.setScalar(shadowSize);
          shadow.map?.dispose();
          shadow.map = null;
        });
        gl.setPixelRatio(Math.min(2.5, Math.max(2, window.devicePixelRatio * 2)));
        gl.setSize(size.width, size.height, false);
        pipeline = createStudioPipeline(gl, scene, camera, size.width, size.height);
        pipeline.composer.render();
        return gl.domElement.toDataURL('image/png');
      } catch {
        return null;
      } finally {
        pipeline?.dispose();
        selection.forEach(object => { object.visible = true; });
        shadows.forEach(({ shadow, size }) => {
          shadow.mapSize.setScalar(size);
          shadow.map?.dispose();
          shadow.map = null;
        });
        gl.setPixelRatio(ratio);
        gl.setSize(size.width, size.height, false);
        gl.render(scene, camera);
      }
    });
    return () => register(null);
  }, [camera, gl, register, scene, size.height, size.width]);
  return null;
}

interface EditorSceneProps {
  project: ProjectState;
  selectedIds: string[];
  snap: boolean;
  collisionCheck: boolean;
  verticalDrag?: boolean;
  cameraMode: CameraMode;
  resetKey: number;
  isVisible: boolean;
  readOnly?: boolean;
  preview?: { object: KitchenObject; valid: boolean; message: string } | null;
  onSelect: (object: KitchenObject, additive: boolean) => void;
  onMoveObjects: (updates: { id: string; position: [number, number, number] }[]) => void;
  onReady: () => void;
  onRegisterExport: (exporter: (() => string | null) | null) => void;
}

export function EditorScene({ project, selectedIds, snap, collisionCheck, verticalDrag = false, cameraMode, resetKey, isVisible, readOnly = false, preview, onSelect, onMoveObjects, onReady, onRegisterExport }: EditorSceneProps) {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const drag = useRef<{ plane: THREE.Plane; point: THREE.Vector3; objects: KitchenObject[]; vertical: boolean; clientY: number } | null>(null);
  const dragging = candidates.length > 0;
  const valid = candidates.every(candidate => candidate.placement.valid);
  const status = preview?.message ?? (dragging
    ? (drag.current?.vertical ? `Высота: ${Math.round((candidates[0]?.placement.position[1] ?? 0) * 100)} см · ${valid ? 'можно установить' : 'пересечение'}`
      : (valid ? 'Можно установить' : 'Объект не помещается здесь'))
    : '');

  const onDragStart = (object: KitchenObject, event: ThreeEvent<PointerEvent>) => {
    if (readOnly) return;
    if (!selectedIds.includes(object.id)) onSelect(object, false);
    // Оригинал остаётся смонтированным, поэтому pointer capture не прерывается на протяжении всего drag.
    const vertical = verticalDrag || event.altKey;
    const plane = vertical
      ? new THREE.Plane(new THREE.Vector3(0, 0, 1), -object.position[2])
      : new THREE.Plane(new THREE.Vector3(0, 1, 0), -object.position[1]);
    const point = event.ray.intersectPlane(plane, new THREE.Vector3());
    if (!point) return;
    const ids = selectedIds.includes(object.id) ? selectedIds : [object.id];
    drag.current = { plane, point, objects: project.objects.filter(item => ids.includes(item.id) && !item.locked), vertical, clientY: event.clientY };
    (event.target as unknown as { setPointerCapture: (id: number) => void }).setPointerCapture(event.pointerId);
    setCandidates(drag.current.objects.map(item => ({ object: item, placement: { position: item.position, valid: true, message: 'Можно установить' } })));
  };

  const onDragMove = (event: ThreeEvent<PointerEvent>) => {
    const currentDrag = drag.current;
    if (!currentDrag) return;
    const point = event.ray.intersectPlane(currentDrag.plane, new THREE.Vector3());
    if (!point) return;
    const dx = point.x - currentDrag.point.x;
    const dz = point.z - currentDrag.point.z;
    const movingIds = currentDrag.objects.map(item => item.id);
    const dy = currentDrag.vertical ? (currentDrag.clientY - event.clientY) * 0.005 : 0;
    setCandidates(currentDrag.objects.map(object => {
      const nextY = currentDrag.vertical
        ? THREE.MathUtils.clamp(object.position[1] + dy, 0, project.room.height / 100 - object.size[1])
        : object.position[1];
      const desired: [number, number, number] = currentDrag.vertical
        ? [object.position[0], nextY, object.position[2]]
        : [object.position[0] + dx, object.position[1], object.position[2] + dz];
      const placement = getPlacement(object, desired, project.objects, project.room, snap, movingIds, collisionCheck);
      return { object, placement };
    }));
  };

  const onDragEnd = () => {
    if (!drag.current) return;
    if (valid) onMoveObjects(candidates.map(candidate => ({ id: candidate.object.id, position: candidate.placement.position })));
    drag.current = null;
    setCandidates([]);
  };

  useEffect(() => {
    const finish = () => onDragEnd();
    document.addEventListener('pointerup', finish);
    document.addEventListener('pointercancel', finish);
    return () => {
      document.removeEventListener('pointerup', finish);
      document.removeEventListener('pointercancel', finish);
    };
  }, [valid, candidates, onMoveObjects]);

  return (
    <div className="editor-canvas-wrap">
      <Canvas
        shadows
        dpr={[1, 1.5]}
        frameloop={isVisible ? 'always' : 'never'}
        camera={{ position: [6.2, 4.2, 7.4], fov: 42, near: 0.05, far: 100 }}
        gl={{ antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.03;
          gl.outputColorSpace = THREE.SRGBColorSpace;
          gl.shadowMap.type = THREE.PCFSoftShadowMap;
          requestAnimationFrame(onReady);
        }}
      >
        <color attach="background" args={['#E7E0D4']} />
        <ambientLight intensity={(cameraMode === 'design' ? 0.9 : 0.32) * project.room.generalLight} color="#FFF3DF" />
        <directionalLight position={[3.5, 7.5, 4.5]} intensity={2.45 * project.room.generalLight} color="#FFF0D9" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6} shadow-bias={-0.00008} shadow-normalBias={0.04} shadow-radius={3} />
        <rectAreaLight position={[4, 2.8, 0]} rotation={[0, -Math.PI / 2, 0]} width={3} height={3} intensity={2.8} color="#E4EDFF" />
        <Suspense fallback={null}>
          <Room room={project.room} blueprint={cameraMode === 'design'} layout={project.layout} />
          {project.objects.map(object => (
            <EditorObject key={object.id} object={object} onSelect={onSelect} onDragStart={onDragStart} onDragMove={onDragMove} onDragEnd={onDragEnd} />
          ))}
          {project.objects.filter(object => selectedIds.includes(object.id)).map(object => <SelectionOutline key={object.id} object={object} />)}
          {candidates.map(candidate => (
            <mesh key={candidate.object.id} position={[candidate.placement.position[0], candidate.placement.position[1] + candidate.object.size[1] / 2, candidate.placement.position[2]]} rotation={[0, -candidate.object.rotation * Math.PI / 180, 0]}>
              <boxGeometry args={candidate.object.size} />
              <meshStandardMaterial color={candidate.placement.valid ? '#5B9B72' : '#B85C50'} transparent opacity={0.34} depthWrite={false} />
            </mesh>
          ))}
          {dragging && <AlignmentGuides guides={candidates.flatMap(candidate => candidate.placement.guides ?? [])} room={project.room} />}
          {preview && (
            <mesh position={[preview.object.position[0], preview.object.position[1] + preview.object.size[1] / 2, preview.object.position[2]]} rotation={[0, -preview.object.rotation * Math.PI / 180, 0]}>
              <boxGeometry args={preview.object.size} />
              <meshStandardMaterial color={preview.valid ? '#5B9B72' : '#B85C50'} transparent opacity={0.38} depthWrite={false} />
            </mesh>
          )}
          {cameraMode === 'design' && <DesignPlan room={project.room} selected={project.objects.filter(object => selectedIds.includes(object.id))} />}
          {cameraMode !== 'design' && <ContactShadows position={[0, 0.008, 0]} scale={12} far={4.5} blur={2.1} opacity={0.32} resolution={1024} frames={1} color="#4C4133" />}
          <Environment resolution={256} frames={1}>
            <Lightformer form="rect" intensity={2.4} color="#FFF4E4" position={[0, 5, 0]} scale={[5, 5, 1]} rotation={[Math.PI / 2, 0, 0]} />
            <Lightformer form="rect" intensity={1.6} color="#E7EDF3" position={[-4, 2, 1]} scale={[3, 3, 1]} rotation={[0, Math.PI / 2, 0]} />
            <Lightformer form="rect" intensity={2} color="#FFF0DC" position={[0, 4, 3]} scale={[5, 2, 1]} rotation={[-0.6, 0, 0]} />
            <Lightformer form="rect" intensity={1.3} color="#E2E9F2" position={[4, 2, -1]} scale={[3, 3, 1]} rotation={[0, -Math.PI / 2, 0]} />
          </Environment>
        </Suspense>
        <CameraControls mode={cameraMode} resetKey={resetKey} disabled={dragging} room={project.room} />
        <StudioPipeline enabled={cameraMode === 'orbit' || cameraMode === 'walk'} />
        <ExportBridge register={onRegisterExport} />
      </Canvas>
      {status && <div className={`placement-status${valid && preview?.valid !== false ? ' is-valid' : ' is-invalid'}`}>{status}</div>}
      {cameraMode === 'walk' && <div className="walk-hint">WASD / стрелки — движение · PageUp/PageDown — высота объекта · Esc — выход</div>}
    </div>
  );
}
