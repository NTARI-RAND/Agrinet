# nasin sama — nasin JFA (Janus-Facing Architecture) (toki pona)

> **toki lili pi lipu ni:** lipu ni li lipu pi kulupu, li tan nasin NTARI "P2-002". lipu suli li lipu Inli "CONFORMANCE.md" (tenpo pi 2026-12-31). ilo sona li pali e lipu ni; kulupu li wile lukin e ona kepeken nasin "P2-002" kipisi "3.1".
>
> **Note:** This is a community rendering under NTARI policy P2-002. The authoritative document is the English original CONFORMANCE.md (snapshot 2026-12-31). Machine-assisted draft pending community review per P2-002 section 3.1.
>
> sina lukin e pakala lon toki ni la o pona e ona: o pali e "fork" lon
> <https://github.com/NTARI-RAND/Agrinet>, o pana e "pull request". pana sina
> li pona tawa mi mute.
>
> **lipu Inli li lawa.** lipu ni li tawa lukin, li tawa ala sona pi nasin lawa: lipu ni li ante tan `CONFORMANCE.md` la lipu Inli li lawa. nimi lawa (MUST, MUST NOT, SHOULD, SHOULD NOT, MAY), nimi pi poki sona, nimi sitelen en nimi ilo li awen lon toki Inli, tan ni: ona li lipu lawa pi nasin sama.

---

poki lipu ni (repo) li toki e ona sama kepeken nimi pi nasin JFA. ona li toki e ni **lon open**: ijo ale pi ijo esun wan (product-specific) li kama lon monsi; ni li tan lawa pi nanpa toki (ordering rule) pi nasin JFA. toki ale pi nasin sama (conformance claim) li kama wan (bound) tawa ilo wawa (mechanism) en lukin (check) ni: ona tu li wawa e toki ni; ante la toki ni li jo e sitelen ni: ijo pi tenpo lili (stand-in) anu lon lukin (in-review). toki pi wan ala (unbound) li toki esun (marketing).

nasin ni li **nasin JFA** — ona li lipu nasin wan pi kulupu NTARI (unified architecture document), li lipu pi ken ale (free documentation) lon lipu pi jan ale (commons) pi pali ni, kepeken ken AGPL-3.0.

## toki pi nasin pali

ilo Agrinet li **esun** (economy) pi **kipisi esun en sona** (Economy & Education layer) pi nasin JFA — ona li esun pi lipu sama (reference economy instance): pali wan en esun pi pali kasi (agricultural coordination and exchange); ona li kepeken kipisi tu tu anpa (kipisi ilo (substrate), kipisi sona (record), kipisi pi toki awen (covenant), kipisi lawa (governance)) tawa pali wan pi esun en kulupu (socioeconomic activity). ona li jo e kipisi sona pi ona sama tawa jan pi ilo suli wan wan (per-operator record instance), li kama kepeken linja nanpa pi pana nanpa (assessment scale) pi kipisi pi toki awen lon esun (economic level).

| nimi pi poki lipu ni | nasin pali lon nasin JFA |
|---|---|
| Mycelium | **lipu awen pi toki pi jan tu, tawa jan pi ilo suli wan wan** (per-operator dialog ledger) — ona li kama suli taso (append-only), li linja kepeken nanpa sona (hash-chained), li pini awen lon toki pi jan tu wan wan (dialog-sealed) |
| Operator | **jan pi ilo suli** (operator): ilo suli wan (platform instance) ni: ona li awen e lipu tenpo pi ona sama (log) |
| kama kepeken pi linja nanpa LBTAS (LBTAS adoption) | **toki awen** (covenant) lon esun — mute pana (distribution); nanpa meso (average) li lon ala lon tenpo ale |
| pini esun kepeken mani awen (escrow settlement) | nasin wile pi esun ni lon **tenpo nanpa wan** (phase-one posture): mani awen (escrow) lon tenpo ni, mani kulupu (credit) lon tenpo kama, tan lawa kulupu (governance) |

## nasin awen (invariant) en wan ona (binding) — lon `main` pi tenpo ni

