import { STAGE_DEPTH, type SceneContent, type Vector3 } from './scene-models.ts'
import { evaluateScene, sortCues } from './timeline.ts'

/**
 * Stage plan as used to tape the floor and hang the rig: every element is located from the
 * centre line (jardin / cour, seen from the house) and from the front edge (nez de scène).
 * The audience is towards +z; jardin is towards -x.
 */

/** Below this distance (m) an element is considered on the centre line, or not moved. */
const TOLERANCE = 0.05

export interface StagePlacement {
  side: 'jardin' | 'cour' | 'axe'
  /** Metres from the centre line. */
  fromAxis: number
  /** Metres upstage of the front edge; negative when in front of it (in the house). */
  fromFront: number
}

export interface PlotMark {
  /** Number written on the plan: "1", "2"… for the floor, "P1", "P2"… for projectors. */
  mark: string
  kind: 'object' | 'light'
  id: string
  name: string
  equipmentId?: string
  position: Vector3
  placement: StagePlacement
  /** Footprint on the floor, in metres, and its rotation in radians. */
  width: number
  depth: number
  rotation: number
  round: boolean
  /** Where it was at the previous cue, when it has moved since. */
  movedFrom?: Vector3
  /** Was not on stage at the previous cue. */
  entering: boolean
}

export interface StagePlot {
  marks: PlotMark[]
  /** Names of the elements which leave the stage at this cue. */
  leaving: string[]
}

export function stagePlacement([x, , z]: Vector3): StagePlacement {
  const side = Math.abs(x) < TOLERANCE ? 'axe' : x < 0 ? 'jardin' : 'cour'
  return { side, fromAxis: Math.abs(x), fromFront: STAGE_DEPTH / 2 - z }
}

type PlotContent = Pick<SceneContent, 'objects' | 'lights' | 'timeline'>

/**
 * The plan at a cue, compared with the cue before it (the base set-up for the first one).
 * With no cue, the base set-up. Numbers stay the same from one cue to the next.
 */
export function buildStagePlot(content: PlotContent, cueId: string | null): StagePlot {
  const cues = sortCues(content.timeline.cues)
  const index = cues.findIndex((cue) => cue.id === cueId)
  const base = { objects: content.objects, lights: content.lights }
  const now = index < 0 ? base : evaluateScene(content, cues[index].time)
  const before = index <= 0 ? base : evaluateScene(content, cues[index - 1].time)
  const previous = new Map([...before.objects, ...before.lights].map((item) => [item.id, item]))

  const marks: PlotMark[] = []
  const leaving: string[] = []
  const change = (id: string, position: Vector3) => {
    const old = previous.get(id)
    if (index < 0 || !old) return { entering: false }
    if (!old.visible) return { entering: true }
    const moved = Math.hypot(position[0] - old.position[0], position[2] - old.position[2])
    return { entering: false, ...(moved > TOLERANCE ? { movedFrom: old.position } : {}) }
  }

  now.objects.forEach((object, order) => {
    if (!object.visible) {
      if (index >= 0 && previous.get(object.id)?.visible) leaving.push(object.name)
      return
    }
    const flat = object.type === 'plane'
    marks.push({
      mark: String(order + 1),
      kind: 'object',
      id: object.id,
      name: object.name,
      equipmentId: object.equipmentId,
      position: object.position,
      placement: stagePlacement(object.position),
      width: object.geometry.width * object.scale[0],
      depth: flat
        ? object.geometry.height * object.scale[1]
        : object.geometry.depth * object.scale[2],
      rotation: flat ? object.rotation[2] : object.rotation[1],
      round: object.type === 'cylinder' || object.type === 'person',
      ...change(object.id, object.position),
    })
  })

  // A directional light is an ambience setting, not a fixture to hang. A projector switched
  // off stays on the plan: it is still hung.
  now.lights
    .filter((light) => light.type !== 'directional')
    .forEach((light, order) => {
      if (!light.visible) return
      marks.push({
        mark: `P${order + 1}`,
        kind: 'light',
        id: light.id,
        name: light.name,
        equipmentId: light.equipmentId,
        position: light.position,
        placement: stagePlacement(light.position),
        width: 0.5,
        depth: 0.5,
        rotation: 0,
        round: true,
        entering: false,
      })
    })

  return { marks, leaving }
}
