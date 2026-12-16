import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildCueSheet, UNKNOWN_ELEMENT_NAME } from '../src/domain/cue-sheet.ts'
import {
  buildCueSheetCsv,
  describeChange,
  describeTransition,
} from '../src/lib/cue-sheet-export.ts'
import {
  createDefaultScene,
  createSceneLight,
  createSceneObject,
  type Cue,
  type Keyframe,
  type SceneContent,
} from '../src/domain/scene-models.ts'

const cue = (id: string, time: number, number: number, label = id, note = ''): Cue => ({
  id,
  number,
  time,
  label,
  note,
})

function show(cues: Cue[], keyframes: Keyframe[]): SceneContent {
  return {
    ...createDefaultScene(),
    objects: [{ ...createSceneObject('person', 'kevin'), name: 'Kevin' }],
    lights: [{ ...createSceneLight('spot', 'spot'), name: 'Découpe 3' }],
    timeline: { cues, keyframes },
  }
}
const kevin = (
  cueId: string,
  values: Record<string, unknown>,
  transition = { kind: 'cut' } as const,
) => ({ cueId, targetKind: 'object', targetId: 'kevin', transition, values }) as Keyframe
const spot = (
  cueId: string,
  values: Record<string, unknown>,
  transition = { kind: 'cut' } as const,
) => ({ cueId, targetKind: 'light', targetId: 'spot', transition, values }) as Keyframe

test('rows follow the show order, not the creation order', () => {
  const sheet = buildCueSheet(show([cue('b', 20, 2), cue('a', 10, 1)], []))
  assert.deepEqual(
    sheet.map((row) => row.cue.id),
    ['a', 'b'],
  )
})

test('changes list objects before lights, with element names', () => {
  const sheet = buildCueSheet(
    show([cue('q1', 10, 1)], [spot('q1', { intensity: 5 }), kevin('q1', { visible: true })]),
  )
  assert.deepEqual(
    sheet[0].changes.map((change) => change.targetName),
    ['Kevin', 'Découpe 3'],
  )
})

test('a cue without change still has a row; a dangling keyframe is named, never dropped', () => {
  const empty = buildCueSheet(show([cue('q1', 10, 1)], []))
  assert.equal(empty[0].changes.length, 0)
  const dangling = buildCueSheet(
    show([cue('q1', 10, 1)], [{ ...kevin('q1', { visible: true }), targetId: 'gone' } as Keyframe]),
  )
  assert.equal(dangling[0].changes[0].targetName, UNKNOWN_ELEMENT_NAME)
})

test('values are worded for a stage manager, with French decimals', () => {
  const [entry] = buildCueSheet(
    show(
      [cue('q1', 10, 1)],
      [
        kevin('q1', {
          visible: true,
          posture: 'sitting',
          position: [-6.5, 0, 1.254],
          rotation: [0, Math.PI / 2, 0],
        }),
      ],
    ),
  )[0].changes
  assert.deepEqual(describeChange(entry), [
    'visible',
    'assis',
    'position X -6,5 · Y 0 · Z 1,25 m',
    'orientation 90°',
  ])
  const [light] = buildCueSheet(
    show(
      [cue('q1', 10, 1)],
      [spot('q1', { intensity: 8, temperature: 3200, color: '#ffaa00', angle: Math.PI / 6 })],
    ),
  )[0].changes
  assert.deepEqual(describeChange(light), ['intensité 8', '3200 K', 'couleur #ffaa00', 'angle 30°'])
  assert.equal(describeTransition({ kind: 'cut' }), 'Coupe')
  assert.equal(describeTransition({ kind: 'smooth', duration: null }), 'Progressif')
  assert.equal(describeTransition({ kind: 'smooth', duration: 2.5 }), 'Progressif (2,5 s)')
})

test('CSV: BOM, CRLF, headers and one line per change', () => {
  const csv = buildCueSheetCsv(
    buildCueSheet(
      show(
        [cue('q1', 150, 12, 'Entrée de Kevin'), cue('q2', 200, 13, 'Noir')],
        [
          kevin('q1', { visible: true }),
          spot('q1', { intensity: 5 }, { kind: 'smooth', duration: 2 } as never),
        ],
      ),
    ),
  )
  assert.ok(csv.startsWith('﻿'))
  const lines = csv.slice(1).split('\r\n')
  assert.equal(lines.at(-1), '')
  assert.equal(lines[0], 'N° cue;Minute;Libellé;Note;Élément;Type;Changement;Transition')
  assert.equal(lines[1], '12;02:30;Entrée de Kevin;;Kevin;Objet;visible;Coupe')
  assert.equal(lines[2], '12;02:30;Entrée de Kevin;;Découpe 3;Lumière;intensité 5;Progressif (2 s)')
  assert.equal(lines[3], '13;03:20;Noir;;;;;')
  assert.equal(lines.length, 5)
})

test('CSV reuses the shared escaping: separators, quotes, line breaks and formulas', () => {
  const csv = buildCueSheetCsv(
    buildCueSheet(
      show([cue('q1', 10, 1, 'Kevin; "côté jardin"', '=SOMME(A1)\nsecond passage')], []),
    ),
  )
  assert.ok(csv.includes('"Kevin; ""côté jardin"""'))
  assert.ok(csv.includes('"\'=SOMME(A1)\nsecond passage"'))
})

test('an empty cue sheet exports only the header', () => {
  assert.equal(
    buildCueSheetCsv([]),
    '﻿N° cue;Minute;Libellé;Note;Élément;Type;Changement;Transition\r\n',
  )
})
