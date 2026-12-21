import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { countertopColors, facadeColors } from '../materials';
import type { CountertopId, FacadeId } from '../materials';
import type { KitchenLayout, ModuleConfig, ModuleSlotId, ModuleType } from '../modules';

type Vec3 = [number, number, number];
type CabinetVariant = 'door' | 'double' | 'drawers' | 'sink';

interface BoxProps {
  position: Vec3;
  size: Vec3;
  material: THREE.Material;
  castShadow?: boolean;
  receiveShadow?: boolean;
}

function Box({ position, size, material, castShadow = true, receiveShadow = true }: BoxProps) {
  return <RoundedBox args={size} radius={0.007} smoothness={2} bevelSegments={2} position={position} material={material} castShadow={castShadow} receiveShadow={receiveShadow} />;
}

interface CylinderProps {
  position: Vec3;
  radius: number;
  height: number;
  material: THREE.Material;
  rotation?: Vec3;
}

function Cylinder({ position, radius, height, material, rotation = [0, 0, 0] }: CylinderProps) {
  return (
    <mesh position={position} rotation={rotation} material={material} castShadow receiveShadow>
      <cylinderGeometry args={[radius, radius, height, 24]} />
    </mesh>
  );
}

function createGrainTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  if (!context) return null;
  context.fillStyle = '#888';
  context.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    const shade = 105 + Math.round((Math.sin(y * 0.17) + Math.sin(y * 0.047)) * 15);
    context.strokeStyle = `rgb(${shade},${shade},${shade})`;
    context.lineWidth = 1;
    context.beginPath();
    for (let x = 0; x <= 256; x += 8) {
      const offset = Math.sin(x * 0.035 + y * 0.12) * 1.5;
      if (x === 0) context.moveTo(x, y + offset);
      else context.lineTo(x, y + offset);
    }
    context.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.colorSpace = THREE.NoColorSpace;
  return texture;
}

function useKitchenMaterials(facade: FacadeId, countertop: CountertopId) {
  const grain = useMemo(createGrainTexture, []);
  const materials = useMemo(() => ({
    facade: new THREE.MeshStandardMaterial({ color: '#72543F', roughness: 0.48, metalness: 0.02, bumpMap: grain, bumpScale: 0.012, envMapIntensity: 0.65 }),
    countertop: new THREE.MeshStandardMaterial({ color: '#D5CEC0', roughness: 0.34, metalness: 0.03, bumpMap: grain, bumpScale: 0.003, envMapIntensity: 0.75 }),
    carcass: new THREE.MeshStandardMaterial({ color: '#292722', roughness: 0.72 }),
    plinth: new THREE.MeshStandardMaterial({ color: '#292A28', roughness: 0.66 }),
    brass: new THREE.MeshStandardMaterial({ color: '#9D8054', roughness: 0.3, metalness: 0.78, envMapIntensity: 1.1 }),
    steel: new THREE.MeshStandardMaterial({ color: '#A6A7A2', roughness: 0.25, metalness: 0.88, envMapIntensity: 1.2 }),
    darkGlass: new THREE.MeshStandardMaterial({ color: '#111514', roughness: 0.16, metalness: 0.45, envMapIntensity: 1.05 }),
    wall: new THREE.MeshStandardMaterial({ color: '#E4DDCF', roughness: 0.92 }),
    sideWall: new THREE.MeshStandardMaterial({ color: '#DCD4C5', roughness: 0.94 }),
    floor: new THREE.MeshStandardMaterial({ color: '#B4A58E', roughness: 0.78 }),
    backsplash: new THREE.MeshStandardMaterial({ color: '#BDB3A2', roughness: 0.48, metalness: 0.02 }),
    ceramic: new THREE.MeshStandardMaterial({ color: '#D8CDBB', roughness: 0.3 }),
    board: new THREE.MeshStandardMaterial({ color: '#8F603C', roughness: 0.62, bumpMap: grain, bumpScale: 0.008 }),
    wineGlass: new THREE.MeshPhysicalMaterial({ color: '#A8B5AF', roughness: 0.06, metalness: 0.08, transparent: true, opacity: 0.24, transmission: 0.35, thickness: 0.025, envMapIntensity: 1.2 }),
    bottle: new THREE.MeshStandardMaterial({ color: '#26362C', roughness: 0.38, metalness: 0.12 }),
  }), [grain]);
  const facadeTarget = useMemo(() => new THREE.Color(facadeColors[facade]), [facade]);
  const countertopTarget = useMemo(() => new THREE.Color(countertopColors[countertop]), [countertop]);

  useFrame((_, delta) => {
    const amount = 1 - Math.exp(-7 * delta);
    materials.facade.color.lerp(facadeTarget, amount);
    materials.countertop.color.lerp(countertopTarget, amount);
    materials.facade.roughness = THREE.MathUtils.lerp(materials.facade.roughness, facade === 'graphite' ? 0.38 : facade === 'milk' ? 0.58 : facade === 'oak' ? 0.52 : 0.48, amount);
    materials.facade.bumpScale = THREE.MathUtils.lerp(materials.facade.bumpScale, facade === 'walnut' || facade === 'oak' ? 0.012 : 0.0015, amount);
    materials.countertop.roughness = THREE.MathUtils.lerp(materials.countertop.roughness, countertop === 'wood' ? 0.52 : countertop === 'dark-stone' ? 0.28 : countertop === 'travertine' ? 0.42 : 0.34, amount);
    materials.countertop.bumpScale = THREE.MathUtils.lerp(materials.countertop.bumpScale, countertop === 'wood' ? 0.009 : countertop === 'travertine' ? 0.004 : 0.002, amount);
  });

  useEffect(() => () => {
    Object.values(materials).forEach(material => material.dispose());
    grain?.dispose();
  }, [materials, grain]);

  return materials;
}

