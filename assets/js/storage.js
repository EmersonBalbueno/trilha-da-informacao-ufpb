const KEY_PREFS = "caderno_estudo_prefs_v1";
const KEY_PROGRESS = "caderno_estudo_progresso_v1";
const KEY_IMPORTED = "caderno_estudo_importados_v1";
const KEY_NOTES = "caderno_estudo_notas_v1";
const KEY_AGENDA = "caderno_estudo_agenda_v1";
const KEY_BASES = "caderno_estudo_bases_v1";
const KEY_FOCUS = "caderno_estudo_foco_v1";
const KEY_CROSSWORD = "caderno_estudo_cruzadas_v1";
const KEY_CLOZE = "caderno_estudo_lacunas_v1";
const KEY_ERRORS = "caderno_estudo_erros_v1";

const DEFAULT_PREFS = {
  skin: "editorial",
  theme: "auto",
  fontScale: "md",
  soundEnabled: true,
  ttsMuted: false,
  contrast: "normal",
  easyRead: false,
  lowSensory: null,
  autoTts: false,
  voiceStyle: "equilibrada",
  voiceURI: ""
};

export const DEFAULT_RESEARCH_BASES = [
  {
    id: "base-capes",
    nome: "Portal de Periódicos CAPES",
    categoria: "artigos",
    icone: "database",
    url: "https://www.periodicos.capes.gov.br/",
    searchUrl: "https://www.periodicos.capes.gov.br/index.php/acervo/buscador.html?q={q}",
    descricao: "Acervo científico multidisciplinar com acesso institucional (CAFe) para universidades brasileiras.",
    padrao: true
  },
  {
    id: "base-scielo",
    nome: "SciELO",
    categoria: "artigos",
    icone: "book",
    url: "https://search.scielo.org/",
    searchUrl: "https://search.scielo.org/?q={q}&lang=pt",
    descricao: "Biblioteca eletrônica de periódicos científicos de acesso aberto do Brasil e América Latina.",
    padrao: true
  },
  {
    id: "base-scholar",
    nome: "Google Acadêmico",
    categoria: "artigos",
    icone: "search",
    url: "https://scholar.google.com.br/",
    searchUrl: "https://scholar.google.com.br/scholar?q={q}",
    descricao: "Busca ampla em artigos, citações, livros acadêmicos e anais de congressos.",
    padrao: true
  },
  {
    id: "base-doaj",
    nome: "DOAJ (Open Access Journals)",
    categoria: "artigos",
    icone: "database",
    url: "https://doaj.org/",
    searchUrl: "https://doaj.org/search/articles?ref=homepage-box&source=%7B%22query%22%3A%7B%22query_string%22%3A%7B%22query%22%3A%22{q}%22%7D%7D%7D",
    descricao: "Diretório internacional independente de periódicos revisados por pares em acesso aberto.",
    padrao: true
  },
  {
    id: "base-bdtd",
    nome: "BDTD (IBICT)",
    categoria: "teses",
    icone: "shelf",
    url: "https://bdtd.ibict.br/",
    searchUrl: "https://bdtd.ibict.br/vufind/Search/Results?lookfor={q}&type=AllFields",
    descricao: "Biblioteca Digital Brasileira de Teses e Dissertações defendidas nas universidades do país.",
    padrao: true
  },
  {
    id: "base-oasisbr",
    nome: "Oasisbr (IBICT)",
    categoria: "teses",
    icone: "shelf",
    url: "https://oasisbr.ibict.br/",
    searchUrl: "https://oasisbr.ibict.br/vufind/Search/Results?lookfor={q}&type=AllFields",
    descricao: "Portal brasileiro de publicações e dados científicos em acesso aberto (repositórios e revistas).",
    padrao: true
  },
  {
    id: "base-openlibrary",
    nome: "Open Library / Internet Archive",
    categoria: "livros",
    icone: "book",
    url: "https://openlibrary.org/",
    searchUrl: "https://openlibrary.org/search?q={q}",
    descricao: "Catálogo aberto de livros clássicos, obras de referência e edições digitais.",
    padrao: true
  },
  {
    id: "base-crossref",
    nome: "Crossref Metadata Search",
    categoria: "especializada",
    icone: "bookmark",
    url: "https://search.crossref.org/",
    searchUrl: "https://search.crossref.org/?q={q}&from_ui=yes",
    descricao: "Verificação de DOI, autoria e metadados bibliográficos oficiais (útil contra alucinações).",
    padrao: true
  },
  {
    id: "base-brapci",
    nome: "BRAPCI",
    categoria: "especializada",
    icone: "database",
    url: "https://brapci.inf.br/",
    searchUrl: "https://brapci.inf.br/index.php/res/?q={q}",
    descricao: "Base de Dados em Ciência da Informação, Biblioteconomia, Arquivologia e Museologia.",
    padrao: true
  },
  {
    id: "base-bndigital",
    nome: "BNDigital (Biblioteca Nacional)",
    categoria: "livros",
    icone: "book",
    url: "https://bndigital.bn.gov.br/",
    searchUrl: "https://bndigital.bn.gov.br/?s={q}",
    descricao: "Acervo histórico digital da Fundação Biblioteca Nacional com obras raras, periódicos e documentos em domínio público.",
    padrao: true
  },
  {
    id: "base-gallica",
    nome: "Gallica (BnF)",
    categoria: "livros",
    icone: "book",
    url: "https://gallica.bnf.fr/",
    searchUrl: "https://gallica.bnf.fr/services/engine/search/sru?operation=searchRetrieve&version=1.2&query=gallica%20all%20%22{q}%22",
    descricao: "Biblioteca digital da Bibliothèque nationale de France com manuscritos medievais, incunábulos e livros históricos em domínio público.",
    padrao: true
  },
  {
    id: "base-gutenberg",
    nome: "Projeto Gutenberg",
    categoria: "livros",
    icone: "book",
    url: "https://www.gutenberg.org/",
    searchUrl: "https://www.gutenberg.org/ebooks/search/?query={q}",
    descricao: "Biblioteca digital pioneira (1971) com milhares de obras clássicas gratuitas em domínio público.",
    padrao: true
  }
];

