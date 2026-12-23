import { useEffect, useMemo } from 'react';
import { RoundedBox, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import type { ThreeEvent } from '@react-three/fiber';
import type { KitchenObject, MaterialId } from './types';
import { createCountertopTexture } from './textures';

type Vec3 = [number, number, number];

function surfaceValues(id: MaterialId) {
  return {
    wood: { roughness: 0.48, metalness: 0.02 },
    matte: { roughness: 0.72, metalness: 0.01 },
    gloss: { roughness: 0.16, metalness: 0.08 },
    stone: { roughness: 0.34, metalness: 0.03 },
    metal: { roughness: 0.26, metalness: 0.78 },
    glass: { roughness: 0.08, metalness: 0.12 },
    laminate: { roughness: 0.58, metalness: 0.01 },
    lacquer: { roughness: 0.22, metalness: 0.04 },
    acrylic: { roughness: 0.12, metalness: 0.06 },
    veneer: { roughness: 0.52, metalness: 0.01 },
    concrete: { roughness: 0.86, metalness: 0 },
    ceramic: { roughness: 0.3, metalness: 0.02 },
  }[id];
}

function materialFor(id: MaterialId, color: string) {
  return new THREE.MeshStandardMaterial({ color, ...surfaceValues(id), envMapIntensity: 0.8 });
}

function useObjectMaterials(object: KitchenObject) {
  const stone = useMemo(createCountertopTexture, []);
  const wood = useTexture({ map: `${import.meta.env.BASE_URL}textures/dark-wood-color.jpg` });
  useEffect(() => {
    Object.values(wood).forEach(texture => {
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
      texture.anisotropy = 8;
    });
    wood.map.colorSpace = THREE.SRGBColorSpace;
  }, [wood]);
  const materials = useMemo(() => ({
    facade: materialFor(object.material, object.facadeColor),
    carcass: materialFor(object.material, object.carcassColor),
    countertop: materialFor('stone', object.countertopColor),
    handle: materialFor('metal', object.handleColor),
    color: materialFor(object.material, object.color),
    steel: materialFor('metal', '#A6A7A2'),
    dark: new THREE.MeshStandardMaterial({ color: '#141716', roughness: 0.2, metalness: 0.35 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#A8B5AF', roughness: 0.06, transparent: true, opacity: 0.3, transmission: 0.25, thickness: 0.02 }),
    ceramic: new THREE.MeshStandardMaterial({ color: '#D8CDBB', roughness: 0.35 }),
  }), [object.id]);
  useEffect(() => {
    materials.facade.color.set(object.facadeColor);
    materials.carcass.color.set(object.carcassColor);
    materials.countertop.color.set(object.countertopColor);
    materials.handle.color.set(object.handleColor);
    materials.color.color.set(object.color);
    Object.assign(materials.facade, surfaceValues(object.material));
    Object.assign(materials.carcass, surfaceValues(object.material));
    Object.assign(materials.color, surfaceValues(object.material));
    [materials.facade, materials.carcass, materials.color].forEach(material => {
      const textured = object.material === 'wood' || object.material === 'veneer';
      const texture = textured ? wood.map : null;
      material.normalMap = null;
      material.roughnessMap = null;
      material.bumpMap = texture;
      material.bumpScale = texture ? 0.008 : 0;
      if (material.map !== texture) {
        material.map = texture;
        material.needsUpdate = true;
      }
      if (textured) material.color.lerp(new THREE.Color('#FFFFFF'), 0.35);
    });
    materials.countertop.map = stone;
    materials.countertop.bumpMap = stone;
    materials.countertop.bumpScale = 0.006;
    materials.countertop.needsUpdate = true;
  }, [materials, wood, stone, object.material, object.facadeColor, object.carcassColor, object.countertopColor, object.handleColor, object.color]);
  useEffect(() => () => {
    Object.values(materials).forEach(material => material.dispose());
    stone.dispose();
  }, [materials, stone]);
  return materials;
}

interface PartProps {
  position: Vec3;
  size: Vec3;
  material: THREE.Material;
  rotation?: Vec3;
}

function Part({ position, size, material, rotation = [0, 0, 0] }: PartProps) {
  return <RoundedBox args={size} radius={0.006} smoothness={2} bevelSegments={2} position={position} rotation={rotation} material={material} castShadow receiveShadow />;
}

function Cylinder({ position, radius, height, material, rotation = [0, 0, 0] }: Omit<PartProps, 'size'> & { radius: number; height: number }) {
  return (
    <mesh position={position} rotation={rotation} material={material} castShadow receiveShadow>
      <cylinderGeometry args={[radius, radius, height, 20]} />
    </mesh>
  );
}

interface DoorProps {
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  open: boolean;
  material: THREE.Material;
  handle: THREE.Material;
  flip?: boolean;
}

function Door({ x, y, z, width, height, open, material, handle, flip = false }: DoorProps) {
  return (
    <group position={[flip ? x + width / 2 : x - width / 2, y, z]} rotation={[0, open ? (flip ? 1 : -1) * Math.PI * 0.36 : 0, 0]}>
      <Part position={[flip ? -width / 2 : width / 2, 0, 0]} size={[width, height, 0.032]} material={material} />
      <Part position={[(flip ? -1 : 1) * width * 0.5, height * 0.37, 0.028]} size={[Math.min(0.28, width * 0.55), 0.014, 0.022]} material={handle} />
    </group>
  );
}

interface ObjectGeometryProps {
  object: KitchenObject;
  materials: ReturnType<typeof useObjectMaterials>;
}

function ObjectGeometry({ object, materials }: ObjectGeometryProps) {
  const [w, h, d] = object.size;
  const z = d / 2;
  switch (object.kind) {
    case 'base-double':
      return (
        <>
          <Part position={[0, h / 2, 0]} size={[w, h - 0.08, d]} material={materials.carcass} />
          <Part position={[0, h - 0.015, 0]} size={[w + 0.025, 0.055, d + 0.025]} material={materials.countertop} />
          <Door x={-w / 4} y={h * 0.48} z={z + 0.012} width={w / 2 - 0.012} height={h - 0.16} open={object.open} material={materials.facade} handle={materials.handle} />
          <Door x={w / 4} y={h * 0.48} z={z + 0.012} width={w / 2 - 0.012} height={h - 0.16} open={object.open} material={materials.facade} handle={materials.handle} flip />
        </>
      );
    case 'base-mixed':
      return (
        <>
          <Part position={[0, h / 2, 0]} size={[w, h - 0.08, d]} material={materials.carcass} />
          <Part position={[0, h - 0.015, 0]} size={[w + 0.025, 0.055, d + 0.025]} material={materials.countertop} />
          <group position={[0, 0, object.open ? 0.18 : 0]}>
            <Part position={[0, h * 0.76, z + 0.012]} size={[w - 0.018, h * 0.22, 0.032]} material={materials.facade} />
            <Part position={[0, h * 0.82, z + 0.04]} size={[Math.min(0.3, w * 0.5), 0.014, 0.022]} material={materials.handle} />
          </group>
          <Door x={0} y={h * 0.34} z={z + 0.012} width={w - 0.018} height={h * 0.58} open={object.open} material={materials.facade} handle={materials.handle} />
        </>
      );
    case 'base':
    case 'corner':
    case 'island':
    case 'bar':
      return (
        <>
          <Part position={[0, h / 2, 0]} size={[w, h - 0.08, d]} material={materials.facade} />
          <Part position={[0, h - 0.015, 0]} size={[w + 0.025, 0.055, d + 0.025]} material={materials.countertop} />
          <Door x={0} y={h * 0.48} z={z + 0.012} width={w - 0.025} height={h - 0.16} open={object.open} material={materials.facade} handle={materials.handle} />
        </>
      );
    case 'drawers': {
      const drawerHeight = (h - 0.16) / 3;
      return (
        <>
          <Part position={[0, h / 2, 0]} size={[w, h - 0.08, d]} material={materials.carcass} />
          <Part position={[0, h - 0.015, 0]} size={[w + 0.025, 0.055, d + 0.025]} material={materials.countertop} />
          {[0, 1, 2].map(index => {
            const centerY = 0.08 + drawerHeight * (index + 0.5);
            return (
              <group key={index} position={[0, 0, object.open && index === 2 ? 0.2 : 0]}>
                <Part position={[0, centerY, z + 0.012]} size={[w - 0.018, drawerHeight - 0.004, 0.032]} material={materials.facade} />
                <Part position={[0, centerY + drawerHeight * 0.22, z + 0.04]} size={[Math.min(0.3, w * 0.5), 0.014, 0.022]} material={materials.handle} />
              </group>
            );
          })}
        </>
      );
    }
    case 'wall-double':
      return (
        <>
          <Part position={[0, h / 2, 0]} size={[w, h, d]} material={materials.carcass} />
          <Door x={-w / 4} y={h / 2} z={z + 0.01} width={w / 2 - 0.012} height={h - 0.035} open={object.open} material={materials.facade} handle={materials.handle} />
          <Door x={w / 4} y={h / 2} z={z + 0.01} width={w / 2 - 0.012} height={h - 0.035} open={object.open} material={materials.facade} handle={materials.handle} flip />
        </>
      );
    case 'wall-lift':
      return (
        <>
          <Part position={[0, h / 2, 0]} size={[w, h, d]} material={materials.carcass} />
          <group position={[0, h - 0.018, z + 0.01]} rotation={[object.open ? -Math.PI * 0.42 : 0, 0, 0]}>
            <Part position={[0, -(h - 0.035) / 2, 0]} size={[w - 0.018, h - 0.035, 0.032]} material={materials.facade} />
            <Part position={[0, -h + 0.09, 0.028]} size={[Math.min(0.32, w * 0.5), 0.014, 0.022]} material={materials.handle} />
          </group>
        </>
      );
    case 'boiler-cabinet':
      return (
        <>
          <Part position={[0, h / 2, -d / 2 + 0.018]} size={[w, h, 0.036]} material={materials.carcass} />
          {[-1, 1].map(side => <Part key={side} position={[side * (w / 2 - 0.018), h / 2, 0]} size={[0.036, h, d]} material={materials.carcass} />)}
          <Part position={[0, h - 0.018, 0]} size={[w, 0.036, d]} material={materials.carcass} />
          <Part position={[0, 0.018, 0]} size={[w, 0.036, d]} material={materials.carcass} />
          <Door x={0} y={h / 2} z={z + 0.01} width={w - 0.025} height={h - 0.04} open={object.open} material={materials.facade} handle={materials.handle} />
          {!object.open && Array.from({ length: 6 }, (_, index) => <Part key={index} position={[0, 0.16 + index * 0.035, z + 0.032]} size={[w * 0.62, 0.012, 0.012]} material={materials.dark} />)}
        </>
      );
    case 'wall':
      return (
        <>
          <Part position={[0, h / 2, 0]} size={[w, h, d]} material={materials.facade} />
          <Door x={0} y={h / 2} z={z + 0.01} width={w - 0.025} height={h - 0.035} open={object.open} material={materials.facade} handle={materials.handle} />
        </>
      );
    case 'tall':
    case 'ceiling':
      return (
        <>
          <Part position={[0, h / 2, 0]} size={[w, h, d]} material={materials.carcass} />
          {[0.25, 0.5, 0.75].map(level => <Part key={level} position={[0, h * level, 0]} size={[w - 0.05, 0.025, d - 0.05]} material={materials.countertop} />)}
          <Door x={0} y={h / 2} z={z + 0.01} width={w - 0.025} height={h - 0.04} open={object.open} material={materials.facade} handle={materials.handle} />
        </>
      );
    case 'open':
      return (
        <>
          {[-1, 1].map(side => <Part key={side} position={[side * (w / 2 - 0.018), h / 2, 0]} size={[0.035, h, d]} material={materials.facade} />)}
          {[0.08, 0.38, 0.68, 0.96].map(level => <Part key={level} position={[0, h * level, 0]} size={[w, 0.03, d]} material={materials.facade} />)}
          <Cylinder position={[-w * 0.2, h * 0.5, 0]} radius={0.08} height={0.16} material={materials.ceramic} />
        </>
      );
    case 'countertop':
      return <Part position={[0, h / 2, 0]} size={[w, h, d]} material={materials.countertop} />;
    case 'drawer-front':
      return <group position={[0, 0, object.open ? 0.2 : 0]}><Part position={[0, h / 2, 0]} size={[w, h, d]} material={materials.facade} /><Part position={[0, h * 0.7, z + 0.025]} size={[0.28, 0.014, 0.022]} material={materials.handle} /></group>;
    case 'door-front':
      return <Door x={0} y={h / 2} z={0} width={w} height={h} open={object.open} material={materials.facade} handle={materials.handle} />;
    case 'handle':
      return <Part position={[0, h / 2, 0]} size={[w, h, d]} material={materials.handle} />;
    case 'panel':
      return <Part position={[0, h / 2, 0]} size={[w, h, d]} material={materials.facade} />;
    case 'column':
    case 'pillar':
    case 'niche':
      return (
        <>
          <Part position={[0, h / 2, 0]} size={[w, h, d]} material={materials.carcass} />
          <Part position={[0, 0.05, 0]} size={[w + 0.08, 0.1, d + 0.08]} material={materials.countertop} />
          <Part position={[0, h - 0.05, 0]} size={[w + 0.06, 0.1, d + 0.06]} material={materials.countertop} />
        </>
      );
    case 'fridge':
      return (
        <>
          <Part position={[0, h / 2, 0]} size={[w, h, d]} material={materials.steel} />
          <Part position={[0, h * 0.62, z + 0.015]} size={[w - 0.025, h * 0.72, 0.03]} material={materials.steel} />
          <Part position={[0, h * 0.18, z + 0.015]} size={[w - 0.025, h * 0.28, 0.03]} material={materials.steel} />
          <Part position={[0, h * 0.07, z + 0.03]} size={[w - 0.05, 0.07, 0.015]} material={materials.dark} />
          <Part position={[w * 0.32, h * 0.62, z + 0.055]} size={[0.02, h * 0.42, 0.025]} material={materials.handle} />
        </>
      );
    case 'fridge-small':
    case 'dishwasher':
      return (
        <>
          <Part position={[0, h / 2, 0]} size={[w, h, d]} material={materials.steel} />
          <Part position={[0, h * 0.88, z + 0.03]} size={[w - 0.025, 0.1, 0.02]} material={materials.dark} />
          <Part position={[0, h * 0.76, z + 0.055]} size={[Math.min(0.4, w * 0.65), 0.018, 0.025]} material={materials.handle} />
        </>
      );
    case 'sink': {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.12, -0.14), new THREE.Vector3(0, 0.32, -0.14),
        new THREE.Vector3(0, 0.34, 0.02), new THREE.Vector3(0, 0.22, 0.07),
      ]);
      return (
        <>
          <Part position={[0, 0.015, 0]} size={[w, 0.045, d * 0.85]} material={materials.steel} />
          <Part position={[0, 0.041, 0]} size={[w * 0.8, 0.012, d * 0.68]} material={materials.dark} />
          <Cylinder position={[0, 0.12, -0.14]} radius={0.032} height={0.22} material={materials.handle} />
          <mesh material={materials.handle} castShadow><tubeGeometry args={[curve, 24, 0.016, 10, false]} /></mesh>
        </>
      );
    }
    case 'hob':
      return (
        <>
          <Part position={[0, 0.01, 0]} size={[w, 0.026, d]} material={materials.dark} />
          {[[-0.18, -0.12], [0.18, -0.12], [-0.18, 0.12], [0.18, 0.12]].map(([x, z], index) => (
            <mesh key={index} position={[x, 0.027, z]} rotation={[-Math.PI / 2, 0, 0]} material={materials.steel}><ringGeometry args={[0.065, 0.074, 24]} /></mesh>
          ))}
        </>
      );
    case 'boiler':
      return (
        <>
          <Part position={[0, h / 2, 0]} size={[w, h, d]} material={materials.color} />
          <Part position={[0, h * 0.68, z + 0.015]} size={[w * 0.5, h * 0.14, 0.02]} material={materials.dark} />
          <Part position={[0, h * 0.36, z + 0.015]} size={[w * 0.64, 0.025, 0.02]} material={materials.steel} />
          {[-0.14, 0, 0.14].map(x => <Cylinder key={x} position={[x, -0.07, 0]} radius={0.018} height={0.14} material={materials.steel} />)}
        </>
      );
    case 'oven':
      return (
        <>
          <Part position={[0, h / 2, 0]} size={[w, h, d]} material={materials.dark} />
          <Part position={[0, h * 0.46, z + 0.025]} size={[w - 0.035, h * 0.52, 0.04]} material={materials.steel} />
          <Part position={[0, h * 0.44, z + 0.052]} size={[w * 0.76, h * 0.34, 0.018]} material={materials.dark} />
          <Part position={[0, h * 0.7, z + 0.07]} size={[w * 0.6, 0.022, 0.025]} material={materials.handle} />
        </>
      );
    case 'hood':
      return (
        <>
          <Part position={[0, h * 0.12, 0]} size={[w, h * 0.24, d]} material={materials.steel} />
          <Part position={[0, h * 0.6, -d * 0.18]} size={[w * 0.42, h * 0.8, d * 0.45]} material={materials.steel} />
        </>
      );
    case 'microwave':
      return (
        <>
          <Part position={[0, h / 2, 0]} size={[w, h, d]} material={materials.steel} />
          <Part position={[-w * 0.08, h * 0.5, z + 0.02]} size={[w * 0.65, h * 0.72, 0.02]} material={materials.dark} />
          <Part position={[w * 0.36, h * 0.5, z + 0.04]} size={[0.025, h * 0.45, 0.018]} material={materials.handle} />
        </>
      );
    case 'coffee':
      return (
        <>
          <Part position={[0, h / 2, 0]} size={[w, h, d]} material={materials.steel} />
          <Part position={[0, h * 0.52, z + 0.02]} size={[w * 0.75, h * 0.52, 0.02]} material={materials.dark} />
          <Cylinder position={[0, 0.06, z + 0.08]} radius={0.045} height={0.08} material={materials.ceramic} />
        </>
      );
    case 'wine':
      return (
        <>
          <Part position={[0, h / 2, 0]} size={[w, h, d]} material={materials.dark} />
          {[0.28, 0.5, 0.72].map(level => (
            <group key={level}>
              <Part position={[0, h * level, 0]} size={[w - 0.06, 0.015, d - 0.08]} material={materials.steel} />
              {[-0.15, 0, 0.15].map(x => <Cylinder key={x} position={[x, h * level + 0.07, 0.06]} radius={0.03} height={0.12} material={materials.color} />)}
            </group>
          ))}
          <Part position={[0, h * 0.5, z + 0.02]} size={[w - 0.06, h * 0.76, 0.015]} material={materials.glass} />
          <Part position={[w * 0.35, h * 0.55, z + 0.05]} size={[0.018, 0.2, 0.025]} material={materials.handle} />
        </>
      );
    case 'washer':
      return (
        <>
          <Part position={[0, h / 2, 0]} size={[w, h, d]} material={materials.steel} />
          <mesh position={[0, h * 0.48, z + 0.03]} material={materials.handle}><torusGeometry args={[Math.min(0.2, w * 0.3), 0.02, 12, 28]} /></mesh>
          <Cylinder position={[0, h * 0.48, z + 0.03]} radius={Math.min(0.18, w * 0.27)} height={0.02} rotation={[Math.PI / 2, 0, 0]} material={materials.dark} />
        </>
      );
    case 'small':
      return <Part position={[0, h / 2, 0]} size={[w, h, d]} material={materials.steel} />;
    case 'vase':
      return (
        <>
          <Cylinder position={[0, h * 0.35, 0]} radius={w * 0.34} height={h * 0.7} material={materials.ceramic} />
          <Cylinder position={[0, h * 0.78, 0]} radius={w * 0.18} height={h * 0.18} material={materials.ceramic} />
        </>
      );
    default:
      return <Part position={[0, h / 2, 0]} size={[w, h, d]} material={materials.color} />;
  }
}

