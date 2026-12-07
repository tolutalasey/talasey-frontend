import { PANELS, type Slat } from '../rules';

export type CameraView = 'corner' | 'front' | 'top';
export type SideId = 'back' | 'left' | 'right' | 'front';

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

export const lookOf = (name: string, kind: string): SceneSide['look'] => {
  if (kind === PANELS) return 'panels';
  const lower = name.toLowerCase();
  if (lower.includes('wind')) return 'screen';
  if (lower.includes('glass')) return 'glass';
  if (lower.includes('door')) return 'doors';
  return 'solid';
};