function safeReadJSON(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return structuredClone(fallback);
    const parsed = JSON.parse(raw);
    if (Array.isArray(fallback)) {
      return Array.isArray(parsed) ? parsed : structuredClone(fallback);
    }
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed
      : structuredClone(fallback);
  } catch {
    return structuredClone(fallback);
  }
}

function safeWriteJSON(key, value, { silent = false } = {}) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    if (!silent && typeof window !== "undefined" && typeof window.dispatchEvent === "function") {
      try {
        window.dispatchEvent(
          new CustomEvent("caderno:storage-error", {
            detail: { key, errorName: err?.name || "StorageError" }
          })
        );
      } catch {
        // Ambiente sem CustomEvent
      }
    }
    return false;
  }
}

export function getPrefs() {
  return { ...DEFAULT_PREFS, ...safeReadJSON(KEY_PREFS, DEFAULT_PREFS) };
}

export function savePrefs(partial) {
  const next = { ...getPrefs(), ...partial };
  safeWriteJSON(KEY_PREFS, next);
  return next;
}

export function getAllProgress() {
  return safeReadJSON(KEY_PROGRESS, {});
}

export function getDeckProgress(baralhoId) {
  const all = getAllProgress();
  return all[baralhoId] ? { ...all[baralhoId] } : {};
}

export function saveCardProgress(baralhoId, cartaId, cardProgress) {
  const all = getAllProgress();
  if (!all[baralhoId] || typeof all[baralhoId] !== "object") {
    all[baralhoId] = {};
  }
  all[baralhoId][cartaId] = {
    status: cardProgress.status || "nova",
    tentativas: Number(cardProgress.tentativas) || 0,
    acertosSemAjuda: Number(cardProgress.acertosSemAjuda) || 0,
    emRevisao: Boolean(cardProgress.emRevisao),
    ultimaRespostaEm: cardProgress.ultimaRespostaEm || null
  };
  return safeWriteJSON(KEY_PROGRESS, all);
}

export function getImportedDecksMap() {
  return safeReadJSON(KEY_IMPORTED, {});
}

export function saveImportedDeck(deckData) {
  const map = getImportedDecksMap();
  map[deckData.baralho.id] = deckData;
  return safeWriteJSON(KEY_IMPORTED, map, { silent: true });
}

export function removeImportedDeck(baralhoId) {
  const map = getImportedDecksMap();
  if (Object.prototype.hasOwnProperty.call(map, baralhoId)) {
    delete map[baralhoId];
    return safeWriteJSON(KEY_IMPORTED, map);
  }
  return false;
}

/* --- APONTAMENTOS & FICHAMENTO --- */
export function getNotes() {
  return safeReadJSON(KEY_NOTES, []);
}

