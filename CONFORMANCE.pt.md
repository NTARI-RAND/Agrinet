> Tradução comunitária (rascunho) — Política NTARI P2-002, Transmissão Multilíngue Global (Global Multilingual Broadcast). Fonte: CONFORMANCE.md (original em inglês, snapshot de 2026-12-31). Rascunho comunitário assistido por máquina, pendente de revisão por mantenedor regional conforme P2-002 §3.1. As especificações técnicas centrais permanecem em inglês conforme §2.2.
>
> Notou algum erro nesta tradução? Correções de tradução são contribuições
> valiosas e muito bem-vindas: faça um fork do repositório e abra um pull
> request em <https://github.com/NTARI-RAND/Agrinet>.

> O original em inglês é normativo. Esta tradução é oferecida para leitura, não para interpretação: onde ela divergir de `CONFORMANCE.md`, prevalece o inglês. As palavras-chave normativas (MUST, MUST NOT, SHOULD, SHOULD NOT, MAY), os nomes de campos, os rótulos e os identificadores são mantidos em inglês porque constituem o contrato de conformidade.

# Conformidade — Arquitetura de Dupla Face (Janus-Facing Architecture)

A autodescrição do repositório nos próprios termos da arquitetura, declarada **antes** de qualquer coisa específica de produto, conforme a regra de ordenação da arquitetura. Toda alegação de conformidade está vinculada ao mecanismo e à verificação que a fazem cumprir, ou é rotulada como solução provisória ou como em revisão. Prosa sem vínculo é marketing.

A arquitetura é a **Arquitetura de Dupla Face (JFA)** — o documento unificado de arquitetura da NTARI, documentação livre sob o comum AGPL-3.0 do projeto.

## Declaração de papel

O Agrinet é uma **economia** da **camada de Economia e Educação** da JFA — a instância de economia de referência: coordenação e troca agrícolas, aplicando as quatro camadas abaixo (substrato, registro, pacto, governança) a uma atividade socioeconômica específica. Ele carrega sua própria instância de registro por operador e adota a escala de avaliação do pacto no nível econômico.

| Termo deste repositório | Papel na arquitetura |
|---|---|
| Mycelium | o **livro-razão de diálogos por operador** — somente de adição, encadeado por hash, selado por diálogo |
| Operador | um **operador**: uma instância de plataforma que mantém seu próprio log |
| Adoção do LBTAS | o **pacto** no nível econômico — distribuições, nunca médias |
| Liquidação em custódia (escrow) | a postura de **fase um** da economia: custódia agora, crédito depois, por governança |

## Invariantes e seus vínculos — conforme o estado de `main`

Honestidade primeiro: **o maquinário da economia dos membros da JFA está em revisão, não em `main`.** O escopo de log por operador, o stub de checkpoint de testemunha, o modelo de operador e a contabilidade de trocas de soma zero vivem em branches de refatoração abertas; `main` hoje é o aplicativo sem eles. Cada invariante abaixo passa a vincular quando sua branch for integrada, e esta tabela é atualizada no mesmo PR (a regra de viajar junto).

| Invariante (arquitetura) | Situação | Mecanismo assumido |
|---|---|---|
| O livro-razão é **somente de adição**; correções são novas entradas; um indeferimento anota, nunca apaga | In review (em revisão) | Mycelium: logs por troca encadeados por hash; sem atualização, sem exclusão |
| A unidade atômica é o **diálogo**, selado completo e quiescente | In review (em revisão) | Selo do diálogo mantido aberto por alegações de dano não resolvidas; a quem não avalia é atribuído um padrão marcado |
| **Nenhuma PII no comum** | In review (em revisão) | A cadeia se compromete com a forma de uma troca; a narrativa é referenciada, local ao membro, apagável |
| Cada operador mantém seu **próprio log**; não há cadeia global | In review (em revisão) | Escopo de log por operador; testemunho (não consenso) como modelo de não equivocação |
| Testemunho com independência; implantações de testemunha única são **soluções provisórias rotuladas** | In review (stand-in) (em revisão, solução provisória) | Stub de checkpoint de testemunha; a federação é o problema em aberto 2 |
| Reputação carregada como uma **distribuição completa**, nunca reduzida a uma média | In review (em revisão) | O LBTAS v2 (a versão sem médias) é o piso de adoção |
| Saldos são uma **função determinística do registro selado**; as trocas somam zero | In review (em revisão) | Contabilidade de trocas de soma zero |
| A liquidação é em **custódia**; a ativação do crédito é governança, nunca um padrão do código | Standing posture (postura permanente) | Custódia primeiro; qualquer passagem para crédito emitido pelos membros exige aprovação do Conselho, aviso aos membros e uma revisão regulatória concluída |

## Soluções provisórias e resíduos em aberto

