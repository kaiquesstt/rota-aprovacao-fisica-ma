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

## Lista de questões (tools/lista-modelo.html)
Para cada sessão, o tutor copia `tools/lista-modelo.html` e troca só o bloco `LISTA` (título, origem, banca e as questões com unidade, disciplina, enunciado, 5 alternativas, correta e comentário). O arquivo cronometra o total e cada questão (só com a aba visível), permite marcar "Chutei esta", guarda o andamento no navegador e, no fim, mostra acertos, tempos e gabarito comentado, sem veredito de domínio. "Copiar para o tutor" gera o JSON já no formato de `sessao`; o tutor acrescenta `status`, `errors` e `note` depois da conversa.

## Caderno de erros
Cada erro em `errors` aceita, além de `n`, `cause` e `note`: `concept` (o ponto exato, usado para achar erros que se repetem), `asked` (o que a questão pedia), `marked`/`answer`/`seconds` (vêm do perQuestion se omitidos), `reasoning` (o raciocínio certo) e `tip` (dica curta).

## Redação (tools/redacao-modelo.html e `diario.py redacao`)
Para cada proposta, o tutor copia `tools/redacao-modelo.html` e troca só o bloco `PROPOSTA` (textos de apoio, enunciado, tipo `redacao` ou `microtreino`, linhas e minutos de referência). A folha desliga corretor e sugestões, bloqueia colar, estima linhas manuscritas (`caracteresPorLinha`, calibrar com a letra dele), cronometra e tem planejamento (recorte, tese, 2 argumentos, conclusão). "Imprimir folha" gera a proposta com 30 linhas numeradas para escrever à mão e mandar a foto.
Registro: `{"theme","kind":"redacao|microtreino","piece","mode":"digitada|manuscrita","minutes","lines","plan","answer","prompt","feedback","criteria":{"recorte":0-2,"interpretacao":0-2,"progressao":0-3,"vocabulario":0-0.8,"coesao":0-1.6,"morfossintaxe":0-0.6},"problems":[{"criterion","concept","excerpt","fix"}]}`. Sem `score`, a nota da redação é a soma dos 6 critérios. Microtreino não entra na média nem no painel da linha de corte.

## Origem dos blocos
`diario.py sessao` grava `origin` (diagnostico|estudo) em cada bloco; `bank` contendo "prova real" marca prova FCC real. O filtro de Desempenho usa esses dois campos.

## Data da prova

`python3 tools/diario.py prova suspensa "nota"` deixa o site sem contagem regressiva (mostra o dia de preparação). Quando sair a nova data: `python3 tools/diario.py prova 2027-MM-DD`. A reta final começa 5 semanas antes da data.
