# Diário de estudos (public/diario.json)

O site é um painel só de leitura. Todos os dados de estudo ficam em `public/diario.json`, escrito pelo tutor (Claude) ao fim de cada sessão e publicado no GitHub Pages a cada push. No navegador ficam apenas o nome exibido, as conquistas já vistas e uma cópia do último diário para abrir sem internet.

## Estrutura
`progress`, `sessions`, `questionSessions`, `errors`, `simulations`, `discursives` (redações), `tutorNotes`, `updatedAt`. Os campos seguem os tipos de `src/types.ts`. O `topicId` é o id da unidade em `src/data/topics.ts`.

## Como registrar
Use `tools/diario.py` (Python 3, sem dependências), que valida unidades, causas de erro e status:

```
python3 tools/diario.py unidades concordância
python3 tools/diario.py sessao sessao.json
python3 tools/diario.py redacao redacao.json
python3 tools/diario.py nota "Título" "Texto"
python3 tools/diario.py status "MRU e MRUV" dominado
python3 tools/diario.py resolver <id-do-erro>
```

O formato de `sessao.json` está no cabeçalho do script. Causas de erro: Erro conceitual, Erro de cálculo, Interpretação, Fórmula esquecida, Distração.
