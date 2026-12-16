import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  alertsByCue,
  canLinkObject,
  conduiteAlerts,
  equipmentIssue,
  linkableEquipment,
} from '../src/domain/equipment-link.ts'
import type { Equipment, EquipmentStatus } from '../src/domain/models.ts'
import {
  createSceneLight,
  createSceneObject,
  type Cue,
  type Keyframe,
  type SceneContent,
} from '../src/domain/scene-models.ts'
import { createDefaultScene } from '../src/domain/scene-models.ts'

const item = (
  id: string,
  status: EquipmentStatus,
  category: Equipment['category'] = 'light',
): Equipment => ({
  id,
  name: `Matériel ${id}`,
  qrCode: id,
  category,
  status,
  location: 'Grill',
})
const cue = (id: string, time: number, number: number): Cue => ({
  id,
  number,
  time,
  label: id,
  note: '',
})
const lightKey = (cueId: string, intensity: number): Keyframe => ({
  cueId,
  targetKind: 'light',
  targetId: 'spot',
  transition: { kind: 'cut' },
  values: { intensity },
})

function show(
  equipmentId: string | undefined,
  keyframes: Keyframe[] = [],
  cues = [cue('q1', 10, 1)],
): SceneContent {
  return {
    ...createDefaultScene(),
    objects: [],
    lights: [{ ...createSceneLight('spot', 'spot'), name: 'Découpe 3', equipmentId }],
    timeline: { cues, keyframes },
  }
}

test('operational equipment raises no issue, other states and dangling links do', () => {
  const inventory = [
    item('ok', 'ok'),
    item('chk', 'to-check'),
    item('hs', 'hs'),
    item('rep', 'repair'),
  ]
  assert.equal(equipmentIssue('ok', inventory), null)
  assert.equal(equipmentIssue('chk', inventory), 'to-check')
  assert.equal(equipmentIssue('hs', inventory), 'hs')
  assert.equal(equipmentIssue('rep', inventory), 'repair')
  assert.equal(equipmentIssue('deleted', inventory), 'missing')
})

test('a cue that uses a light whose equipment is out of order raises an alert', () => {
  const alerts = conduiteAlerts(show('hs', [lightKey('q1', 5)]), [item('hs', 'hs')])
  assert.deepEqual(alerts, [
    {
      cueId: 'q1',
      cueNumber: 1,
      target: { kind: 'light', id: 'spot' },
      targetName: 'Découpe 3',
      equipmentId: 'hs',
      equipmentName: 'Matériel hs',
      issue: 'hs',
    },
  ])
})

test('every non operational state alerts, an operational one does not', () => {
  for (const status of ['to-check', 'hs', 'repair'] as const) {
    const alerts = conduiteAlerts(show('e', [lightKey('q1', 5)]), [item('e', status)])
    assert.equal(alerts.length, 1)
    assert.equal(alerts[0].issue, status)
  }
  assert.deepEqual(conduiteAlerts(show('e', [lightKey('q1', 5)]), [item('e', 'ok')]), [])
})

test('a cue that switches the light off does not use it', () => {
  const content = show(
    'hs',
    [lightKey('q1', 5), lightKey('q2', 0)],
    [cue('q1', 10, 1), cue('q2', 20, 2)],
  )
  const alerts = conduiteAlerts(content, [item('hs', 'hs')])
  assert.deepEqual(
    alerts.map((alert) => alert.cueId),
    ['q1'],
  )
})

test('a light that stays on is reported again at every later cue', () => {
  const content = show('hs', [lightKey('q1', 5)], [cue('q1', 10, 1), cue('q2', 20, 2)])
  const alerts = conduiteAlerts(content, [item('hs', 'hs')])
  assert.deepEqual(
    alerts.map((alert) => alert.cueId),
    ['q1', 'q2'],
  )
  assert.equal(alertsByCue(alerts).get('q2')?.length, 1)
})

test('a hidden light and an unlinked light never alert', () => {
  const hidden = show('hs', [lightKey('q1', 5)])
  hidden.lights[0] = { ...hidden.lights[0], visible: false }
  assert.deepEqual(conduiteAlerts(hidden, [item('hs', 'hs')]), [])
  assert.deepEqual(conduiteAlerts(show(undefined, [lightKey('q1', 5)]), [item('hs', 'hs')]), [])
})

test('a link to deleted equipment is reported with no name', () => {
  const alerts = conduiteAlerts(show('gone', [lightKey('q1', 5)]), [item('hs', 'hs')])
  assert.equal(alerts[0].issue, 'missing')
  assert.equal(alerts[0].equipmentName, null)
})

test('a visible linked object alerts, an object made invisible by the cue does not', () => {
  const rack = {
    ...createSceneObject('equipment', 'rack'),
    name: 'Baie son',
    equipmentId: 'hs',
    visible: false,
  }
  const content: SceneContent = {
    ...createDefaultScene(),
    objects: [rack],
    lights: [],
    timeline: {
      cues: [cue('q1', 10, 1), cue('q2', 20, 2)],
      keyframes: [
        {
          cueId: 'q1',
          targetKind: 'object',
          targetId: 'rack',
          transition: { kind: 'cut' },
          values: { visible: true },
        },
        {
          cueId: 'q2',
          targetKind: 'object',
          targetId: 'rack',
          transition: { kind: 'cut' },
          values: { visible: false },
        },
      ],
    },
  }
  const alerts = conduiteAlerts(content, [item('hs', 'hs', 'sound')])
  assert.deepEqual(
    alerts.map((alert) => [alert.cueId, alert.target.kind]),
    [['q1', 'object']],
  )
})

test('the scene only stores the id: a status change in the inventory changes the alerts', () => {
  const content = show('e', [lightKey('q1', 5)])
  assert.equal(conduiteAlerts(content, [item('e', 'ok')]).length, 0)
  assert.equal(conduiteAlerts(content, [item('e', 'hs')]).length, 1)
})

test('lights are offered the lighting inventory, sorted; people and chairs cannot be linked', () => {
  const inventory = [
    { ...item('b', 'ok'), name: 'Robe' },
    { ...item('a', 'ok'), name: 'Alpha' },
    item('s', 'ok', 'sound'),
  ]
  assert.deepEqual(
    linkableEquipment('light', inventory).map((entry) => entry.id),
    ['a', 'b'],
  )
  assert.equal(linkableEquipment('object', inventory).length, 3)
  assert.equal(canLinkObject(createSceneObject('equipment', 'x')), true)
  assert.equal(canLinkObject(createSceneObject('box', 'x')), true)
  for (const type of ['person', 'chair', 'table'] as const) {
    assert.equal(canLinkObject(createSceneObject(type, 'x')), false)
  }
})
