import type { StagePlacement } from '../domain/stage-plot.ts'

export function formatMetres(value: number): string {
  return `${value.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} m`
}

export function describeAxis({ side, fromAxis }: StagePlacement): string {
  return side === 'axe' ? 'dans l’axe' : `${formatMetres(fromAxis)} à ${side}`
}

export function describeFront({ fromFront }: StagePlacement): string {
  return fromFront < 0 ? `${formatMetres(-fromFront)} devant le nez` : formatMetres(fromFront)
}
