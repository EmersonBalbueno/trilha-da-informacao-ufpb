import { exportarApontamentosPDF } from "./pdf-export.js";
import {
  getNotes,
  saveNotes,
  getAgendaEvents,
  saveAgendaEvents,
  getResearchBases,
  saveResearchBases,
  DEFAULT_RESEARCH_BASES,
  getFocusStats,
  incrementFocusDay,
  getDeckProgress,
  exportarBackupCompleto,
  restaurarBackupCompleto
} from "./storage.js";

const SVG_NS = "http://www.w3.org/2000/svg";

const TIPO_NOTA_LABEL = {
  apontamento: "Apontamento",
  fichamento: "Fichamento",
  resumo: "Resumo"
};

const CAT_EVENTO_LABEL = {
  prova: "Prova",
  entrega: "Entrega",
  leitura: "Leitura",
  meta: "Meta"
};

const CAT_BASE_LABEL = {
  artigos: "Periódicos & Artigos",
  teses: "Teses & Repositórios",
  livros: "Livros & Acervos",
  especializada: "Especializadas & Normas"
};

const MESES_PT = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

function criarEl(tag, { className, text, attrs } = {}, children = []) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined && text !== null) el.textContent = String(text);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== undefined && v !== null) el.setAttribute(k, String(v));
    }
  }
  for (const child of children) {
    if (child) el.appendChild(child);
  }
  return el;
}

function criarSvgIcone(symbolId, className = "ic") {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", className);
  svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS(SVG_NS, "use");
  use.setAttribute("href", `#${symbolId}`);
  svg.appendChild(use);
  return svg;
}

