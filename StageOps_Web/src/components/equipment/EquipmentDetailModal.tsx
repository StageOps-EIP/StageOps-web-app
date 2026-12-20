import { useState, useEffect } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/design-system/Button'
import { CategoryIcon } from '@/components/design-system/Badge'
import {
  getStatusColor,
  getCategoryLabel,
  formatRelativeTime,
  formatDateTime,
  getSeverityLabel,
} from '@/lib/utils'
import type { Equipment, EquipmentStatus, Incident } from '@/lib/types'
import { useFocusTrap } from '@/hooks/useFocusTrap'
import { STATUS_COLORS, TEXT_COLORS } from '@/lib/design-tokens'
import {
  X,
  MapPin,
  QrCode,
  User,
  Clock,
  FileText,
  CheckCircle2,
  AlertCircle,
  Wrench,
  Tag,
} from 'lucide-react'

const statusOptions: { value: EquipmentStatus; label: string; color: string }[] = [
  { value: 'ok', label: 'Opérationnel', color: STATUS_COLORS.success },
  { value: 'to-check', label: 'À vérifier', color: STATUS_COLORS.warning },
  { value: 'hs', label: 'Hors service', color: STATUS_COLORS.danger },
  { value: 'repair', label: 'En réparation', color: STATUS_COLORS.warning },
]

