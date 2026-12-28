import type { WallpaperPreset } from '../../types/workspace';

// A local approximation for uploads. The five shipped photos have authored light rigs.
export function inferLighting(rgba: Uint8ClampedArray): WallpaperPreset['id'] {
  let red = 0;
  let green = 0;
  let blue = 0;
  let weight = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    const alpha = rgba[i + 3] / 255;
    red += rgba[i] * alpha;
    green += rgba[i + 1] * alpha;
    blue += rgba[i + 2] * alpha;
    weight += alpha;
  }
  if (!weight) return 'alpine_morning';
  const luma = (0.21 * red + 0.72 * green + 0.07 * blue) / weight;
  if (luma < 72 || blue > red + weight * 20) return 'nordic_snow';
  if (green > red * 1.06 && green > blue * 1.05) return 'kyoto_rain';
  if (red > blue + weight * 42 && red > green * 1.09) return 'coastal_sunset';
  if (luma > 172 || (luma > 125 && blue >= red) || (red > green && blue > green)) return 'sakura_lake';
  return 'alpine_morning';
}
