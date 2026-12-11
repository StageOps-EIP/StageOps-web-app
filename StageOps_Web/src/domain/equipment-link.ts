import type { Equipment, EquipmentStatus } from './models.ts'
import type { Cue, SceneContent, SceneObject } from './scene-models.ts'
import { ASSEMBLED_OBJECT_TYPES } from './scene-models.ts'
import { evaluateScene, sortCues } from './timeline.ts'

/**
 * Link between an element of the scene and a piece of the inventory (#33).
 * The scene only stores the `equipmentId`; the inventory stays owned by the workspace, so the
 * status is always read from the inventory that is passed in, never copied into the scene.
 */

/** Why a linked element cannot be relied on: its inventory status, or a link to nothing. */
export type EquipmentIssue = Exclude<EquipmentStatus, 'ok'> | 'missing'

export type LinkTarget = { kind: 'object' | 'light'; id: string }

export interface ConduiteAlert {
  cueId: string
  cueNumber: number
  target: LinkTarget
  targetName: string
  equipmentId: string
  /** `null` when the inventory no longer holds this id. */
  equipmentName: string | null
  issue: EquipmentIssue
}

/** People, chairs and tables are set dressing, not inventory items. */
export function canLinkObject(object: Pick<SceneObject, 'type'>): boolean {
  return !ASSEMBLED_OBJECT_TYPES.includes(object.type)
}

/** Lights are offered the lighting inventory; other elements may be any inventory item. */
export function linkableEquipment(kind: LinkTarget['kind'], equipment: Equipment[]): Equipment[] {
  const items = kind === 'light' ? equipment.filter((item) => item.category === 'light') : equipment
  return [...items].sort((a, b) => a.name.localeCompare(b.name, 'fr'))
}

/** `null` when the equipment is operational. A dangling link is reported, never ignored. */
export function equipmentIssue(equipmentId: string, equipment: Equipment[]): EquipmentIssue | null {
  const item = equipment.find((candidate) => candidate.id === equipmentId)
  if (!item) return 'missing'
  return item.status === 'ok' ? null : item.status
}

/**
 * Alerts of the cue sheet: for every cue, each linked element that is on stage at that
 * minute (visible, and lit for a light) while its equipment is not operational.
 * An element a cue switches off is not an alert: the cue does not use it.
 */
export function conduiteAlerts(
  content: Pick<SceneContent, 'objects' | 'lights' | 'timeline'>,
  equipment: Equipment[],
): ConduiteAlert[] {
  const alerts: ConduiteAlert[] = []
  for (const cue of sortCues(content.timeline.cues)) {
    const state = evaluateScene(content, cue.time)
    const used: { target: LinkTarget; name: string; equipmentId?: string }[] = [
      ...state.objects
        .filter((object) => object.visible)
        .map((object) => ({
          target: { kind: 'object' as const, id: object.id },
          name: object.name,
          equipmentId: object.equipmentId,
        })),
      ...state.lights
        .filter((light) => light.visible && light.intensity > 0)
        .map((light) => ({
          target: { kind: 'light' as const, id: light.id },
          name: light.name,
          equipmentId: light.equipmentId,
        })),
    ]
    for (const item of used) {
      if (!item.equipmentId) continue
      const issue = equipmentIssue(item.equipmentId, equipment)
      if (!issue) continue
      alerts.push(alertFor(cue, item.target, item.name, item.equipmentId, issue, equipment))
    }
  }
  return alerts
}

function alertFor(
  cue: Cue,
  target: LinkTarget,
  targetName: string,
  equipmentId: string,
  issue: EquipmentIssue,
  equipment: Equipment[],
): ConduiteAlert {
  return {
    cueId: cue.id,
    cueNumber: cue.number,
    target,
    targetName,
    equipmentId,
    equipmentName: equipment.find((item) => item.id === equipmentId)?.name ?? null,
    issue,
  }
}

export function alertsByCue(alerts: ConduiteAlert[]): Map<string, ConduiteAlert[]> {
  const byCue = new Map<string, ConduiteAlert[]>()
  for (const alert of alerts) byCue.set(alert.cueId, [...(byCue.get(alert.cueId) ?? []), alert])
  return byCue
}
