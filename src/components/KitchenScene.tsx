import { Suspense, useEffect, useRef } from 'react';
import type { ComponentRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { KitchenModel } from './KitchenModel';
import type { CountertopId, FacadeId } from '../materials';
import type { KitchenLayout, ModuleConfig, ModuleSlotId } from '../modules';

interface CameraControlsProps {
  autoRotate: boolean;
  resetKey: number;
  layout: KitchenLayout;
  onInteract: () => void;
}

function CameraControls({ autoRotate, resetKey, layout, onInteract }: CameraControlsProps) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const { camera, size } = useThree();

  useEffect(() => {
    const compact = size.width < 640;
    if (layout === 'u') {
      if (compact) camera.position.set(2.6, 5.4, 11.8);
      else camera.position.set(2.2, 4.4, 10.2);
      controls.current?.target.set(0, 0.95, -0.35);
    } else if (compact) {
      camera.position.set(7.4, 5.0, 8.8);
      controls.current?.target.set(-0.35, 0.95, -0.45);
    } else {
      camera.position.set(6.2, 4.2, 7.4);
      controls.current?.target.set(0, 0.95, -0.45);
    }
    camera.lookAt(controls.current?.target ?? new THREE.Vector3(0, 0.95, -0.45));
    controls.current?.update();
    controls.current?.saveState();
  }, [camera, size.width, layout]);

  useEffect(() => {
    if (resetKey > 0) {
      controls.current?.reset();
      onInteract();
    }
  }, [resetKey, onInteract]);

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enablePan={false}
      enableDamping
      dampingFactor={0.065}
      minDistance={size.width < 640 ? 6.3 : 5.2}
      maxDistance={size.width < 640 ? 14 : 11.5}
      minPolarAngle={0.78}
      maxPolarAngle={1.43}
      minAzimuthAngle={-0.2}
      maxAzimuthAngle={1.25}
      autoRotate={autoRotate}
      autoRotateSpeed={0.16}
      onStart={onInteract}
    />
  );
}

export interface KitchenSceneProps {
  facade: FacadeId;
  countertop: CountertopId;
  layout: KitchenLayout;
  modules: ModuleConfig;
  selectedSlot: ModuleSlotId | null;
  onSelectSlot: (slot: ModuleSlotId) => void;
  autoRotate: boolean;
  resetKey: number;
  isVisible: boolean;
  onInteract: () => void;
  onReady: () => void;
}

export function KitchenScene({ facade, countertop, layout, modules, selectedSlot, onSelectSlot, autoRotate, resetKey, isVisible, onInteract, onReady }: KitchenSceneProps) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      frameloop={isVisible ? 'always' : 'never'}
      camera={{ position: [6.2, 4.2, 7.4], fov: 40, near: 0.1, far: 80 }}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.02;
        gl.outputColorSpace = THREE.SRGBColorSpace;
        gl.shadowMap.type = THREE.PCFSoftShadowMap;
        requestAnimationFrame(onReady);
      }}
      role="img"
      aria-label="Интерактивная трёхмерная модель угловой кухни"
    >
      <color attach="background" args={['#E7E0D4']} />
      <fog attach="fog" args={['#E7E0D4', 12, 24]} />
      <ambientLight intensity={0.55} color="#FFF3DF" />
      <directionalLight
        position={[3.5, 7.5, 4.5]}
        intensity={2.35}
        color="#FFF0D9"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-camera-near={0.5}
        shadow-camera-far={20}
        shadow-bias={-0.00018}
        shadow-normalBias={0.018}
      />
      <rectAreaLight position={[-1, 4.2, 3]} rotation={[-0.65, 0, 0]} width={5} height={3} intensity={3.2} color="#FFE8C8" />
      <rectAreaLight position={[4, 2.8, 0]} rotation={[0, -Math.PI / 2, 0]} width={3} height={3} intensity={2.1} color="#E4EDFF" />
      <Suspense fallback={null}>
        <KitchenModel facade={facade} countertop={countertop} layout={layout} modules={modules} selectedSlot={selectedSlot} onSelectSlot={onSelectSlot} />
        <ContactShadows position={[0, 0.008, 0]} scale={12} far={4.5} blur={2.5} opacity={0.28} resolution={512} frames={1} color="#4C4133" />
        <Environment resolution={128} frames={1}>
          <Lightformer form="rect" intensity={2.2} color="#FFF0DC" position={[0, 4, 3]} scale={[5, 2, 1]} rotation={[-0.6, 0, 0]} />
          <Lightformer form="rect" intensity={1.4} color="#E2E9F2" position={[4, 2, -1]} scale={[3, 3, 1]} rotation={[0, -Math.PI / 2, 0]} />
          <Lightformer form="rect" intensity={1.2} color="#FFE6C5" position={[-4, 2, 1]} scale={[2, 2, 1]} rotation={[0, Math.PI / 2, 0]} />
        </Environment>
      </Suspense>
      <CameraControls autoRotate={autoRotate} resetKey={resetKey} layout={layout} onInteract={onInteract} />
    </Canvas>
  );
}
