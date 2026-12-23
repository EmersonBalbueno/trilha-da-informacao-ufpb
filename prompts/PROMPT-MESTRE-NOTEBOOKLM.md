# Prompt Mestre — Geração de Baralho via NotebookLM (Arquitetura Orientada a Fontes)

> **Ferramenta de destino:** **Google NotebookLM** (caderno com 1 ou mais fontes selecionadas).
> **Por que este prompt é diferente do prompt de Chat?**
> O NotebookLM recupera trechos (*chunks*) das fontes selecionadas. Quando há muitas fontes marcadas ou o artigo é longo, uma única consulta pode não enxergar 100% do documento, e pedidos de JSON muito longos podem sofrer truncamento. Por isso, este guia traz:
> 1. **Pré-requisito:** marque **apenas** o artigo/documento-alvo na barra lateral de fontes do NotebookLM.
> 2. **Fluxo Seguro em 2 Etapas (recomendado):** extração verificada com citações clicáveis no NotebookLM → empacotamento em JSON `1.0.0` (no próprio NotebookLM ou colando a extração no Gemini para gerar o arquivo `.json` pronto).

---

## Etapa 1 (No NotebookLM) — Extração Fiel com Vide Verso

Cole no chat do NotebookLM com **somente a fonte desejada marcada**:

```text
ESCOPO E RESTRIÇÃO DE FONTES
Trabalhe EXCLUSIVAMENTE com a(s) fonte(s) marcada(s) neste caderno: [INSIRA O TÍTULO EXATO DA FONTE].
Não utilize conhecimento externo, não preencha lacunas por dedução e não atribua ao autor principal ideias apenas citadas de terceiros sem declarar a citação indireta.

OBJETIVO
Extraia [EX.: 12 a 18] unidades de estudo equilibradas em dificuldade (Fácil, Média e Difícil) cobrindo todas as seções recuperáveis da fonte (Introdução, Metodologia, Fundamentação, Resultados, Discussão e Conclusão).

REGRAS DE RASTREABILIDADE (VIDE VERSO)
- Para cada unidade, transcreva LITERALMENTE o trecho exato da fonte que comprova a pergunta e a resposta correta.
- Informe seção e página apenas se constarem explicitamente nos trechos recuperados. Se não constarem, escreva: `Localização não informada nos trechos recuperados`.
- Se uma seção do documento não aparecer nos trechos recuperados, declare explicitamente essa lacuna em vez de inventar perguntas.
- Nunca apresente paráfrase como se fosse citação literal.

FORMATO DE SAÍDA (PARA CADA UNIDADE)
### Unidade [01] | Nível: [Fácil / Média / Difícil] | Tema: [Subtema]
- **Pergunta:** [enunciado objetivo]
- **Resposta esperada (Flashcard):** [síntese fiel]
- **Alternativas (A–D):**
  - A) ...
  - B) ...
  - C) ...
  - D) ...
- **Gabarito:** [A/B/C/D] | **Eliminar no 50/50:** [2 letras incorretas]
- **Dica conceitual:** [sem entregar a resposta]
- **Pista no texto:** [seção/assunto]
- **Justificativa do gabarito:** [baseada estritamente na fonte]
- **Erros das demais:** [1 linha por alternativa incorreta]
- **Vide Verso (Transcrição literal):** "[trecho exato copiado da fonte]"
- **Tipo do trecho:** [literal / sintese_fiel]
- **Referência e localização:** [Autor (ano) — Seção, p. X ou "não informada nos trechos recuperados"]
- **Fontes complementares citadas no texto (se houver):** [listar apenas se citadas no trecho]

Ao final, liste eventuais seções do documento que não foram cobertas pelos trechos recuperados.
```

> **Vantagem crítica da Etapa 1 no NotebookLM:** você pode clicar nos números de citação do próprio NotebookLM e conferir imediatamente na janela lateral se o **Vide Verso** bate com o PDF original antes mesmo de gerar o `.json`.

---

## Etapa 2 (Converter para `.json` do Caderno de Estudo)

Depois de conferir a Etapa 1 (ou pedir em um segundo comando no NotebookLM / colar o resultado no Gemini), use:

```text
Converta integralmente as unidades validadas acima em UM ÚNICO arquivo JSON válido no contrato `schemaVersion: "1.0.0"` do Caderno de Estudo, sem alterar dados, números, gabaritos nem reescrever os trechos marcados como `literal` em `verso.fonteArtigo.trechoOriginal`.

Metadados do baralho:
- id: [EX.: autor-ano-tema]
- disciplina: [DISCIPLINA]
- periodo: [2026.2]
- prova: [P1]

Regras obrigatórias de empacotamento:
1. Preserve cada `trechoOriginal` exatamente como aprovado e preencha `tipoTrecho` com `"literal"` ou `"sintese_fiel"`.
2. Garanta que `dificuldade` use apenas `"facil"`, `"media"`, `"dificil"` ou `"branca"` (minúsculas e sem acento).
3. Garanta que `quiz.gabarito` seja uma letra `"A"`, `"B"`, `"C"` ou `"D"`, que `eliminarNo5050` nunca contenha o gabarito e que `errosDasDemais` contenha apenas as 3 letras incorretas.
4. Escape todas as aspas duplas internas com `\"` para que o JSON valide sem erro de sintaxe.
5. Entregue apenas o bloco JSON completo pronto para download/importação.
```

---

## Limitações conhecidas do NotebookLM a observar
- **Cobertura de PDFs extensos:** se o artigo tiver mais de 20–25 páginas, faça a Etapa 1 em dois comandos separados (ex.: *parte 1: Introdução, Metodologia e Revisão*; *parte 2: Resultados, Discussão e Considerações Finais*).
- **Tabelas e gráficos em imagem:** o NotebookLM pode ignorar números presos dentro de figuras/gráficos sem texto embutido; confira visualmente qualquer questão baseada em tabela ou gráfico.


---

## Bloco opcional recomendado: Palavras Cruzadas Curadas (`"cruzadas"`)
Inclua, no nível raiz do JSON (ao lado de `"schemaVersion"`, `"baralho"` e `"cartas"`), um array `"cruzadas"` com **12 a 15 termos técnicos** do texto para que o módulo **Palavras Cruzadas** do Caderno funcione com definições limpas, completas e sem cortes:

```json
  "cruzadas": [
    {
      "palavra": "COESAO",
      "exibicao": "COESÃO",
      "dica": "Processo linguístico que articula frases e parágrafos para garantir nexo e textualidade.",
      "fonte": "Referência abreviada do texto",
      "localizacao": "Cap. 5, p. 29"
    }
  ]
```

Regras para `"cruzadas"`:
- `palavra`: **uma única palavra**, de **5 a 13 letras**, sem espaços, sem hífens e sem acentos (ex.: `PARAFRASE`, `COESAO`, `CONATIVA`).
- `exibicao`: grafia correta em maiúsculas com acentos (ex.: `PARÁFRASE`).
- `dica`: definição objetiva, completa (1 frase inteira, **sem reticências `...`**) e que **nunca contenha a própria palavra-resposta**.
- **Arquivos extensos (+25 páginas ou apostilas):** divida o material em **blocos modulares** de 15 a 35 páginas (25 a 40 cartas + 12 a 15 cruzadas por arquivo `.json`) para manter precisão documental e desempenho offline.