export function saveNotes(list) {
  return safeWriteJSON(KEY_NOTES, Array.isArray(list) ? list : []);
}

/* --- CALENDÁRIO & AGENDA --- */
export function getAgendaEvents() {
  return safeReadJSON(KEY_AGENDA, []);
}

export function saveAgendaEvents(list) {
  return safeWriteJSON(KEY_AGENDA, Array.isArray(list) ? list : []);
}

/* --- BASES DE PESQUISA --- */
export function getResearchBases() {
  const saved = safeReadJSON(KEY_BASES, null);
  if (Array.isArray(saved) && saved.length > 0) {
    const existingIds = new Set(saved.map((b) => b.id));
    const faltantes = DEFAULT_RESEARCH_BASES.filter((b) => !existingIds.has(b.id));
    return faltantes.length > 0 ? [...saved, ...structuredClone(faltantes)] : saved;
  }
  return structuredClone(DEFAULT_RESEARCH_BASES);
}

export function saveResearchBases(list) {
  return safeWriteJSON(KEY_BASES, Array.isArray(list) ? list : []);
}

/* --- REGISTRO DE FOCO (POMODORO) --- */
export function getFocusStats() {
  return safeReadJSON(KEY_FOCUS, { porDia: {} });
}

export function incrementFocusDay(isoDate) {
  const stats = getFocusStats();
  if (!stats.porDia || typeof stats.porDia !== "object") {
    stats.porDia = {};
  }
  stats.porDia[isoDate] = (Number(stats.porDia[isoDate]) || 0) + 1;
  safeWriteJSON(KEY_FOCUS, stats);
  return stats;
}

/* --- PALAVRAS CRUZADAS --- */
export function getCrosswordState() {
  return safeReadJSON(KEY_CROSSWORD, {});
}

export function saveCrosswordState(map) {
  return safeWriteJSON(KEY_CROSSWORD, map && typeof map === "object" ? map : {});
}

/* --- COMPLETE AS LACUNAS (CLOZE) --- */
export function getClozeTexts() {
  return safeReadJSON(KEY_CLOZE, []);
}

export function saveClozeTexts(list) {
  return safeWriteJSON(KEY_CLOZE, Array.isArray(list) ? list : []);
}

/* --- CADERNO DE ERROS EXPLICADOS (DIAGNÓSTICO METACOGNITIVO) --- */
export function getErrorLog() {
  return safeReadJSON(KEY_ERRORS, []);
}

export function saveErrorLog(list) {
  return safeWriteJSON(KEY_ERRORS, Array.isArray(list) ? list.slice(0, 300) : []);
}

