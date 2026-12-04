'use client';

import { ContactShadows, Environment, Lightformer, Line, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  CanvasTexture,
  DoubleSide,
  RepeatWrapping,
  SRGBColorSpace,
  type LineBasicMaterial,
  type MeshBasicMaterial,
  type SpriteMaterial,
} from 'three';
import { PANELS, type Slat } from '../rules';

export type CameraView = 'corner' | 'front' | 'top';
type SideId = 'back' | 'left' | 'right' | 'front';

export interface SceneSide {
  id: SideId;
  look: 'screen' | 'panels' | 'solid' | 'glass' | 'doors' | null;
  slats: Slat[];
}

export interface SceneProps {
  width: number;
  depth: number;
  wallMounted: boolean;
  sides: SceneSide[];
  led: boolean;
  heaters: number;
  evening: boolean;
  louvreAngle: number;
  view: CameraView;
  viewKey: number;
  photoMode: boolean;
  onCanvas: (canvas: HTMLCanvasElement) => void;
  studio?: boolean;
  highlight?: SideId | null;
  names?: Partial<Record<SideId, string>>;
}

const ALUMINIUM = '#6A6D73';
const POST = 0.14;
const HEIGHT = 2.42;
const BEAM = 0.24;
const LIGHT = '#FFCB85';
const PURPLE = '#7C3AED';
const RAIL = 0.06;

export const lookOf = (name: string, kind: string): SceneSide['look'] => {
  if (kind === PANELS) return 'panels';
  const lower = name.toLowerCase();
  if (lower.includes('wind')) return 'screen';
  if (lower.includes('glass')) return 'glass';
  if (lower.includes('door')) return 'doors';
  return 'solid';
};

type Vec = [number, number, number];

function Metal({
  size,
  position,
  rotation,
  colour = ALUMINIUM,
}: {
  size: Vec;
  position: Vec;
  rotation?: Vec;
  colour?: string;
}) {
  return (
    <mesh position={position} rotation={rotation} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={colour} roughness={0.5} metalness={0.15} envMapIntensity={1} />
    </mesh>
  );
}

function Sheet({
  size,
  position,
  colour,
  opacity,
}: {
  size: Vec;
  position: Vec;
  colour: string;
  opacity: number;
}) {
  return (
    <mesh position={position} receiveShadow castShadow={opacity > 0.6}>
      <boxGeometry args={size} />
      <meshStandardMaterial
        color={colour}
        roughness={0.9}
        transparent={opacity < 1}
        opacity={opacity}
        side={DoubleSide}
        depthWrite={opacity >= 1}
      />
    </mesh>
  );
}

const postSpots = (width: number, depth: number, wallMounted: boolean) => {
  const xs =
    width > 4.5
      ? [-width / 2 + POST / 2, 0, width / 2 - POST / 2]
      : [-width / 2 + POST / 2, width / 2 - POST / 2];
  const zs = wallMounted ? [depth / 2 - POST / 2] : [-depth / 2 + POST / 2, depth / 2 - POST / 2];
  return xs.flatMap((x) => zs.map((z) => [x, z] as const));
};

function Frame({
  width,
  depth,
  wallMounted,
}: {
  width: number;
  depth: number;
  wallMounted: boolean;
}) {
  const top = HEIGHT + BEAM / 2;
  return (
    <group>
      {postSpots(width, depth, wallMounted).map(([x, z]) => (
        <group key={`${x}:${z}`}>
          <Metal size={[POST, HEIGHT + BEAM, POST]} position={[x, (HEIGHT + BEAM) / 2, z]} />
          <Metal size={[POST + 0.1, 0.025, POST + 0.1]} position={[x, 0.0125, z]} />
        </group>
      ))}
      {[-1, 1].map((s) => (
        <Metal
          key={`x${s}`}
          size={[width, BEAM, POST]}
          position={[0, top, s * (depth / 2 - POST / 2)]}
        />
      ))}
      {[-1, 1].map((s) => (
        <Metal
          key={`z${s}`}
          size={[POST, BEAM, depth]}
          position={[s * (width / 2 - POST / 2), top, 0]}
        />
      ))}
    </group>
  );
}

function Roof({ width, depth, angle }: { width: number; depth: number; angle: number }) {
  const gap = 0.16;
  const span = width - POST * 2;
  const count = Math.floor(span / gap);
  return (
    <group>
      {Array.from({ length: count }, (_, i) => (
        <Metal
          key={i}
          size={[0.15, 0.025, depth - POST * 2]}
          position={[-span / 2 + gap / 2 + i * gap, HEIGHT + BEAM * 0.55, 0]}
          rotation={[0, 0, (angle * Math.PI) / 180]}
          colour="#5F6268"
        />
      ))}
    </group>
  );
}

