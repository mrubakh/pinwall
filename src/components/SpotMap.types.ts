import type { LatLng } from '../lib/geo';
import type { Spot } from '../lib/types';

export type SpotMapProps = {
  spots: Spot[];
  selectedId?: string;
  onSelect?: (id: string) => void;
  user?: LatLng;
  /** Change this object to move the map. */
  focus?: { center: LatLng; zoom: number; key: number };
  route?: { start: LatLng; stops: LatLng[] };
  onMoveEnd?: (center: LatLng) => void;
};
