import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { ArrowLeft, Download, Printer } from 'lucide-react'
import { useSceneEditor } from '@/hooks/useSceneEditor'
import { usePageTitle } from '@/hooks/usePageTitle'
import { buildCueSheet } from '@/domain/cue-sheet'
import { formatShowTime } from '@/domain/timeline'
import { buildCueSheetCsv, describeChange, describeTransition } from '@/lib/cue-sheet-export'
import { buildCsvFilename, downloadCsv } from '@/lib/csv-export'
import { Button } from '@/components/design-system/Button'

const PROJECT_NAME = 'Théâtre National'

/** Printable cue sheet for the control booth; the toolbar is hidden on paper. */
export function CueSheet() {
  usePageTitle('Conduite imprimable')
  const { scene } = useSceneEditor()
  const sheet = useMemo(() => buildCueSheet(scene), [scene])
  const today = new Date().toLocaleDateString('fr-FR')
  const [exported, setExported] = useState<string | null>(null)

  function exportCsv() {
    const filename = buildCsvFilename(PROJECT_NAME, 'conduite')
    downloadCsv(buildCueSheetCsv(sheet), filename)
    setExported(
      `${sheet.length} cue${sheet.length > 1 ? 's' : ''} exporté${sheet.length > 1 ? 's' : ''} : ${filename}`,
    )
  }

  return (
    <div className="min-h-screen bg-white text-black print:min-h-0">
      <div className="mx-auto max-w-5xl px-6 py-6 print:max-w-none print:px-0 print:py-0">
        <div className="mb-5 flex flex-wrap items-center gap-2 print:hidden">
          <Link
            to="/editor"
            className="mr-auto inline-flex items-center gap-1.5 text-sm text-neutral-700 underline"
          >
            <ArrowLeft size={14} /> Retour à l’éditeur
          </Link>
          <Button size="sm" variant="secondary" onClick={exportCsv} disabled={sheet.length === 0}>
            <Download size={14} /> Exporter en CSV
          </Button>
          <Button size="sm" onClick={() => window.print()} disabled={sheet.length === 0}>
            <Printer size={14} /> Imprimer
          </Button>
        </div>

        {exported && (
          <p role="status" className="mb-3 text-sm text-neutral-700 print:hidden">
            {exported}
          </p>
        )}

        <header className="mb-4 border-b border-black pb-2">
          <h1 className="text-xl font-semibold">Conduite · Grande Salle</h1>
          <p className="text-xs">
            {sheet.length} cue{sheet.length > 1 ? 's' : ''} · imprimée le {today}
          </p>
        </header>

        {sheet.length === 0 ? (
          <p className="text-sm">
            La conduite est vide. Ouvrez l’éditeur en mode Conduite, placez le curseur à une minute
            de la pièce puis déplacez une personne ou réglez un projecteur : le cue est créé
            automatiquement.
          </p>
        ) : (
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-black">
                <th scope="col" className="w-12 py-1 pr-2">
                  N°
                </th>
                <th scope="col" className="w-16 py-1 pr-2">
                  Minute
                </th>
                <th scope="col" className="py-1 pr-2">
                  Cue
                </th>
                <th scope="col" className="py-1">
                  Changements
                </th>
              </tr>
            </thead>
            <tbody>
              {sheet.map(({ cue, changes }) => (
                <tr
                  key={cue.id}
                  className="break-inside-avoid border-b border-neutral-400 align-top"
                >
                  <td className="py-1.5 pr-2 font-mono font-semibold">{cue.number}</td>
                  <td className="py-1.5 pr-2 font-mono">{formatShowTime(cue.time)}</td>
                  <td className="py-1.5 pr-2">
                    <p className="font-semibold">{cue.label}</p>
                    {cue.note && <p className="whitespace-pre-wrap">{cue.note}</p>}
                  </td>
                  <td className="py-1.5">
                    {changes.length === 0 ? (
                      <span className="text-neutral-600">Aucun changement</span>
                    ) : (
                      <ul className="space-y-0.5">
                        {changes.map((change) => (
                          <li key={`${change.target.kind}:${change.target.id}`}>
                            <span className="font-semibold">{change.targetName}</span> :{' '}
                            {describeChange(change).join(', ')}{' '}
                            <span className="text-neutral-600">
                              ({describeTransition(change.transition).toLowerCase()})
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
