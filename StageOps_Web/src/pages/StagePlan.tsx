import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { ArrowLeft, Printer } from 'lucide-react'
import { useSceneEditor } from '@/hooks/useSceneEditor'
import { useOperationalData } from '@/hooks/useOperationalData'
import { usePageTitle } from '@/hooks/usePageTitle'
import { STAGE_DEPTH, STAGE_WIDTH } from '@/domain/scene-models'
import { buildStagePlot, stagePlacement, type PlotMark } from '@/domain/stage-plot'
import { equipmentIssue } from '@/domain/equipment-link'
import { formatShowTime, sortCues } from '@/domain/timeline'
import { describeAxis, describeFront, formatMetres } from '@/lib/stage-plot-labels'
import { EQUIPMENT_ISSUE_LABELS } from '@/components/scene-editor/scene-editor.labels'
import { Button } from '@/components/design-system/Button'

const HW = STAGE_WIDTH / 2
const HD = STAGE_DEPTH / 2
const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i)

/** Top view in metres: x to the right (cour), z downwards (towards the audience). */
function PlanDrawing({ marks }: { marks: PlotMark[] }) {
  return (
    <svg
      viewBox={`${-HW - 1} ${-HD - 1} ${STAGE_WIDTH + 2} ${STAGE_DEPTH + 2.5}`}
      className="mx-auto w-full print:max-h-[125mm]"
      role="img"
      aria-label="Plan du plateau vu de dessus, public en bas"
    >
      {range(-HW, HW).map((x) => (
        <line key={x} x1={x} y1={-HD} x2={x} y2={HD} stroke="#e5e5e5" strokeWidth={0.03} />
      ))}
      {/* Horizontal lines every metre, counted from the front edge. */}
      {range(0, STAGE_DEPTH).map((d) => (
        <g key={d}>
          <line x1={-HW} y1={HD - d} x2={HW} y2={HD - d} stroke="#e5e5e5" strokeWidth={0.03} />
          {d % 2 === 0 && (
            <text x={-HW - 0.2} y={HD - d + 0.15} fontSize={0.4} textAnchor="end" fill="#555">
              {d}
            </text>
          )}
        </g>
      ))}
      <rect
        x={-HW}
        y={-HD}
        width={STAGE_WIDTH}
        height={STAGE_DEPTH}
        fill="none"
        stroke="#000"
        strokeWidth={0.06}
      />
      <line
        x1={0}
        y1={-HD}
        x2={0}
        y2={HD}
        stroke="#000"
        strokeWidth={0.04}
        strokeDasharray="0.4 0.25"
      />
      <line x1={-HW} y1={HD} x2={HW} y2={HD} stroke="#000" strokeWidth={0.18} />
      <g fontSize={0.6} fill="#000">
        <text x={-HW} y={HD + 1}>
          JARDIN
        </text>
        <text x={0} y={HD + 1} textAnchor="middle">
          Nez de scène · public
        </text>
        <text x={HW} y={HD + 1} textAnchor="end">
          COUR
        </text>
      </g>
      {marks.map((mark) => {
        const [x, , z] = mark.position
        const light = mark.kind === 'light'
        return (
          <g key={`${mark.kind}:${mark.id}`}>
            {mark.movedFrom && (
              <>
                <line
                  x1={mark.movedFrom[0]}
                  y1={mark.movedFrom[2]}
                  x2={x}
                  y2={z}
                  stroke="#000"
                  strokeWidth={0.06}
                  strokeDasharray="0.2 0.15"
                />
                <circle
                  cx={mark.movedFrom[0]}
                  cy={mark.movedFrom[2]}
                  r={0.22}
                  fill="#fff"
                  stroke="#000"
                  strokeWidth={0.05}
                  strokeDasharray="0.12 0.08"
                />
              </>
            )}
            {light ? (
              <path
                d={`M${x} ${z - 0.45}L${x + 0.45} ${z + 0.35}L${x - 0.45} ${z + 0.35}Z`}
                fill="#000"
              />
            ) : mark.round ? (
              <ellipse
                cx={x}
                cy={z}
                rx={Math.max(mark.width / 2, 0.35)}
                ry={Math.max(mark.depth / 2, 0.35)}
                fill="#d4d4d4"
                fillOpacity={0.8}
                stroke="#000"
                strokeWidth={0.05}
              />
            ) : (
              <rect
                x={x - mark.width / 2}
                y={z - mark.depth / 2}
                width={mark.width}
                height={mark.depth}
                transform={`rotate(${(-mark.rotation * 180) / Math.PI} ${x} ${z})`}
                fill="#d4d4d4"
                fillOpacity={0.8}
                stroke="#000"
                strokeWidth={0.05}
              />
            )}
            <text
              x={x}
              y={light ? z - 0.6 : z + 0.17}
              fontSize={0.48}
              fontWeight={700}
              textAnchor="middle"
              fill="#000"
            >
              {mark.mark}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

/** Printable stage plan: where to tape and hang each element, cue by cue. */
export function StagePlan() {
  usePageTitle('Plan de plateau')
  const { scene } = useSceneEditor()
  const { equipment } = useOperationalData()
  const [cueId, setCueId] = useState('')
  const cues = useMemo(() => sortCues(scene.timeline.cues), [scene.timeline.cues])
  const plot = useMemo(() => buildStagePlot(scene, cueId || null), [scene, cueId])

  function note(mark: PlotMark): string {
    const notes: string[] = []
    if (mark.entering) notes.push('Entre')
    if (mark.movedFrom) {
      const from = stagePlacement(mark.movedFrom)
      notes.push(`Vient de : ${describeAxis(from)}, ${describeFront(from)}`)
    }
    const issue = mark.equipmentId ? equipmentIssue(mark.equipmentId, equipment) : null
    if (issue) notes.push(EQUIPMENT_ISSUE_LABELS[issue])
    return notes.join(' · ')
  }

  return (
    <div className="min-h-screen bg-white text-black print:min-h-0">
      <div className="mx-auto max-w-5xl px-6 py-6 print:max-w-none print:px-0 print:py-0">
        <div className="mb-5 flex flex-wrap items-center gap-3 print:hidden">
          <Link
            to="/editor"
            className="mr-auto inline-flex items-center gap-1.5 text-sm text-neutral-700 underline"
          >
            <ArrowLeft size={14} /> Retour à l’éditeur
          </Link>
          <label className="flex items-center gap-2 text-sm">
            État à afficher
            <select
              value={cueId}
              onChange={(e) => setCueId(e.target.value)}
              className="rounded border border-neutral-400 bg-white px-2 py-1"
            >
              <option value="">Implantation de départ</option>
              {cues.map((cue) => (
                <option key={cue.id} value={cue.id}>
                  Q{cue.number} · {formatShowTime(cue.time)} {cue.label}
                </option>
              ))}
            </select>
          </label>
          <Button size="sm" onClick={() => window.print()}>
            <Printer size={14} /> Imprimer
          </Button>
        </div>

        <header className="mb-3 border-b border-black pb-2">
          <h1 className="text-xl font-semibold">Plan de plateau · Grande Salle</h1>
          <p className="text-xs">
            {cues.find((cue) => cue.id === cueId)
              ? `Cue ${cues.find((cue) => cue.id === cueId)!.number}`
              : 'Implantation de départ'}{' '}
            · plateau {STAGE_WIDTH} × {STAGE_DEPTH} m · grille de 1 m
          </p>
        </header>

        <PlanDrawing marks={plot.marks} />

        {plot.leaving.length > 0 && (
          <p className="my-2 text-sm font-semibold">Sort du plateau : {plot.leaving.join(', ')}</p>
        )}

        {plot.marks.length === 0 ? (
          <p className="text-sm">Le plateau est vide. Ajoutez des éléments dans l’éditeur.</p>
        ) : (
          <table className="mt-3 w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-black">
                {['Repère', 'Élément', 'Depuis l’axe', 'Depuis le nez', 'Hauteur', 'À noter'].map(
                  (title) => (
                    <th key={title} scope="col" className="py-1 pr-2">
                      {title}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {plot.marks.map((mark) => (
                <tr
                  key={`${mark.kind}:${mark.id}`}
                  className="break-inside-avoid border-b border-neutral-400"
                >
                  <td className="py-1 pr-2 font-mono font-semibold">{mark.mark}</td>
                  <td className="py-1 pr-2">{mark.name}</td>
                  <td className="py-1 pr-2">{describeAxis(mark.placement)}</td>
                  <td className="py-1 pr-2">{describeFront(mark.placement)}</td>
                  <td className="py-1 pr-2">
                    {mark.kind === 'light' ? formatMetres(mark.position[1]) : ''}
                  </td>
                  <td className="py-1">{note(mark)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