// Where a side sits: its length, which way it runs and how far out from the middle it is.
const sidePlace = (id: SideId, width: number, depth: number) => {
  const across = id === 'back' || id === 'front';
  const sign = id === 'back' || id === 'left' ? -1 : 1;
  const length = (across ? width : depth) - POST * 2;
  const out = across ? depth / 2 - POST / 2 : width / 2 - POST / 2;
  const at = (t: number, y: number, push = 0): Vec =>
    across ? [t, y, sign * (out + push)] : [sign * (out + push), y, t];
  const box = (l: number, h: number, thick: number): Vec =>
    across ? [l, h, thick] : [thick, h, l];
  return { length, at, box };
};

function Panels({ side, width, depth }: { side: SceneSide; width: number; depth: number }) {
  const { length, at, box } = sidePlace(side.id, width, depth);
  const count = side.slats.length || 3;
  const bay = length / count;
  const bottom = 0.08;
  const top = HEIGHT - 0.02;
  const tall = top - bottom;
  return (
    <group>
      <Metal size={box(length, RAIL, 0.05)} position={at(0, top - RAIL / 2)} />
      <Metal size={box(length, RAIL, 0.05)} position={at(0, bottom + RAIL / 2)} />
      {Array.from({ length: count - 1 }, (_, m) => (
        <Metal
          key={`m${m}`}
          size={box(RAIL, tall, 0.06)}
          position={at(-length / 2 + bay * (m + 1), bottom + tall / 2)}
        />
      ))}
      {(side.slats.length ? side.slats : Array<Slat>(count).fill('horizontal')).map((slat, m) => {
        const centre = -length / 2 + bay * (m + 0.5);
        const inner = bay - RAIL;
        if (slat === 'horizontal') {
          const rows = Math.floor((tall - RAIL * 2) / 0.1);
          return Array.from({ length: rows }, (_, k) => (
            <Metal
              key={`${m}-${k}`}
              size={box(inner, 0.075, 0.025)}
              position={at(centre, bottom + RAIL + 0.05 + k * 0.1)}
            />
          ));
        }
        const columns = Math.floor(inner / 0.085);
        return Array.from({ length: columns }, (_, k) => (
          <Metal
            key={`${m}-${k}`}
            size={box(0.055, tall - RAIL * 2, 0.025)}
            position={at(centre - inner / 2 + 0.0425 + k * 0.085, bottom + tall / 2)}
          />
        ));
      })}
    </group>
  );
}

function WindScreen({ side, width, depth }: { side: SceneSide; width: number; depth: number }) {
  const { length, at, box } = sidePlace(side.id, width, depth);
  const drop = HEIGHT - 0.14;
  return (
    <group>
      <Metal size={box(length, 0.13, 0.13)} position={at(0, HEIGHT - 0.065)} />
      {[-1, 1].map((s) => (
        <Metal
          key={s}
          size={box(0.04, drop, 0.05)}
          position={at((s * (length - 0.04)) / 2, drop / 2)}
        />
      ))}
      <Metal size={box(length - 0.08, 0.05, 0.045)} position={at(0, 0.06)} />
      <Sheet
        size={box(length - 0.08, drop - 0.08, 0.004)}
        position={at(0, 0.08 + (drop - 0.08) / 2)}
        colour="#565A62"
        opacity={0.5}
      />
    </group>
  );
}

function SideFill({ side, width, depth }: { side: SceneSide; width: number; depth: number }) {
  if (!side.look) return null;
  if (side.look === 'panels') return <Panels side={side} width={width} depth={depth} />;
  if (side.look === 'screen') return <WindScreen side={side} width={width} depth={depth} />;
  const { length, at, box } = sidePlace(side.id, width, depth);
  const looks = {
    glass: { colour: '#BFDDE8', opacity: 0.35 },
    doors: { colour: '#94663F', opacity: 1 },
    solid: { colour: '#4A514D', opacity: 1 },
  } as const;
  const { colour, opacity } = looks[side.look];
  return (
    <Sheet
      size={box(length, HEIGHT - 0.05, 0.03)}
      position={at(0, HEIGHT / 2)}
      colour={colour}
      opacity={opacity}
    />
  );
}