toki lon li nanpa wan: **ilo pi esun pi jan kulupu pi nasin JFA (member-economy machinery) li lon lukin, li lon ala `main`.** ijo ni li lon palisa open pi pali sin (open refactor branch): ma pi lipu tenpo tawa jan pi ilo suli wan wan (per-operator log scoping), ijo pi insa ala pi sitelen awen pi jan lukin (witness checkpoint stub), nasin sona pi jan pi ilo suli (operator model), en sitelen mani pi esun pi nanpa ala (net-zero exchange accounting); tenpo ni la `main` li ilo kepeken (application) pi ijo ni ala. nasin awen wan wan lon anpa li kama wan lon tenpo ni: palisa ona li kama insa (land); lipu leko ni li kama ante lon lipu PR sama (lawa pi tawa poka, rides-along rule).

| nasin awen (nasin JFA) | lon pi tenpo ni (status) | ilo wawa pi wile awen (committed mechanism) |
|---|---|---|
| lipu awen (ledger) li **kama suli taso**; ante pona (correction) li sitelen sin (new entry); toki weka (dismissal) li pana e toki lon poka (annotate), li weka ala e sitelen lon tenpo ale | In review (lon lukin) | ilo Mycelium: lipu tenpo pi esun wan wan (per-exchange log) li linja kepeken nanpa sona; ante li lon ala, weka li lon ala |
| ijo lili nanpa wan pi ken ala kipisi (atomic unit) li **toki pi jan tu** (dialog); ona li kama pini awen (sealed) lon tenpo ni: ona li pini ale, li lape (complete-and-quiescent) | In review (lon lukin) | toki pi kama ike (harm claim) pi pini ala li awen open e pini awen pi toki pi jan tu (dialog seal); jan li pana ala e nanpa (non-rater) la ona li kama jo e nanpa open pi jo sitelen (marked default) |
| **sona pi nimi jan (PII) li lon ala lipu pi jan ale** | In review (lon lukin) | linja (chain) li awen e selo pi esun wan (shape); toki suli (narrative) li jo e nasin tawa ona taso (referenced), li lon poka pi jan kulupu (member-local), li ken weka (erasable) |
| jan pi ilo suli wan wan li awen e **lipu tenpo pi ona sama**; linja wan pi ma ale (global chain) li lon ala | In review (lon lukin) | ma pi lipu tenpo tawa jan pi ilo suli wan wan; lukin pi jan lukin (witnessing) (wile sama pi jan ale (consensus) ala) li nasin pi awen tan toki tu (non-equivocation model) |
| lukin pi jan lukin li jo e lawa pi ona sama (independence); ma pali pi jan lukin wan taso (single-witness deployment) li **ijo pi tenpo lili pi jo sitelen** (labeled stand-in) | In review (stand-in) (lon lukin, ijo pi tenpo lili) | ijo pi insa ala pi sitelen awen pi jan lukin; kulupu (federation) li wile sona nanpa 2 pi pini ala (open problem) |
| sona jan (reputation) li awen sama **mute pana ale** (full distribution), li kama ala nanpa meso lon tenpo ale | In review (lon lukin) | linja nanpa LBTAS v2 (pana pi nanpa meso ala (no-averaging release)) li nanpa anpa pi kama kepeken (adoption floor) |
| nanpa mani pi jan wan wan (balance) li **kama tan sona awen pi pini awen kepeken nasin pi ante ala** (deterministic function of the sealed record); esun ale li kama nanpa ala lon pini (net to zero) | In review (lon lukin) | sitelen mani pi esun pi nanpa ala |
| pini esun (settlement) li **mani awen**; open pi mani kulupu (credit switch) li ijo pi lawa kulupu, li nasin open pi lipu ilo (code default) ala lon tenpo ale | Standing posture (nasin wile awen) | mani awen li nanpa wan (escrow-first); tawa ale tawa mani tan jan kulupu (member-issued credit) li wile e ni: kulupu lawa suli (Board) li pana e ken (approval), jan kulupu ale li kama sona (membership notice), lukin pi lawa ma (regulatory review) li pini |

## ijo pi tenpo lili en ijo pi pini ala

