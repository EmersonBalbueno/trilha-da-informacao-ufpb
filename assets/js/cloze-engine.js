import { getClozeTexts, saveClozeTexts } from "./storage.js";
import { exportarLacunasPDF } from "./pdf-export.js";
import { extrairTextoPDF } from "./pdf-module.js";
import { analisarExtensaoTexto, dividirEmBlocos, gerarResumoExtrativo, limparTextoExtraido } from "./text-prep.js";

const STOPWORDS_CLOZE = new Set([
  "A", "O", "AS", "OS", "UM", "UMA", "UNS", "UMAS", "DE", "DO", "DA", "DOS", "DAS",
  "EM", "NO", "NA", "NOS", "NAS", "POR", "PELO", "PELA", "PELOS", "PELAS", "PARA",
  "COM", "SEM", "SOB", "SOBRE", "ENTRE", "ATE", "APOS", "ANTES", "DEPOIS", "DESDE",
  "QUE", "QUAL", "QUAIS", "QUEM", "ONDE", "QUANDO", "COMO", "PORQUE", "POIS", "MAS",
  "POREM", "CONTUDO", "TODAVIA", "ENTRETANTO", "PORTANTO", "ASSIM", "TAMBEM", "AINDA",
  "JA", "NAO", "SIM", "NEM", "OU", "SE", "MAIS", "MENOS", "MUITO", "POUCO",
  "ESSE", "ESSA", "ESSES", "ESSAS", "ESTE", "ESTA", "ESTES", "ESTAS", "ISSO", "ISTO",
  "AQUILO", "AQUELE", "AQUELA", "SEU", "SUA", "SEUS", "SUAS", "MEU", "MINHA", "NOSSO",
  "NOSSA", "CADA", "TODO", "TODA", "TODOS", "TODAS", "OUTRO", "OUTRA", "OUTROS", "OUTRAS",
  "MESMO", "MESMA", "MESMOS", "MESMAS", "APENAS", "SOMENTE", "SENDO", "SIDO", "SER",
  "ESTAR", "TER", "HAVER", "FAZER", "PODER", "DEVER", "FOI", "FORAM", "ERA", "ERAM",
  "SAO", "ESTA", "ESTAO", "TEM", "TINHA", "PODE", "PODEM", "DEVE", "DEVEM", "FOR",
  "ALEM", "FORMA", "MODO", "PARTE", "CASO", "VEZ", "MEIO", "ATRAVES", "DESSA",
  "DESSE", "DESTA", "DESTE", "NESSE", "NESSA", "NESTE", "NESTA", "AQUI", "ALI", "LA",
  "ENTAO", "ENQUANTO", "CONFORME", "SEGUNDO", "DURANTE", "ACERCA", "DIANTE"
]);

export function normalizarCloze(str, ignorarAcentos = true) {
  let s = String(str || "").trim().toLowerCase().replace(/\s+/g, " ");
  if (ignorarAcentos) {
    s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }
  return s;
}

function criarPistaVogais(resposta) {
  const vogais = /[aeiouáàâãéêíóôõúüAEIOUÁÀÂÃÉÊÍÓÔÕÚÜ0-9%]/;
  const chars = [...resposta];
  const masc = chars.map((c) => (c === " " || c === "-" || vogais.test(c) ? c : "_")).join(" ");
  return `Vogais e números na posição: ${masc}`;
}

function criarPistaInicioFim(resposta) {
  const chars = [...resposta];
  if (chars.length <= 3) return `Começa com "${chars[0] || ""}" (${chars.length} caracteres).`;
  return `Começa com "${chars.slice(0, 2).join("")}" e termina com "${chars.slice(-2).join("")}".`;
}

export function parseTextoMarcado(textoMarcado) {
  const regex = /\[\[([^\]|]+?)(?:\|([^\]]+?))?\]\]/g;
  const segmentos = [];
  const lacunas = [];
  let lastIdx = 0;
  let match = regex.exec(textoMarcado);

  while (match !== null) {
    if (match.index > lastIdx) {
      segmentos.push({ tipo: "texto", valor: textoMarcado.slice(lastIdx, match.index) });
    }
    const resposta = match[1].trim();
    const dicasManuais = match[2]
      ? match[2].split("|").map((s) => s.trim()).filter(Boolean)
      : [];

    const dicas = [...dicasManuais];
    if (dicas.length === 0) {
      dicas.push("Releia a frase ao redor e tente evocar o termo-chave do texto.");
    }
    if (dicas.length < 2) {
      dicas.push(criarPistaVogais(resposta));
    }
    if (dicas.length < 3) {
      dicas.push(criarPistaInicioFim(resposta));
    }

    const numero = lacunas.length + 1;
    const lacuna = {
      id: `gap-${numero}`,
      numero,
      resposta,
      dica: dicas[0],
      dicas,
      dicasManuais
    };
    lacunas.push(lacuna);
    segmentos.push({ tipo: "lacuna", lacuna });
    lastIdx = regex.lastIndex;
    match = regex.exec(textoMarcado);
  }

  if (lastIdx < textoMarcado.length) {
    segmentos.push({ tipo: "texto", valor: textoMarcado.slice(lastIdx) });
  }

  return { segmentos, lacunas };
}

export function removerMarcacoes(textoMarcado) {
  return String(textoMarcado || "").replace(/\[\[([^\]|]+?)(?:\|[^\]]+?)?\]\]/g, "$1");
}