// A purple outline round the side being chosen, fading in and out.
function Highlight({ id, width, depth }: { id: SideId; width: number; depth: number }) {
  const { length, at, box } = sidePlace(id, width, depth);
  const line = useRef<{ material: LineBasicMaterial } | null>(null);
  const fill = useRef<MeshBasicMaterial>(null);
  const half = length / 2 + POST / 2;
  const points = [
    at(-half, 0.02, 0.1),
    at(half, 0.02, 0.1),
    at(half, HEIGHT + BEAM, 0.1),
    at(-half, HEIGHT + BEAM, 0.1),
    at(-half, 0.02, 0.1),
  ];
  useFrame(({ clock }) => {
    const wave = (Math.cos((clock.elapsedTime * Math.PI * 2) / 1.4) + 1) / 2;
    if (line.current) line.current.material.opacity = 0.35 + 0.65 * wave;
    if (fill.current) fill.current.opacity = 0.03 + 0.12 * wave;
  });
  return (
    <group renderOrder={10}>
      <Line
        ref={line as never}
        points={points}
        color={PURPLE}
        lineWidth={6}
        transparent
        depthTest={false}
      />
      <mesh position={at(0, (HEIGHT + BEAM) / 2, 0.1)} renderOrder={9}>
        <boxGeometry args={box(length + POST, HEIGHT + BEAM, 0.001)} />
        <meshBasicMaterial
          ref={fill}
          color={PURPLE}
          transparent
          opacity={0.1}
          depthTest={false}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

function Glow({ soft }: { soft: boolean }) {
  return soft ? (
    <meshBasicMaterial
      color="#FFA94D"
      transparent
      opacity={0.3}
      blending={AdditiveBlending}
      depthWrite={false}
      toneMapped={false}
    />
  ) : (
    <meshBasicMaterial color={LIGHT} toneMapped={false} />
  );
}

function tagTexture(text: string, active: boolean) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  const font = '600 44px system-ui, -apple-system, "Segoe UI", sans-serif';
  if (context) context.font = font;
  const width = Math.ceil((context?.measureText(text).width ?? 120) + 56);
  canvas.width = width;
  canvas.height = 80;
  if (context) {
    context.font = font;
    context.fillStyle = active ? PURPLE : 'rgba(255,255,255,0.94)';
    context.beginPath();
    context.roundRect(2, 2, width - 4, 76, 38);
    context.fill();
    context.fillStyle = active ? '#FFFFFF' : '#222222';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, width / 2, 42);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return { texture, aspect: width / 80 };
}

// A name tag on the ground just outside a side. Tags on sides turned away from the camera fade,
// so they never read as belonging to the side in front of them.
function SideTag({
  id,
  name,
  active,
  width,
  depth,
}: {
  id: SideId;
  name: string;
  active: boolean;
  width: number;
  depth: number;
}) {
  const { at } = sidePlace(id, width, depth);
  const spot = at(0, 0.05, 0.75);
  const [outX, , outZ] = at(0, 0, 1);
  const [baseX, , baseZ] = at(0, 0, 0);
  const material = useRef<SpriteMaterial>(null);
  const { texture, aspect } = useMemo(() => tagTexture(name, active), [name, active]);
  useEffect(() => () => texture.dispose(), [texture]);
  useFrame(({ camera }) => {
    if (!material.current) return;
    const toward =
      (camera.position.x - spot[0]) * (outX - baseX) +
      (camera.position.z - spot[2]) * (outZ - baseZ);
    material.current.opacity = toward > 0 || active ? 1 : 0.35;
  });
  const tall = 0.036;
  return (
    <sprite position={spot} scale={[tall * aspect, tall, 1]} renderOrder={20}>
      <spriteMaterial
        ref={material}
        map={texture}
        transparent
        depthTest={false}
        sizeAttenuation={false}
        toneMapped={false}
      />
    </sprite>
  );
}

function Lights({ width, depth, evening }: { width: number; depth: number; evening: boolean }) {
  const y = HEIGHT - 0.012;
  return (
    <group>
      {[-1, 1].flatMap((s) =>
        [0.025, 0.09].map((thick) => (
          <mesh key={`x${s}${thick}`} position={[0, y, s * (depth / 2 - POST - 0.01)]}>
            <boxGeometry args={[width - POST * 2, thick * 0.7, thick]} />
            <Glow soft={thick > 0.05} />
          </mesh>
        )),
      )}
      {[-1, 1].flatMap((s) =>
        [0.025, 0.09].map((thick) => (
          <mesh key={`z${s}${thick}`} position={[s * (width / 2 - POST - 0.01), y, 0]}>
            <boxGeometry args={[thick, thick * 0.7, depth - POST * 2]} />
            <Glow soft={thick > 0.05} />
          </mesh>
        )),
      )}
      <pointLight
        position={[0, HEIGHT - 0.15, 0]}
        intensity={evening ? 6 : 1.2}
        distance={evening ? 7 : 3.5}
        decay={2}
        color={LIGHT}
      />
    </group>
  );
}

function Heaters({
  count,
  width,
  depth,
  evening,
}: {
  count: number;
  width: number;
  depth: number;
  evening: boolean;
}) {
  const shown = Math.min(count, 6);
  return (
    <group>
      {Array.from({ length: shown }, (_, i) => (
        <group
          key={i}
          position={[
            -width / 2 + (width * (i + 0.5)) / shown,
            HEIGHT - 0.12,
            -depth / 2 + POST + 0.06,
          ]}
        >
          <mesh rotation={[0.5, 0, 0]}>
            <boxGeometry args={[0.6, 0.12, 0.08]} />
            <meshStandardMaterial
              color="#2A2A2A"
              emissive="#FF5A1F"
              emissiveIntensity={evening ? 1.2 : 0.1}
            />
          </mesh>
          {evening && (
            <pointLight position={[0, -0.4, 0.4]} intensity={2} distance={3} color="#FF8A4C" />
          )}
        </group>
      ))}
    </group>
  );
}

function paving() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const context = canvas.getContext('2d');
  if (context) {
    context.fillStyle = '#C9C1B4';
    context.fillRect(0, 0, 512, 512);
    for (const [x, y] of [
      [0, 0],
      [256, 0],
      [0, 256],
      [256, 256],
    ] as const) {
      context.fillStyle = '#E3DDD2';
      context.fillRect(x + 3, y + 3, 250, 250);
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function Garden({ width, depth, evening }: { width: number; depth: number; evening: boolean }) {
  const w = width + 1.6;
  const d = depth + 1.6;
  const texture = useMemo(() => {
    const made = paving();
    made.repeat.set(w / 1.2, d / 1.2);
    return made;
  }, [w, d]);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]} receiveShadow>
        <planeGeometry args={[w, d]} />
        <meshStandardMaterial map={texture} roughness={0.85} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[14, 64]} />
        <meshStandardMaterial color={evening ? '#4E5C44' : '#A7BF8C'} roughness={1} />
      </mesh>
    </group>
  );
}

