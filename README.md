# Rota da Aprovação MA — Física SEDUC-MA

Plataforma de estudos para o concurso de **Professor de Física da SEDUC-MA** (Edital nº 01/2026 SEAD/MA, banca FCC, prova em 04/04/2027). Adaptada da versão SEDUC-PA ([rota-aprovacao-fisica](https://github.com/kaiquesstt/rota-aprovacao-fisica)).

## O que mudou em relação à versão PA
- **Conteúdos** refeitos pelo edital do MA: 146 unidades. Gerais: Língua Portuguesa, Matemática e Raciocínio Lógico, Geografia e História do MA, Informática. Específicos: Física (inclui relatividade, astronomia e evolução estelar, matriz energética, história e filosofia da ciência e metodologia de ensino).
- **Linha de corte**: nota objetiva = (Gerais + 2 × Específicos) ÷ 3, mínimo 6,00 (itens 9.2 e 9.3). Não há mínimo por parte.
- **Redação** no lugar da discursiva de Física: 20 a 30 linhas, nota de 0 a 10, mínimo 6,00; até 7 linhas é nota zero. O botão "Copiar para correção" monta o pedido com a grade da FCC (item 10.4).
- **Prioridade**: Física pesa 2; Português recebe um extra por também decidir a redação.
- **Metas padrão** para ~30 min por dia.
- **Dados separados** da versão PA: chave, banco IndexedDB e cache do service worker próprios, mesmo estando no mesmo domínio.

A divisão das 20 questões de Gerais entre as disciplinas não está no edital; o app usa uma estimativa (8 LP, 4 Mat/RL, 4 Geo/Hist MA, 4 Informática).

## Arquitetura
React + TypeScript + Vite, Zustand, Dexie/IndexedDB, Recharts, Lucide, PWA. Publicado no GitHub Pages pelo workflow `.github/workflows/deploy.yml` (Settings → Pages → Source: GitHub Actions). `vite.config.ts` usa `base: '/rota-aprovacao-fisica-ma/'`.

Formato do código de relatório das listas: `docs/FORMATO-RELATORIO.md`.

## v1.1.0
- **Código de fechamento**: o ROTA1 pode trazer o status da unidade, cada erro com a causa e a origem das questões; também aceita várias unidades de uma vez (`items`). Formato em `docs/FORMATO-RELATORIO.md`.
- **Para revisar** (aba Ritmo): unidades dominadas sem contato há 10 dias ou mais, para montar listas de revisão misturada.