type Materials = ReturnType<typeof useKitchenMaterials>;

interface BaseCabinetProps {
  position: Vec3;
  width: number;
  variant?: CabinetVariant;
  rotation?: Vec3;
  materials: Materials;
}

function BaseCabinet({ position, width, variant = 'door', rotation = [0, 0, 0], materials }: BaseCabinetProps) {
  const isDouble = variant === 'double' || variant === 'sink';
  return (
    <group position={position} rotation={rotation}>
      <Box position={[0, 0.49, 0]} size={[width - 0.008, 0.76, 0.62]} material={materials.facade} />
      <Box position={[0, 0.065, 0.22]} size={[width - 0.04, 0.13, 0.12]} material={materials.plinth} />
      {variant === 'drawers' ? (
        <>
          {[0.265, 0.505, 0.745].map((y, index) => (
            <group key={y}>
              <Box position={[0, y, 0.323]} size={[width - 0.014, index === 2 ? 0.222 : 0.232, 0.035]} material={materials.facade} />
              <Box position={[0, y + 0.075, 0.352]} size={[Math.min(0.32, width * 0.5), 0.012, 0.024]} material={materials.brass} />
            </group>
          ))}
        </>
      ) : isDouble ? (
        <>
          {[-1, 1].map(side => (
            <group key={side}>
              <Box position={[side * width * 0.25, 0.5, 0.323]} size={[width * 0.5 - 0.009, 0.732, 0.035]} material={materials.facade} />
              <Box position={[side * width * 0.25, 0.835, 0.352]} size={[Math.min(0.3, width * 0.38), 0.012, 0.024]} material={materials.brass} />
            </group>
          ))}
        </>
      ) : (
        <>
          <Box position={[0, 0.5, 0.323]} size={[width - 0.014, 0.732, 0.035]} material={materials.facade} />
          <Box position={[0, 0.835, 0.352]} size={[Math.min(0.32, width * 0.55), 0.012, 0.024]} material={materials.brass} />
        </>
      )}
    </group>
  );
}

interface UpperCabinetProps {
  position: Vec3;
  width: number;
  rotation?: Vec3;
  materials: Materials;
}

