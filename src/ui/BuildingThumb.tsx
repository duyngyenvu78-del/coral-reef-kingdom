import { paintBuildingThumb, type BuildingId } from '../render/kingdom.ts';
import { Thumb } from './Thumb.tsx';

export function BuildingThumb({ id, lit }: { id: BuildingId; lit: boolean }) {
  return (
    <span className={`landmark ${lit ? 'lit' : ''}`} data-landmark={id}>
      <Thumb id={id} draw={(c, w, h) => paintBuildingThumb(c, id, w, h)} />
    </span>
  );
}
