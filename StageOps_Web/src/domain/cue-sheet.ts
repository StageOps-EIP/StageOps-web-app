import type { Cue, Keyframe, SceneContent, Transition } from './scene-models.ts'
import { sortCues } from './timeline.ts'

/**
 * The cue sheet as a stage manager reads it on paper (#32): one row per cue, with what each
 * element does at that cue. Pure data; wording and file formats live in `lib/cue-sheet-export`.
 */

export interface CueSheetChange {
  target: { kind: 'object' | 'light'; id: string }
  targetName: string
  transition: Transition
  values: Keyframe['values']
}

export interface CueSheetRow {
  cue: Cue
  changes: CueSheetChange[]
}

/** Shown when a keyframe points at an element that no longer exists (should not happen). */
export const UNKNOWN_ELEMENT_NAME = 'Élément supprimé'

export function buildCueSheet(
  content: Pick<SceneContent, 'objects' | 'lights' | 'timeline'>,
): CueSheetRow[] {
  const names = new Map<string, string>()
  const order = new Map<string, number>()
  for (const [index, item] of [...content.objects, ...content.lights].entries()) {
    const key = item.id
    names.set(key, item.name)
    order.set(key, index)
  }
  const nameOf = (frame: Keyframe) => names.get(frame.targetId) ?? UNKNOWN_ELEMENT_NAME
  return sortCues(content.timeline.cues).map((cue) => ({
    cue,
    changes: content.timeline.keyframes
      .filter((frame) => frame.cueId === cue.id)
      .sort(
        (a, b) =>
          (order.get(a.targetId) ?? Infinity) - (order.get(b.targetId) ?? Infinity) ||
          a.targetKind.localeCompare(b.targetKind),
      )
      .map((frame) => ({
        target: { kind: frame.targetKind, id: frame.targetId },
        targetName: nameOf(frame),
        transition: frame.transition,
        values: frame.values,
      })),
  }))
}
