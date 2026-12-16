import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildStagePlot, stagePlacement } from '../src/domain/stage-plot.ts'
import { describeAxis, describeFront } from '../src/lib/stage-plot-labels.ts'
import { createDefaultScene, createSceneObject, type Scene } from '../src/domain/scene-models.ts'

function sceneWithTable(): Scene {
  const scene = createDefaultScene()
  scene.objects = [{ ...createSceneObject('table', 't'), position: [-3, 0, 5] }]
  scene.timeline = {
    cues: [
      { id: 'q1', number: 1, time: 10, label: '', note: '' },
      { id: 'q2', number: 2, time: 20, label: '', note: '' },
      { id: 'q3', number: 3, time: 30, label: '', note: '' },
    ],
    keyframes: [
      {
        cueId: 'q2',
        targetKind: 'object',
        targetId: 't',
        transition: { kind: 'cut' },
        values: { position: [2, 0, 1] },
      },
      {
        cueId: 'q3',
        targetKind: 'object',
        targetId: 't',
        transition: { kind: 'cut' },
        values: { visible: false },
      },
    ],
  }
  return scene
}

test('locates an element from the centre line and the front edge', () => {
  assert.deepEqual(stagePlacement([-3, 0, 5]), { side: 'jardin', fromAxis: 3, fromFront: 4 })
  assert.equal(describeAxis(stagePlacement([2.5, 0, 0])), '2,50 m à cour')
  assert.equal(describeAxis(stagePlacement([0.01, 0, 0])), 'dans l’axe')
  assert.equal(describeFront(stagePlacement([0, 0, 10])), '1,00 m devant le nez')
})

test('numbers floor marks and fixtures, leaving the directional ambience out', () => {
  const { marks } = buildStagePlot(sceneWithTable(), null)
  assert.deepEqual(
    marks.map((m) => m.mark),
    ['1', 'P1', 'P2'],
  )
  assert.equal(marks[0].movedFrom, undefined)
})

test('says where an element comes from at the cue where it moves', () => {
  const [table] = buildStagePlot(sceneWithTable(), 'q2').marks
  assert.deepEqual(table.position, [2, 0, 1])
  assert.deepEqual(table.movedFrom, [-3, 0, 5])
  assert.equal(buildStagePlot(sceneWithTable(), 'q1').marks[0].movedFrom, undefined)
})

test('lists what leaves the stage and what comes back, keeping numbers', () => {
  const scene = sceneWithTable()
  const gone = buildStagePlot(scene, 'q3')
  assert.deepEqual(gone.leaving, ['Table'])
  assert.deepEqual(
    gone.marks.map((m) => m.mark),
    ['P1', 'P2'],
  )
  scene.timeline.cues.push({ id: 'q4', number: 4, time: 40, label: '', note: '' })
  scene.timeline.keyframes.push({
    cueId: 'q4',
    targetKind: 'object',
    targetId: 't',
    transition: { kind: 'cut' },
    values: { visible: true },
  })
  const [back] = buildStagePlot(scene, 'q4').marks
  assert.equal(back.entering, true)
  assert.equal(back.mark, '1')
})
