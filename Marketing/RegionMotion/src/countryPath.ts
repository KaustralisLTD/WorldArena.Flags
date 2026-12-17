import world from './weekly/world.json';

type Rings = number[][][];
function isPolygon(coordinates: Rings | Rings[]): coordinates is Rings {
  return typeof coordinates[0]?.[0]?.[0] === 'number';
}

const shapes = new Map(world.map(({code, coordinates}) => [
  code, isPolygon(coordinates) ? coordinates : coordinates.flat(),
]));

export function countryPath(code: string, bounds: number[], height = 600) {
  const [west, south, east, north] = bounds;
  const rings = shapes.get(code);
  if (!rings) return '';
  return rings.map(ring => ring.map(([lon, lat], index) => {
    const x = ((lon - west) / (east - west) * 880).toFixed(1);
    const y = ((north - lat) / (north - south) * height).toFixed(1);
    return `${index ? 'L' : 'M'}${x},${y}`;
  }).join(' ') + 'Z').join(' ');
}