export function EquipmentDetailModal({
  equipment,
  incidents,
  onClose,
  onSave,
}: {
  equipment: Equipment
  incidents: Incident[]
  onClose: () => void
  onSave?: (updated: Equipment) => void
}) {
  const [editedStatus, setEditedStatus] = useState<EquipmentStatus>(equipment.status)
  const [editedLocation, setEditedLocation] = useState(equipment.location)
  const [editedZone, setEditedZone] = useState(equipment.zone ?? '')
  const [editedResponsible, setEditedResponsible] = useState(equipment.responsiblePerson ?? '')
  const [editedNotes, setEditedNotes] = useState(equipment.notes ?? '')
  const [isSaved, setIsSaved] = useState(false)
  const trapRef = useFocusTrap(true)

  const statusColor = getStatusColor(editedStatus)
  const relatedIncidents = incidents
    .filter((incident) => incident.equipmentId === equipment.id)
    .sort((a, b) => {
      const aActive = a.status === 'open' || a.status === 'in-progress'
      const bActive = b.status === 'open' || b.status === 'in-progress'
      return Number(bActive) - Number(aActive) || b.timestamp.getTime() - a.timestamp.getTime()
    })
  const hasActiveIncident = relatedIncidents.some(
    (incident) => incident.status === 'open' || incident.status === 'in-progress',
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  const hasChanges =
    editedStatus !== equipment.status ||
    editedLocation !== equipment.location ||
    editedZone !== (equipment.zone ?? '') ||
    editedResponsible !== (equipment.responsiblePerson ?? '') ||
    editedNotes !== (equipment.notes ?? '')

  function handleSave() {
    const updated: Equipment = {
      ...equipment,
      status: editedStatus,
      location: editedLocation,
      zone: editedZone || undefined,
      responsiblePerson: editedResponsible || undefined,
      notes: editedNotes || undefined,
      lastCheck: new Date(),
    }
    onSave?.(updated)
    setIsSaved(true)
    setTimeout(() => setIsSaved(false), 2000)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(61,13,23,0.4)] p-3 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        ref={trapRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="equipment-detail-title"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-theme-border bg-theme-base shadow-[0_20px_50px_rgba(61,13,23,0.18)]"
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-theme-border bg-theme-base px-5 py-4 sm:px-8 sm:py-5">
          <div className="flex items-center gap-3">
            <div
              className="w-2 h-8 rounded-full transition-colors duration-300"
              style={{ backgroundColor: statusColor }}
            />
            <div>
              <h2
                id="equipment-detail-title"
                className="text-lg font-semibold text-content-primary"
              >
                Détail équipement
              </h2>
              <p className="text-xs text-content-subtle">{equipment.qrCode}</p>
            </div>
          </div>
          <button
            aria-label="Fermer"
            onClick={onClose}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl hover:bg-theme-elevated text-content-subtle hover:text-content-primary transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-6 px-5 py-5 sm:px-8 sm:py-6">
          {/* Nom & catégorie */}
          <div className="flex items-start gap-4">
            <div className="p-3 bg-theme-elevated rounded-xl flex items-center justify-center text-[var(--brand-violet-hover)]">
              <CategoryIcon category={equipment.category} size={24} />
            </div>
            <div className="flex-1">
              <h3 className="text-xl font-semibold text-content-primary">{equipment.name}</h3>
              <div className="flex items-center gap-2 mt-1">
                <Tag size={12} className="text-content-subtle" />
                <span className="text-sm text-content-muted">
                  {getCategoryLabel(equipment.category)}
                </span>
              </div>
            </div>
          </div>

          <section
            aria-labelledby="equipment-incidents-title"
            className="rounded-xl border border-theme-border bg-theme-elevated p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 id="equipment-incidents-title" className="text-sm font-bold text-content-primary">
                Incidents liés · {relatedIncidents.length}
              </h3>
              <Link
                to={`/incidents?new=1&equipment=${encodeURIComponent(equipment.id)}`}
                className="inline-flex min-h-11 items-center rounded-md text-sm font-semibold text-[var(--brand-violet-hover)] hover:underline"
              >
                {relatedIncidents.length ? 'Signaler un autre incident' : 'Signaler un incident'}
              </Link>
            </div>
            {hasActiveIncident && (
              <p className="mt-2 text-xs text-content-muted">
                Un signalement est déjà actif pour ce matériel. Consultez-le avant d’en créer un
                autre.
              </p>
            )}
            {relatedIncidents.length ? (
              <div className="mt-3 overflow-hidden rounded-lg border border-theme-border bg-theme-base">
                {relatedIncidents.map((incident) => (
                  <Link
                    key={incident.id}
                    to={`/incidents?incident=${encodeURIComponent(incident.id)}`}
                    className="flex min-h-14 items-center justify-between gap-3 border-b border-theme-border px-3 py-2 last:border-b-0 hover:bg-theme-elevated"
                  >
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-content-primary">
                        {incident.title}
                      </span>
                      <span className="block text-xs text-content-muted">
                        {getSeverityLabel(incident.severity)}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs font-semibold text-[var(--brand-violet-hover)]">
                      {incident.status === 'open'
                        ? 'Ouvert'
                        : incident.status === 'in-progress'
                          ? 'En cours'
                          : incident.status === 'resolved'
                            ? 'Résolu'
                            : 'Clos'}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-content-muted">
                Aucun incident associé à cet équipement.
              </p>
            )}
          </section>

          {/* Statut */}
          <div>
            <p className="text-xs text-content-subtle uppercase tracking-wider mb-3">Statut</p>
            <div className="flex gap-2 flex-wrap">
              {statusOptions.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setEditedStatus(opt.value)}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-medium transition-all duration-200"
                  style={
                    editedStatus === opt.value
                      ? {
                          backgroundColor: `${opt.color}20`,
                          borderColor: `${opt.color}60`,
                          color: opt.color,
                        }
                      : {
                          backgroundColor: 'transparent',
                          borderColor: 'var(--border)',
                          color: 'var(--text-subtle)',
                        }
                  }
                >
                  <div
                    className="w-2 h-2 rounded-full"
                    style={{
                      backgroundColor: editedStatus === opt.value ? opt.color : TEXT_COLORS.subtle,
                    }}
                  />
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Informations */}
          <div>
            <p className="text-xs text-content-subtle uppercase tracking-wider mb-3">
              Informations
            </p>
            <div className="grid grid-cols-2 gap-3">
              {/* Emplacement */}
              <div className="p-4 bg-theme-elevated rounded-xl">
                <div className="flex items-center gap-1.5 mb-2">
                  <MapPin size={12} className="text-content-subtle" />
                  <p className="text-[10px] text-content-subtle uppercase tracking-wider">
                    Emplacement
                  </p>
                </div>
                <input
                  type="text"
                  value={editedLocation}
                  onChange={(e) => setEditedLocation(e.target.value)}
                  aria-label="Emplacement"
                  className="w-full bg-transparent text-sm text-content-primary border-b border-theme-border focus:border-[var(--brand-violet)] focus:outline-none pb-0.5 transition-colors"
                />
              </div>

              {/* Zone */}
              <div className="p-4 bg-theme-elevated rounded-xl">
                <div className="flex items-center gap-1.5 mb-2">
                  <MapPin size={12} className="text-content-subtle" />
                  <p className="text-[10px] text-content-subtle uppercase tracking-wider">Zone</p>
                </div>
                <input
                  type="text"
                  value={editedZone}
                  onChange={(e) => setEditedZone(e.target.value)}
                  placeholder="—"
                  aria-label="Zone"
                  className="w-full bg-transparent text-sm text-content-primary placeholder:text-content-subtle border-b border-theme-border focus:border-[var(--brand-violet)] focus:outline-none pb-0.5 transition-colors"
                />
              </div>

              {/* Responsable */}
              <div className="p-4 bg-theme-elevated rounded-xl">
                <div className="flex items-center gap-1.5 mb-2">
                  <User size={12} className="text-content-subtle" />
                  <p className="text-[10px] text-content-subtle uppercase tracking-wider">
                    Responsable
                  </p>
                </div>
                <input
                  type="text"
                  value={editedResponsible}
                  onChange={(e) => setEditedResponsible(e.target.value)}
                  placeholder="—"
                  aria-label="Responsable"
                  className="w-full bg-transparent text-sm text-content-primary placeholder:text-content-subtle border-b border-theme-border focus:border-[var(--brand-violet)] focus:outline-none pb-0.5 transition-colors"
                />
              </div>

              {/* Dernière vérification */}
              <div className="p-4 bg-theme-elevated rounded-xl">
                <div className="flex items-center gap-1.5 mb-2">
                  <Clock size={12} className="text-content-subtle" />
                  <p className="text-[10px] text-content-subtle uppercase tracking-wider">
                    Dernière vérif.
                  </p>
                </div>
                <p className="text-sm text-content-primary">
                  {equipment.lastCheck ? formatRelativeTime(equipment.lastCheck) : '—'}
                </p>
                {equipment.lastCheck && (
                  <p className="text-[10px] text-content-subtle mt-0.5">
                    {formatDateTime(equipment.lastCheck)}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* QR Code */}
          <div>
            <p className="text-xs text-content-subtle uppercase tracking-wider mb-3">QR Code</p>
            <div className="flex items-center gap-3 p-4 bg-theme-elevated border border-theme-border rounded-xl">
              <div className="p-2.5 bg-theme-border rounded-lg">
                <QrCode size={18} className="text-[var(--brand-violet-hover)]" />
              </div>
              <code className="text-sm text-[var(--brand-violet-hover)] font-mono">
                {equipment.qrCode}
              </code>
            </div>
          </div>

          {/* Notes */}
          <div>
            <p className="text-xs text-content-subtle uppercase tracking-wider mb-3">Notes</p>
            <div className="relative">
              <textarea
                value={editedNotes}
                onChange={(e) => setEditedNotes(e.target.value)}
                placeholder="Ajouter une note sur cet équipement..."
                rows={3}
                aria-label="Notes"
                className="w-full bg-theme-elevated border border-theme-border rounded-xl px-4 py-3 text-sm text-content-primary placeholder:text-content-subtle focus:outline-none focus:ring-2 focus:ring-[var(--brand-violet)] focus:border-[var(--brand-border)] resize-none transition-colors"
              />
              <FileText
                size={14}
                className="absolute top-3.5 right-3.5 text-[#35353e] pointer-events-none"
              />
            </div>
          </div>

          {/* Avertissement HS */}
          {editedStatus === 'hs' && (
            <div className="flex items-start gap-3 p-4 bg-red-500/5 border border-red-500/20 rounded-xl">
              <AlertCircle size={16} className="text-red-700 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm text-red-700 font-medium">Équipement hors service</p>
                <p className="text-xs text-content-muted mt-1">
                  {hasActiveIncident
                    ? 'Un incident actif est lié à cet équipement. Consultez son suivi ci-dessus.'
                    : 'Aucun incident actif n’est lié à cet équipement. Vous pouvez en signaler un ci-dessus.'}
                </p>
              </div>
            </div>
          )}

          {/* Avertissement En réparation */}
          {editedStatus === 'repair' && (
            <div className="flex items-start gap-3 p-4 bg-amber-500/5 border border-amber-500/20 rounded-xl">
              <Wrench size={16} className="text-amber-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm text-amber-400 font-medium">En cours de réparation</p>
                <p className="text-xs text-content-muted mt-1">
                  Cet équipement est en maintenance. Il ne sera pas disponible jusqu'à sa remise en
                  service.
                </p>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-4 border-t border-theme-border">
            <Button
              variant="primary"
              className="flex-1"
              onClick={handleSave}
              disabled={!hasChanges}
            >
              {isSaved ? (
                <>
                  <CheckCircle2 size={16} />
                  Sauvegardé !
                </>
              ) : (
                <>
                  <CheckCircle2 size={16} />
                  Enregistrer les modifications
                </>
              )}
            </Button>
            <Button variant="ghost" onClick={onClose}>
              Annuler
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