function UpperCabinet({ position, width, rotation = [0, 0, 0], materials }: UpperCabinetProps) {
  return (
    <group position={position} rotation={rotation}>
      <Box position={[0, 0, 0]} size={[width - 0.008, 0.74, 0.36]} material={materials.facade} />
      {width > 0.65 ? [-1, 1].map(side => (
        <group key={side}>
          <Box position={[side * width * 0.25, 0, 0.19]} size={[width * 0.5 - 0.009, 0.724, 0.028]} material={materials.facade} />
          <Box position={[side * width * 0.25, -0.345, 0.218]} size={[Math.min(0.28, width * 0.4), 0.01, 0.022]} material={materials.brass} />
        </group>
      )) : (
        <>
          <Box position={[0, 0, 0.19]} size={[width - 0.014, 0.724, 0.028]} material={materials.facade} />
          <Box position={[0, -0.345, 0.218]} size={[Math.min(0.28, width * 0.5), 0.01, 0.022]} material={materials.brass} />
        </>
      )}
    </group>
  );
}

function Oven({ position, rotation = [0, 0, 0], materials }: Omit<BaseCabinetProps, 'width' | 'variant'>) {
  return (
    <group position={position} rotation={rotation}>
      <Box position={[0, 0.49, 0]} size={[0.738, 0.76, 0.62]} material={materials.carcass} />
      <Box position={[0, 0.065, 0.22]} size={[0.71, 0.13, 0.12]} material={materials.plinth} />
      <Box position={[0, 0.77, 0.329]} size={[0.71, 0.13, 0.035]} material={materials.facade} />
      <Box position={[0, 0.46, 0.337]} size={[0.69, 0.47, 0.045]} material={materials.steel} />
      <Box position={[0, 0.445, 0.366]} size={[0.59, 0.34, 0.018]} material={materials.darkGlass} />
      <Box position={[0, 0.64, 0.39]} size={[0.46, 0.025, 0.035]} material={materials.brass} />
      {[-0.22, 0, 0.22].map(x => <Cylinder key={x} position={[x, 0.69, 0.37]} radius={0.022} height={0.028} rotation={[Math.PI / 2, 0, 0]} material={materials.darkGlass} />)}
      <Box position={[0, 0.948, 0]} size={[0.72, 0.026, 0.5]} material={materials.darkGlass} />
      {[[-0.19, -0.13], [0.19, -0.13], [-0.19, 0.13], [0.19, 0.13]].map(([x, z], index) => (
        <mesh key={index} position={[x, 0.966, z]} rotation={[-Math.PI / 2, 0, 0]} material={materials.steel}>
          <ringGeometry args={[index % 2 ? 0.075 : 0.095, index % 2 ? 0.082 : 0.103, 32]} />
        </mesh>
      ))}
    </group>
  );
}

function SinkAndFaucet({ position, rotation = [0, 0, 0], materials }: Omit<BaseCabinetProps, 'width' | 'variant'>) {
  const curve = useMemo(() => new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.23, -0.185),
    new THREE.Vector3(0, 1.36, -0.16),
    new THREE.Vector3(0, 1.36, 0.01),
    new THREE.Vector3(0, 1.2, 0.06),
  ]), []);
  return (
    <group position={position} rotation={rotation}>
      <Box position={[0, 0.955, 0]} size={[0.58, 0.045, 0.39]} material={materials.steel} />
      <Box position={[0, 0.981, 0]} size={[0.48, 0.018, 0.3]} material={materials.darkGlass} />
      <Cylinder position={[0, 1.07, -0.185]} radius={0.035} height={0.25} material={materials.brass} />
      <Cylinder position={[0, 0.968, -0.185]} radius={0.065} height={0.025} material={materials.brass} />
      <mesh material={materials.brass} castShadow><tubeGeometry args={[curve, 32, 0.018, 12, false]} /></mesh>
      <Cylinder position={[0.18, 1.01, -0.185]} radius={0.018} height={0.11} material={materials.brass} />
    </group>
  );
}

