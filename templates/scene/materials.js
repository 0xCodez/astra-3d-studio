import { Color, MeshPhysicalMaterial, MeshStandardMaterial } from 'three';

// Linear RGB. Keep the slot names stable while the modeller works in parallel.
export function createMaterials() {
  const metal = (name, rgb, roughness, metalness = 1) => new MeshStandardMaterial({
    name, color: new Color(...rgb), metalness, roughness,
  });
  return {
    brass: metal('Polished brass', [.95, .605, .22], .184),
    bronze: metal('Brushed bronze', [.48, .228, .071], .328, .92),
    silver: metal('Machined steel', [.56, .61, .64], .203),
    ink: metal('Blackened steel', [.013, .019, .021], .35, .64),
    enamel: new MeshPhysicalMaterial({
      name: 'Petrol enamel', color: new Color(.009, .093, .097),
      metalness: .26, roughness: .292, clearcoat: .68, clearcoatRoughness: .14,
    }),
  };
}