// The studio floor: only shadows are drawn, over the backdrop behind the canvas.
function StudioFloor({ width, depth }: { width: number; depth: number }) {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <shadowMaterial opacity={0.035} />
      </mesh>
      <ContactShadows
        position={[0, 0.002, 0]}
        scale={Math.max(width, depth) * 2.2}
        far={HEIGHT}
        blur={2.6}
        opacity={0.5}
        resolution={512}
        color="#2B3340"
      />
    </group>
  );
}

function StudioLight() {
  return (
    <Environment resolution={256} frames={1}>
      <Lightformer
        intensity={1.6}
        position={[0, 7, 0]}
        rotation-x={Math.PI / 2}
        scale={[12, 12, 1]}
      />
      <Lightformer
        intensity={1.1}
        color="#E4EBF4"
        position={[-7, 2.5, 3]}
        rotation-y={Math.PI / 2}
        scale={[10, 4, 1]}
      />
      <Lightformer
        intensity={0.7}
        position={[7, 2.5, -2]}
        rotation-y={-Math.PI / 2}
        scale={[10, 4, 1]}
      />
      <Lightformer intensity={0.9} color="#C8D2DE" position={[0, 1.5, 9]} scale={[14, 5, 1]} />
    </Environment>
  );
}

function HouseWall({ width, depth }: { width: number; depth: number }) {
  return (
    <Sheet
      size={[width + 4, 3.4, 0.3]}
      position={[0, 1.7, -depth / 2 - 0.15]}
      colour="#B8846A"
      opacity={1}
    />
  );
}

const cameraFor = (view: CameraView, width: number, depth: number, studio: boolean): Vec => {
  if (view === 'front') return [0, 2.1, depth / 2 + 6.2];
  if (view === 'top') return [0, width + depth + 4, 0.001];
  return studio
    ? [width * 0.62 + 2.9, 1.6, depth * 0.8 + 5.3]
    : [width * 0.95 + 3.4, 4.2, depth * 0.95 + 4.6];
};

