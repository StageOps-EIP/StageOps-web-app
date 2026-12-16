# La 3D au service du régisseur : cas concrets

Objectif : que la scène 3D produise ce dont le régisseur se sert au plateau, et pas seulement une image. Cas tirés des [scénarios d'usage](scenarios.md) et des documents habituels de régie (plan d'implantation, plan de feu, conduite). Ils restent à confronter à des professionnels ([#41](https://github.com/StageOps-EIP/StageOps/issues/41)).

| # | Situation | Question du régisseur | Réponse dans StageOps | État |
| --- | --- | --- | --- | --- |
| 1 | Montage | Où je marque chaque élément, où j'accroche chaque projecteur ? | Plan de plateau coté depuis l'axe et le nez de scène, imprimable | Fait (`/editor/plan`) |
| 2 | Changement de décor | Entre deux cues, qu'est-ce qui entre, sort, se déplace, et d'où ? | Même plan, cue par cue, avec les déplacements | Fait |
| 3 | Avant la représentation | Un projecteur utilisé dans la conduite est-il en panne ? | Alertes dans la conduite et sur le plan | Fait (#33) |
| 4 | Implantation au bureau | Comment placer vite et juste ? | Saisie en « distance à l'axe / au nez », aimantation à 25 cm | À faire |
| 5 | Préparation lumière | Quels projecteurs de mon parc puis-je réellement accrocher ? | Ajout d'un projecteur depuis l'inventaire, sur une porteuse | À faire |
| 6 | Répétition | Que voit le public d'un siège de côté ou du balcon ? Qui masque qui ? | Points de vue de salle supplémentaires | À évaluer |

Limites du plan actuel : plateau fixe de 24 × 18 m (les dimensions réelles du lieu ne sont pas saisissables), numéros de repère liés à l'ordre des éléments (ils changent si on en supprime un), emprises simplifiées (rectangle ou ellipse).
