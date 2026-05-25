export const LOW_LIFE_THRESHOLD = 0.20;

export function calcResharpenLife(baseLife: number, reductionPercent: number, resharpenCount: number): number {
  return baseLife - baseLife * reductionPercent * resharpenCount;
}

export function isScrap(resharpenCount: number, maxResharpen: number): boolean {
  return resharpenCount >= maxResharpen;
}

export function isLowLife(currentLife: number, baseLife: number): boolean {
  if (baseLife <= 0) return false;
  return currentLife / baseLife < LOW_LIFE_THRESHOLD;
}

export function lifePercent(currentLife: number, baseLife: number): number {
  if (baseLife <= 0) return 0;
  return Math.max(0, Math.min(100, (currentLife / baseLife) * 100));
}