- **Solução provisória de testemunha única.** Até que testemunhas independentes contra-assinem os checkpoints do operador, a não equivocação do registro é autoatestada e rotulada como tal.
- **O crédito não está ativado.** A custódia é o oposto do crédito e é descrita claramente como tal; a inicialização em três fases (volume e integridade exibida primeiro) rege quando isso muda.
- **A federação entre operadores** existe em forma interina (pares inscritos no cadastro, tratamento interino e reconhecido de conflitos); checkpoints testemunhados são a meta nomeada para a não equivocação entre operadores.

## Declaração de dependências

Adota a escala do pacto (LBTAS, piso v2) e carrega sua própria instância de registro. Independente do coordenador do substrato de computação — uma economia depende das camadas abaixo dela, nunca de uma economia irmã nem de um coordenador específico.

## Notas específicas do produto (por último, conforme a regra de ordenação)

### Leituras delimitadas do aplicativo

As páginas de conversas mantêm a fronteira de conta e de proprietário em cada varredura. O
diretório de contas põe os campos de descoberta em lista de permissões, oferece localização
aproximada somente após adesão voluntária ao compartilhamento e exclui a reputação escalar.
As continuações cifradas vinculam a conta, a coleção, os filtros e o limite. Os testes HTTP
de coleção e a verificação com DynamoDB Local exercitam essas fronteiras. Consulte
[Paginação de coleções](backend/docs/collection-pagination.md).

A economia de referência. Seu modelo de operador/federação é a referência nomeada para a meta de projeto de frontend como operador do substrato.

O chat privado do aplicativo usa o `userId` da conta de backend verificada como
proprietário imutável da conversa. As rotas de conversas/mensagens e os downloads de anexos
fazem cumprir essa fronteira; as chaves de integração compartilhadas não fornecem nenhuma
identidade de participante. As linhas legadas sem proprietário permanecem inacessíveis
enquanto aguardam atribuição explícita pelo operador. Vínculos:
`backend/middleware/chatAuth.js`, `conversationOwner.js`, `attachmentOwner.js`, as
gravações condicionais do modelo de conversa e
`backend/__tests__/conversationAccess.test.js`. Isso não promove o chat privado a um
diálogo selado do comum nem altera as alegações em revisão sobre o livro-razão acima. O
SSE usa a mesma identidade verificada de proprietário antes dos cabeçalhos do stream,
conforme implementado em `backend/lib/conversationStreams.js` e verificado por
`backend/__tests__/conversationStreams.test.js`. O feed global irrestrito foi aposentado.
Os streams expiram com o token da conta e se fecham na exclusão do pai local, após a
limpeza repetível de mensagens. Os streams se desconectam antes de exceder seu limite de
buffer de saída por conexão. As proteções compartilhadas de requisições/capacidade
vinculam-se à conta verificada; o Redis é necessário entre réplicas. Os vínculos incluem
`backend/middleware/streamConcurrency.js`, `backend/__tests__/streamCapacity.test.js`
e o `streamSharedCapacity.test.js` opcional, com Redis real. A capacidade compartilhada não
fornece entrega de eventos entre réplicas nem invalidação por exclusão. Consulte
`backend/docs/conversation-ownership.md` para os limites de migração e de integração de
clientes.

A API de mensagens do aplicativo aceita recibos de nova tentativa opcionais, com escopo
limitado ao chamador autenticado e à conversa. Eles são metadados operacionais privados,
não entradas de diálogo selado nem do comum; armazenam hashes e referências de mensagens,
não narrativa. Isso não promove nenhum vínculo em revisão acima. Consulte
[`backend/docs/retry-safe-messages.md`](backend/docs/retry-safe-messages.md) para a
proteção, os requisitos de implantação, os limites em caso de queda e as verificações
executáveis.

### Planejador de horta no navegador

A página `/garden-planner` em Next.js é um auxílio de planejamento local ao membro, não um
livro-razão nem uma nova implementação de protocolo. Ela reutiliza o utilitário existente
de horta em pés quadrados para espaçamento, regras de culturas adjacentes e estimativas
fixas de maturação. A interface declara os limites dessas estimativas.

O salvamento é explícito e local ao navegador; a exportação/importação em JSON versionado
fornece uma cópia portátil e editável, sem conta nem serviços de fornecedor. O formato
contém apenas versão, data de plantio e layout das culturas. Ele não é enviado ao registro
compartilhado nem à federação. Nenhum vínculo de liquidação, pacto, reputação, identidade
ou governança muda, e as situações em revisão acima permanecem em revisão.

`frontend/tests/gardenPlanner.test.cjs` verifica totais de culturas, datas de colheita em
dia bissexto, conflitos de culturas adjacentes, impacto de redimensionamento, ida e volta
portátil, importações inválidas e erros de armazenamento. Isso é verificação de
funcionalidade, não uma alegação de que as invariantes delegadas da JFA agora são aplicadas
por este repositório.