function normalizar(str) {
  return String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function hojeISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatarDataBR(iso) {
  if (!iso || typeof iso !== "string") return "";
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function calcularDiasRestantes(iso) {
  if (!iso) return null;
  const hoje = new Date(`${hojeISO()}T00:00:00`);
  const alvo = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(alvo.getTime())) return null;
  return Math.round((alvo.getTime() - hoje.getTime()) / 86400000);
}

function validarUrlSegura(rawUrl) {
  try {
    const parsed = new URL(rawUrl.replace("{q}", "teste"));
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function baixarArquivoTexto(filename, content, mime = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
}

function escaparICS(texto) {
  return String(texto || "")
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function gerarConteudoICS(eventos) {
  const linhas = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Caderno de Estudo//Mesa Academica//PT-BR",
    "CALSCALE:GREGORIAN"
  ];
  const stamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

  for (const ev of eventos) {
    if (!ev.data) continue;
    const dtStart = ev.data.replace(/-/g, "");
    const nextDate = new Date(`${ev.data}T00:00:00`);
    nextDate.setDate(nextDate.getDate() + 1);
    const dtEnd = [
      nextDate.getFullYear(),
      String(nextDate.getMonth() + 1).padStart(2, "0"),
      String(nextDate.getDate()).padStart(2, "0")
    ].join("");

    const cat = CAT_EVENTO_LABEL[ev.tipo] || "Compromisso";
    const desc = ev.disciplina ? `Disciplina: ${ev.disciplina}` : "Caderno de Estudo";
    linhas.push(
      "BEGIN:VEVENT",
      `UID:${ev.id}@caderno-de-estudo`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${dtStart}`,
      `DTEND;VALUE=DATE:${dtEnd}`,
      `SUMMARY:[${escaparICS(cat)}] ${escaparICS(ev.titulo)}`,
      `DESCRIPTION:${escaparICS(desc)}`,
      "END:VEVENT"
    );
  }
  linhas.push("END:VCALENDAR");
  return linhas.join("\r\n");
}

export class AcademicWorkspace {
  constructor({ mostrarToast, a11y, getCatalogo, onAbrirBaralhoPorId, onBackupRestaurado }) {
    this._toast = mostrarToast;
    this._a11y = a11y;
    this._getCatalogo = getCatalogo;
    this._onAbrirBaralhoPorId = onAbrirBaralhoPorId;
    this._onBackupRestaurado = onBackupRestaurado;

    this._notas = getNotes();
    this._eventos = getAgendaEvents();
    this._bases = getResearchBases();
    this._focoStats = getFocusStats();

    const agora = new Date();
    this._calAno = agora.getFullYear();
    this._calMes = agora.getMonth();
    this._calDiaSelecionado = null;
    this._catBaseAtiva = "";

    // Estado do cronômetro Pomodoro (intervalo único controlado)
    this._focoMinutos = 25;
    this._focoSegundosRestantes = 25 * 60;
    this._focoRodando = false;
    this._focoIntervalId = null;

    this._dom = {
      badgeCountNotas: document.getElementById("badge-count-notas"),
      badgeCountAgenda: document.getElementById("badge-count-agenda"),
      heroPillProva: document.getElementById("hero-pill-prova"),
      statProximaProva: document.getElementById("stat-proxima-prova"),

      // Notas
      formNota: document.getElementById("form-nota"),
      tituloFormNota: document.getElementById("titulo-form-nota"),
      notaIdEdicao: document.getElementById("nota-id-edicao"),
      notaTipo: document.getElementById("nota-tipo"),
      notaDisciplina: document.getElementById("nota-disciplina"),
      notaTitulo: document.getElementById("nota-titulo"),
      grupoCitacao: document.getElementById("grupo-citacao"),
      notaCitacao: document.getElementById("nota-citacao"),
      notaReferencia: document.getElementById("nota-referencia"),
      notaPagina: document.getElementById("nota-pagina"),
      notaConteudo: document.getElementById("nota-conteudo"),
      notaTags: document.getElementById("nota-tags"),
      btnSalvarNota: document.getElementById("btn-salvar-nota"),
      btnCancelarEdicaoNota: document.getElementById("btn-cancelar-edicao-nota"),
      filtroNotasBusca: document.getElementById("filtro-notas-busca"),
      filtroNotasTipo: document.getElementById("filtro-notas-tipo"),
      listaNotas: document.getElementById("lista-notas"),
      estadoVazioNotas: document.getElementById("estado-vazio-notas"),
      btnExportarNotasMd: document.getElementById("btn-exportar-notas-md"),
      btnExportarNotasPdf: document.getElementById("btn-exportar-notas-pdf"),
      btnCarregarFichasHlrc: document.getElementById("btn-carregar-fichas-hlrc"),

      // Agenda
      btnCalPrev: document.getElementById("btn-cal-prev"),
      btnCalNext: document.getElementById("btn-cal-next"),
      calMesTitulo: document.getElementById("cal-mes-titulo"),
      calendarioGrade: document.getElementById("calendario-grade"),
      btnCalHoje: document.getElementById("btn-cal-hoje"),
      btnCalTodos: document.getElementById("btn-cal-todos"),
      formEvento: document.getElementById("form-evento"),
      eventoData: document.getElementById("evento-data"),
      eventoTipo: document.getElementById("evento-tipo"),
      eventoTitulo: document.getElementById("evento-titulo"),
      eventoDisciplina: document.getElementById("evento-disciplina"),
      eventoBaralho: document.getElementById("evento-baralho"),
      tituloListaEventos: document.getElementById("titulo-lista-eventos"),
      listaEventos: document.getElementById("lista-eventos"),
      estadoVazioEventos: document.getElementById("estado-vazio-eventos"),
      btnExportarAgendaIcs: document.getElementById("btn-exportar-agenda-ics"),
      btnRoteiroHlrc: document.getElementById("btn-agenda-roteiro-hlrc"),

      // Pesquisa & Bases
      pesquisaQuery: document.getElementById("pesquisa-query"),
      btnLimparQuery: document.getElementById("btn-limpar-query"),
      opChips: [...document.querySelectorAll("[data-op]")],
      catChips: [...document.querySelectorAll("[data-base-cat]")],
      btnToggleAddBase: document.getElementById("btn-toggle-add-base"),
      formNovaBase: document.getElementById("form-nova-base"),
      baseNome: document.getElementById("base-nome"),
      baseCategoria: document.getElementById("base-categoria"),
      baseUrl: document.getElementById("base-url"),
      baseDesc: document.getElementById("base-desc"),
      btnCancelarBase: document.getElementById("btn-cancelar-base"),
      listaBases: document.getElementById("lista-bases"),

      // Pomodoro
      btnToggleFoco: document.getElementById("btn-toggle-foco"),
      focoMiniTempo: document.getElementById("foco-mini-tempo"),
      painelFoco: document.getElementById("painel-foco"),
      focoFaseLabel: document.getElementById("foco-fase-label"),
      focoRelogio: document.getElementById("foco-relogio"),
      focoHojeBadge: document.getElementById("foco-hoje-badge"),
      presetButtons: [...document.querySelectorAll("[data-focus-preset]")],
      btnFocoIniciar: document.getElementById("btn-foco-iniciar"),
      btnFocoResetar: document.getElementById("btn-foco-resetar"),
      btnFecharFoco: document.getElementById("btn-fechar-foco"),

      // Backup
      btnToggleBackup: document.getElementById("btn-toggle-backup"),
      painelBackup: document.getElementById("painel-backup"),
      btnExportarBackup: document.getElementById("btn-exportar-backup"),
      inputImportarBackup: document.getElementById("input-importar-backup"),
      btnFecharBackup: document.getElementById("btn-fechar-backup")
    };

    this._vincularEventos();
    this._dom.eventoData.value = hojeISO();
    this.atualizarTudo();
  }

  recarregarDoStorage() {
    this._notas = getNotes();
    this._eventos = getAgendaEvents();
    this._bases = getResearchBases();
    this._focoStats = getFocusStats();
    this.atualizarTudo();
  }

  atualizarCatalogoVinculado() {
    const catalogo = this._getCatalogo();
    const sel = this._dom.eventoBaralho;
    const valorAtual = sel.value;
    sel.replaceChildren(criarEl("option", { text: "Nenhum baralho vinculado", attrs: { value: "" } }));
    for (const item of catalogo) {
      sel.appendChild(
        criarEl("option", {
          text: `${item.disciplina} — ${item.titulo}`,
          attrs: { value: item.id }
        })
      );
    }
    sel.value = catalogo.some((i) => i.id === valorAtual) ? valorAtual : "";
    this.renderAgenda();
    this.atualizarContadoresEBanner();
  }

  atualizarTudo() {
    this.renderNotas();
    this.renderCalendario();
    this.renderAgenda();
    this.renderBases();
    this.renderFoco();
    this.atualizarContadoresEBanner();
  }

  agendarRevisaoEspacada({ titulo, disciplina = "", baralhoId = "", dias = [1, 3, 7] }) {
    const baseTitulo = String(titulo || "Conteúdo estudado").trim();
    const agora = new Date();
    let criados = 0;

    for (const d of dias) {
      const alvo = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + d);
      const iso = `${alvo.getFullYear()}-${String(alvo.getMonth() + 1).padStart(2, "0")}-${String(alvo.getDate()).padStart(2, "0")}`;
      const desc = `Revisão D+${d} — ${baseTitulo}`;
      const duplicado = this._eventos.some((e) => !e.concluido && e.data === iso && e.titulo === desc);
      if (duplicado) continue;
      this._eventos.push({
        id: `ev-rev-${Date.now()}-${d}-${Math.random().toString(36).slice(2, 5)}`,
        data: iso,
        tipo: "meta",
        titulo: desc,
        disciplina: String(disciplina || ""),
        baralhoId: String(baralhoId || ""),
        concluido: false
      });
      criados += 1;
    }

    if (criados > 0) {
      this._eventos.sort((a, b) => a.data.localeCompare(b.data));
      saveAgendaEvents(this._eventos);
      this.renderCalendario();
      this.renderAgenda();
      this.atualizarContadoresEBanner();
    }
    return criados;
  }

  obterProximoEventoPorBaralho(baralhoId) {
    const hoje = hojeISO();
    const futuros = this._eventos
      .filter((e) => !e.concluido && e.baralhoId === baralhoId && e.data >= hoje)
      .sort((a, b) => a.data.localeCompare(b.data));
    return futuros[0] || null;
  }

  adicionarNotaRapidaDaCarta({ disciplina, codigo, tema, referencia, localizacao, texto, citacao = "" }) {
    const limpa = String(texto || "").trim();
    const citLimpa = String(citacao || "").trim();
    if (!limpa && !citLimpa) return false;
    const nova = {
      id: `nota-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tipo: "fichamento",
      disciplina: disciplina || "Estudo",
      titulo: `${codigo} — ${tema}`,
      citacao: citLimpa,
      referencia: referencia || "",
      pagina: localizacao || "",
      conteudo: limpa || "Trecho arquivado via Vide Verso para conferência e estudo.",
      tags: [codigo, citLimpa ? "vide-verso" : "carta"],
      criadaEm: new Date().toISOString()
    };
    this._notas.unshift(nova);
    saveNotes(this._notas);
    this.renderNotas();
    this.atualizarContadoresEBanner();
    return true;
  }

  atualizarContadoresEBanner() {
    this._dom.badgeCountNotas.textContent = String(this._notas.length);
    const pendentes = this._eventos.filter((e) => !e.concluido);
    this._dom.badgeCountAgenda.textContent = String(pendentes.length);

    const hoje = hojeISO();
    const proximos = pendentes
      .filter((e) => e.data >= hoje)
      .sort((a, b) => a.data.localeCompare(b.data));

    if (proximos.length > 0) {
      const p = proximos[0];
      const dias = calcularDiasRestantes(p.data);
      const prazo = dias === 0 ? "hoje" : dias === 1 ? "amanhã" : `em ${dias} dias`;
      this._dom.statProximaProva.textContent = `${p.titulo} (${prazo})`;
      this._dom.heroPillProva.hidden = false;
    } else {
      this._dom.heroPillProva.hidden = true;
    }
  }

  _vincularEventos() {
    const d = this._dom;

    // --- NOTAS ---
    d.notaTipo.addEventListener("change", () => {
      d.grupoCitacao.hidden = d.notaTipo.value !== "fichamento";
    });

    d.formNota.addEventListener("submit", (e) => {
      e.preventDefault();
      const disciplina = d.notaDisciplina.value.trim();
      const titulo = d.notaTitulo.value.trim();
      const conteudo = d.notaConteudo.value.trim();
      if (!disciplina || !titulo || !conteudo) return;

      const tags = d.notaTags.value
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const editId = d.notaIdEdicao.value;
      const registro = {
        id: editId || `nota-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        tipo: d.notaTipo.value,
        disciplina,
        titulo,
        citacao: d.notaTipo.value === "fichamento" ? d.notaCitacao.value.trim() : "",
        referencia: d.notaTipo.value === "fichamento" ? d.notaReferencia.value.trim() : "",
        pagina: d.notaTipo.value === "fichamento" ? d.notaPagina.value.trim() : "",
        conteudo,
        tags,
        criadaEm: new Date().toISOString()
      };

      if (editId) {
        const idx = this._notas.findIndex((n) => n.id === editId);
        if (idx >= 0) {
          registro.criadaEm = this._notas[idx].criadaEm;
          this._notas[idx] = registro;
        }
        this._toast("Apontamento atualizado.");
      } else {
        this._notas.unshift(registro);
        this._toast("Apontamento salvo no caderno.");
      }

      saveNotes(this._notas);
      this._limparFormNota();
      this.renderNotas();
      this.atualizarContadoresEBanner();
    });

    d.btnCancelarEdicaoNota.addEventListener("click", () => this._limparFormNota());
    d.filtroNotasBusca.addEventListener("input", () => this.renderNotas());
    d.filtroNotasTipo.addEventListener("change", () => this.renderNotas());

    d.btnCarregarFichasHlrc.addEventListener("click", async () => {
      try {
        const resp = await fetch("./estudos/apontamentos-hlrc.json");
        if (!resp.ok) throw new Error("fetch");
        const data = await resp.json();
        const fichas = Array.isArray(data.notas) ? data.notas : [];
        const idsAtuais = new Set(this._notas.map((n) => n.id));
        const novas = fichas.filter((f) => !idsAtuais.has(f.id)).map((f) => ({
          ...f,
          atualizadaEm: new Date().toISOString()
        }));
        if (novas.length === 0) {
          this._toast("As 6 fichas-base de História da Leitura já estão nos seus Apontamentos!");
          return;
        }
        this._notas = [...novas, ...this._notas];
        saveNotes(this._notas);
        this.renderNotas();
        this.atualizarContadoresEBanner();
        this._toast(`${novas.length} ficha(s)-base de História da Leitura carregada(s) nos Apontamentos!`);
      } catch {
        this._toast("Não foi possível carregar as fichas-base da disciplina.");
      }
    });

    d.btnRoteiroHlrc.addEventListener("click", () => {
      const agora = new Date();
      const plano = [
        { d: 0, tipo: "leitura", titulo: "História da Leitura — Unidade I (Oralidade, Escritas e Antiguidade)", baralhoId: "hlrc-u1-antiguidade" },
        { d: 2, tipo: "leitura", titulo: "História da Leitura — Unidade II (Idade Média, Imprensa e Brasil)", baralhoId: "hlrc-u2-media-imprensa" },
        { d: 4, tipo: "leitura", titulo: "História da Leitura — Unidade III (Documentação e Era Digital)", baralhoId: "hlrc-u3-modernidade-digital" },
        { d: 6, tipo: "meta", titulo: "Revisão Integrada: Cruzadas + Complete as Lacunas (HLRC)", baralhoId: "" },
        { d: 7, tipo: "prova", titulo: "Simulado Geral — História da Leitura e dos Registros (3 Unidades)", baralhoId: "hlrc-u1-antiguidade" }
      ];
      let criados = 0;
      for (const item of plano) {
        const alvo = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + item.d);
        const iso = `${alvo.getFullYear()}-${String(alvo.getMonth() + 1).padStart(2, "0")}-${String(alvo.getDate()).padStart(2, "0")}`;
        const dup = this._eventos.some((e) => !e.concluido && e.titulo === item.titulo);
        if (dup) continue;
        this._eventos.push({
          id: `ev-hlrc-${Date.now()}-${item.d}-${Math.random().toString(36).slice(2, 5)}`,
          data: iso,
          tipo: item.tipo,
          titulo: item.titulo,
          disciplina: "História da Leitura e dos Registros do Conhecimento",
          baralhoId: item.baralhoId,
          concluido: false
        });
        criados += 1;
      }
      if (criados > 0) {
        this._eventos.sort((a, b) => a.data.localeCompare(b.data));
        saveAgendaEvents(this._eventos);
        this.renderCalendario();
        this.renderAgenda();
        this.atualizarContadoresEBanner();
        this._toast(`Roteiro de 7 dias (${criados} etapas) adicionado à Agenda!`);
      } else {
        this._toast("O roteiro de estudo de História da Leitura já está agendado!");
      }
    });

    d.btnExportarNotasPdf.addEventListener("click", () => {
      if (this._notas.length === 0) {
        this._toast("Ainda não há apontamentos para exportar em PDF.");
        return;
      }
      if (exportarApontamentosPDF(this._notas)) {
        this._toast("Apontamentos exportados em PDF (.pdf)!");
      }
    });

    d.btnExportarNotasMd.addEventListener("click", () => {
      if (this._notas.length === 0) {
        this._toast("Ainda não há apontamentos para exportar.");
        return;
      }
      const blocos = ["# Caderno de Apontamentos e Fichamento\n"];
      for (const n of this._notas) {
        blocos.push(`## ${n.titulo}`);
        blocos.push(`- **Tipo:** ${TIPO_NOTA_LABEL[n.tipo] || n.tipo}`);
        blocos.push(`- **Disciplina:** ${n.disciplina}`);
        if (n.referencia || n.pagina) {
          blocos.push(`- **Fonte:** ${[n.referencia, n.pagina].filter(Boolean).join(" · ")}`);
        }
        if (n.tags?.length) {
          blocos.push(`- **Tags:** ${n.tags.join(", ")}`);
        }
        if (n.citacao) {
          blocos.push(`\n> "${n.citacao}"`);
        }
        blocos.push(`\n${n.conteudo}\n\n---\n`);
      }
      baixarArquivoTexto(`apontamentos-caderno-${hojeISO()}.md`, blocos.join("\n"), "text/markdown;charset=utf-8");
      this._toast("Apontamentos exportados em Markdown (.md).");
    });

    // --- AGENDA ---
    d.btnCalPrev.addEventListener("click", () => {
      this._calMes -= 1;
      if (this._calMes < 0) {
        this._calMes = 11;
        this._calAno -= 1;
      }
      this.renderCalendario();
    });

    d.btnCalNext.addEventListener("click", () => {
      this._calMes += 1;
      if (this._calMes > 11) {
        this._calMes = 0;
        this._calAno += 1;
      }
      this.renderCalendario();
    });

    d.btnCalHoje.addEventListener("click", () => {
      const agora = new Date();
      this._calAno = agora.getFullYear();
      this._calMes = agora.getMonth();
      this._calDiaSelecionado = null;
      d.eventoData.value = hojeISO();
      this.renderCalendario();
      this.renderAgenda();
    });

    d.btnCalTodos.addEventListener("click", () => {
      this._calDiaSelecionado = null;
      this.renderCalendario();
      this.renderAgenda();
    });

    d.formEvento.addEventListener("submit", (e) => {
      e.preventDefault();
      const data = d.eventoData.value;
      const titulo = d.eventoTitulo.value.trim();
      if (!data || !titulo) return;

      const novo = {
        id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        data,
        tipo: d.eventoTipo.value,
        titulo,
        disciplina: d.eventoDisciplina.value.trim(),
        baralhoId: d.eventoBaralho.value || "",
        concluido: false
      };

      this._eventos.push(novo);
      this._eventos.sort((a, b) => a.data.localeCompare(b.data));
      saveAgendaEvents(this._eventos);
      d.eventoTitulo.value = "";
      this._toast("Compromisso adicionado à agenda.");
      this.renderCalendario();
      this.renderAgenda();
      this.atualizarContadoresEBanner();
    });

    d.btnExportarAgendaIcs.addEventListener("click", () => {
      const ativos = this._eventos.filter((e) => !e.concluido);
      if (ativos.length === 0) {
        this._toast("Não há compromissos pendentes para exportar.");
        return;
      }
      baixarArquivoTexto(`agenda-caderno-${hojeISO()}.ics`, gerarConteudoICS(ativos), "text/calendar;charset=utf-8");
      this._toast("Arquivo .ics gerado. Abra-o no celular ou Google Agenda.");
    });

    // --- PESQUISA & BASES ---
    d.btnLimparQuery.addEventListener("click", () => {
      d.pesquisaQuery.value = "";
      d.pesquisaQuery.focus();
    });

    for (const chip of d.opChips) {
      chip.addEventListener("click", () => {
        const op = chip.getAttribute("data-op") || "";
        const input = d.pesquisaQuery;
        const start = input.selectionStart ?? input.value.length;
        const end = input.selectionEnd ?? input.value.length;
        const val = input.value;
        input.value = val.slice(0, start) + op + val.slice(end);
        const cursor = op === '""' || op === "()" ? start + 1 : start + op.length;
        input.focus();
        input.setSelectionRange(cursor, cursor);
      });
    }

    for (const chip of d.catChips) {
      chip.addEventListener("click", () => {
        this._catBaseAtiva = chip.getAttribute("data-base-cat") || "";
        for (const c of d.catChips) {
          c.classList.toggle("is-active", c === chip);
        }
        this.renderBases();
      });
    }

    d.btnToggleAddBase.addEventListener("click", () => {
      const abrindo = d.formNovaBase.hidden;
      d.formNovaBase.hidden = !abrindo;
      d.btnToggleAddBase.setAttribute("aria-expanded", String(abrindo));
    });

    d.btnCancelarBase.addEventListener("click", () => {
      d.formNovaBase.hidden = true;
      d.btnToggleAddBase.setAttribute("aria-expanded", "false");
    });

    d.formNovaBase.addEventListener("submit", (e) => {
      e.preventDefault();
      const nome = d.baseNome.value.trim();
      const url = d.baseUrl.value.trim();
      if (!nome || !url) return;
      if (!validarUrlSegura(url)) {
        this._toast("Informe uma URL válida iniciada por https:// ou http://.");
        return;
      }
      const nova = {
        id: `base-custom-${Date.now()}`,
        nome,
        categoria: d.baseCategoria.value,
        icone: "database",
        url: url.replace("{q}", ""),
        searchUrl: url.includes("{q}") ? url : null,
        descricao: d.baseDesc.value.trim() || "Portal personalizado cadastrado pelo estudante.",
        padrao: false
      };
      this._bases.unshift(nova);
      saveResearchBases(this._bases);
      d.formNovaBase.reset();
      d.formNovaBase.hidden = true;
      d.btnToggleAddBase.setAttribute("aria-expanded", "false");
      this.renderBases();
      this._toast(`Base "${nome}" adicionada.`);
    });

    // --- POMODORO ---
    d.btnToggleFoco.addEventListener("click", () => {
      const abrindo = d.painelFoco.hidden;
      d.painelFoco.hidden = !abrindo;
      d.btnToggleFoco.setAttribute("aria-expanded", String(abrindo));
      if (abrindo) {
        d.painelBackup.hidden = true;
        d.btnToggleBackup.setAttribute("aria-expanded", "false");
      }
    });

    d.btnFecharFoco.addEventListener("click", () => {
      d.painelFoco.hidden = true;
      d.btnToggleFoco.setAttribute("aria-expanded", "false");
    });

    for (const btn of d.presetButtons) {
      btn.addEventListener("click", () => {
        const mins = Number(btn.getAttribute("data-focus-preset")) || 25;
        this._pararIntervaloFoco();
        this._focoMinutos = mins;
        this._focoSegundosRestantes = mins * 60;
        for (const b of d.presetButtons) {
          b.setAttribute("aria-pressed", String(b === btn));
        }
        this.renderFoco();
      });
    }

    d.btnFocoIniciar.addEventListener("click", () => {
      if (this._focoRodando) {
        this._pararIntervaloFoco();
        this.renderFoco();
      } else {
        this._iniciarIntervaloFoco();
      }
    });

    d.btnFocoResetar.addEventListener("click", () => {
      this._pararIntervaloFoco();
      this._focoSegundosRestantes = this._focoMinutos * 60;
      this.renderFoco();
    });

    // --- BACKUP PORTÁTIL ---
    d.btnToggleBackup.addEventListener("click", () => {
      const abrindo = d.painelBackup.hidden;
      d.painelBackup.hidden = !abrindo;
      d.btnToggleBackup.setAttribute("aria-expanded", String(abrindo));
      if (abrindo) {
        d.painelFoco.hidden = true;
        d.btnToggleFoco.setAttribute("aria-expanded", "false");
      }
    });

    d.btnFecharBackup.addEventListener("click", () => {
      d.painelBackup.hidden = true;
      d.btnToggleBackup.setAttribute("aria-expanded", "false");
    });

    d.btnExportarBackup.addEventListener("click", () => {
      const snapshot = exportarBackupCompleto();
      baixarArquivoTexto(
        `backup-caderno-de-estudo-${hojeISO()}.json`,
        JSON.stringify(snapshot, null, 2),
        "application/json;charset=utf-8"
      );
      this._toast("Backup completo exportado em .json.");
    });

    d.inputImportarBackup.addEventListener("change", async (event) => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) return;
      try {
        const parsed = JSON.parse(await file.text());
        const res = restaurarBackupCompleto(parsed);
        if (!res.ok) {
          this._toast(res.erro);
          return;
        }
        this.recarregarDoStorage();
        this._onBackupRestaurado();
        d.painelBackup.hidden = true;
        d.btnToggleBackup.setAttribute("aria-expanded", "false");
        this._toast("Backup restaurado com sucesso!");
      } catch {
        this._toast("Arquivo de backup inválido.");
      }
    });
  }

  _limparFormNota() {
    const d = this._dom;
    d.formNota.reset();
    d.notaIdEdicao.value = "";
    d.grupoCitacao.hidden = true;
    d.tituloFormNota.textContent = "Novo apontamento ou ficha";
    d.btnSalvarNota.textContent = "Salvar no caderno";
    d.btnCancelarEdicaoNota.hidden = true;
  }

  renderNotas() {
    const d = this._dom;
    const busca = normalizar(d.filtroNotasBusca.value);
    const tipo = d.filtroNotasTipo.value;

    const filtradas = this._notas.filter((n) => {
      if (tipo && n.tipo !== tipo) return false;
      if (busca) {
        const alvo = normalizar(
          `${n.titulo} ${n.disciplina} ${n.conteudo} ${n.citacao || ""} ${n.referencia || ""} ${(n.tags || []).join(" ")}`
        );
        if (!alvo.includes(busca)) return false;
      }
      return true;
    });

    d.listaNotas.replaceChildren();
    d.estadoVazioNotas.hidden = filtradas.length > 0;

    for (const n of filtradas) {
      const badges = [
        criarEl("span", { className: "badge badge-discipline", text: n.disciplina }),
        criarEl("span", { className: "badge badge-period", text: TIPO_NOTA_LABEL[n.tipo] || n.tipo })
      ];
      for (const tag of n.tags || []) {
        badges.push(criarEl("span", { className: "badge", text: `#${tag}` }));
      }

      const btnCopiar = criarEl("button", { className: "btn btn-ghost btn-sm", text: "Copiar", attrs: { type: "button" } });
      btnCopiar.addEventListener("click", async () => {
        const partes = [];
        if (n.citacao) partes.push(`"${n.citacao}"`);
        partes.push(n.conteudo);
        if (n.referencia || n.pagina) partes.push(`(${[n.referencia, n.pagina].filter(Boolean).join(", ")})`);
        try {
          await navigator.clipboard.writeText(partes.join("\n"));
          this._toast("Apontamento copiado para a área de transferência.");
        } catch {
          this._toast("Não foi possível copiar automaticamente neste navegador.");
        }
      });

      const btnEditar = criarEl("button", { className: "btn btn-secondary btn-sm", text: "Editar", attrs: { type: "button" } });
      btnEditar.addEventListener("click", () => {
        d.notaIdEdicao.value = n.id;
        d.notaTipo.value = n.tipo || "apontamento";
        d.grupoCitacao.hidden = d.notaTipo.value !== "fichamento";
        d.notaDisciplina.value = n.disciplina || "";
        d.notaTitulo.value = n.titulo || "";
        d.notaCitacao.value = n.citacao || "";
        d.notaReferencia.value = n.referencia || "";
        d.notaPagina.value = n.pagina || "";
        d.notaConteudo.value = n.conteudo || "";
        d.notaTags.value = (n.tags || []).join(", ");
        d.tituloFormNota.textContent = "Editando apontamento";
        d.btnSalvarNota.textContent = "Atualizar ficha";
        d.btnCancelarEdicaoNota.hidden = false;
        d.notaTitulo.focus();
      });

      const btnExcluir = criarEl("button", { className: "btn btn-ghost btn-sm", text: "Excluir", attrs: { type: "button" } });
      btnExcluir.addEventListener("click", () => {
        this._notas = this._notas.filter((x) => x.id !== n.id);
        saveNotes(this._notas);
        this.renderNotas();
        this.atualizarContadoresEBanner();
        this._toast("Apontamento excluído.");
      });

      const dataFmt = n.criadaEm ? formatarDataBR(n.criadaEm.slice(0, 10)) : "";
      const children = [
        criarEl("div", { className: "note-card-header" }, [
          criarEl("div", { className: "deck-meta" }, badges)
        ]),
        criarEl("h4", { className: "note-title", text: n.titulo })
      ];

      if (n.citacao) {
        children.push(criarEl("blockquote", { className: "note-quote", text: `"${n.citacao}"` }));
      }
      children.push(criarEl("p", { className: "note-body", text: n.conteudo }));
      if (n.referencia || n.pagina) {
        children.push(
          criarEl("p", {
            className: "note-ref",
            text: `§ ${[n.referencia, n.pagina].filter(Boolean).join(" · ")}`
          })
        );
      }

      children.push(
        criarEl("div", { className: "note-footer" }, [
          criarEl("span", { className: "note-date", text: dataFmt ? `Registrado em ${dataFmt}` : "" }),
          criarEl("div", { className: "event-actions" }, [btnCopiar, btnEditar, btnExcluir])
        ])
      );

      d.listaNotas.appendChild(
        criarEl("article", { className: `note-card is-${n.tipo || "apontamento"}` }, children)
      );
    }
  }

  renderCalendario() {
    const d = this._dom;
    d.calMesTitulo.textContent = `${MESES_PT[this._calMes]} ${this._calAno}`;
    d.btnCalTodos.hidden = !this._calDiaSelecionado;

    const primeiroDia = new Date(this._calAno, this._calMes, 1).getDay();
    const totalDias = new Date(this._calAno, this._calMes + 1, 0).getDate();
    const hoje = hojeISO();

    const datasComEvento = new Set(this._eventos.filter((e) => !e.concluido).map((e) => e.data));

    d.calendarioGrade.replaceChildren();
    for (let i = 0; i < primeiroDia; i += 1) {
      d.calendarioGrade.appendChild(criarEl("span", { className: "cal-day is-empty", attrs: { "aria-hidden": "true" } }));
    }

    for (let dia = 1; dia <= totalDias; dia += 1) {
      const iso = `${this._calAno}-${String(this._calMes + 1).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
      let cls = "cal-day";
      if (iso === hoje) cls += " is-today";
      if (iso === this._calDiaSelecionado) cls += " is-selected";

      const temEv = datasComEvento.has(iso);
      const btn = criarEl(
        "button",
        {
          className: cls,
          attrs: {
            type: "button",
            "aria-label": `${dia} de ${MESES_PT[this._calMes]}${temEv ? " (com compromisso)" : ""}`
          }
        },
        [
          criarEl("span", { text: String(dia) }),
          temEv ? criarEl("span", { className: "cal-dot", attrs: { "aria-hidden": "true" } }) : null
        ]
      );

      btn.addEventListener("click", () => {
        this._calDiaSelecionado = this._calDiaSelecionado === iso ? null : iso;
        d.eventoData.value = iso;
        this.renderCalendario();
        this.renderAgenda();
      });

      d.calendarioGrade.appendChild(btn);
    }
  }

  renderAgenda() {
    const d = this._dom;
    const catalogo = this._getCatalogo();
    const filtrados = this._calDiaSelecionado
      ? this._eventos.filter((e) => e.data === this._calDiaSelecionado)
      : [...this._eventos];

    d.tituloListaEventos.textContent = this._calDiaSelecionado
      ? `Compromissos de ${formatarDataBR(this._calDiaSelecionado)}`
      : "Próximos compromissos";

    filtrados.sort((a, b) => Number(a.concluido) - Number(b.concluido) || a.data.localeCompare(b.data));

    d.listaEventos.replaceChildren();
    d.estadoVazioEventos.hidden = filtrados.length > 0;

    for (const ev of filtrados) {
      const dias = calcularDiasRestantes(ev.data);
      let labelPrazo = formatarDataBR(ev.data);
      if (!ev.concluido && dias !== null) {
        if (dias === 0) labelPrazo += " · Hoje";
        else if (dias === 1) labelPrazo += " · Amanhã";
        else if (dias > 1) labelPrazo += ` · Em ${dias} dias`;
        else labelPrazo += ` · Há ${Math.abs(dias)} dia(s)`;
      }

      const badges = [
        criarEl("span", { className: "badge badge-period", text: CAT_EVENTO_LABEL[ev.tipo] || ev.tipo }),
        criarEl("span", { className: "badge", text: labelPrazo })
      ];
      if (ev.disciplina) {
        badges.push(criarEl("span", { className: "badge badge-discipline", text: ev.disciplina }));
      }

      const acoes = [];
      let infoBaralho = null;
      if (ev.baralhoId) {
        const deckMeta = catalogo.find((c) => c.id === ev.baralhoId);
        if (deckMeta) {
          const prog = getDeckProgress(deckMeta.id);
          const emRev = Object.values(prog).filter((p) => p.emRevisao).length;
          infoBaralho = criarEl("p", {
            className: "event-meta-text",
            text: `Baralho vinculado: ${deckMeta.titulo} (${emRev} carta(s) em revisão)`
          });

          const btnEstudar = criarEl("button", {
            className: "btn btn-primary btn-sm",
            text: emRev > 0 ? `Revisar (${emRev})` : "Estudar baralho",
            attrs: { type: "button" }
          });
          btnEstudar.addEventListener("click", () => {
            this._onAbrirBaralhoPorId(deckMeta.id, emRev > 0);
          });
          acoes.push(btnEstudar);
        }
      }

      const btnDone = criarEl("button", {
        className: "btn btn-secondary btn-sm",
        text: ev.concluido ? "Reabrir" : "Concluir",
        attrs: { type: "button" }
      });
      btnDone.addEventListener("click", () => {
        ev.concluido = !ev.concluido;
        saveAgendaEvents(this._eventos);
        this.renderCalendario();
        this.renderAgenda();
        this.atualizarContadoresEBanner();
      });

      const btnIcs = criarEl("button", {
        className: "btn btn-ghost btn-sm",
        text: ".ics",
        attrs: { type: "button", "aria-label": `Exportar ${ev.titulo} para calendário (.ics)` }
      });
      btnIcs.addEventListener("click", () => {
        baixarArquivoTexto(`evento-${ev.data}.ics`, gerarConteudoICS([ev]), "text/calendar;charset=utf-8");
        this._toast("Evento exportado em .ics.");
      });

      const btnDel = criarEl("button", {
        className: "btn btn-ghost btn-sm",
        text: "Remover",
        attrs: { type: "button" }
      });
      btnDel.addEventListener("click", () => {
        this._eventos = this._eventos.filter((x) => x.id !== ev.id);
        saveAgendaEvents(this._eventos);
        this.renderCalendario();
        this.renderAgenda();
        this.atualizarContadoresEBanner();
        this._toast("Compromisso removido.");
      });

      acoes.push(btnDone, btnIcs, btnDel);

      const card = criarEl(
        "article",
        { className: `event-card cat-${ev.tipo || "prova"}${ev.concluido ? " is-done" : ""}` },
        [
          criarEl("div", { className: "event-top" }, [criarEl("div", { className: "deck-meta" }, badges)]),
          criarEl("h4", { className: "event-title", text: ev.titulo }),
          infoBaralho,
          criarEl("div", { className: "event-actions" }, acoes)
        ]
      );
      d.listaEventos.appendChild(card);
    }
  }

  renderBases() {
    const d = this._dom;
    const filtradas = this._catBaseAtiva
      ? this._bases.filter((b) => b.categoria === this._catBaseAtiva)
      : this._bases;

    d.listaBases.replaceChildren();

    for (const base of filtradas) {
      const iconId = `ic-${base.icone || "database"}`;
      const btnPesquisar = criarEl("button", {
        className: "btn btn-primary btn-sm",
        attrs: { type: "button" }
      }, [
        criarSvgIcone("ic-search", "ic ic-sm"),
        document.createTextNode("Pesquisar")
      ]);

      btnPesquisar.addEventListener("click", () => {
        const termo = d.pesquisaQuery.value.trim();
        let destino = base.url;
        if (termo && base.searchUrl) {
          destino = base.searchUrl.replace("{q}", encodeURIComponent(termo));
        }
        if (!validarUrlSegura(destino)) {
          this._toast("Endereço inválido para esta base.");
          return;
        }
        window.open(destino, "_blank", "noopener,noreferrer");
      });

      const acoes = [btnPesquisar];

      if (!base.padrao) {
        const btnDel = criarEl("button", {
          className: "btn btn-ghost btn-sm",
          text: "Remover",
          attrs: { type: "button" }
        });
        btnDel.addEventListener("click", () => {
          this._bases = this._bases.filter((x) => x.id !== base.id);
          if (this._bases.length === 0) {
            this._bases = structuredClone(DEFAULT_RESEARCH_BASES);
          }
          saveResearchBases(this._bases);
          this.renderBases();
          this._toast("Base personalizada removida.");
        });
        acoes.push(btnDel);
      }

      const card = criarEl("article", { className: "base-card" }, [
        criarEl("div", {}, [
          criarEl("div", { className: "base-card-top" }, [
            criarEl("span", { className: "base-icon-box" }, [criarSvgIcone(iconId)]),
            criarEl("span", { className: "badge", text: CAT_BASE_LABEL[base.categoria] || base.categoria })
          ]),
          criarEl("h3", { className: "base-title", text: base.nome }),
          criarEl("p", { className: "base-desc", text: base.descricao })
        ]),
        criarEl("div", { className: "base-actions" }, acoes)
      ]);

      d.listaBases.appendChild(card);
    }
  }

  _formatarRelogio(segundos) {
    const m = Math.floor(segundos / 60);
    const s = segundos % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  _iniciarIntervaloFoco() {
    this._pararIntervaloFoco();
    if (this._focoSegundosRestantes <= 0) {
      this._focoSegundosRestantes = this._focoMinutos * 60;
    }
    this._focoRodando = true;
    this._focoIntervalId = window.setInterval(() => {
      this._focoSegundosRestantes -= 1;
      if (this._focoSegundosRestantes <= 0) {
        this._focoSegundosRestantes = 0;
        this._pararIntervaloFoco();
        this._a11y.tocarFeedback("bell");
        if (this._focoMinutos >= 25) {
          this._focoStats = incrementFocusDay(hojeISO());
          this._toast("Bloco de foco concluído! Excelente ritmo — faça uma pausa breve.");
        } else {
          this._toast("Pausa concluída! Pronto para o próximo bloco de estudo.");
        }
      }
      this.renderFoco();
    }, 1000);
    this.renderFoco();
  }

  _pararIntervaloFoco() {
    if (this._focoIntervalId !== null) {
      window.clearInterval(this._focoIntervalId);
      this._focoIntervalId = null;
    }
    this._focoRodando = false;
  }

  renderFoco() {
    const d = this._dom;
    const tempo = this._formatarRelogio(this._focoSegundosRestantes);
    d.focoMiniTempo.textContent = tempo;
    d.focoRelogio.textContent = tempo;
    d.btnFocoIniciar.textContent = this._focoRodando ? "Pausar" : "Iniciar";
    d.btnToggleFoco.classList.toggle("is-running", this._focoRodando);

    const tipoFase = this._focoMinutos >= 25 ? "Sessão de Foco" : "Pausa de Descanso";
    d.focoFaseLabel.textContent = `${tipoFase} · ${this._focoMinutos} min`;

    const blocosHoje = Number(this._focoStats?.porDia?.[hojeISO()]) || 0;
    d.focoHojeBadge.textContent = blocosHoje === 1 ? "1 bloco hoje" : `${blocosHoje} blocos hoje`;
  }
}