export interface EditorObjectProps {
  object: KitchenObject;
  onSelect: (object: KitchenObject, additive: boolean) => void;
  onDragStart: (object: KitchenObject, event: ThreeEvent<PointerEvent>) => void;
  onDragMove: (event: ThreeEvent<PointerEvent>) => void;
  onDragEnd: () => void;
}

export function EditorObject({ object, onSelect, onDragStart, onDragMove, onDragEnd }: EditorObjectProps) {
  const materials = useObjectMaterials(object);
  if (object.hidden) return null;
  return (
    <group
      position={object.position}
      rotation={[0, -object.rotation * Math.PI / 180, 0]}
      onClick={event => {
        if (event.delta > 5) return;
        event.stopPropagation();
        onSelect(object, event.shiftKey || event.ctrlKey || event.metaKey);
      }}
      onPointerDown={event => {
        if (event.button !== 0 || object.locked) return;
        event.stopPropagation();
        onDragStart(object, event);
      }}
      onPointerMove={onDragMove}
      onPointerUp={onDragEnd}
    >
      <ObjectGeometry object={object} materials={materials} />
      {/* Невидимая область выбора: даже пустое пространство между досками открытой полки принимает клик. */}
      <mesh position={[0, object.size[1] / 2, 0]}>
        <boxGeometry args={object.size} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

export function SelectionOutline({ object }: { object: KitchenObject }) {
  const geometry = useMemo(() => new THREE.BoxGeometry(...object.size), [object.size]);
  const edges = useMemo(() => new THREE.EdgesGeometry(geometry), [geometry]);
  useEffect(() => () => { geometry.dispose(); edges.dispose(); }, [geometry, edges]);
  return (
    <lineSegments name="selection-outline" position={[object.position[0], object.position[1] + object.size[1] / 2, object.position[2]]} rotation={[0, -object.rotation * Math.PI / 180, 0]} scale={[1.025, 1.025, 1.025]}>
      <primitive object={edges} attach="geometry" />
      <lineBasicMaterial color="#B08A50" depthTest={false} transparent opacity={0.95} />
    </lineSegments>
  );
}