function DishwasherFront({ width, materials }: { width: number; materials: Materials }) {
  return (
    <>
      <Box position={[0, 0.49, 0]} size={[width - 0.008, 0.76, 0.62]} material={materials.carcass} />
      <Box position={[0, 0.065, 0.22]} size={[width - 0.04, 0.13, 0.12]} material={materials.plinth} />
      <Box position={[0, 0.48, 0.323]} size={[width - 0.018, 0.72, 0.035]} material={materials.steel} />
      <Box position={[0, 0.79, 0.35]} size={[width - 0.026, 0.105, 0.02]} material={materials.darkGlass} />
      <Box position={[0, 0.685, 0.37]} size={[Math.min(0.42, width * 0.68), 0.018, 0.032]} material={materials.brass} />
      {[-0.06, 0, 0.06].map(x => <Box key={x} position={[x, 0.79, 0.365]} size={[0.026, 0.008, 0.008]} material={materials.steel} />)}
    </>
  );
}

function WineCabinet({ width, materials }: { width: number; materials: Materials }) {
  const columns = Math.max(2, Math.floor(width / 0.19));
  const bottles = Array.from({ length: columns }, (_, index) => (index - (columns - 1) / 2) * 0.16);
  return (
    <>
      {[-1, 1].map(side => <Box key={side} position={[side * (width / 2 - 0.016), 0.49, 0]} size={[0.032, 0.76, 0.62]} material={materials.carcass} />)}
      <Box position={[0, 0.49, -0.292]} size={[width - 0.032, 0.76, 0.035]} material={materials.carcass} />
      <Box position={[0, 0.12, 0]} size={[width - 0.032, 0.035, 0.62]} material={materials.carcass} />
      <Box position={[0, 0.86, 0]} size={[width - 0.032, 0.035, 0.62]} material={materials.carcass} />
      <Box position={[0, 0.065, 0.22]} size={[width - 0.04, 0.13, 0.12]} material={materials.plinth} />
      {[0.25, 0.45, 0.65].map(shelf => (
        <group key={shelf}>
          <Box position={[0, shelf, 0.04]} size={[width - 0.07, 0.012, 0.48]} material={materials.steel} />
          {bottles.map(x => (
            <group key={x}>
              <Cylinder position={[x, shelf + 0.075, 0.1]} radius={0.033} height={0.13} material={materials.bottle} />
              <Cylinder position={[x, shelf + 0.15, 0.1]} radius={0.017} height={0.035} material={materials.brass} />
            </group>
          ))}
        </group>
      ))}
      {[-1, 1].map(side => <Box key={side} position={[side * (width / 2 - 0.026), 0.49, 0.335]} size={[0.025, 0.7, 0.025]} material={materials.brass} />)}
      <Box position={[0, 0.83, 0.335]} size={[width - 0.04, 0.025, 0.025]} material={materials.brass} />
      <Box position={[0, 0.15, 0.335]} size={[width - 0.04, 0.025, 0.025]} material={materials.brass} />
      <Box position={[0, 0.49, 0.344]} size={[width - 0.075, 0.655, 0.012]} material={materials.wineGlass} />
      <Box position={[width * 0.36, 0.53, 0.37]} size={[0.018, 0.22, 0.028]} material={materials.brass} />
    </>
  );
}

function OpenBase({ width, materials }: { width: number; materials: Materials }) {
  return (
    <>
      {[-1, 1].map(side => <Box key={side} position={[side * (width / 2 - 0.016), 0.49, 0]} size={[0.032, 0.76, 0.62]} material={materials.facade} />)}
      <Box position={[0, 0.49, -0.292]} size={[width - 0.032, 0.76, 0.035]} material={materials.carcass} />
      <Box position={[0, 0.12, 0]} size={[width - 0.032, 0.035, 0.62]} material={materials.facade} />
      <Box position={[0, 0.86, 0]} size={[width - 0.032, 0.035, 0.62]} material={materials.facade} />
      <Box position={[0, 0.065, 0.22]} size={[width - 0.04, 0.13, 0.12]} material={materials.plinth} />
      {[0.34, 0.58].map(y => <Box key={y} position={[0, y, 0.02]} size={[width - 0.06, 0.025, 0.56]} material={materials.facade} />)}
      <Cylinder position={[-width * 0.2, 0.43, 0.06]} radius={0.09} height={0.16} material={materials.ceramic} />
      <Cylinder position={[width * 0.18, 0.66, 0.04]} radius={0.07} height={0.12} material={materials.ceramic} />
    </>
  );
}

