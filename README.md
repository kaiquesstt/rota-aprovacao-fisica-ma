# Rota da Aprovação MA — Física SEDUC-MA

Plataforma de estudos para o concurso de **Professor de Física da SEDUC-MA** (Edital nº 01/2026 SEAD/MA, banca FCC, edital suspenso em 11/12/2026; a data da prova fica em `exam` no diário). Adaptada da versão SEDUC-PA ([rota-aprovacao-fisica](https://github.com/kaiquesstt/rota-aprovacao-fisica)).

## O que mudou em relação à versão PA
- **Conteúdos** refeitos pelo edital do MA: 146 unidades. Gerais: Língua Portuguesa, Matemática e Raciocínio Lógico, Geografia e História do MA, Informática. Específicos: Física (inclui relatividade, astronomia e evolução estelar, matriz energética, história e filosofia da ciência e metodologia de ensino).
- **Linha de corte**: nota objetiva = (Gerais + 2 × Específicos) ÷ 3, mínimo 6,00 (itens 9.2 e 9.3). Não há mínimo por parte.
- **Redação** no lugar da discursiva de Física: 20 a 30 linhas, nota de 0 a 10, mínimo 6,00; até 7 linhas é nota zero. O botão "Copiar para correção" monta o pedido com a grade da FCC (item 10.4).
- **Prioridade**: Física pesa 2; Português recebe um extra por também decidir a redação.
- **Metas padrão** para ~30 min por dia.
- **Dados separados** da versão PA: chaves de navegador e cache do service worker próprios, mesmo estando no mesmo domínio.

A divisão das 20 questões de Gerais entre as disciplinas não está no edital; o app usa uma estimativa (8 LP, 4 Mat/RL, 4 Geo/Hist MA, 4 Informática).

## Arquitetura
React + TypeScript + Vite, Zustand, Recharts, Lucide, PWA. Publicado no GitHub Pages pelo workflow `.github/workflows/deploy.yml` (Settings → Pages → Source: GitHub Actions). `vite.config.ts` usa `base: '/rota-aprovacao-fisica-ma/'`.

Formato do diário: `docs/DIARIO.md`.

## v1.1.0
- **Código de fechamento**: o ROTA1 pode trazer o status da unidade, cada erro com a causa e a origem das questões; também aceita várias unidades de uma vez (`items`). Formato em `docs/FORMATO-RELATORIO.md`.
- **Para revisar** (aba Ritmo): unidades dominadas sem contato há 10 dias ou mais, para montar listas de revisão misturada.

## v2.0.0 — Diário do tutor
- O site virou **painel só de leitura**: os dados vêm de `public/diario.json`, que o tutor atualiza no repositório (ver `docs/DIARIO.md` e `tools/diario.py`). Os mesmos dados em qualquer computador, sem backup manual.
- **Nota do tutor** na aba Hoje e **Diário** (no lugar de Histórico) com a linha do tempo das sessões e observações.
- Botões "Pedir ao tutor" copiam um pedido pronto para a conversa.
- Removidos: cronômetro/Estudar, formulários de registro, importação ROTA1, backup/exportação, Dexie, campos herdados (flashcards, fórmulas, revisões, diagnóstico vazio).

## v2.1.0 — Mapa do edital
- **Incidência estimada** (alta, média, baixa) em cada item do edital, com fontes em `src/data/topics.ts`. Itens de maior incidência aparecem primeiro.
- **Pontos esperados** por unidade e por bloco (de 80 na nota objetiva): questões da disciplina × peso da parte × incidência. A cobertura do edital passa a ser ponderada por isso.
- **Status com significado fixo**: Não visto, Lacuna, Em consolidação, Dominado; e origem (pelo diagnóstico ou por estudo).
- Removida a estimativa de minutos por unidade da interface.

## v2.2.0 — O que estudar agora
- **Plano do tutor** na aba Hoje (próximas sessões com o motivo), gravado no diário com `tools/diario.py plano`.
- **Fases da preparação** (Diagnóstico, Construção, Reta final) com a meta de redação de cada uma, em `src/data/phases.ts`.
- **Pontos garantidos** (de 80) no lugar de "unidades por dia", com evolução semanal reconstruída pelo `statusLog` do diário. O ritmo só aparece com 2 semanas de histórico.
- **Modelo de ganho transparente**: pontos da unidade × o quanto falta dominar, com a conta à mostra. Substitui a fórmula de prioridade antiga.
- Barra lateral rola e fica compacta em telas mais baixas.

## v2.3 (registro da prática)
- Questões e Simulados passam a ficar em Desempenho; menu com 7 itens.
- Caderno de erros: o que pedia, o que marcou, raciocínio certo, dica e erros que se repetem.
- Tempo por questão por disciplina comparado ao orçamento da prova (4h, 60 min de redação, ~3:24 por questão).
- Modelo de lista HTML em tools/lista-modelo.html, com cronômetro por questão, chute e saída pronta para o diário.

## v2.4 (redação)
- Correção por subitem da grade FCC (item 10.4), evolução da nota com o mínimo 6 e problemas que se repetem.
- Folha de redação em tools/redacao-modelo.html: sem corretor, linhas estimadas, cronômetro, planejamento e impressão de folha de 30 linhas.
- Microtreinos registrados à parte; redações à mão marcadas como manuscritas.

## v2.5 (leitura dos dados)
- Faixa de incerteza (Wilson 95%) nos acertos e na nota objetiva estimada, visível ao passar o mouse.
- Cobertura sempre em pontos de 80; barra empilhada por disciplina em pontos no lugar da pizza por unidades.
- Filtro por origem (estudo, diagnóstico, provas FCC reais), acerto nos chutes e evolução semanal com média móvel.
- "Onde perco pontos": acerto × peso de cada disciplina na prova.

## v3.0 (motivação e interface)
- Visual novo "Caderno de laboratório": papel quadriculado, tinta, acento laranja-queimado, Fraunces/IBM Plex (fontes locais, funcionam offline). Camada em src/theme-caderno.css.
- Hoje em uma tela: protocolo do dia (plano do tutor e fases), pontos garantidos em régua, "Desde a última vez" (o que mudou de fato), nota do tutor, constância (dias em 4 semanas, sem sequência que zera) e próximo marco.
- Marcos reais (diagnósticos, redações, prova FCC real, erros resolvidos, pontos garantidos) em Ritmo; XP discreto na barra lateral, calculado pelo que foi feito; comemoração mantida.
- Ilustrações de traço (fases, caderno vazio, selo de conquista, ícone do átomo) em public/img, com fundo removido para se misturar ao papel.
- `diario.py resolver` grava resolvedAt.
