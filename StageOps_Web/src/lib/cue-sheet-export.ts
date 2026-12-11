import type { CueSheetChange, CueSheetRow } from '../domain/cue-sheet.ts'
import type { Posture, Transition, Vector3 } from '../domain/scene-models.ts'
import { formatShowTime } from '../domain/timeline.ts'
import { serializeCsv } from './csv-export.ts'

const POSTURE_LABELS: Record<Posture, string> = {
  standing: 'debout',
  sitting: 'assis',
  lying: 'allongé',
}

/** Rounded to 2 decimals, French decimal comma. */
function num(value: number): string {
  return String(Math.round(value * 100) / 100).replace('.', ',')
}
function deg(radians: number): string {
  return `${num((radians * 180) / Math.PI)}°`
}
function point(label: string, [x, y, z]: Vector3): string {
  return `${label} X ${num(x)} · Y ${num(y)} · Z ${num(z)} m`
}

export function describeTransition(transition: Transition): string {
  if (transition.kind === 'cut') return 'Coupe'
  return transition.duration === null ? 'Progressif' : `Progressif (${num(transition.duration)} s)`
}

/** What an element does at a cue, in the order a stage manager reads it. */
export function describeChange(change: CueSheetChange): string[] {
  const values = change.values as Record<string, unknown>
  const parts: string[] = []
  if (values.visible !== undefined) parts.push(values.visible ? 'visible' : 'masqué')
  if (values.intensity !== undefined) parts.push(`intensité ${num(values.intensity as number)}`)
  if (values.temperature !== undefined) parts.push(`${num(values.temperature as number)} K`)
  if (values.color !== undefined) parts.push(`couleur ${values.color as string}`)
  if (values.angle !== undefined) parts.push(`angle ${deg(values.angle as number)}`)
  if (values.posture !== undefined) parts.push(POSTURE_LABELS[values.posture as Posture])
  if (values.position !== undefined) parts.push(point('position', values.position as Vector3))
  if (values.targetPosition !== undefined)
    parts.push(point('cible', values.targetPosition as Vector3))
  if (values.rotation !== undefined) {
    const [x, y, z] = values.rotation as Vector3
    parts.push(
      x === 0 && z === 0 ? `orientation ${deg(y)}` : `rotation ${deg(x)} · ${deg(y)} · ${deg(z)}`,
    )
  }
  return parts
}

const KIND_LABELS = { object: 'Objet', light: 'Lumière' } as const

/**
 * One CSV line per change, so the sheet can be filtered by element in a spreadsheet; a cue
 * without any change still appears, with empty element columns. Escaping and the formula
 * guard come from the shared `serializeCsv` used by the inventory and incident exports.
 */
export function buildCueSheetCsv(sheet: readonly CueSheetRow[]): string {
  const rows = sheet.flatMap(({ cue, changes }) => {
    const head = [cue.number, formatShowTime(cue.time), cue.label, cue.note]
    if (changes.length === 0) return [[...head, '', '', '', '']]
    return changes.map((change) => [
      ...head,
      change.targetName,
      KIND_LABELS[change.target.kind],
      describeChange(change).join(', '),
      describeTransition(change.transition),
    ])
  })
  return serializeCsv(
    ['N° cue', 'Minute', 'Libellé', 'Note', 'Élément', 'Type', 'Changement', 'Transition'],
    rows,
  )
}
