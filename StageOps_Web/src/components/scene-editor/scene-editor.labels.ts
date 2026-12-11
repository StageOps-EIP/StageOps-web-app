import type { MaterialPreset, SurfaceKey } from '@/domain/scene-models'
import type { EquipmentIssue } from '@/domain/equipment-link'

export const SURFACE_LABELS: Record<SurfaceKey, string> = {
  floor: 'Sol',
  backWall: 'Fond de scène',
  leftWall: 'Jardin (gauche)',
  rightWall: 'Cour (droite)',
  ceiling: 'Plafond',
}

export const PRESET_LABELS: Record<MaterialPreset, string> = {
  parquet: 'Parquet',
  beton: 'Béton',
  rideau: 'Rideau noir',
  acier: 'Acier brossé',
  'peinture-blanche': 'Peinture blanche',
  brique: 'Brique',
  'bois-brut': 'Bois brut',
  moquette: 'Moquette noire',
}

export const EQUIPMENT_ISSUE_LABELS = {
  'to-check': 'À vérifier',
  hs: 'Hors service',
  repair: 'En réparation',
  missing: 'Équipement introuvable',
} as const satisfies Record<EquipmentIssue, string>
