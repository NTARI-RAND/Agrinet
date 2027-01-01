> Traduction communautaire (brouillon) — politique NTARI P2-002, Diffusion multilingue mondiale. Source : CONFORMANCE.md (original anglais, instantané du 2026-12-31). Brouillon communautaire assisté par machine, en attente de relecture par le mainteneur régional conformément à P2-002 §3.1. Les spécifications techniques essentielles restent en anglais conformément au §2.2.
>
> Vous avez remarqué une erreur de traduction ? N'hésitez pas à la corriger
> vous-même : forkez le dépôt <https://github.com/NTARI-RAND/Agrinet> et
> ouvrez une pull request. Les corrections de traduction sont des
> contributions précieuses, tout autant que le code.

> L'original anglais est normatif. Cette traduction est proposée pour la lecture, non pour l'interprétation : là où elle diverge de `CONFORMANCE.md`, l'anglais prévaut. Les mots-clés normatifs (MUST, MUST NOT, SHOULD, SHOULD NOT, MAY), les noms de champs, les libellés et les identifiants sont conservés en anglais, car ils constituent le contrat de conformité.

# Conformité — architecture bifrons (Janus-Facing Architecture)

L'autodescription du dépôt dans les termes propres à l'architecture, énoncée **avant** tout élément propre au produit, conformément à la règle d'ordonnancement de l'architecture. Chaque affirmation de conformité est rattachée au mécanisme et à la vérification qui la font respecter, ou bien elle est étiquetée comme substitution ou comme en cours de revue. Une prose non rattachée est du marketing.

L'architecture est l'**architecture bifrons (JFA)** — le document d'architecture unifié de NTARI, une documentation libre placée sous les communs AGPL-3.0 du projet.

## Déclaration de rôle

Agrinet est une **économie** de la **couche Économie et Éducation** de JFA — l'instance d'économie de référence : la coordination et l'échange agricoles, appliquant les quatre couches sous-jacentes (substrat, registre, pacte, gouvernance) à une activité socio-économique précise. Elle porte sa propre instance de registre par opérateur et adopte l'échelle d'évaluation du pacte au niveau économique.

| Terme de ce dépôt | Rôle dans l'architecture |
|---|---|
| Mycelium | le **registre de dialogues par opérateur** — en ajout seul, chaîné par hachage, scellé par dialogue |
| Opérateur | un **opérateur** : une instance de plateforme tenant son propre journal |
| Adoption de LBTAS | le **pacte** au niveau économique — des distributions, jamais des moyennes |
| Règlement sous séquestre | la posture de **phase un** de l'économie : séquestre maintenant, crédit plus tard, par la gouvernance |

## Invariants et leurs rattachements — en l'état de `main`