function CameraRig({
  view,
  viewKey,
  width,
  depth,
  studio,
}: {
  view: CameraView;
  viewKey: number;
  width: number;
  depth: number;
  studio: boolean;
}) {
  const { camera, controls } = useThree();
  useEffect(() => {
    camera.position.set(...cameraFor(view, width, depth, studio));
    const orbit = controls as unknown as {
      target: { set: (x: number, y: number, z: number) => void };
      update: () => void;
    } | null;
    orbit?.target.set(0, view === 'top' ? 0 : studio ? 1.25 : 1, 0);
    orbit?.update();
  }, [view, viewKey, width, depth, studio, camera, controls]);
  return null;
}

function CanvasHandle({ onCanvas }: { onCanvas: (canvas: HTMLCanvasElement) => void }) {
  const { gl } = useThree();
  useEffect(() => onCanvas(gl.domElement), [gl, onCanvas]);
  return null;
}

// Tolu's design: the pergola in 3D, turned and zoomed with a finger or mouse. In the studio it
// is lit and shown like the studio photos, on a plain backdrop.
export default function PergolaScene3D(props: SceneProps) {
  const {
    width,
    depth,
    wallMounted,
    sides,
    led,
    heaters,
    evening,
    louvreAngle,
    view,
    viewKey,
    photoMode,
    onCanvas,
    studio = false,
    highlight = null,
    names,
  } = props;
  const sky = evening ? '#2B2F4A' : '#EEF1F2';
  const plain = studio || photoMode;
  return (
    <Canvas
      shadows="soft"
      dpr={[1, 2]}
      camera={{ position: cameraFor(view, width, depth, studio), fov: studio ? 34 : 40 }}
      gl={{ alpha: true, preserveDrawingBuffer: true, antialias: true }}
    >
      {!plain && <color attach="background" args={[sky]} />}
      {!plain && <fog attach="fog" args={[sky, 14, 30]} />}
      {studio ? (
        <>
          <StudioLight />
          <hemisphereLight args={['#F2F5FA', '#B9C0C9', 1.4]} />
          <directionalLight
            position={[-1.5, 12, 3]}
            intensity={1.1}
            color="#FFFFFF"
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-camera-left={-8}
            shadow-camera-right={8}
            shadow-camera-top={8}
            shadow-camera-bottom={-8}
            shadow-bias={-0.0004}
            shadow-radius={8}
          />
          <StudioFloor width={width} depth={depth} />
        </>
      ) : (
        <>
          <hemisphereLight
            args={[
              evening ? '#56608F' : '#FFFFFF',
              evening ? '#1B2018' : '#B9C7A6',
              evening ? 0.7 : 1.1,
            ]}
          />
          <directionalLight
            position={[5, 9, 6]}
            intensity={evening ? 0.45 : 2.2}
            color={evening ? '#9AA6D8' : '#FFF6E8'}
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-camera-left={-9}
            shadow-camera-right={9}
            shadow-camera-top={9}
            shadow-camera-bottom={-9}
            shadow-bias={-0.0004}
          />
          {photoMode ? (
            <StudioFloor width={width} depth={depth} />
          ) : (
            <Garden width={width} depth={depth} evening={evening} />
          )}
        </>
      )}
      {wallMounted && <HouseWall width={width} depth={depth} />}
      <Frame width={width} depth={depth} wallMounted={wallMounted} />
      {view !== 'top' && <Roof width={width} depth={depth} angle={louvreAngle} />}
      {sides.map((side) => (
        <SideFill key={side.id} side={side} width={width} depth={depth} />
      ))}
      {highlight && <Highlight id={highlight} width={width} depth={depth} />}
      {names &&
        (Object.keys(names) as SideId[]).map((id) => (
          <SideTag
            key={id}
            id={id}
            name={names[id] ?? id}
            active={id === highlight}
            width={width}
            depth={depth}
          />
        ))}
      {led && <Lights width={width} depth={depth} evening={evening} />}
      {heaters > 0 && <Heaters count={heaters} width={width} depth={depth} evening={evening} />}
      <OrbitControls
        makeDefault
        enableDamping
        target={[0, studio ? 1.25 : 1, 0]}
        minDistance={3}
        maxDistance={22}
        maxPolarAngle={Math.PI / 2 - 0.05}
      />
      <CameraRig view={view} viewKey={viewKey} width={width} depth={depth} studio={studio} />
      <CanvasHandle onCanvas={onCanvas} />
    </Canvas>
  );
}
