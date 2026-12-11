import { Link } from 'react-router'
import { useOperationalData } from '@/hooks/useOperationalData'
import { equipmentIssue, linkableEquipment, type LinkTarget } from '@/domain/equipment-link'
import { getStatusLabel } from '@/lib/utils'
import { EQUIPMENT_ISSUE_LABELS } from './scene-editor.labels'

/** Links the selected element to a piece of the inventory, and shows the state of that piece. */
export function EquipmentLink({
  kind,
  equipmentId,
  onChange,
}: {
  kind: LinkTarget['kind']
  equipmentId: string | undefined
  onChange: (equipmentId: string | null) => void
}) {
  const { equipment, incidents } = useOperationalData()
  const options = linkableEquipment(kind, equipment)
  const linked = equipment.find((item) => item.id === equipmentId)
  const issue = equipmentId ? equipmentIssue(equipmentId, equipment) : null
  const activeIncident = equipmentId
    ? incidents.find(
        (item) =>
          item.equipmentId === equipmentId &&
          (item.status === 'open' || item.status === 'in-progress'),
      )
    : undefined
  // A link to an item outside the offered list (other category, or deleted) stays visible.
  const missingOption = equipmentId && !options.some((item) => item.id === equipmentId)

  return (
    <div>
      <label
        htmlFor={`equipment-link-${kind}`}
        className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-content-muted"
      >
        Équipement de l’inventaire
      </label>
      <select
        id={`equipment-link-${kind}`}
        value={equipmentId ?? ''}
        onChange={(event) => onChange(event.target.value || null)}
        className="w-full rounded-lg border border-theme-border bg-theme-elevated px-2 py-1 text-xs text-content-primary focus:border-[var(--brand-border)] focus:outline-none"
      >
        <option value="">Aucun équipement lié</option>
        {missingOption && (
          <option value={equipmentId}>{linked ? linked.name : 'Équipement introuvable'}</option>
        )}
        {options.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name} · {getStatusLabel(item.status)}
          </option>
        ))}
      </select>
      {equipmentId && (
        <div className="mt-1.5 space-y-1 text-[11px]">
          {issue ? (
            <p role="status" className="font-semibold text-[var(--status-danger,#dc2626)]">
              {EQUIPMENT_ISSUE_LABELS[issue]}
              {issue === 'missing' ? ' : le lien pointe vers un équipement supprimé.' : ''}
            </p>
          ) : (
            <p className="text-content-subtle">Opérationnel</p>
          )}
          <p className="flex flex-wrap gap-x-3">
            {linked && (
              <Link
                to={`/equipment?equipment=${encodeURIComponent(linked.id)}`}
                className="text-[var(--brand-violet-hover)] underline"
              >
                Voir la fiche matériel
              </Link>
            )}
            {activeIncident && (
              <Link
                to={`/incidents?incident=${encodeURIComponent(activeIncident.id)}`}
                className="text-[var(--brand-violet-hover)] underline"
              >
                Voir l’incident en cours
              </Link>
            )}
          </p>
        </div>
      )}
    </div>
  )
}