export function registrarCausaErro({ baralhoId, cartaId, codigo, disciplina, causa }) {
  const validas = new Set(["atencao", "conceito", "memoria"]);
  if (!validas.has(causa)) return getErrorLog();
  const lista = getErrorLog();
  lista.unshift({
    id: `err-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    baralhoId: String(baralhoId || ""),
    cartaId: String(cartaId || ""),
    codigo: String(codigo || ""),
    disciplina: String(disciplina || ""),
    causa,
    registradoEm: new Date().toISOString()
  });
  saveErrorLog(lista);
  return lista;
}

export function limparErrorLog() {
  saveErrorLog([]);
  return [];
}

/* --- BACKUP PORTÁTIL COMPLETO --- */
export function exportarBackupCompleto() {
  return {
    backupVersion: "4.9.1",
    exportadoEm: new Date().toISOString(),
    app: "Caderno de Estudo",
    prefs: getPrefs(),
    progresso: getAllProgress(),
    baralhosImportados: getImportedDecksMap(),
    anotacoes: getNotes(),
    agenda: getAgendaEvents(),
    basesPesquisa: getResearchBases(),
    foco: getFocusStats(),
    cruzadas: getCrosswordState(),
    lacunas: getClozeTexts(),
    erros: getErrorLog()
  };
}

export function restaurarBackupCompleto(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return { ok: false, erro: "Arquivo de backup inválido." };
  }
  if (data.app !== "Caderno de Estudo" || typeof data.backupVersion !== "string") {
    return { ok: false, erro: "Este arquivo não é um backup válido do Caderno de Estudo." };
  }

  let falhas = 0;
  const gravar = (key, val) => {
    if (!safeWriteJSON(key, val, { silent: true })) {
      falhas += 1;
    }
  };

  if (data.prefs && typeof data.prefs === "object") gravar(KEY_PREFS, { ...DEFAULT_PREFS, ...data.prefs });
  if (data.progresso && typeof data.progresso === "object") gravar(KEY_PROGRESS, data.progresso);
  if (data.baralhosImportados && typeof data.baralhosImportados === "object") {
    const validos = {};
    for (const [id, deck] of Object.entries(data.baralhosImportados)) {
      if (validarBaralhoJSON(deck).valido) {
        validos[id] = deck;
      }
    }
    gravar(KEY_IMPORTED, validos);
  }
  if (Array.isArray(data.anotacoes)) gravar(KEY_NOTES, data.anotacoes);
  if (Array.isArray(data.agenda)) gravar(KEY_AGENDA, data.agenda);
  if (Array.isArray(data.basesPesquisa)) gravar(KEY_BASES, data.basesPesquisa);
  if (data.foco && typeof data.foco === "object") gravar(KEY_FOCUS, data.foco);
  if (data.cruzadas && typeof data.cruzadas === "object") gravar(KEY_CROSSWORD, data.cruzadas);
  if (Array.isArray(data.lacunas)) gravar(KEY_CLOZE, data.lacunas);
  if (Array.isArray(data.erros)) gravar(KEY_ERRORS, data.erros);

  if (falhas > 0) {
    return {
      ok: false,
      erro: "Espaço local do navegador insuficiente (~5 MB) para restaurar todo o backup. Remova baralhos importados antigos e tente novamente."
    };
  }

  return { ok: true };
}

export function validarBaralhoJSON(data) {
  const erros = [];
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return { valido: false, erros: ["O arquivo precisa ser um objeto JSON válido."] };
  }

  if (typeof data.schemaVersion !== "string" || !data.schemaVersion.trim()) {
    erros.push("Campo obrigatório ausente: schemaVersion.");
  }

  const b = data.baralho;
  if (!b || typeof b !== "object") {
    erros.push("Objeto obrigatório ausente: baralho.");
  } else {
    for (const campo of ["id", "titulo", "disciplina", "periodo", "prova"]) {
      if (typeof b[campo] !== "string" || !b[campo].trim()) {
        erros.push(`Campo obrigatório ausente ou inválido em baralho: ${campo}.`);
      }
    }
    if (!b.artigoBase || typeof b.artigoBase.referencia !== "string" || !b.artigoBase.referencia.trim()) {
      erros.push("Campo obrigatório ausente: baralho.artigoBase.referencia.");
    }
  }

  if (!Array.isArray(data.cartas) || data.cartas.length === 0) {
    erros.push("O baralho deve conter um array 'cartas' com pelo menos 1 carta.");
  } else {
    const validDiff = new Set(["facil", "media", "dificil", "branca"]);
    const validKeys = new Set(["A", "B", "C", "D"]);
    const seenIds = new Set();

    data.cartas.forEach((c, idx) => {
      const prefix = `Carta #${idx + 1}`;
      if (!c || typeof c !== "object") {
        erros.push(`${prefix}: estrutura inválida.`);
        return;
      }
      if (typeof c.id !== "string" || !c.id.trim()) {
        erros.push(`${prefix}: campo 'id' obrigatório.`);
      } else if (seenIds.has(c.id)) {
        erros.push(`${prefix}: id duplicado '${c.id}'.`);
      } else {
        seenIds.add(c.id);
      }
      for (const f of ["codigo", "tema", "enunciado", "respostaAberta"]) {
        if (typeof c[f] !== "string" || !c[f].trim()) {
          erros.push(`${prefix}: campo '${f}' obrigatório.`);
        }
      }
      if (!validDiff.has(c.dificuldade)) {
        erros.push(`${prefix}: 'dificuldade' deve ser 'facil', 'media', 'dificil' ou 'branca'.`);
      }
      if (!c.quiz || !c.quiz.alternativas || typeof c.quiz.alternativas !== "object") {
        erros.push(`${prefix}: 'quiz.alternativas' obrigatório.`);
      } else {
        for (const k of ["A", "B", "C", "D"]) {
          if (typeof c.quiz.alternativas[k] !== "string" || !c.quiz.alternativas[k].trim()) {
            erros.push(`${prefix}: alternativa '${k}' ausente.`);
          }
        }
      }
      if (!c.quiz || !validKeys.has(c.quiz.gabarito)) {
        erros.push(`${prefix}: 'quiz.gabarito' deve ser A, B, C ou D.`);
      }
      if (!c.ajudas || typeof c.ajudas.dicaConceitual !== "string" || typeof c.ajudas.pistaArtigo !== "string") {
        erros.push(`${prefix}: 'ajudas.dicaConceitual' e 'ajudas.pistaArtigo' são obrigatórios.`);
      }
      if (!c.verso || typeof c.verso.justificativaCorreta !== "string" || !c.verso.justificativaCorreta.trim()) {
        erros.push(`${prefix}: 'verso.justificativaCorreta' obrigatório.`);
      }
      if (!c.verso || !c.verso.fonteArtigo || typeof c.verso.fonteArtigo.referencia !== "string") {
        erros.push(`${prefix}: 'verso.fonteArtigo.referencia' obrigatório.`);
      } else {
        const fa = c.verso.fonteArtigo;
        if (fa.trechoOriginal != null && typeof fa.trechoOriginal !== "string") {
          erros.push(`${prefix}: 'verso.fonteArtigo.trechoOriginal', quando presente, deve ser texto ou null.`);
        }
        if (fa.tipoTrecho != null && !["literal", "sintese_fiel"].includes(fa.tipoTrecho)) {
          erros.push(`${prefix}: 'verso.fonteArtigo.tipoTrecho', quando presente, deve ser 'literal' ou 'sintese_fiel'.`);
        }
      }
      if (c.verso && c.verso.errosDasDemais != null && (typeof c.verso.errosDasDemais !== "object" || Array.isArray(c.verso.errosDasDemais))) {
        erros.push(`${prefix}: 'verso.errosDasDemais', quando presente, deve ser um objeto.`);
      }
      if (c.verso && c.verso.fontesComplementares != null && !Array.isArray(c.verso.fontesComplementares)) {
        erros.push(`${prefix}: 'verso.fontesComplementares', quando presente, deve ser um array.`);
      }
    });
  }

  if (data.cruzadas != null) {
    if (!Array.isArray(data.cruzadas)) {
      erros.push("Campo opcional 'cruzadas', quando presente, deve ser um array.");
    } else {
      data.cruzadas.forEach((item, idx) => {
        if (!item || typeof item !== "object" || typeof item.palavra !== "string" || !item.palavra.trim() || typeof item.dica !== "string" || !item.dica.trim()) {
          erros.push(`Cruzada #${idx + 1}: informe 'palavra' e 'dica' válidos.`);
        }
      });
    }
  }

  return { valido: erros.length === 0, erros };
}