export function gerarMarcacoesAutomaticas(textoBruto, densidade = "media") {
  const limpo = limparTextoExtraido(removerMarcacoes(textoBruto));
  const passoMin = densidade === "leve" ? 11 : densidade === "intensa" ? 4 : 7;
  const maxLacunas = densidade === "leve" ? 14 : densidade === "intensa" ? 36 : 24;

  const tokenRegex = /([A-Za-zÀ-ÖØ-öø-ÿ0-9%]+(?:-[A-Za-zÀ-ÖØ-öø-ÿ0-9]+)?)|([^A-Za-zÀ-ÖØ-öø-ÿ0-9%]+)/g;
  const tokens = [];
  let m = tokenRegex.exec(limpo);
  while (m !== null) {
    tokens.push({ isWord: Boolean(m[1]), text: m[0] });
    m = tokenRegex.exec(limpo);
  }

  let palavrasDesdeUltima = passoMin;
  let criadas = 0;
  const usados = new Set();

  for (let i = 0; i < tokens.length; i += 1) {
    const tk = tokens[i];
    if (!tk.isWord) continue;

    if (criadas >= maxLacunas) break;
    const normUpper = tk.text
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toUpperCase();

    const ehNumeroOuPct = /\d/.test(tk.text) && tk.text.length >= 2;
    const ehSigla = /^[A-Z]{3,6}$/.test(tk.text);
    const ehConceito = normUpper.length >= 6 && !STOPWORDS_CLOZE.has(normUpper);

    if (palavrasDesdeUltima >= passoMin && (ehNumeroOuPct || ehSigla || ehConceito) && !usados.has(normUpper)) {
      let pistaAuto = "";
      if (ehNumeroOuPct) pistaAuto = "Dado numérico ou percentual citado no texto";
      else if (ehSigla) pistaAuto = `Sigla de ${tk.text.length} letras citada no artigo`;
      tk.text = pistaAuto ? `[[${tk.text}|${pistaAuto}]]` : `[[${tk.text}]]`;
      usados.add(normUpper);
      criadas += 1;
      palavrasDesdeUltima = 0;
    } else {
      palavrasDesdeUltima += 1;
    }
  }

  return {
    textoMarcado: tokens.map((t) => t.text).join(""),
    totalCriadas: criadas
  };
}

function criarPistaMascara(resposta) {
  const chars = [...resposta];
  if (chars.length <= 2) return `${chars[0] || ""}${"_".repeat(Math.max(0, chars.length - 1))}`;
  const meio = chars.slice(1, -1).map((c) => (c === " " ? " " : c === "-" ? "-" : "_")).join(" ");
  return `${chars[0]} ${meio} ${chars[chars.length - 1]}`;
}

function classeLarguraLacuna(len) {
  if (len <= 5) return "cloze-w-sm";
  if (len <= 9) return "cloze-w-md";
  if (len <= 14) return "cloze-w-lg";
  return "cloze-w-xl";
}

function criarEl(tag, { className, text, attrs } = {}, children = []) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined && text !== null) el.textContent = String(text);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== undefined && v !== null) el.setAttribute(k, String(v));
    }
  }
  for (const ch of children) {
    if (ch) el.appendChild(ch);
  }
  return el;
}

export class ClozeModule {
  constructor({ mostrarToast, a11y, onFicharTexto, onAgendarRevisao }) {
    this._toast = mostrarToast;
    this._a11y = a11y;
    this._onFicharTexto = onFicharTexto;
    this._onAgendarRevisao = onAgendarRevisao;

    this._exemplos = [];
    this._salvos = getClozeTexts();
    this._textoAtivo = null;
    this._parsed = null;
    this._respostas = {};
    this._status = {};
    this._letrasReveladas = {};
    this._pistaVisivel = {};
    this._nivelDica = {};
    this._opcoesVisiveis = {};
    this._lacunaAtivaId = null;
    this._mostrarBanco = false;
    this._exigirAcentos = false;
    this._inputsMap = new Map();
    this._modoTela = "estudar";
    this._backupTextoAntesResumo = null;

    this._dom = {
      badgeCount: document.getElementById("badge-count-lacunas"),
      btnSubEstudar: document.getElementById("btn-cloze-modo-estudar"),
      btnSubCriar: document.getElementById("btn-cloze-modo-criar"),
      painelEstudar: document.getElementById("cloze-painel-estudar"),
      painelCriar: document.getElementById("cloze-painel-criar"),

      selectTexto: document.getElementById("cloze-select-texto"),
      btnEditarTexto: document.getElementById("btn-cloze-editar"),
      btnExcluirTexto: document.getElementById("btn-cloze-excluir"),
      tituloAtivo: document.getElementById("cloze-titulo-ativo"),
      metaAtivo: document.getElementById("cloze-meta-ativo"),
      progressoLabel: document.getElementById("cloze-progresso-label"),
      barraProgresso: document.getElementById("cloze-barra-progresso"),
      checkBanco: document.getElementById("cloze-check-banco"),
      checkAcentos: document.getElementById("cloze-check-acentos"),
      bancoPalavrasBox: document.getElementById("cloze-banco-palavras"),
      pistaAtivaNum: document.getElementById("cloze-pista-num"),
      pistaAtivaTexto: document.getElementById("cloze-pista-texto"),
      btnDicaExtra: document.getElementById("btn-cloze-dica-extra"),
      btnQuatroOpcoes: document.getElementById("btn-cloze-4opcoes"),
      boxQuatroOpcoes: document.getElementById("cloze-4opcoes-box"),
      btnPistaFormato: document.getElementById("btn-cloze-pista-formato"),
      btnRevelarLetra: document.getElementById("btn-cloze-revelar-letra"),
      btnRevelar2: document.getElementById("btn-cloze-revelar-2"),
      btnRevelar3: document.getElementById("btn-cloze-revelar-3"),
      btnRevelarLacuna: document.getElementById("btn-cloze-revelar-lacuna"),
      textoContainer: document.getElementById("cloze-texto-render"),
      bannerConcluido: document.getElementById("cloze-banner-concluido"),
      textoConcluido: document.getElementById("cloze-texto-concluido"),
      btnVerificar: document.getElementById("btn-cloze-verificar"),
      btnRefazerErradas: document.getElementById("btn-cloze-refazer-erradas"),
      btnReiniciar: document.getElementById("btn-cloze-reiniciar"),
      btnExportarPdf: document.getElementById("btn-cloze-exportar-pdf"),
      btnFichar: document.getElementById("btn-cloze-fichar"),
      btnAgendarRevisao: document.getElementById("btn-cloze-agendar-revisao"),

      formCriar: document.getElementById("form-cloze-criar"),
      idEdicao: document.getElementById("cloze-id-edicao"),
      inputTitulo: document.getElementById("cloze-input-titulo"),
      inputDisciplina: document.getElementById("cloze-input-disciplina"),
      inputFonte: document.getElementById("cloze-input-fonte"),
      inputArquivoTxt: document.getElementById("cloze-input-arquivo"),
      selectDensidade: document.getElementById("cloze-select-densidade"),
      btnAutoGerar: document.getElementById("btn-cloze-auto-gerar"),
      btnMarcarSelecao: document.getElementById("btn-cloze-marcar-selecao"),
      btnModoClique: document.getElementById("btn-cloze-modo-clique"),
      textareaTexto: document.getElementById("cloze-textarea-texto"),
      boxCliquePalavras: document.getElementById("cloze-clique-palavras"),
      previewCount: document.getElementById("cloze-preview-count"),
      alertaExtensao: document.getElementById("cloze-alerta-extensao"),
      alertaExtensaoTexto: document.getElementById("cloze-alerta-extensao-texto"),
      btnResumirTexto: document.getElementById("btn-cloze-resumir"),
      btnDesfazerResumo: document.getElementById("btn-cloze-desfazer-resumo"),
      btnUsarParte1: document.getElementById("btn-cloze-parte-1"),
      btnDividirSalvar: document.getElementById("btn-cloze-dividir-salvar"),
      btnLimparMarcas: document.getElementById("btn-cloze-limpar-marcas"),
      btnCancelarCriar: document.getElementById("btn-cloze-cancelar-criar")
    };

    this._vincularEventos();
  }