- **ijo pi tenpo lili pi jan lukin wan taso (single-witness stand-in).** jan lukin pi lawa pi ona sama (independent witness) li pana ala e sitelen nimi poka (countersign) lon sitelen awen (checkpoint) pi jan pi ilo suli la awen tan toki tu pi sona awen (record) li toki pi ona sama taso (self-attested), li jo e sitelen ni.
- **mani kulupu li open ala.** mani awen li ante ale tan mani kulupu (opposite); lipu li toki e ni kepeken toki pi len ala (plainly); open pi tenpo tu wan (three-phase bootstrap) (nanpa wan la mute esun (volume) en pona pi ken lukin (displayed integrity)) li lawa e tenpo pi ante ni.
- **kulupu pi jan mute pi ilo suli (cross-operator federation)** li lon kepeken nasin pi tenpo insa (interim form) (jan sama pi kama awen lon lipu nimi (registry-enrolled peer); lawa pi utala sona pi tenpo insa, pi toki lon (acknowledged interim conflict handling)); sitelen awen pi jan lukin (witnessed checkpoint) li pini wile pi nimi lon (named target) tawa awen tan toki tu lon insa pi jan mute pi ilo suli.

## toki pi ijo pi wile kepeken (dependency declaration)

poki lipu ni li kama kepeken linja nanpa pi toki awen (covenant scale) (linja nanpa LBTAS, nanpa anpa v2), li jo e kipisi sona pi ona sama (record instance). ona li wile kepeken ala e ilo insa (coordinator) pi kipisi ilo pi pali nanpa (compute substrate) — esun li wile kepeken e kipisi anpa ona; ona li wile kepeken ala e esun sama poka (sibling economy), e ilo insa wan (particular coordinator) lon tenpo ale.

## toki pi ijo esun ni taso (lon pini, tan lawa pi nanpa toki)

### lukin sona pi jo selo pi ilo kepeken (bounded application reads)

lipu wan pi linja toki (conversation page) li awen e selo pi lipu jan (account) en pi jan
jo (owner boundary) lon lukin wan wan pi lipu leko (scan). kulupu nimi pi lipu jan
(account directory) li kepeken lipu pi ijo ken (allowlist) tawa poki pi ken alasa
(discovery field), li pana e ma pi sona lili taso (coarse location) lon monsi pi toki pi
wile lon tawa pana taso (sharing opt-in), li weka e sona jan pi nanpa wan taso
(scalar reputation). sitelen len pi kama pi lipu wan ante (encrypted continuation) li wan
e lipu jan, e kulupu sona (collection), e lawa alasa (filter), e nanpa selo (limit). lukin
ilo HTTP pi kulupu sona (collection HTTP test) en lukin pi ilo DynamoDB Local li lukin e
selo ni (exercise). o lukin e
[kipisi lipu pi kulupu sona](backend/docs/collection-pagination.md).

esun pi lipu sama. nasin sona ona pi jan pi ilo suli en kulupu (operator/federation model) li lipu sama pi nimi lon (named reference) tawa pini wile ni pi sitelen nasin (design target) pi kipisi ilo: lupa lukin sama jan pi ilo suli (frontend-as-operator).

toki jan len pi ilo kepeken (private application chat) li kepeken `userId` pi lipu jan pi
ilo monsi (backend account), pi lukin pini (verified), sama jan jo pi linja toki
(conversation owner) pi ken ala ante (immutable). nasin lupa pi linja toki en pi toki wan
(conversation/message route) en kama jo pi lipu poka (attachment download) li wawa e selo
ni; ilo open pi wan ilo, pi kepeken sama (shared integration key), li pana ala e nimi pi
jan pali jo (participant identity). linja leko pi tenpo pini pi jan jo ala
(legacy ownerless row) la jan li awen ken ala lukin e ona (inaccessible); ni li awen
tawa tenpo ni: jan pi ilo suli li pana e jan jo kepeken toki lon
(explicit operator assignment). wan: `backend/middleware/chatAuth.js`,
`conversationOwner.js`, `attachmentOwner.js`, sitelen pi lawa lon (conditional write) pi
nasin sona pi linja toki (conversation model), en
`backend/__tests__/conversationAccess.test.js`. ni li sewi ala e toki jan len tawa toki pi
jan tu pi pini awen lon lipu pi jan ale (sealed commons dialog), li ante ala e toki pi
lipu awen (ledger claim) pi lon lukin lon sewi. linja sewi pi linja tawa (stream header)
li kama ala la nasin SSE li kepeken nimi sama pi jan jo, pi lukin pini
(verified owner identity); ni li lon `backend/lib/conversationStreams.js`;
`backend/__tests__/conversationStreams.test.js` li lukin e ni. linja pi toki sin pi ma ale,
pi selo ala (unrestricted global feed), li pini (retired). linja tawa li pini lon tenpo
pini pi nimi ken pi lipu jan (account token); ijo mama li weka lon ilo nanpa sama
(local parent deletion) la linja tawa li pini lon monsi pi weka toki pi ken pali sin
(retryable message cleanup). linja tawa li weka tan linja (disconnect) lon tenpo ni: ona
li kama ala suli tawa selo pi poki pana ona (output buffer limit); selo ni li lon linja
wan wan (per-connection). ilo awen pi toki wile en pi mute ken, pi kepeken sama
(shared request/capacity guard), li kama wan tawa lipu jan pi lukin pini; ilo sama mute
(replica) li lon la ilo Redis li wile lon. wan li jo e ni:
`backend/middleware/streamConcurrency.js`, `backend/__tests__/streamCapacity.test.js`, en
`streamSharedCapacity.test.js` pi ilo Redis lon (real-Redis); ona li ken lon, li ken lon
ala (optional). mute ken pi kepeken sama (shared capacity) li pana ala e ni: toki pi ijo
kama li tawa ilo sama ante (cross-replica event delivery), anu weka li pakala e sona pi
tenpo pini (deletion invalidation). o lukin e `backend/docs/conversation-ownership.md`
tawa selo pi tawa sona (migration) en pi wan ilo pi ilo pi toki wile
(client integration limit).

