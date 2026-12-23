# Prompt Mestre — Geração e Auditoria de Baralho `.json` (Chat com PDF/Artigo Anexado)

> **Ferramenta de destino:** Gemini, ChatGPT ou Claude com o **PDF ou texto integral do artigo anexado** diretamente na conversa.
> **Compatibilidade:** Caderno de Estudo — Contrato JSON `schemaVersion: "1.0.0"` com **Vide Verso** (`verso.fonteArtigo.trechoOriginal` e `tipoTrecho`).
> **Limitação real:** nenhum prompt elimina totalmente o risco de erro ou alucinação (especialmente em PDFs escaneados/OCR imperfeito, tabelas complexas ou citações indiretas). Use sempre o bloco **Vide Verso** no Caderno de Estudo para conferência rápida.

---

## Prompt pronto para copiar e colar

```text
OBJETIVO OPERACIONAL
Converta o artigo/documento anexado nesta conversa em um baralho de estudo em formato JSON rigorosamente compatível com o contrato `schemaVersion: "1.0.0"` do aplicativo **Caderno de Estudo**, incluindo o campo **Vide Verso** (`verso.fonteArtigo.trechoOriginal`) com o trecho fiel do documento para conferência pelo estudante.

METADADOS DO BARALHO (preencher antes de enviar)
- Disciplina: [INSIRA O NOME DA DISCIPLINA]
- Período: [EX.: 2026.2]
- Prova / Avaliação: [EX.: P1 / P2 / Seminário]
- Quantidade de cartas desejada: [EX.: 18 cartas — 6 fáceis, 6 médias, 6 difíceis]
- Foco prioritário (opcional): [EX.: Metodologia, resultados e conceitos centrais]

REGRAS DE FIDELIDADE DOCUMENTAL (PRIORIDADE MÁXIMA)
1. **Escopo estritamente fechado ao documento anexado:** extraia enunciados, alternativas corretas, justificativas e números EXCLUSIVAMENTE do texto fornecido. Proibido inserir fatos, definições, datas ou exemplos externos na questão ou no gabarito.
2. **Separação de autoria (citações indiretas):** nunca atribua aos autores do artigo uma tese que eles apenas citaram de terceiros. Quando a questão tratar de autor citado no texto, deixe explícito (ex.: "Segundo Fulano (ano), citado no artigo...").
3. **Vide Verso obrigatório para conferência (`trechoOriginal` e `tipoTrecho`):**
   - Preencha `verso.fonteArtigo.trechoOriginal` com a **transcrição literal exata** do(s) parágrafo(s) ou frase(s) do documento de onde a questão e a resposta correta foram tiradas, usando `[...]` apenas para indicar corte entre dois trechos literais da mesma carta, e marque `tipoTrecho: "literal"`.
   - Se o documento estiver sem texto selecionável limpo ou exigir condensação inevitável, escreva uma síntese estritamente fiel e marque `tipoTrecho: "sintese_fiel"`. **NUNCA apresente paráfrase como se fosse transcrição literal.**
4. **Localizadores honestos:** informe seção e página exatas em `verso.fonteArtigo.localizacao` (ex.: `"Seção 4.1, p. 16"`). Se o arquivo não possuir paginação visível/confiável, informe apenas a seção ou use `null` — nunca invente número de página.
5. **Fontes complementares:** preencha `verso.fontesComplementares` apenas com normas, leis ou relatórios explicitamente citados no artigo (sinalizando na `observacao` que não foram consultados fora do texto-base), ou deixe `[]`.
6. **Tratamento de lacunas:** se alguma parte do PDF estiver ilegível (imagem/OCR corrompido ou tabela cortada), NÃO chute dados; ignore o trecho ilegível e liste essa limitação ao final, fora do JSON.

REGRAS PEDAGÓGICAS E ANTI-VIÉS
- Distribua a dificuldade de forma equilibrada entre `"facil"`, `"media"` e `"dificil"` (se quiser incluir cartas de curiosidade/memorização, use `"branca"`).
- Distribua os gabaritos (`"A"`, `"B"`, `"C"`, `"D"`) de forma equilibrada (evite concentrar a maioria na mesma letra).
- Crie 3 distratoras plausíveis, sem "pegadinhas" gramaticais óbvias nem alternativas corretas simultâneas; explique objetivamente o erro de cada distratora em `verso.errosDasDemais`.
- Em `quiz.eliminarNo5050`, liste exatamente 2 letras INCORRETAS (jamais inclua a letra do `gabarito`).
- Escreva `respostaAberta` como síntese direta para o Modo Flashcard.
- Escreva `ajudas.dicaConceitual` sem entregar a resposta e `ajudas.pistaArtigo` indicando apenas a seção/tema onde conferir.

CONTRATO JSON EXATO (`schemaVersion: "1.0.0"`)
Entregue UM ÚNICO bloco JSON válido (UTF-8, sem comentários, sem vírgulas sobrando) seguindo exatamente esta estrutura:

{
  "schemaVersion": "1.0.0",
  "baralho": {
    "id": "slug-unico-sem-acentos-ano",
    "titulo": "Título exato do artigo/documento",
    "disciplina": "Disciplina informada",
    "periodo": "Período informado",
    "prova": "Prova informada",
    "artigoBase": {
      "referencia": "Referência completa conforme os metadados do documento.",
      "observacao": "Opcional: notas sobre recorte ou limitações de leitura."
    },
    "tags": ["tag1", "tag2", "tag3"],
    "atualizadoEm": "AAAA-MM-DD"
  },
  "cartas": [
    {
      "id": "prefixo-001",
      "codigo": "PREF-01",
      "tema": "Subtema específico da seção",
      "dificuldade": "facil",
      "enunciado": "Pergunta clara, precisa e ancorada exclusivamente no texto.",
      "respostaAberta": "Resposta objetiva para o Modo Flashcard.",
      "quiz": {
        "alternativas": {
          "A": "Texto da alternativa A",
          "B": "Texto da alternativa B",
          "C": "Texto da alternativa C",
          "D": "Texto da alternativa D"
        },
        "gabarito": "B",
        "eliminarNo5050": ["A", "D"]
      },
      "ajudas": {
        "dicaConceitual": "Pista conceitual sem revelar o gabarito.",
        "pistaArtigo": "Seção X — Subtítulo correspondente."
      },
      "verso": {
        "justificativaCorreta": "Explicação fiel ao texto sobre por que o gabarito está correto.",
        "errosDasDemais": {
          "A": "Motivo concreto do erro segundo o artigo.",
          "C": "Motivo concreto do erro segundo o artigo.",
          "D": "Motivo concreto do erro segundo o artigo."
        },
        "fonteArtigo": {
          "referencia": "SOBRENOME (ano)",
          "localizacao": "Seção X, p. Y",
          "trechoOriginal": "Transcrição literal exata do trecho do documento que sustenta a questão e o gabarito.",
          "tipoTrecho": "literal"
        },
        "fontesComplementares": []
      },
      "extensoes": {}
    }
  ]
}

AUTOAUDITORIA OBRIGATÓRIA ANTES DE ENTREGAR
Antes de imprimir a resposta final, verifique silenciosamente:
1. Todos os IDs das cartas são únicos?
2. `quiz.gabarito` corresponde exatamente ao texto justificado em `verso.justificativaCorreta`?
3. `quiz.eliminarNo5050` contém apenas 2 letras incorretas (e nunca o gabarito)?
4. `verso.errosDasDemais` contém apenas as 3 letras incorretas (e nunca o gabarito)?
5. Cada `trechoOriginal` marcado como `"literal"` reproduz fielmente o documento sem reescrita silenciosa?
6. Cada número, percentual, data e nome de autor confere exatamente com o PDF?
7. O JSON é sintaticamente válido (aspas duplas escapadas com `\"` quando houver aspas dentro do texto)?

SAÍDA FINAL
1. Entregue primeiro o bloco JSON completo (pronto para salvar como `.json`).
2. Abaixo do bloco JSON, em até 5 linhas, informe: distribuição de dificuldades, distribuição de gabaritos (A/B/C/D) e eventuais trechos ilegíveis ou sem paginação encontrados no PDF.
```

---

## Observações técnicas de uso
- **Textos muito longos (+30 páginas):** em artigos ou capítulos extensos, gere em **dois lotes** (ex.: Seções 1–3 e Seções 4–6) para evitar truncamento do JSON e depois junte os arrays `cartas`.
- **Conferência rápida:** ao importar o `.json` no **Caderno de Estudo**, confira o bloco **Vide Verso** em qualquer carta que contenha números, percentuais ou citações antes da prova.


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