  async inicializar() {
    try {
      const resp = await fetch("./estudos/lacunas-exemplos.json");
      if (resp.ok) {
        const data = await resp.json();
        if (Array.isArray(data.textos)) {
          this._exemplos = data.textos;
        }
      }
    } catch {
      // Offline sem cache prévio
    }
    this._popularSeletor();
    const todos = this._obterTodos();
    if (todos.length > 0 && !this._textoAtivo) {
      this.abrirTexto(todos[0]);
    }
  }

  recarregarDoStorage() {
    this._salvos = getClozeTexts();
    this._popularSeletor();
    const todos = this._obterTodos();
    if (todos.length > 0) {
      const aindaExiste = this._textoAtivo && todos.find((t) => t.id === this._textoAtivo.id);
      this.abrirTexto(aindaExiste || todos[0]);
    }
  }

  preencherConstrutorComTexto({ titulo = "", disciplina = "", fonte = "", texto = "" }) {
    const d = this._dom;
    this._fecharModoClique();
    d.idEdicao.value = "";
    d.inputTitulo.value = titulo;
    d.inputDisciplina.value = disciplina;
    d.inputFonte.value = fonte;
    this._backupTextoAntesResumo = null;
    if (d.btnDesfazerResumo) d.btnDesfazerResumo.hidden = true;
    d.textareaTexto.value = texto;
    this._atualizarContagemConstrutor();
    this._alternarSubModo("criar");
    d.textareaTexto.focus();
  }

  listarConteudos() {
    return this._obterTodos().map((item) => ({
      id: item.id,
      titulo: item.titulo || "Texto sem título",
      disciplina: item.disciplina || "Estudo Geral",
      origem: item.padrao ? "integrado" : "local"
    }));
  }

  selecionarPorId(id) {
    const alvo = this._obterTodos().find((t) => t.id === id);
    if (!alvo) return false;
    this._alternarSubModo("estudar");
    this._dom.selectTexto.value = alvo.id;
    this.abrirTexto(alvo);
    return true;
  }

  abrirCriadorNovo() {
    this._alternarSubModo("criar");
    this._dom.inputTitulo?.focus();
  }

  _obterTodos() {
    return [...this._salvos, ...this._exemplos];
  }

  _popularSeletor() {
    const todos = this._obterTodos();
    this._dom.badgeCount.textContent = String(todos.length);
    const sel = this._dom.selectTexto;
    const atual = sel.value;
    sel.replaceChildren();
    for (const item of todos) {
      const prefix = item.padrao ? "[Exemplo] " : "[Meu texto] ";
      sel.appendChild(
        criarEl("option", {
          text: `${prefix}${item.titulo}`,
          attrs: { value: item.id }
        })
      );
    }
    if (todos.some((t) => t.id === atual)) {
      sel.value = atual;
    } else if (this._textoAtivo && todos.some((t) => t.id === this._textoAtivo.id)) {
      sel.value = this._textoAtivo.id;
    }
  }

  _alternarSubModo(modo) {
    this._modoTela = modo;
    const d = this._dom;
    d.painelEstudar.hidden = modo !== "estudar";
    d.painelCriar.hidden = modo !== "criar";
    d.btnSubEstudar.setAttribute("aria-pressed", String(modo === "estudar"));
    d.btnSubCriar.setAttribute("aria-pressed", String(modo === "criar"));
    if (modo === "criar") {
      this._atualizarContagemConstrutor();
    }
  }

