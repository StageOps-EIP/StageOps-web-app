import { useMemo } from 'react'
import { useOperationalData } from '@/hooks/useOperationalData'
import { useSceneEditor } from '@/hooks/useSceneEditor'
import { alertsByCue, conduiteAlerts } from '@/domain/equipment-link'

/**
 * Cue-sheet alerts for linked equipment. The scene store never reads the inventory: this hook,
 * in the presentation layer, combines the two application stores through the pure rule.
 */
export function useEquipmentAlerts() {
  const { scene } = useSceneEditor()
  const { equipment } = useOperationalData()
  return useMemo(() => {
    const alerts = conduiteAlerts(scene, equipment)
    return { alerts, byCue: alertsByCue(alerts) }
  }, [scene, equipment])
}