function MicrowaveFront({ width, materials }: { width: number; materials: Materials }) {
  return (
    <>
      <Box position={[0, 0.49, 0]} size={[width - 0.008, 0.76, 0.62]} material={materials.carcass} />
      <Box position={[0, 0.065, 0.22]} size={[width - 0.04, 0.13, 0.12]} material={materials.plinth} />
      <Box position={[0, 0.75, 0.323]} size={[width - 0.018, 0.18, 0.035]} material={materials.facade} />
      <Box position={[0, 0.42, 0.33]} size={[width - 0.025, 0.45, 0.04]} material={materials.steel} />
      <Box position={[-0.04, 0.43, 0.36]} size={[width * 0.62, 0.32, 0.018]} material={materials.darkGlass} />
      <Box position={[width * 0.34, 0.46, 0.37]} size={[0.035, 0.18, 0.018]} material={materials.brass} />
    </>
  );
}

function CoffeeBase({ width, materials }: { width: number; materials: Materials }) {
  return (
    <>
      <OpenBase width={width} materials={materials} />
      <Box position={[0, 0.72, 0.02]} size={[Math.min(0.34, width * 0.55), 0.26, 0.28]} material={materials.steel} />
      <Box position={[0, 0.72, 0.175]} size={[Math.min(0.27, width * 0.45), 0.16, 0.018]} material={materials.darkGlass} />
      <Cylinder position={[-0.07, 0.54, 0.17]} radius={0.045} height={0.08} material={materials.ceramic} />
      <Cylinder position={[0.07, 0.54, 0.17]} radius={0.045} height={0.08} material={materials.ceramic} />
    </>
  );
}

function FridgeFront({ width, materials }: { width: number; materials: Materials }) {
  return (
    <>
      <Box position={[0, 0.49, 0]} size={[width - 0.008, 0.76, 0.62]} material={materials.carcass} />
      <Box position={[0, 0.065, 0.22]} size={[width - 0.04, 0.13, 0.12]} material={materials.plinth} />
      <Box position={[0, 0.5, 0.323]} size={[width - 0.018, 0.72, 0.035]} material={materials.steel} />
      <Box position={[0, 0.82, 0.37]} size={[Math.min(0.38, width * 0.62), 0.018, 0.03]} material={materials.brass} />
      <Box position={[0, 0.18, 0.35]} size={[width - 0.05, 0.08, 0.018]} material={materials.darkGlass} />
    </>
  );
}

function LaundryFront({ width, materials }: { width: number; materials: Materials }) {
  return (
    <>
      <Box position={[0, 0.49, 0]} size={[width - 0.008, 0.76, 0.62]} material={materials.carcass} />
      <Box position={[0, 0.065, 0.22]} size={[width - 0.04, 0.13, 0.12]} material={materials.plinth} />
      <Box position={[0, 0.5, 0.323]} size={[width - 0.018, 0.72, 0.035]} material={materials.steel} />
      <Box position={[0, 0.79, 0.35]} size={[width - 0.026, 0.1, 0.02]} material={materials.darkGlass} />
      <mesh position={[0, 0.45, 0.36]} material={materials.brass}><torusGeometry args={[Math.min(0.2, width * 0.28), 0.022, 12, 32]} /></mesh>
      <Cylinder position={[0, 0.45, 0.36]} radius={Math.min(0.18, width * 0.25)} height={0.02} rotation={[Math.PI / 2, 0, 0]} material={materials.darkGlass} />
    </>
  );
}

interface ConfigurableBaseProps extends BaseCabinetProps {
  moduleType: ModuleType;
  selected: boolean;
  onSelect: () => void;
}