  _vincularEventos() {
    const d = this._dom;

    d.btnSubEstudar.addEventListener("click", () => this._alternarSubModo("estudar"));
    d.btnSubCriar.addEventListener("click", () => {
      this._alternarSubModo("criar");
      d.inputTitulo.focus();
    });

    d.selectTexto.addEventListener("change", () => {
      const alvo = this._obterTodos().find((t) => t.id === d.selectTexto.value);
      if (alvo) this.abrirTexto(alvo);
    });

    d.btnEditarTexto.addEventListener("click", () => {
      if (!this._textoAtivo) return;
      d.idEdicao.value = this._textoAtivo.padrao ? "" : this._textoAtivo.id;
      d.inputTitulo.value = this._textoAtivo.padrao ? `${this._textoAtivo.titulo} (Cópia)` : this._textoAtivo.titulo;
      d.inputDisciplina.value = this._textoAtivo.disciplina || "";
      d.inputFonte.value = this._textoAtivo.fonte || "";
      d.textareaTexto.value = this._textoAtivo.textoMarcado || "";
      d.boxCliquePalavras.hidden = true;
      d.textareaTexto.hidden = false;
      d.btnModoClique.setAttribute("aria-pressed", "false");
      this._atualizarContagemConstrutor();
      this._alternarSubModo("criar");
    });

    d.btnExcluirTexto.addEventListener("click", () => {
      if (!this._textoAtivo || this._textoAtivo.padrao) return;
      this._salvos = this._salvos.filter((x) => x.id !== this._textoAtivo.id);
      saveClozeTexts(this._salvos);
      this._popularSeletor();
      const todos = this._obterTodos();
      if (todos.length > 0) this.abrirTexto(todos[0]);
      this._toast("Texto removido da sua biblioteca de lacunas.");
    });

    d.checkBanco.addEventListener("change", () => {
      this._mostrarBanco = d.checkBanco.checked;
      this._renderBancoPalavras();
    });

    d.checkAcentos.addEventListener("change", () => {
      this._exigirAcentos = d.checkAcentos.checked;
      this._toast(this._exigirAcentos ? "Modo rigoroso: acentuação obrigatória." : "Modo flexível: acentos opcionais.");
    });

    d.btnDicaExtra.addEventListener("click", () => {
      if (!this._lacunaAtivaId) return;
      const atual = Number(this._nivelDica[this._lacunaAtivaId]) || 1;
      if (atual < 3) {
        this._nivelDica[this._lacunaAtivaId] = atual + 1;
        this._atualizarPistaAtiva();
        this._a11y.tocarFeedback("hint");
      }
    });

    d.btnQuatroOpcoes.addEventListener("click", () => {
      if (!this._lacunaAtivaId) return;
      this._opcoesVisiveis[this._lacunaAtivaId] = !this._opcoesVisiveis[this._lacunaAtivaId];
      this._atualizarPistaAtiva();
      this._a11y.tocarFeedback("hint");
    });

    d.btnPistaFormato.addEventListener("click", () => {
      if (!this._lacunaAtivaId) return;
      this._pistaVisivel[this._lacunaAtivaId] = true;
      this._atualizarPistaAtiva();
      this._a11y.tocarFeedback("hint");
    });

    d.btnRevelarLetra.addEventListener("click", () => this._revelarProximaLetra(1));
    d.btnRevelar2.addEventListener("click", () => this._revelarProximaLetra(2));
    d.btnRevelar3.addEventListener("click", () => this._revelarProximaLetra(3));
    d.btnRevelarLacuna.addEventListener("click", () => this._revelarLacunaInteira());
    d.btnVerificar.addEventListener("click", () => this._verificarTodas());
    d.btnRefazerErradas.addEventListener("click", () => this._refazerPendentes());
    d.btnReiniciar.addEventListener("click", () => {
      if (this._textoAtivo) {
        this.abrirTexto(this._textoAtivo);
        this._toast("Lacunas reiniciadas.");
      }
    });

    d.btnExportarPdf.addEventListener("click", () => {
      if (!this._textoAtivo || !this._parsed) return;
      if (exportarLacunasPDF(this._textoAtivo, this._parsed)) {
        this._toast("Ficha de lacunas exportada em PDF (.pdf)!");
      }
    });

    d.btnAgendarRevisao.addEventListener("click", () => {
      if (!this._textoAtivo || typeof this._onAgendarRevisao !== "function") return;
      const n = this._onAgendarRevisao({
        titulo: `Lacunas: ${this._textoAtivo.titulo}`,
        disciplina: this._textoAtivo.disciplina || "Complete as Lacunas"
      });
      this._toast(
        n > 0
          ? `${n} revisão(ões) espaçada(s) (D+1, D+3, D+7) adicionada(s) à Agenda!`
          : "Essas revisões D+1, D+3 e D+7 já estão agendadas na sua Agenda."
      );
    });

    d.btnFichar.addEventListener("click", () => {
      if (!this._textoAtivo) return;
      const textoLimpo = removerMarcacoes(this._textoAtivo.textoMarcado);
      const ok = this._onFicharTexto({
        disciplina: this._textoAtivo.disciplina || "Complete as Lacunas",
        codigo: "LAC",
        tema: this._textoAtivo.titulo,
        referencia: this._textoAtivo.fonte || this._textoAtivo.titulo,
        localizacao: "Estudo por Lacunas",
        texto: textoLimpo
      });
      if (ok) {
        this._toast("Texto salvo na aba Apontamentos!");
      }
    });

    d.inputArquivoTxt.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      try {
        const ehPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
        let conteudo = "";
        if (ehPdf) {
          this._toast("Extraindo texto do PDF offline...");
          const res = await extrairTextoPDF(await file.arrayBuffer());
          if (!res.texto || res.texto.length < 25) {
            this._toast("Este PDF parece escaneado ou protegido. Salve-o na Biblioteca PDF para ler ou cole o texto manualmente.");
            return;
          }
          conteudo = res.texto;
        } else {
          conteudo = await file.text();
        }
        if (!d.inputTitulo.value.trim()) {
          d.inputTitulo.value = file.name.replace(/\.(txt|md|pdf)$/i, "");
        }
        if (ehPdf && !d.inputFonte.value.trim()) {
          d.inputFonte.value = file.name;
        }
        d.textareaTexto.value = conteudo.trim();
        this._fecharModoClique();
        this._atualizarContagemConstrutor();
        this._toast(ehPdf ? "Texto extraído do PDF! Revise e gere suas lacunas." : "Texto carregado! Gere lacunas automaticamente ou clique nas palavras.");
      } catch {
        this._toast("Não foi possível ler este arquivo.");
      }
    });

    d.textareaTexto.addEventListener("input", () => this._atualizarContagemConstrutor());

    d.btnAutoGerar.addEventListener("click", () => {
      const bruto = d.textareaTexto.value.trim();
      if (!bruto) {
        this._toast("Cole ou carregue o texto do artigo antes de gerar lacunas.");
        return;
      }
      const { textoMarcado, totalCriadas } = gerarMarcacoesAutomaticas(bruto, d.selectDensidade.value);
      d.textareaTexto.value = textoMarcado;
      if (!d.boxCliquePalavras.hidden) {
        this._renderConstrutorPorClique();
      }
      this._atualizarContagemConstrutor();
      this._toast(`${totalCriadas} lacuna(s) gerada(s) automaticamente! Você pode revisar ou salvar.`);
    });

    d.btnMarcarSelecao.addEventListener("click", () => {
      this._fecharModoClique();
      const ta = d.textareaTexto;
      const start = ta.selectionStart ?? 0;
      const end = ta.selectionEnd ?? 0;
      if (end <= start) {
        this._toast("Selecione uma palavra ou expressão no texto primeiro.");
        return;
      }
      const selecionado = ta.value.slice(start, end).trim();
      if (!selecionado || selecionado.includes("[[") || selecionado.includes("]]")) {
        this._toast("Selecione um trecho limpo que ainda não esteja marcado.");
        return;
      }
      ta.value = `${ta.value.slice(0, start)}[[${selecionado}]]${ta.value.slice(end)}`;
      this._atualizarContagemConstrutor();
      this._toast(`Lacuna criada para "${selecionado}".`);
    });

    d.btnModoClique.addEventListener("click", () => {
      const abrindo = d.boxCliquePalavras.hidden;
      if (abrindo) {
        if (!d.textareaTexto.value.trim()) {
          this._toast("Cole um texto primeiro para escolher palavras clicando.");
          return;
        }
        d.boxCliquePalavras.hidden = false;
        d.textareaTexto.hidden = true;
        d.btnModoClique.setAttribute("aria-pressed", "true");
        this._renderConstrutorPorClique();
      } else {
        this._fecharModoClique();
      }
    });

    d.btnResumirTexto.addEventListener("click", () => {
      const bruto = removerMarcacoes(d.textareaTexto.value).trim();
      if (bruto.length < 200) {
        this._toast("O texto já é curto; não precisa de resumo.");
        return;
      }
      this._backupTextoAntesResumo = d.textareaTexto.value;
      const { resumo, selecionadas, totalFrases } = gerarResumoExtrativo(bruto, 12);
      d.textareaTexto.value = resumo;
      d.btnDesfazerResumo.hidden = false;
      this._fecharModoClique();
      this._atualizarContagemConstrutor();
      this._toast(`Resumo extrativo gerado (${selecionadas} frases-chave de ${totalFrases}). Agora clique em "Gerar lacunas automaticamente".`);
    });

    d.btnDesfazerResumo.addEventListener("click", () => {
      if (!this._backupTextoAntesResumo) return;
      d.textareaTexto.value = this._backupTextoAntesResumo;
      this._backupTextoAntesResumo = null;
      d.btnDesfazerResumo.hidden = true;
      this._atualizarContagemConstrutor();
      this._toast("Texto original restaurado.");
    });

    d.btnUsarParte1.addEventListener("click", () => {
      const bruto = removerMarcacoes(d.textareaTexto.value).trim();
      const blocos = dividirEmBlocos(bruto, 2800);
      if (blocos.length <= 1) {
        this._toast("Este texto já cabe em uma única parte.");
        return;
      }
      this._backupTextoAntesResumo = d.textareaTexto.value;
      d.textareaTexto.value = blocos[0].texto;
      d.btnDesfazerResumo.hidden = false;
      if (d.inputTitulo.value.trim() && !/Parte 1\//i.test(d.inputTitulo.value)) {
        d.inputTitulo.value = `${d.inputTitulo.value.trim()} — Parte 1/${blocos.length}`;
      }
      this._fecharModoClique();
      this._atualizarContagemConstrutor();
      this._toast(`Carregada a Parte 1 de ${blocos.length} (~${blocos[0].words} palavras). Gere as lacunas e salve.`);
    });

    d.btnDividirSalvar.addEventListener("click", () => {
      const tituloBase = d.inputTitulo.value.trim() || "Texto de Estudo";
      const disciplina = d.inputDisciplina.value.trim() || "Estudo Geral";
      const fonte = d.inputFonte.value.trim();
      const bruto = removerMarcacoes(d.textareaTexto.value).trim();
      const blocos = dividirEmBlocos(bruto, 2800);

      if (blocos.length <= 1) {
        this._toast("Este texto já é curto o suficiente para salvar em uma única parte.");
        return;
      }

      const maxPartes = Math.min(blocos.length, 10);
      const novos = [];
      for (let i = 0; i < maxPartes; i += 1) {
        const b = blocos[i];
        const { textoMarcado } = gerarMarcacoesAutomaticas(b.texto, d.selectDensidade.value);
        novos.push({
          id: `cloze-${Date.now()}-${i + 1}`,
          titulo: `${tituloBase} — Parte ${b.indice}/${blocos.length}`,
          disciplina,
          fonte,
          textoMarcado,
          padrao: false,
          atualizadoEm: new Date().toISOString()
        });
      }

      const copiaSalvos = [...novos.reverse(), ...this._salvos];
      if (!saveClozeTexts(copiaSalvos)) {
        this._toast("Espaço local insuficiente (~5 MB) para salvar todos os blocos. Tente resumir ou salvar menos partes.");
        return;
      }
      this._salvos = copiaSalvos;
      this._popularSeletor();
      this._alternarSubModo("estudar");
      const primeiroCriado = novos[novos.length - 1];
      if (primeiroCriado) this.abrirTexto(primeiroCriado);
      this._toast(
        blocos.length > maxPartes
          ? `Primeiras ${maxPartes} partes (de ${blocos.length}) criadas com lacunas prontas! Use a Biblioteca PDF para as demais partes.`
          : `Conteúdo dividido em ${maxPartes} blocos prontos com lacunas!`
      );
    });

    d.btnLimparMarcas.addEventListener("click", () => {
      d.textareaTexto.value = removerMarcacoes(d.textareaTexto.value);
      if (!d.boxCliquePalavras.hidden) {
        this._renderConstrutorPorClique();
      }
      this._atualizarContagemConstrutor();
      this._toast("Todas as marcações de lacuna foram removidas.");
    });

    d.btnCancelarCriar.addEventListener("click", () => {
      this._fecharModoClique();
      this._alternarSubModo("estudar");
    });

    d.formCriar.addEventListener("submit", (e) => {
      e.preventDefault();
      this._fecharModoClique();
      const titulo = d.inputTitulo.value.trim();
      const disciplina = d.inputDisciplina.value.trim() || "Estudo Livre";
      const fonte = d.inputFonte.value.trim();
      let textoMarcado = d.textareaTexto.value.trim();

      if (!titulo || !textoMarcado) {
        this._toast("Preencha o título e o texto do artigo.");
        return;
      }

      let parsed = parseTextoMarcado(textoMarcado);
      if (parsed.lacunas.length === 0) {
        const auto = gerarMarcacoesAutomaticas(textoMarcado, d.selectDensidade.value);
        textoMarcado = auto.textoMarcado;
        parsed = parseTextoMarcado(textoMarcado);
      }

      if (parsed.lacunas.length === 0) {
        this._toast("Não foi possível criar lacunas. Marque palavras entre [[colchetes duplos]].");
        return;
      }

      const editId = d.idEdicao.value;
      const novo = {
        id: editId || `lac-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        titulo,
        disciplina,
        fonte,
        padrao: false,
        textoMarcado,
        criadoEm: new Date().toISOString()
      };

      if (editId) {
        const idx = this._salvos.findIndex((x) => x.id === editId);
        if (idx >= 0) this._salvos[idx] = novo;
        else this._salvos.unshift(novo);
      } else {
        this._salvos.unshift(novo);
      }

      saveClozeTexts(this._salvos);
      d.formCriar.reset();
      d.idEdicao.value = "";
      this._popularSeletor();
      this.abrirTexto(novo);
      this._alternarSubModo("estudar");
      this._toast(`Texto salvo com ${parsed.lacunas.length} lacunas! Bom estudo.`);
    });
  }

  _fecharModoClique() {
    this._dom.boxCliquePalavras.hidden = true;
    this._dom.textareaTexto.hidden = false;
    this._dom.btnModoClique.setAttribute("aria-pressed", "false");
  }

  _renderConstrutorPorClique() {
    const box = this._dom.boxCliquePalavras;
    const texto = this._dom.textareaTexto.value;
    const { segmentos } = parseTextoMarcado(texto);

    const pecas = [];
    const wordSplit = /([A-Za-zÀ-ÖØ-öø-ÿ0-9%]+(?:-[A-Za-zÀ-ÖØ-öø-ÿ0-9]+)?)|([^A-Za-zÀ-ÖØ-öø-ÿ0-9%]+)/g;

    for (const seg of segmentos) {
      if (seg.tipo === "lacuna") {
        pecas.push({
          clicavel: true,
          texto: seg.lacuna.resposta,
          dicasManuais: seg.lacuna.dicasManuais || [],
          ativa: true
        });
      } else {
        let m = wordSplit.exec(seg.valor);
        while (m !== null) {
          pecas.push({
            clicavel: Boolean(m[1]),
            texto: m[0],
            dicasManuais: [],
            ativa: false
          });
          m = wordSplit.exec(seg.valor);
        }
        wordSplit.lastIndex = 0;
      }
    }

    const sincronizarTextarea = () => {
      this._dom.textareaTexto.value = pecas
        .map((p) => {
          if (!p.clicavel || !p.ativa) return p.texto;
          return p.dicasManuais?.length
            ? `[[${p.texto}|${p.dicasManuais.join("|")}]]`
            : `[[${p.texto}]]`;
        })
        .join("");
      this._atualizarContagemConstrutor();
    };

    box.replaceChildren();
    box.appendChild(
      criarEl("p", {
        className: "cloze-click-help",
        text: "Toque em qualquer palavra abaixo para transformá-la em lacuna (ou toque novamente para desmarcar):"
      })
    );

    const area = criarEl("div", { className: "cloze-click-flow" });
    for (const peca of pecas) {
      if (!peca.clicavel) {
        if (peca.texto.includes("\n")) {
          const partes = peca.texto.split("\n");
          partes.forEach((pt, idx) => {
            if (pt) area.appendChild(document.createTextNode(pt));
            if (idx < partes.length - 1) area.appendChild(document.createElement("br"));
          });
        } else {
          area.appendChild(document.createTextNode(peca.texto));
        }
        continue;
      }

      const btn = criarEl("button", {
        className: peca.ativa ? "cloze-word-tok is-blank" : "cloze-word-tok",
        text: peca.texto,
        attrs: { type: "button", "aria-pressed": String(peca.ativa) }
      });

      btn.addEventListener("click", () => {
        peca.ativa = !peca.ativa;
        btn.classList.toggle("is-blank", peca.ativa);
        btn.setAttribute("aria-pressed", String(peca.ativa));
        sincronizarTextarea();
      });

      area.appendChild(btn);
    }
    box.appendChild(area);
  }

  _atualizarContagemConstrutor() {
    const d = this._dom;
    const raw = d.textareaTexto.value || "";
    const parsed = parseTextoMarcado(raw);
    const limpo = removerMarcacoes(raw);
    const diag = analisarExtensaoTexto(limpo);
    d.previewCount.textContent = `${parsed.lacunas.length} lacuna(s) marcada(s) · ${diag.words.toLocaleString("pt-BR")} palavras (${diag.chars.toLocaleString("pt-BR")} caracteres).`;

    if (d.alertaExtensao) {
      if (diag.nivel === "extenso") {
        d.alertaExtensao.hidden = false;
        d.alertaExtensao.setAttribute("data-nivel", "extenso");
        d.alertaExtensaoTexto.textContent = diag.mensagem;
      } else if (diag.nivel === "atencao") {
        d.alertaExtensao.hidden = false;
        d.alertaExtensao.setAttribute("data-nivel", "atencao");
        d.alertaExtensaoTexto.textContent = diag.mensagem;
      } else {
        d.alertaExtensao.hidden = true;
      }
    }
  }

  abrirTexto(item) {
    this._textoAtivo = item;
    this._parsed = parseTextoMarcado(item.textoMarcado);
    this._respostas = {};
    this._status = {};
    this._letrasReveladas = {};
    this._pistaVisivel = {};
    this._nivelDica = {};
    this._opcoesVisiveis = {};
    this._lacunaAtivaId = this._parsed.lacunas[0]?.id || null;

    this._dom.selectTexto.value = item.id;
    this._dom.btnExcluirTexto.hidden = Boolean(item.padrao);
    this._dom.tituloAtivo.textContent = item.titulo;
    this._dom.metaAtivo.textContent = [
      item.disciplina,
      item.fonte,
      `${this._parsed.lacunas.length} lacunas`
    ]
      .filter(Boolean)
      .join(" · ");

    this._renderTextoEstudo();
    this._renderBancoPalavras();
    this._atualizarPistaAtiva();
    this._atualizarProgresso();
  }

  _renderTextoEstudo() {
    const container = this._dom.textoContainer;
    this._inputsMap.clear();
    container.replaceChildren();

    const paragrafos = [[]];
    for (const seg of this._parsed.segmentos) {
      if (seg.tipo === "lacuna") {
        paragrafos[paragrafos.length - 1].push(seg);
      } else {
        const blocos = seg.valor.split(/\n{2,}/);
        blocos.forEach((b, idx) => {
          if (idx > 0) paragrafos.push([]);
          if (b) paragrafos[paragrafos.length - 1].push({ tipo: "texto", valor: b });
        });
      }
    }

    for (const pSegs of paragrafos) {
      const pEl = criarEl("p", { className: "cloze-paragraph" });
      for (const seg of pSegs) {
        if (seg.tipo === "texto") {
          pEl.appendChild(document.createTextNode(seg.valor));
          continue;
        }
        const lac = seg.lacuna;
        const inp = criarEl("input", {
          className: `cloze-input ${classeLarguraLacuna(lac.resposta.length)}`,
          attrs: {
            type: "text",
            autocomplete: "off",
            autocorrect: "off",
            spellcheck: "false",
            placeholder: `${lac.numero} · ${lac.resposta.length}l`,
            "aria-label": `Lacuna ${lac.numero}, ${lac.resposta.length} caracteres`,
            "data-gap-id": lac.id
          }
        });
        inp.value = this._respostas[lac.id] || "";

        inp.addEventListener("focus", () => {
          this._lacunaAtivaId = lac.id;
          this._atualizarDestaqueInputs();
          this._atualizarPistaAtiva();
        });

        inp.addEventListener("input", () => {
          this._respostas[lac.id] = inp.value;
          if (this._status[lac.id] === "err") {
            delete this._status[lac.id];
          }
          const esperado = normalizarCloze(lac.resposta, !this._exigirAcentos);
          const digitado = normalizarCloze(inp.value, !this._exigirAcentos);
          if (digitado && digitado === esperado) {
            if (this._status[lac.id] !== "hint") {
              this._status[lac.id] = "ok";
              this._a11y.tocarFeedback("correct");
            }
            inp.value = lac.resposta;
            this._respostas[lac.id] = lac.resposta;
            this._focarProximaPendente(lac.numero);
          }
          this._atualizarDestaqueInputs();
          this._atualizarProgresso();
          this._renderBancoPalavras();
        });

        inp.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            this._verificarUnica(lac);
            this._focarProximaPendente(lac.numero);
          }
        });

        this._inputsMap.set(lac.id, inp);

        const slot = criarEl("span", { className: "cloze-slot" }, [
          criarEl("span", { className: "cloze-badge-num", text: String(lac.numero), attrs: { "aria-hidden": "true" } }),
          inp
        ]);
        pEl.appendChild(slot);
      }
      container.appendChild(pEl);
    }

    this._atualizarDestaqueInputs();
  }

  _focarProximaPendente(numeroAtual) {
    const lista = this._parsed?.lacunas || [];
    const prox =
      lista.find((l) => l.numero > numeroAtual && this._status[l.id] !== "ok" && this._status[l.id] !== "hint") ||
      lista.find((l) => this._status[l.id] !== "ok" && this._status[l.id] !== "hint");
    if (prox) {
      const inp = this._inputsMap.get(prox.id);
      if (inp) inp.focus({ preventScroll: false });
    }
  }

  _renderBancoPalavras() {
    const box = this._dom.bancoPalavrasBox;
    box.hidden = !this._mostrarBanco;
    if (!this._mostrarBanco || !this._parsed) return;

    const pendentes = this._parsed.lacunas.filter(
      (l) => this._status[l.id] !== "ok" && this._status[l.id] !== "hint"
    );

    const ordenadas = [...pendentes].sort((a, b) => a.resposta.localeCompare(b.resposta, "pt-BR"));
    box.replaceChildren();

    if (ordenadas.length === 0) {
      box.appendChild(criarEl("span", { className: "cloze-bank-empty", text: "Todas as palavras já foram posicionadas!" }));
      return;
    }

    for (const lac of ordenadas) {
      const chip = criarEl("button", {
        className: "btn-chip cloze-bank-chip",
        text: lac.resposta,
        attrs: { type: "button" }
      });
      chip.addEventListener("click", () => {
        const alvoId = this._lacunaAtivaId || pendentes[0]?.id;
        if (!alvoId) return;
        const inp = this._inputsMap.get(alvoId);
        if (!inp) return;
        inp.value = lac.resposta;
        inp.dispatchEvent(new Event("input", { bubbles: true }));
        this._verificarUnica(this._parsed.lacunas.find((x) => x.id === alvoId));
      });
      box.appendChild(chip);
    }
  }

  _montarQuatroOpcoes(lac) {
    const outras = (this._parsed?.lacunas || [])
      .filter((x) => x.id !== lac.id && normalizarCloze(x.resposta) !== normalizarCloze(lac.resposta))
      .map((x) => x.resposta);

    const distratores = [];
    const passo = Math.max(1, lac.numero % Math.max(1, outras.length));
    for (let i = 0; i < outras.length && distratores.length < 3; i += 1) {
      const cand = outras[(i + passo) % outras.length];
      if (!distratores.includes(cand)) distratores.push(cand);
    }

    const opcoes = [lac.resposta, ...distratores];
    opcoes.sort((a, b) => a.localeCompare(b, "pt-BR"));
    return opcoes;
  }

  _atualizarPistaAtiva() {
    const lac = this._parsed?.lacunas.find((l) => l.id === this._lacunaAtivaId);
    const d = this._dom;
    if (!lac) {
      d.pistaAtivaNum.textContent = "Lacuna";
      d.pistaAtivaTexto.textContent = "Clique em qualquer lacuna no texto para começar.";
      d.boxQuatroOpcoes.hidden = true;
      d.btnDicaExtra.disabled = true;
      d.btnQuatroOpcoes.disabled = true;
      return;
    }

    const nivel = Number(this._nivelDica[lac.id]) || 1;
    const totalDicas = lac.dicas.length;
    d.pistaAtivaNum.textContent = `Lacuna #${lac.numero} · ${lac.resposta.length} caracteres`;

    d.btnDicaExtra.disabled = nivel >= totalDicas;
    d.btnDicaExtra.textContent = nivel >= totalDicas ? `Dicas (${totalDicas}/${totalDicas})` : `+ Dica (${nivel}/${totalDicas})`;

    d.btnQuatroOpcoes.disabled = false;
    const mostrar4 = Boolean(this._opcoesVisiveis[lac.id]);
    d.btnQuatroOpcoes.setAttribute("aria-pressed", String(mostrar4));

    const blocos = [];
    for (let i = 0; i < Math.min(nivel, totalDicas); i += 1) {
      blocos.push(`Dica ${i + 1}: ${lac.dicas[i]}`);
    }
    if (this._pistaVisivel[lac.id]) {
      blocos.push(`Formato: ${criarPistaMascara(lac.resposta)}`);
    }
    d.pistaAtivaTexto.textContent = blocos.join("\n");

    if (mostrar4) {
      d.boxQuatroOpcoes.hidden = false;
      d.boxQuatroOpcoes.replaceChildren(
        criarEl("span", { className: "cloze-4opt-label", text: "Escolha uma opção:" })
      );
      for (const opt of this._montarQuatroOpcoes(lac)) {
        const btn = criarEl("button", {
          className: "btn-chip cloze-bank-chip",
          text: opt,
          attrs: { type: "button" }
        });
        btn.addEventListener("click", () => {
          const inp = this._inputsMap.get(lac.id);
          if (!inp) return;
          inp.value = opt;
          this._respostas[lac.id] = opt;
          this._verificarUnica(lac);
          if (this._status[lac.id] === "ok") {
            this._a11y.tocarFeedback("correct");
            this._focarProximaPendente(lac.numero);
          } else {
            this._a11y.tocarFeedback("wrong");
          }
        });
        d.boxQuatroOpcoes.appendChild(btn);
      }
    } else {
      d.boxQuatroOpcoes.hidden = true;
      d.boxQuatroOpcoes.replaceChildren();
    }
  }

  _atualizarDestaqueInputs() {
    for (const [id, inp] of this._inputsMap.entries()) {
      const st = this._status[id] || "";
      inp.classList.toggle("is-active", id === this._lacunaAtivaId);
      inp.classList.toggle("is-ok", st === "ok");
      inp.classList.toggle("is-err", st === "err");
      inp.classList.toggle("is-hint", st === "hint");
    }
  }

  _verificarUnica(lac) {
    if (!lac) return;
    const val = this._respostas[lac.id] || "";
    if (!val.trim()) return;
    const esperado = normalizarCloze(lac.resposta, !this._exigirAcentos);
    const digitado = normalizarCloze(val, !this._exigirAcentos);
    if (digitado === esperado) {
      if (this._status[lac.id] !== "hint") this._status[lac.id] = "ok";
      const inp = this._inputsMap.get(lac.id);
      if (inp) inp.value = lac.resposta;
      this._respostas[lac.id] = lac.resposta;
    } else {
      this._status[lac.id] = "err";
    }
    this._atualizarDestaqueInputs();
    this._atualizarProgresso();
    this._renderBancoPalavras();
  }

  _verificarTodas() {
    if (!this._parsed) return;
    let certas = 0;
    let erradas = 0;
    for (const lac of this._parsed.lacunas) {
      const val = (this._respostas[lac.id] || "").trim();
      if (!val) continue;
      const esperado = normalizarCloze(lac.resposta, !this._exigirAcentos);
      const digitado = normalizarCloze(val, !this._exigirAcentos);
      if (digitado === esperado) {
        if (this._status[lac.id] !== "hint") this._status[lac.id] = "ok";
        const inp = this._inputsMap.get(lac.id);
        if (inp) inp.value = lac.resposta;
        this._respostas[lac.id] = lac.resposta;
        certas += 1;
      } else {
        this._status[lac.id] = "err";
        erradas += 1;
      }
    }
    this._atualizarDestaqueInputs();
    this._atualizarProgresso();
    this._renderBancoPalavras();
    this._a11y.tocarFeedback(erradas === 0 && certas > 0 ? "correct" : "wrong");
    this._toast(
      erradas === 0 && certas > 0
        ? `Excelente! ${certas} lacuna(s) verificada(s) sem erros.`
        : `Resultado: ${certas} correta(s) e ${erradas} para corrigir.`
    );
  }

  _revelarProximaLetra(qtd = 1) {
    const lac = this._parsed?.lacunas.find((l) => l.id === this._lacunaAtivaId);
    if (!lac) {
      this._toast("Clique em uma lacuna do texto antes de revelar letras.");
      return;
    }
    const atual = Number(this._letrasReveladas[lac.id]) || 0;
    const passo = Math.max(1, Number(qtd) || 1);
    const prox = Math.min(lac.resposta.length, atual + passo);
    this._letrasReveladas[lac.id] = prox;
    const prefixo = lac.resposta.slice(0, prox);
    const inp = this._inputsMap.get(lac.id);
    if (inp) {
      inp.value = prefixo;
      this._respostas[lac.id] = prefixo;
      inp.focus();
      try {
        inp.setSelectionRange(prefixo.length, prefixo.length);
      } catch {
        // Campo não suporta seleção
      }
    }
    if (prox >= lac.resposta.length) {
      this._status[lac.id] = "hint";
      this._toast(`Lacuna #${lac.numero} concluída com ajuda: "${lac.resposta}".`);
    } else {
      const faltam = lac.resposta.length - prox;
      this._toast(`Lacuna #${lac.numero}: ${prox} de ${lac.resposta.length} caracteres revelados (faltam ${faltam} — tente completar!).`);
    }
    this._atualizarDestaqueInputs();
    this._atualizarProgresso();
    this._renderBancoPalavras();
    this._a11y.tocarFeedback("hint");
  }

  _revelarLacunaInteira() {
    const lac = this._parsed?.lacunas.find((l) => l.id === this._lacunaAtivaId);
    if (!lac) return;
    const inp = this._inputsMap.get(lac.id);
    if (inp) inp.value = lac.resposta;
    this._respostas[lac.id] = lac.resposta;
    this._status[lac.id] = "hint";
    this._atualizarDestaqueInputs();
    this._atualizarProgresso();
    this._renderBancoPalavras();
    this._a11y.tocarFeedback("hint");
    this._toast(`Lacuna #${lac.numero} revelada: "${lac.resposta}" (marcada com ajuda).`);
  }

  _refazerPendentes() {
    if (!this._parsed) return;
    let limpas = 0;
    for (const lac of this._parsed.lacunas) {
      if (this._status[lac.id] !== "ok") {
        delete this._respostas[lac.id];
        delete this._status[lac.id];
        delete this._letrasReveladas[lac.id];
        const inp = this._inputsMap.get(lac.id);
        if (inp) inp.value = "";
        limpas += 1;
      }
    }
    this._atualizarDestaqueInputs();
    this._atualizarProgresso();
    this._renderBancoPalavras();
    this._toast(
      limpas > 0
        ? `${limpas} lacuna(s) com erro ou ajuda limpa(s) para revisão focada.`
        : "Todas as lacunas já foram acertadas sem ajuda!"
    );
  }

  _atualizarProgresso() {
    if (!this._parsed) return;
    const total = this._parsed.lacunas.length;
    let ok = 0;
    let hint = 0;
    for (const lac of this._parsed.lacunas) {
      if (this._status[lac.id] === "ok") ok += 1;
      else if (this._status[lac.id] === "hint") hint += 1;
    }
    const concluidas = ok + hint;
    const pct = total > 0 ? Math.round((concluidas / total) * 100) : 0;
    this._dom.progressoLabel.textContent = `${ok} acerto(s) limpo(s) · ${hint} com ajuda · ${total - concluidas} pendente(s) (${pct}%)`;
    this._dom.barraProgresso.value = pct;

    const tudoPronto = total > 0 && concluidas === total;
    this._dom.bannerConcluido.hidden = !tudoPronto;
    if (tudoPronto) {
      this._dom.textoConcluido.textContent =
        hint === 0
          ? `Texto dominado com 100% de acertos limpos (${ok}/${total})!`
          : `Texto finalizado (${ok} acerto(s) limpo(s) e ${hint} com ajuda). Clique em 'Refazer só erradas/ajuda' para consolidar.`;
    }
  }
}