lupa API pi toki pi ilo kepeken (application message API) li ken kepeken lipu pi kama jo
pi pali sin (retry receipt); ona li ken lon, li ken lon ala; ona li lon ma pi ilo pi toki
wile pi lon sona (authenticated caller) en pi linja toki taso (scoped). ona li sona poka
len pi tenpo pali (private operational metadata), li toki ala pi jan tu pi pini awen, li
sitelen lipu ala pi lipu pi jan ale (commons entry); ona li awen e nanpa sona (hash), e
nasin tawa toki (message reference), li awen ala e toki suli. ni li sewi ala e wan pi lon
lukin (in-review binding) lon sewi. o lukin e
[`backend/docs/retry-safe-messages.md`](backend/docs/retry-safe-messages.md) tawa ilo awen
(guard), wile pi ma pali (deployment requirement), selo lon pakala ilo (crash limit), en
lukin ni: ilo li ken pali e ona (executable check).

### ilo nasin pi ma kasi lon ilo pi lukin lipu (browser garden planner)

lipu `/garden-planner` pi ilo Next.js li ilo pi sitelen nasin lon poka pi jan kulupu
(member-local planning aid); ona li lipu awen ala, li ilo sin ala pi nasin insa
(protocol implementation). ona li kepeken sin e ilo lili pi tenpo ni (existing utility) pi
pali ma kasi pi leko lili (square-foot gardening) tawa weka pi kasi tu (spacing), tawa
lawa pi kasi poka (adjacent-crop rule), tawa nanpa pilin awen pi tenpo pi kama suli
(fixed maturity estimate). sinpin pi jan kepeken (UI) li toki e selo pi nanpa pilin ni.

awen (saving) li kama tan wile toki pi jan taso (explicit), li lon ilo pi lukin lipu taso
(browser-local); pana weka en kama jo pi nasin JSON pi nanpa nasin
(versioned JSON export/import) li pana e lipu sama pi ken tawa, pi ken ante
(portable editable copy); ni li wile ala e lipu jan, e pali pi kulupu esun ante
(vendor service). nasin lipu ni (format) li jo e ijo ni taso: nanpa nasin (version), tenpo
suno pi pana kasi (planting date), en ma pi kasi wan wan (crop layout). ona li tawa ala
sona awen pi kepeken sama (shared record), li tawa ala kulupu. wan ala pi pini esun, pi
toki awen, pi sona jan, pi nimi jan, pi lawa kulupu li ante; lon pi tenpo ni pi lon lukin
lon sewi li awen lon lukin.

`frontend/tests/gardenPlanner.test.cjs` li lukin e nanpa pi kasi ale (crop total), e tenpo
suno pi kama jo kasi lon tenpo suno namako pi sike suno (leap-day harvest date), e utala
pi kasi poka (adjacent-crop conflict), e pali pi ante suli (resize impact), e tawa en kama
pi lipu pi ken tawa (portable round-tripping), e kama jo pakala (invalid import), e pakala
pi ma awen (storage error). ni li lukin pi ken ilo wan (feature verification); ona li toki
ala e ni: tenpo ni la poki lipu ni li wawa e nasin awen pi nasin JFA pi pana tawa ijo ante
(delegated JFA invariant).