export function criarModeloJSON() {
  return {
    schemaVersion: "1.0.0",
    baralho: {
      id: "modelo-disciplina-artigo-01",
      titulo: "Título do Artigo ou Unidade de Estudo",
      disciplina: "Nome da Disciplina",
      periodo: "2026.2",
      prova: "P1",
      artigoBase: {
        referencia: "SOBRENOME, Nome. Título do artigo. Periódico, ano.",
        observacao: "Opcional: notas sobre edição ou recorte."
      },
      tags: ["unidade-1", "revisao"],
      atualizadoEm: "2026-12-16"
    },
    cartas: [
      {
        id: "modelo-001",
        codigo: "MOD-01",
        tema: "Conceito central do texto",
        dificuldade: "facil",
        enunciado: "Enunciado claro e objetivo baseado estritamente no artigo estudado.",
        respostaAberta: "Síntese esperada para autoavaliação no Modo Flashcard.",
        quiz: {
          alternativas: {
            A: "Alternativa incorreta A.",
            B: "Alternativa correta B.",
            C: "Alternativa incorreta C.",
            D: "Alternativa incorreta D."
          },
          gabarito: "B",
          eliminarNo5050: ["A", "D"]
        },
        ajudas: {
          dicaConceitual: "Direcionamento conceitual sem entregar a resposta.",
          pistaArtigo: "Seção 1 — Introdução do artigo."
        },
        verso: {
          justificativaCorreta: "Explicação objetiva de por que B está correta segundo o artigo.",
          errosDasDemais: {
            A: "Motivo resumido pelo qual A está incorreta.",
            C: "Motivo resumido pelo qual C está incorreta.",
            D: "Motivo resumido pelo qual D está incorreta."
          },
          fonteArtigo: {
            referencia: "SOBRENOME (ano)",
            localizacao: "Seção 1, p. 12",
            trechoOriginal: "Transcreva aqui o trecho literal do PDF/artigo de onde a questão e o gabarito foram extraídos (Vide Verso para conferência).",
            tipoTrecho: "literal"
          },
          fontesComplementares: []
        },
        extensoes: {}
      }
    ]
  };
}