L'honnêteté d'abord : **la machinerie de l'économie des membres de JFA est en cours de revue, et non sur `main`.** La délimitation du journal par opérateur, l'ébauche de point de contrôle des témoins, le modèle d'opérateur et la comptabilité d'échange à somme nulle vivent sur des branches de refactorisation ouvertes ; `main` est aujourd'hui l'application sans eux. Chaque invariant ci-dessous est rattaché lorsque sa branche est fusionnée, et ce tableau est mis à jour dans la même PR (la règle d'accompagnement).

| Invariant (architecture) | Statut | Mécanisme engagé |
|---|---|---|
| Le registre est **en ajout seul** ; les corrections sont de nouvelles entrées ; un rejet annote, n'efface jamais | In review (en cours de revue) | Mycelium : journaux par échange chaînés par hachage ; aucune mise à jour, aucune suppression |
| L'unité atomique est le **dialogue**, scellé une fois complet et au repos | In review (en cours de revue) | Sceau du dialogue maintenu ouvert par les plaintes pour préjudice non résolues ; les parties n'ayant pas noté reçoivent une valeur par défaut marquée |
| **Aucune donnée personnelle (PII) dans les communs** | In review (en cours de revue) | La chaîne engage la forme d'un échange ; le récit est référencé, local au membre, effaçable |
| Chaque opérateur tient son **propre journal** ; pas de chaîne globale | In review (en cours de revue) | Délimitation du journal par opérateur ; l'attestation par des témoins (et non le consensus) comme modèle de non-équivocation |
| Attestation par des témoins en toute indépendance ; les déploiements à témoin unique sont des **substitutions étiquetées** | In review (stand-in) (en cours de revue, substitution) | Ébauche de point de contrôle des témoins ; la fédération est le problème ouvert 2 |
| La réputation est portée sous forme de **distribution complète**, jamais moyennée | In review (en cours de revue) | LBTAS v2 (la version sans moyenne) est le plancher d'adoption |
| Les soldes sont une **fonction déterministe du registre scellé** ; les échanges ont une somme nulle | In review (en cours de revue) | Comptabilité d'échange à somme nulle |
| Le règlement se fait **sous séquestre** ; le passage au crédit relève de la gouvernance, jamais d'une valeur par défaut du code | Standing posture (posture permanente) | Séquestre d'abord ; tout passage au crédit émis par les membres exige l'approbation du Conseil d'administration, une notification aux membres et un examen réglementaire achevé |

## Substitutions et résidus ouverts

- **Substitution à témoin unique.** Tant que des témoins indépendants ne contresignent pas les points de contrôle de l'opérateur, la non-équivocation du registre est auto-attestée et étiquetée comme telle.
- **Le crédit n'est pas activé.** Le séquestre est le contraire du crédit et est décrit clairement comme tel ; l'amorçage en trois phases (volume et intégrité affichée d'abord) régit le moment où cela change.
- **La fédération entre opérateurs** existe sous une forme provisoire (pairs inscrits à l'annuaire, traitement provisoire des conflits reconnu comme tel) ; les points de contrôle attestés par des témoins sont la cible désignée pour la non-équivocation entre opérateurs.

## Déclaration de dépendances

Adopte l'échelle du pacte (LBTAS, plancher v2) et porte sa propre instance de registre. Indépendante du coordinateur du substrat de calcul — une économie dépend des couches situées sous elle, jamais d'une économie sœur ni d'un coordinateur particulier.

## Notes propres au produit (en dernier, conformément à la règle d'ordonnancement)

### Lectures applicatives bornées

Les pages de conversation conservent la frontière de compte et de propriétaire à chaque
balayage. Le répertoire des comptes restreint les champs de découverte à une liste
d'autorisation, n'offre une localisation approximative qu'après acceptation volontaire du
partage, et exclut la réputation scalaire. Les continuations chiffrées lient le compte, la
collection, les filtres et la limite. Les tests HTTP de collection et la vérification
DynamoDB Local mettent ces frontières à l'épreuve. Voir
[Pagination des collections](backend/docs/collection-pagination.md).

L'économie de référence. Son modèle opérateur/fédération est la référence désignée pour la cible de conception, côté substrat, du frontend en tant qu'opérateur.

Le chat privé de l'application utilise le `userId` du compte backend vérifié comme
propriétaire immuable de la conversation. Les routes de conversation/message et les
téléchargements de pièces jointes font respecter cette frontière ; les clés d'intégration
partagées ne fournissent aucune identité de participant. Les lignes héritées sans
propriétaire restent inaccessibles en attendant une attribution explicite par l'opérateur.
Rattachements : `backend/middleware/chatAuth.js`, `conversationOwner.js`,
`attachmentOwner.js`, les écritures conditionnelles du modèle de conversation, et
`backend/__tests__/conversationAccess.test.js`. Cela ne promeut pas le chat privé au rang
de dialogue scellé des communs et ne modifie pas les affirmations en cours de revue
ci-dessus concernant le registre. SSE utilise la même identité de propriétaire vérifiée
avant les en-têtes de flux, implémentée dans `backend/lib/conversationStreams.js` et
vérifiée par `backend/__tests__/conversationStreams.test.js`. Le fil global sans
restriction est retiré. Les flux expirent avec le jeton du compte et se ferment lors de
la suppression locale du parent, après un nettoyage des messages pouvant être retenté.
Les flux se déconnectent avant de dépasser leur limite de tampon de sortie par connexion.
Les garde-fous partagés de requêtes/capacité se rattachent au compte vérifié ; Redis est
requis entre les réplicas. Les rattachements comprennent
`backend/middleware/streamConcurrency.js`, `backend/__tests__/streamCapacity.test.js`
et le `streamSharedCapacity.test.js` facultatif sur Redis réel. La capacité partagée ne
fournit ni livraison d'événements entre réplicas ni invalidation lors des suppressions.
Voir `backend/docs/conversation-ownership.md` pour les limites de la migration et de
l'intégration client.

L'API de messages de l'application prend en charge des reçus de nouvelle tentative
facultatifs, limités à l'appelant authentifié et à la conversation. Ce sont des
métadonnées opérationnelles privées, et non des entrées de dialogue scellé ou des
communs ; ils stockent des empreintes et des références de messages, non du récit. Cela ne
promeut aucun rattachement en cours de revue ci-dessus. Voir
[`backend/docs/retry-safe-messages.md`](backend/docs/retry-safe-messages.md) pour le
garde-fou, les exigences de déploiement, les limites en cas de plantage et les
vérifications exécutables.

### Planificateur de jardin dans le navigateur

La page Next.js `/garden-planner` est une aide à la planification locale au membre, et
non un registre ni une nouvelle implémentation de protocole. Elle réutilise l'utilitaire
existant de potager en carrés pour l'espacement, les règles de cultures adjacentes et les
estimations fixes de maturité. L'interface utilisateur indique les limites de ces
estimations.

La sauvegarde est explicite et locale au navigateur ; l'export/import JSON versionné
fournit une copie portable et modifiable sans compte ni services de fournisseur. Le format
ne contient que la version, la date de plantation et la disposition des cultures. Il n'est
envoyé ni au registre partagé ni à la fédération. Aucun rattachement de règlement, de
pacte, de réputation, d'identité ou de gouvernance ne change, et les statuts en cours de
revue ci-dessus restent en cours de revue.

`frontend/tests/gardenPlanner.test.cjs` vérifie les totaux de cultures, les dates de
récolte tombant le jour bissextile, les conflits de cultures adjacentes, l'effet du
redimensionnement, l'aller-retour portable, les imports invalides et les erreurs de
stockage. Il s'agit d'une vérification de fonctionnalité, et non d'une affirmation selon
laquelle ce dépôt ferait désormais respecter les invariants JFA délégués.