function ConfigurableBase({ moduleType, selected, onSelect, ...props }: ConfigurableBaseProps) {
  const { position, width, rotation = [0, 0, 0], materials, variant = 'door' } = props;
  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    if (event.delta > 5) return;
    event.stopPropagation();
    onSelect();
  };
  return (
    <group
      position={position}
      rotation={rotation}
      onClick={handleClick}
      onPointerOver={(event) => { event.stopPropagation(); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { document.body.style.cursor = ''; }}
    >
      {moduleType === 'sink' ? (
        <>
          <BaseCabinet position={[0, 0, 0]} width={width} variant="sink" materials={materials} />
          <SinkAndFaucet position={[0, 0, 0]} materials={materials} />
        </>
      ) : moduleType === 'oven' ? <Oven position={[0, 0, 0]} materials={materials} />
        : moduleType === 'open' ? <OpenBase width={width} materials={materials} />
          : moduleType === 'drawers' ? <BaseCabinet position={[0, 0, 0]} width={width} variant="drawers" materials={materials} />
            : moduleType === 'cabinet' ? <BaseCabinet position={[0, 0, 0]} width={width} variant={variant} materials={materials} />
              : moduleType === 'dishwasher' ? <DishwasherFront width={width} materials={materials} />
                : moduleType === 'wine' ? <WineCabinet width={width} materials={materials} />
                  : moduleType === 'microwave' ? <MicrowaveFront width={width} materials={materials} />
                    : moduleType === 'coffee' ? <CoffeeBase width={width} materials={materials} />
                      : moduleType === 'fridge' ? <FridgeFront width={width} materials={materials} />
                        : <LaundryFront width={width} materials={materials} />}
      {selected && <Box position={[0, 0.13, 0.36]} size={[Math.max(0.12, width - 0.08), 0.012, 0.018]} material={materials.brass} castShadow={false} />}
    </group>
  );
}

interface SlotDefinition {
  width: number;
  position: Vec3;
  rotation?: Vec3;
  variant?: CabinetVariant;
}

const backSlots: Record<string, SlotDefinition> = {
  corner: { width: 0.65, position: [-2.075, 0, -1.85] },
  sink: { width: 0.9, position: [-1.3, 0, -1.85], variant: 'double' },
  drawers: { width: 0.8, position: [-0.45, 0, -1.85], variant: 'drawers' },
  oven: { width: 0.75, position: [0.325, 0, -1.85] },
  right: { width: 0.6, position: [1, 0, -1.85] },
  end: { width: 0.85, position: [1.725, 0, -1.85], variant: 'double' },
};
const leftSlots: Record<string, SlotDefinition> = {
  returnDrawers: { width: 0.9, position: [-2.075, 0, -1.075], rotation: [0, Math.PI / 2, 0], variant: 'drawers' },
  returnDouble: { width: 0.85, position: [-2.075, 0, -0.2], rotation: [0, Math.PI / 2, 0], variant: 'double' },
  return: { width: 0.75, position: [-2.075, 0, 0.6], rotation: [0, Math.PI / 2, 0] },
  returnEnd: { width: 0.5, position: [-2.075, 0, 1.225], rotation: [0, Math.PI / 2, 0] },
};
const rightSlots: Record<string, SlotDefinition> = {
  rightDrawers: { width: 0.9, position: [2.075, 0, -1.075], rotation: [0, -Math.PI / 2, 0], variant: 'drawers' },
  rightDouble: { width: 0.85, position: [2.075, 0, -0.2], rotation: [0, -Math.PI / 2, 0], variant: 'double' },
  rightEnd: { width: 0.75, position: [2.075, 0, 0.6], rotation: [0, -Math.PI / 2, 0] },
};

export interface KitchenModelProps {
  facade: FacadeId;
  countertop: CountertopId;
  layout: KitchenLayout;
  modules: ModuleConfig;
  selectedSlot: ModuleSlotId | null;
  onSelectSlot: (slot: ModuleSlotId) => void;
}

export function KitchenModel({ facade, countertop, layout, modules, selectedSlot, onSelectSlot }: KitchenModelProps) {
  const materials = useKitchenMaterials(facade, countertop);
  const hasLeft = layout !== 'straight';
  const hasRight = layout === 'u';
  const renderSlots = (slots: Record<string, SlotDefinition>) => Object.entries(slots).map(([id, definition]) => (
    <ConfigurableBase
      key={id}
      position={definition.position}
      rotation={definition.rotation}
      width={definition.width}
      variant={definition.variant}
      moduleType={modules[id as ModuleSlotId]}
      selected={selectedSlot === id}
      onSelect={() => onSelectSlot(id as ModuleSlotId)}
      materials={materials}
    />
  ));
  return (
    <group>
      <Box position={[0, -0.055, 0]} size={[9, 0.1, 8]} material={materials.floor} castShadow={false} />
      <Box position={[0, 1.62, -2.235]} size={[8.5, 3.35, 0.09]} material={materials.wall} castShadow={false} />
      <Box position={[-2.45, 1.62, 0.4]} size={[0.09, 3.35, 5.4]} material={materials.sideWall} castShadow={false} />
      {hasRight && (
        <mesh position={[2.45, 1.62, 0.4]} rotation={[0, -Math.PI / 2, 0]} material={materials.sideWall} receiveShadow>
          <planeGeometry args={[5.4, 3.35]} />
        </mesh>
      )}
      <Box position={[0, 1.245, -2.174]} size={[4.8, 0.59, 0.024]} material={materials.backsplash} />
      {hasLeft && <Box position={[-2.394, 1.245, -0.025]} size={[0.024, 0.59, 3]} material={materials.backsplash} />}
      {hasRight && <Box position={[2.394, 1.245, -0.025]} size={[0.024, 0.59, 3]} material={materials.backsplash} />}

      {renderSlots(backSlots)}
      {hasLeft && renderSlots(leftSlots)}
      {hasRight && renderSlots(rightSlots)}
      <BaseCabinet position={[2.275, 0, -1.85]} width={0.25} materials={materials} />

      <Box position={[0, 0.923, -1.85]} size={[4.8, 0.055, 0.65]} material={materials.countertop} />
      {hasLeft && <Box position={[-2.075, 0.923, -0.025]} size={[0.65, 0.055, 3]} material={materials.countertop} />}
      {hasRight && <Box position={[2.075, 0.923, -0.025]} size={[0.65, 0.055, 3]} material={materials.countertop} />}

      <UpperCabinet position={[-1.05, 1.96, -1.985]} width={0.9} materials={materials} />
      <UpperCabinet position={[-0.2, 1.96, -1.985]} width={0.8} materials={materials} />
      <UpperCabinet position={[0.575, 1.96, -1.985]} width={0.75} materials={materials} />
      <UpperCabinet position={[1.25, 1.96, -1.985]} width={0.6} materials={materials} />
      <UpperCabinet position={[1.85, 1.96, -1.985]} width={0.6} materials={materials} />
      {hasLeft && (
        <>
          <UpperCabinet position={[-2.185, 1.96, -0.5]} width={0.8} rotation={[0, Math.PI / 2, 0]} materials={materials} />
          <UpperCabinet position={[-2.185, 1.96, 0.25]} width={0.7} rotation={[0, Math.PI / 2, 0]} materials={materials} />
          <UpperCabinet position={[-2.185, 1.96, 0.85]} width={0.6} rotation={[0, Math.PI / 2, 0]} materials={materials} />
        </>
      )}
      {hasRight && (
        <>
          <UpperCabinet position={[2.185, 1.96, -0.5]} width={0.8} rotation={[0, -Math.PI / 2, 0]} materials={materials} />
          <UpperCabinet position={[2.185, 1.96, 0.25]} width={0.7} rotation={[0, -Math.PI / 2, 0]} materials={materials} />
          <UpperCabinet position={[2.185, 1.96, 0.85]} width={0.6} rotation={[0, -Math.PI / 2, 0]} materials={materials} />
        </>
      )}

      {hasLeft && (
        <>
          <Box position={[-2.04, 0.973, 0.77]} size={[0.43, 0.032, 0.31]} material={materials.board} />
          <Cylinder position={[-2.04, 1.0, 0.77]} radius={0.09} height={0.024} material={materials.ceramic} />
        </>
      )}
      <group position={[1.68, 0.985, -1.85]}>
        <mesh material={materials.ceramic} castShadow><sphereGeometry args={[0.15, 28, 16, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52]} /></mesh>
        <Cylinder position={[0, -0.02, 0]} radius={0.065} height={0.04} material={materials.ceramic} />
      </group>
    </group>
  );
}
