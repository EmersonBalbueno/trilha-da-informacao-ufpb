import {
  getPrefs,
  savePrefs,
  getDeckProgress,
  saveCardProgress,
  getImportedDecksMap,
  saveImportedDeck,
  removeImportedDeck,
  validarBaralhoJSON,
  criarModeloJSON,
  getErrorLog,
  registrarCausaErro,
  limparErrorLog
} from "./storage.js";
import { StudyEngine } from "./study-engine.js";
import { A11yAudioManager } from "./a11y-tts.js";
import { AcademicWorkspace } from "./workspace.js";
import { CrosswordModule } from "./crossword-engine.js";
import { ClozeModule } from "./cloze-engine.js";
import { ExamModule } from "./exam-engine.js";
import { PdfLibraryModule } from "./pdf-module.js";
import { exportarBaralhoPDF } from "./pdf-export.js";
import { PIX_CONFIG } from "./pix-config.js";
import { AUTOR_CONFIG } from "./autor-config.js";

const DIFF_LABELS = {
  facil: "FÁCIL",
  media: "MÉDIA",
  dificil: "DIFÍCIL",
  branca: "CURIOSIDADE"
};

const SKIN_NAMES = {
  editorial: "Petróleo Metálico · Grafite, Terracota & Ouro",
  universitario: "Clássico Metálico · Grafite, Terracota & Ouro",
  acervo: "Acervo Metálico · Grafite, Terracota & Ouro"
};

const dom = {
  btnVoltarInicio: document.getElementById("btn-voltar-inicio"),
  btnAbrirMenu: document.getElementById("btn-abrir-menu"),
  btnFecharMenu: document.getElementById("btn-fechar-menu"),
  drawerMenu: document.getElementById("drawer-menu"),
  drawerBackdrop: document.getElementById("drawer-backdrop"),
  indicadorSecaoAtiva: document.getElementById("indicador-secao-ativa"),
  btnDrawerFoco: document.getElementById("btn-drawer-foco"),
  btnInstalarTopo: document.getElementById("btn-instalar-topo"),
  btnInstalarDrawer: document.getElementById("btn-instalar-drawer"),
  statusPwaInstalado: document.getElementById("status-pwa-instalado"),
  modalInstalarPwa: document.getElementById("modal-instalar-pwa"),
  btnFecharPwa: document.getElementById("btn-fechar-pwa"),
  pwaModalStatus: document.getElementById("pwa-modal-status"),
  pwaAcaoDireta: document.getElementById("pwa-acao-direta"),
  btnPwaInstalarAgora: document.getElementById("btn-pwa-instalar-agora"),
  btnAutorDrawer: document.getElementById("btn-autor-drawer"),
  btnAutorFooter: document.getElementById("btn-autor-footer"),
  btnGuiaAbrirAutor: document.getElementById("btn-guia-abrir-autor"),
  modalAutor: document.getElementById("modal-autor"),
  btnFecharAutor: document.getElementById("btn-fechar-autor"),
  btnAutorConcluir: document.getElementById("btn-autor-concluir"),
  autorModalEyebrow: document.getElementById("autor-modal-eyebrow"),
  autorModalTitulo: document.getElementById("autor-modal-titulo"),
  autorModalSubtitulo: document.getElementById("autor-modal-subtitulo"),
  autorModalNota: document.getElementById("autor-modal-nota"),
  autorModalPrincipiosWrap: document.getElementById("autor-modal-principios-wrap"),
  autorModalPrincipios: document.getElementById("autor-modal-principios"),
  autorModalProjetosWrap: document.getElementById("autor-modal-projetos-wrap"),
  autorModalProjetos: document.getElementById("autor-modal-projetos"),
  btnEscolherBaralho: document.getElementById("btn-escolher-baralho"),
  btnLacunasTrocarConteudo: document.getElementById("btn-lacunas-trocar-conteudo"),
  btnCruzadasTrocarConteudo: document.getElementById("btn-cruzadas-trocar-conteudo"),
  btnSimuladoTrocarConteudo: document.getElementById("btn-simulado-trocar-conteudo"),
  btnEstudoTrocarConteudo: document.getElementById("btn-estudo-trocar-conteudo"),
  modalEscolherConteudo: document.getElementById("modal-escolher-conteudo"),
  btnFecharSeletorConteudo: document.getElementById("btn-fechar-seletor-conteudo"),
  seletorConteudoEyebrow: document.getElementById("seletor-conteudo-eyebrow"),
  seletorConteudoTitulo: document.getElementById("seletor-conteudo-titulo"),
  seletorConteudoDesc: document.getElementById("seletor-conteudo-desc"),
  seletorConteudoModoBaralho: document.getElementById("seletor-conteudo-modo-baralho"),
  pickerStudyModeButtons: [...document.querySelectorAll("[data-picker-study-mode]")],
  seletorConteudoCorpo: document.getElementById("seletor-conteudo-corpo"),
  seletorConteudoRodape: document.getElementById("seletor-conteudo-rodape"),
  btnPixDrawer: document.getElementById("btn-pix-drawer"),
  btnPixTopo: document.getElementById("btn-pix-topo"),
  modalPix: document.getElementById("modal-pix"),
  btnFecharPix: document.getElementById("btn-fechar-pix"),
  pixMensagem: document.getElementById("pix-mensagem"),
  pixBlocoAtivo: document.getElementById("pix-bloco-ativo"),
  pixBlocoPendente: document.getElementById("pix-bloco-pendente"),
  pixBeneficiario: document.getElementById("pix-beneficiario"),
  pixQrWrap: document.getElementById("pix-qr-wrap"),
  pixQrImg: document.getElementById("pix-qr-img"),
  pixTipoLabel: document.getElementById("pix-tipo-label"),
  pixChaveTexto: document.getElementById("pix-chave-texto"),
  btnCopiarPix: document.getElementById("btn-copiar-pix"),
  statusRede: document.getElementById("status-rede"),
  btnFontDown: document.getElementById("btn-font-down"),
  btnFontUp: document.getElementById("btn-font-up"),
  btnTema: document.getElementById("btn-tema"),
  btnSom: document.getElementById("btn-som"),
  btnTtsMudo: document.getElementById("btn-tts-mudo"),
  btnAbrirA11y: document.getElementById("btn-abrir-a11y"),
  btnDrawerA11y: document.getElementById("btn-drawer-a11y"),
  dotA11yAtivo: document.getElementById("dot-a11y-ativo"),
  modalA11y: document.getElementById("modal-a11y"),
  btnFecharA11y: document.getElementById("btn-fechar-a11y"),
  btnA11yContrast: document.getElementById("btn-a11y-contrast"),
  a11yScaleButtons: [...document.querySelectorAll("[data-a11y-scale]")],
  btnA11yAutoTts: document.getElementById("btn-a11y-autotts"),
  a11yTtsSupportDesc: document.getElementById("a11y-tts-support-desc"),
  a11yVoiceControls: document.getElementById("a11y-voice-controls"),
  btnA11yPreviewVoice: document.getElementById("btn-a11y-preview-voice"),
  a11yVoiceStatus: document.getElementById("a11y-voice-status"),
  a11yVStyleButtons: [...document.querySelectorAll("[data-a11y-vstyle]")],
  selectA11yVoice: document.getElementById("select-a11y-voice"),
  btnA11yEasyRead: document.getElementById("btn-a11y-easyread"),
  btnA11yLowSensory: document.getElementById("btn-a11y-lowsensory"),
  btnA11yReset: document.getElementById("btn-a11y-reset"),
  btnA11yConcluir: document.getElementById("btn-a11y-concluir"),
  skinButtons: [...document.querySelectorAll("[data-skin-option]")],
  tabButtons: [...document.querySelectorAll("[data-tab]")],

  telaBiblioteca: document.getElementById("tela-biblioteca"),
  telaLacunas: document.getElementById("tela-lacunas"),
  btnIrLacunas: document.getElementById("btn-ir-lacunas"),
  telaCruzadas: document.getElementById("tela-cruzadas"),
  btnIrCruzadas: document.getElementById("btn-ir-cruzadas"),
  telaSimulado: document.getElementById("tela-simulado"),
  btnIrSimulado: document.getElementById("btn-ir-simulado"),
  telaPdf: document.getElementById("tela-pdf"),
  btnIrPdf: document.getElementById("btn-ir-pdf"),
  painelDiagnosticoErros: document.getElementById("painel-diagnostico-erros"),
  diagMetricas: document.getElementById("diag-metricas"),
  diagRecomendacao: document.getElementById("diag-recomendacao"),
  btnZerarDiagnostico: document.getElementById("btn-zerar-diagnostico"),
  telaAnotacoes: document.getElementById("tela-anotacoes"),
  telaAgenda: document.getElementById("tela-agenda"),
  telaPesquisa: document.getElementById("tela-pesquisa"),
  telaGuia: document.getElementById("tela-guia"),
  guiaTabButtons: [...document.querySelectorAll("[data-guia-tab]")],
  guiaPainelModulos: document.getElementById("guia-painel-modulos"),
  guiaPainelAlimentar: document.getElementById("guia-painel-alimentar"),
  guiaPainelAtalhos: document.getElementById("guia-painel-atalhos"),
  guiaGoButtons: [...document.querySelectorAll("[data-guia-go]")],
  btnGuiaAbrirA11y: document.getElementById("btn-guia-abrir-a11y"),
  btnGuiaAbrirBackup: document.getElementById("btn-guia-abrir-backup"),
  btnGuiaCopiarPromptChat: document.getElementById("btn-guia-copiar-prompt-chat"),
  btnGuiaCopiarPromptNlm: document.getElementById("btn-guia-copiar-prompt-nlm"),
  btnGuiaBaixarModelo: document.getElementById("btn-guia-baixar-modelo"),
  btnGuiaVerVideVerso: document.getElementById("btn-guia-ver-videverso"),
  guiaViewerWrap: document.getElementById("guia-viewer-wrap"),
  guiaViewerTitulo: document.getElementById("guia-viewer-titulo"),
  guiaViewerConteudo: document.getElementById("guia-viewer-conteudo"),
  btnGuiaFecharViewer: document.getElementById("btn-guia-fechar-viewer"),
  btnGuiaCopiarLacuna: document.getElementById("btn-guia-copiar-lacuna"),
  guiaExemploLacuna: document.getElementById("guia-exemplo-lacuna"),

  statTotalBaralhos: document.getElementById("stat-total-baralhos"),
  statTotalDominadas: document.getElementById("stat-total-dominadas"),
  statTotalRevisao: document.getElementById("stat-total-revisao"),
  inputImportarJson: document.getElementById("input-importar-json"),
  btnBaixarModelo: document.getElementById("btn-baixar-modelo"),
  filtroBusca: document.getElementById("filtro-busca"),
  filtroDisciplina: document.getElementById("filtro-disciplina"),
  filtroPeriodo: document.getElementById("filtro-periodo"),
  filtroProva: document.getElementById("filtro-prova"),
  filtroApenasRevisao: document.getElementById("filtro-apenas-revisao"),
  btnLimparFiltros: document.getElementById("btn-limpar-filtros"),
  listaBaralhos: document.getElementById("lista-baralhos"),
  estadoVazioBiblioteca: document.getElementById("estado-vazio-biblioteca"),

  telaEstudo: document.getElementById("tela-estudo"),
  estudoMetaDisciplina: document.getElementById("estudo-meta-disciplina"),
  estudoTituloBaralho: document.getElementById("estudo-titulo-baralho"),
  btnModoQuiz: document.getElementById("btn-modo-quiz"),
  btnModoFlashcard: document.getElementById("btn-modo-flashcard"),
  btnFiltroFila: document.getElementById("btn-filtro-fila"),
  contadorFila: document.getElementById("contador-fila"),
  btnEmbaralhar: document.getElementById("btn-embaralhar"),
  btnReiniciarSessao: document.getElementById("btn-reiniciar-sessao"),
  progressoTexto: document.getElementById("progresso-texto"),
  placarSessao: document.getElementById("placar-sessao"),
  barraProgresso: document.getElementById("barra-progresso"),

  containerCarta: document.getElementById("container-carta"),
  cartaCodigo: document.getElementById("carta-codigo"),
  cartaTema: document.getElementById("carta-tema"),
  cartaDificuldade: document.getElementById("carta-dificuldade"),
  cartaStatusRevisao: document.getElementById("carta-status-revisao"),
  btnAnotarCarta: document.getElementById("btn-anotar-carta"),
  blocoNotaCarta: document.getElementById("bloco-nota-carta"),
  inputNotaCarta: document.getElementById("input-nota-carta"),
  btnSalvarNotaCarta: document.getElementById("btn-salvar-nota-carta"),
  btnFecharNotaCarta: document.getElementById("btn-fechar-nota-carta"),
  btnLerCarta: document.getElementById("btn-ler-carta"),
  cartaEnunciado: document.getElementById("carta-enunciado"),

  painelConfianca: document.getElementById("painel-confianca"),
  confButtons: [...document.querySelectorAll("[data-conf]")],
  painelAjudas: document.getElementById("painel-ajudas"),
  btnAjudaDica: document.getElementById("btn-ajuda-dica"),
  btnAjuda5050: document.getElementById("btn-ajuda-5050"),
  btnAjudaPista: document.getElementById("btn-ajuda-pista"),
  caixaDica: document.getElementById("caixa-dica"),
  textoDica: document.getElementById("texto-dica"),
  caixaPista: document.getElementById("caixa-pista"),
  textoPista: document.getElementById("texto-pista"),

  areaQuiz: document.getElementById("area-quiz"),
  areaFlashcard: document.getElementById("area-flashcard"),
  fcFeynmanBox: document.getElementById("fc-feynman-box"),
  fcFeynmanInput: document.getElementById("fc-feynman-input"),
  fcFeynmanComparacao: document.getElementById("fc-feynman-comparacao"),
  fcFeynmanSuaResposta: document.getElementById("fc-feynman-sua-resposta"),
  btnFcSalvarFeynman: document.getElementById("btn-fc-salvar-feynman"),
  btnVirarFlashcard: document.getElementById("btn-virar-flashcard"),
  flashcardAutoavaliacao: document.getElementById("flashcard-autoavaliacao"),
  flashcardRespostaAberta: document.getElementById("flashcard-resposta-aberta"),
  btnFcAcertei: document.getElementById("btn-fc-acertei"),
  btnFcRevisar: document.getElementById("btn-fc-revisar"),

  versoCarta: document.getElementById("verso-carta"),
  bannerResultado: document.getElementById("banner-resultado"),
  blocoCausaErro: document.getElementById("bloco-causa-erro"),
  errCauseButtons: [...document.querySelectorAll("[data-err-cause]")],
  msgCausaErroSalva: document.getElementById("msg-causa-erro-salva"),
  versoGabarito: document.getElementById("verso-gabarito"),
  versoJustificativa: document.getElementById("verso-justificativa"),
  blocoErrosDemais: document.getElementById("bloco-erros-demais"),
  listaErrosDemais: document.getElementById("lista-erros-demais"),
  blocoVideVerso: document.getElementById("bloco-vide-verso"),
  versoTipoTrecho: document.getElementById("verso-tipo-trecho"),
  versoTrechoOriginal: document.getElementById("verso-trecho-original"),
  versoVideMeta: document.getElementById("verso-vide-meta"),
  btnCopiarVideVerso: document.getElementById("btn-copiar-vide-verso"),
  btnFicharVideVerso: document.getElementById("btn-fichar-vide-verso"),
  versoFonteArtigo: document.getElementById("verso-fonte-artigo"),
  versoFonteLocalizacao: document.getElementById("verso-fonte-localizacao"),
  versoFontesComplementares: document.getElementById("verso-fontes-complementares"),
  versoSemComplementares: document.getElementById("verso-sem-complementares"),
  btnProximaCarta: document.getElementById("btn-proxima-carta"),

  resumoRodada: document.getElementById("resumo-rodada"),
  textoResumoRodada: document.getElementById("texto-resumo-rodada"),
  metricasResumo: document.getElementById("metricas-resumo"),
  btnRevisarPendentes: document.getElementById("btn-revisar-pendentes"),
  btnAgendarRevisaoRodada: document.getElementById("btn-agendar-revisao-rodada"),
  btnNovaRodada: document.getElementById("btn-nova-rodada"),
  btnResumoBiblioteca: document.getElementById("btn-resumo-biblioteca"),

  btnSortearCartaBranca: document.getElementById("btn-sortear-carta-branca"),
  modalCartaBranca: document.getElementById("modal-carta-branca"),
  cbSelo: document.getElementById("cb-selo"),
  cbCodigo: document.getElementById("cb-codigo"),
  cbCategoria: document.getElementById("cb-categoria"),
  cbTitulo: document.getElementById("cb-titulo"),
  cbConteudo: document.getElementById("cb-conteudo"),
  cbDica: document.getElementById("cb-dica"),
  cbFonte: document.getElementById("cb-fonte"),
  btnFecharCb: document.getElementById("btn-fechar-cb"),
  btnCbSortear: document.getElementById("btn-cb-sortear"),
  btnCbAnotar: document.getElementById("btn-cb-anotar"),

  toastRegiao: document.getElementById("toast-regiao")
};

// Registro central de timers e listeners da sessão (P0: limpeza 100% garantida)
const activeTimeouts = new Set();
let sessionAbortController = null;
let searchDebounceId = null;

function setTrackedTimeout(fn, delay) {
  const id = window.setTimeout(() => {
    activeTimeouts.delete(id);
    fn();
  }, delay);
  activeTimeouts.add(id);
  return id;
}

function clearAllTrackedTimers() {
  for (const id of activeTimeouts) {
    window.clearTimeout(id);
  }
  activeTimeouts.clear();
  if (searchDebounceId !== null) {
    window.clearTimeout(searchDebounceId);
    searchDebounceId = null;
  }
}

function limparSessaoAtiva() {
  clearAllTrackedTimers();
  if (sessionAbortController) {
    sessionAbortController.abort();
    sessionAbortController = null;
  }
  a11y.pararLeitura();
}

function normalizarTexto(str) {
  return String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function criarElemento(tag, { className, text, attrs } = {}, children = []) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== undefined && v !== null) node.setAttribute(k, String(v));
    }
  }
  for (const child of children) {
    if (child) node.appendChild(child);
  }
  return node;
}

let ultimoAvisoStorageEm = 0;

function avisarErroArmazenamento(msgCustom) {
  const agora = Date.now();
  if (agora - ultimoAvisoStorageEm < 5000) return;
  ultimoAvisoStorageEm = agora;
  mostrarToast(
    msgCustom ||
      "Armazenamento local cheio (~5 MB do navegador). Exporte um Backup (.json) e remova baralhos importados antigos."
  );
}

function mostrarToast(mensagem) {
  dom.toastRegiao.replaceChildren(
    criarElemento("div", { className: "toast-item", text: mensagem })
  );
  setTrackedTimeout(() => {
    dom.toastRegiao.replaceChildren();
  }, 3200);
}

let prefs = getPrefs();
const a11y = new A11yAudioManager(prefs);

const state = {
  abaAtiva: "estante",
  catalogo: [],
  baralhoAtivo: null,
  modo: "quiz",
  somenteRevisao: false,
  ultimaCartaFaladaId: null,
  embaralhar: false,
  filtros: {
    busca: "",
    disciplina: "",
    periodo: "",
    prova: "",
    apenasRevisao: false
  }
};

const engine = new StudyEngine({
  onStateChange: (snapshot) => renderEstudo(snapshot),
  onPersistCardProgress: (baralhoId, cartaId, cardProgress) => {
    const salvou = saveCardProgress(baralhoId, cartaId, cardProgress);
    if (!salvou) {
      avisarErroArmazenamento("Não foi possível salvar o progresso da carta: espaço local do navegador cheio (~5 MB).");
    }
  }
});

const workspace = new AcademicWorkspace({
  mostrarToast,
  a11y,
  getCatalogo: () => state.catalogo,
  onAbrirBaralhoPorId: (baralhoId, somenteRevisao) => {
    const item = state.catalogo.find((c) => c.id === baralhoId);
    if (item) {
      abrirBaralho(item, "quiz", somenteRevisao);
    }
  },
  onBackupRestaurado: () => {
    prefs = getPrefs();
    a11y.atualizarPrefs(prefs);
    atualizarBotoesHeader();
    crossword.recarregarDoStorage();
    cloze.recarregarDoStorage();
    carregarCatalogo();
    atualizarEstadoPwaUI();
  }
});


async function carregarBaralhoCompletoPorId(baralhoId) {
  const item = state.catalogo.find((c) => c.id === baralhoId);
  if (!item) return null;
  if (item.origem === "local") {
    return getImportedDecksMap()[item.id] || null;
  }
  if (item.arquivo) {
    try {
      const resp = await fetch(item.arquivo);
      if (resp.ok) return await resp.json();
    } catch {
      return null;
    }
  }
  return null;
}

const crossword = new CrosswordModule({
  mostrarToast,
  a11y,
  getCatalogo: () => state.catalogo,
  carregarBaralhoCompleto: carregarBaralhoCompletoPorId,
  onFicharTermo: (payload) => workspace.adicionarNotaRapidaDaCarta(payload)
});


const cloze = new ClozeModule({
  mostrarToast,
  a11y,
  onFicharTexto: (payload) => workspace.adicionarNotaRapidaDaCarta(payload),
  onAgendarRevisao: (payload) => workspace.agendarRevisaoEspacada(payload)
});

const exam = new ExamModule({
  mostrarToast,
  a11y,
  getCatalogo: () => state.catalogo,
  carregarBaralhoCompleto: carregarBaralhoCompletoPorId,
  onProgressoAtualizado: () => renderBiblioteca(),
  onAgendarRevisao: (payload) => workspace.agendarRevisaoEspacada(payload)
});

const pdfLib = new PdfLibraryModule({
  mostrarToast,
  onFicharPagina: (payload) => workspace.adicionarNotaRapidaDaCarta(payload),
  onEnviarParaLacunas: ({ titulo, disciplina, fonte, texto }) => {
    selecionarAba("lacunas", { pularSeletor: true });
    cloze.preencherConstrutorComTexto({ titulo, disciplina, fonte, texto });
    mostrarToast("Texto do PDF carregado em Complete as Lacunas! Agora gere ou marque suas lacunas.");
  }
});

const TAB_LABELS = {
  estante: "Estante",
  lacunas: "Lacunas",
  cruzadas: "Cruzadas",
  simulado: "Simulado",
  pdf: "PDFs",
  anotacoes: "Apontamentos",
  agenda: "Agenda",
  pesquisa: "Pesquisa",
  guia: "Guia"
};

function abrirMenuHamburguer() {
  dom.drawerMenu.hidden = false;
  dom.drawerBackdrop.hidden = false;
  dom.btnAbrirMenu.setAttribute("aria-expanded", "true");
  dom.btnFecharMenu.focus();
}

function fecharMenuHamburguer() {
  dom.drawerMenu.hidden = true;
  dom.drawerBackdrop.hidden = true;
  dom.btnAbrirMenu.setAttribute("aria-expanded", "false");
}

/* --- INSTALAÇÃO PWA (PC & CELULAR) --- */
let deferredInstallPrompt = null;

function appEstaInstalado() {
  return (
    (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
    window.navigator.standalone === true
  );
}

function atualizarEstadoPwaUI() {
  const instalado = appEstaInstalado();
  dom.statusPwaInstalado.hidden = !instalado;
  if (instalado) {
    dom.btnInstalarTopo.hidden = true;
    dom.pwaAcaoDireta.hidden = true;
    dom.pwaModalStatus.textContent = "O Caderno de Estudo já está instalado e rodando como aplicativo neste dispositivo.";
  } else {
    dom.btnInstalarTopo.hidden = false;
    dom.pwaAcaoDireta.hidden = !deferredInstallPrompt;
    dom.pwaModalStatus.textContent = deferredInstallPrompt
      ? "Seu navegador suporta instalação em 1 clique! Clique no botão abaixo ou siga o guia para outros aparelhos."
      : "Siga os passos rápidos abaixo para instalar o Caderno de Estudo no seu PC ou celular.";
  }
}



async function copiarTextoSeguro(texto, msgSucesso) {
  const val = String(texto || "");
  if (!val) return false;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(val);
      mostrarToast(msgSucesso);
      return true;
    }
  } catch {
    // Fallback abaixo
  }
  const ta = document.createElement("textarea");
  ta.value = val;
  ta.setAttribute("readonly", "");
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  ta.remove();
  if (ok) {
    mostrarToast(msgSucesso);
  } else {
    mostrarToast("Não foi possível copiar automaticamente. Abra a visualização e copie manualmente.");
  }
  return ok;
}

function selecionarSubAbaGuia(secao) {
  dom.guiaPainelModulos.hidden = secao !== "modulos";
  dom.guiaPainelAlimentar.hidden = secao !== "alimentar";
  dom.guiaPainelAtalhos.hidden = secao !== "atalhos";
  for (const btn of dom.guiaTabButtons) {
    btn.setAttribute("aria-pressed", String(btn.getAttribute("data-guia-tab") === secao));
  }
}

async function carregarDocumentoGuia(caminho, titulo, copiarDireto) {
  try {
    const resp = await fetch(caminho);
    if (!resp.ok) throw new Error("fetch");
    const texto = await resp.text();
    dom.guiaViewerTitulo.textContent = titulo;
    dom.guiaViewerConteudo.textContent = texto;
    if (copiarDireto) {
      const ok = await copiarTextoSeguro(texto, `${titulo} copiado! Cole na sua IA junto com o artigo.`);
      if (!ok) {
        dom.guiaViewerWrap.hidden = false;
        dom.btnGuiaVerVideVerso.setAttribute("aria-expanded", "true");
      }
    } else {
      dom.guiaViewerWrap.hidden = false;
      dom.btnGuiaVerVideVerso.setAttribute("aria-expanded", "true");
      dom.guiaViewerWrap.scrollIntoView({ behavior: a11y.isLowSensoryEfetivo() ? "auto" : "smooth", block: "nearest" });
    }
  } catch {
    mostrarToast("Não foi possível carregar este guia agora. Verifique a atualização offline.");
  }
}


/* --- SELETOR DE CONTEÚDO ("QUAL CONTEÚDO VOCÊ QUER UTILIZAR?") --- */
let pickerStudyMode = "quiz";
let pickerLastOpener = null;
let autorLastOpener = null;

function criarBotaoOpcaoSeletor({ titulo, meta, badge, local = false, onClick }) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "picker-item-btn";

  const copy = document.createElement("span");
  copy.className = "picker-item-copy";

  const t = document.createElement("span");
  t.className = "picker-item-title";
  t.textContent = titulo;
  copy.appendChild(t);

  if (meta) {
    const m = document.createElement("span");
    m.className = "picker-item-meta";
    m.textContent = meta;
    copy.appendChild(m);
  }
  btn.appendChild(copy);

  if (badge) {
    const b = document.createElement("span");
    b.className = local ? "picker-item-badge picker-item-badge-local" : "picker-item-badge";
    b.textContent = badge;
    btn.appendChild(b);
  }

  btn.addEventListener("click", onClick);
  return btn;
}

function criarGrupoSeletor(tituloGrupo, elementos) {
  const sec = document.createElement("section");
  sec.className = "picker-group";
  const h = document.createElement("h3");
  h.className = "picker-group-title";
  h.textContent = tituloGrupo;
  sec.appendChild(h);

  const list = document.createElement("div");
  list.className = "picker-list";
  for (const el of elementos) {
    list.appendChild(el);
  }
  sec.appendChild(list);
  return sec;
}

function ordenarCatalogoLocalPrimeiro() {
  return [...state.catalogo].sort((a, b) => {
    const la = a.origem === "local" ? 0 : 1;
    const lb = b.origem === "local" ? 0 : 1;
    if (la !== lb) return la - lb;
    return String(a.titulo || "").localeCompare(String(b.titulo || ""), "pt-BR");
  });
}

function atualizarBotoesModoSeletor() {
  for (const btn of dom.pickerStudyModeButtons) {
    btn.setAttribute("aria-pressed", String(btn.getAttribute("data-picker-study-mode") === pickerStudyMode));
  }
}

function fecharSeletorConteudo() {
  if (dom.modalEscolherConteudo.hidden) return;
  dom.modalEscolherConteudo.hidden = true;
  if (pickerLastOpener && typeof pickerLastOpener.focus === "function" && document.body.contains(pickerLastOpener)) {
    pickerLastOpener.focus();
  }
  pickerLastOpener = null;
}

function abrirSeletorConteudo(modulo, openerEl) {
  pickerLastOpener = openerEl || document.activeElement || null;
  dom.seletorConteudoCorpo.replaceChildren();
  dom.seletorConteudoRodape.replaceChildren();
  dom.seletorConteudoModoBaralho.hidden = modulo !== "baralho";

  const btnAgoraNao = document.createElement("button");
  btnAgoraNao.type = "button";
  btnAgoraNao.className = "btn btn-ghost btn-sm";
  btnAgoraNao.textContent = "Agora não";
  btnAgoraNao.addEventListener("click", fecharSeletorConteudo);

  if (modulo === "baralho") {
    dom.seletorConteudoEyebrow.textContent = "Estante · Quiz & Flashcards";
    dom.seletorConteudoTitulo.textContent = "Qual baralho você quer estudar?";
    dom.seletorConteudoDesc.textContent = "Selecione o modo de estudo e clique no conteúdo desejado. Baralhos importados por você aparecem primeiro.";
    atualizarBotoesModoSeletor();

    const ordenados = ordenarCatalogoLocalPrimeiro();
    const locais = ordenados.filter((i) => i.origem === "local");
    const integrados = ordenados.filter((i) => i.origem !== "local");

    const montarBotaoDeck = (item) =>
      criarBotaoOpcaoSeletor({
        titulo: item.titulo,
        meta: `${item.disciplina} · ${item.totalCartas || 0} cartas`,
        badge: item.origem === "local" ? "Importado" : "Integrado",
        local: item.origem === "local",
        onClick: () => {
          fecharSeletorConteudo();
          const modoReal = pickerStudyMode === "flashcard" ? "flashcard" : "quiz";
          const soRev = pickerStudyMode === "revisao";
          abrirBaralho(item, modoReal, soRev);
        }
      });

    if (locais.length > 0) {
      dom.seletorConteudoCorpo.appendChild(
        criarGrupoSeletor("Meus baralhos importados (.json)", locais.map(montarBotaoDeck))
      );
    }
    if (integrados.length > 0) {
      dom.seletorConteudoCorpo.appendChild(
        criarGrupoSeletor("Baralhos integrados no Caderno", integrados.map(montarBotaoDeck))
      );
    }

    const btnImp = document.createElement("button");
    btnImp.type = "button";
    btnImp.className = "btn btn-graphite-gold btn-sm";
    btnImp.textContent = "Importar novo .json";
    btnImp.addEventListener("click", () => {
      fecharSeletorConteudo();
      dom.inputImportarJson.click();
    });
    dom.seletorConteudoRodape.append(btnImp, btnAgoraNao);
  } else if (modulo === "lacunas") {
    dom.seletorConteudoEyebrow.textContent = "Complete as Lacunas (Cloze)";
    dom.seletorConteudoTitulo.textContent = "Qual texto você quer usar nas Lacunas?";
    dom.seletorConteudoDesc.textContent = "Escolha um texto salvo, um exemplo integrado ou crie/traga um novo texto agora.";

    const todos = cloze.listarConteudos();
    const meus = todos.filter((t) => t.origem === "local");
    const exemplos = todos.filter((t) => t.origem !== "local");

    const montarBotaoTexto = (item) =>
      criarBotaoOpcaoSeletor({
        titulo: item.titulo,
        meta: item.disciplina,
        badge: item.origem === "local" ? "Meu texto" : "Integrado",
        local: item.origem === "local",
        onClick: () => {
          cloze.selecionarPorId(item.id);
          fecharSeletorConteudo();
        }
      });

    if (meus.length > 0) {
      dom.seletorConteudoCorpo.appendChild(
        criarGrupoSeletor("Meus textos salvos", meus.map(montarBotaoTexto))
      );
    }
    if (exemplos.length > 0) {
      dom.seletorConteudoCorpo.appendChild(
        criarGrupoSeletor("Textos prontos integrados", exemplos.map(montarBotaoTexto))
      );
    }

    const btnNovo = document.createElement("button");
    btnNovo.type = "button";
    btnNovo.className = "btn btn-primary btn-sm";
    btnNovo.textContent = "+ Colar / Criar novo texto";
    btnNovo.addEventListener("click", () => {
      fecharSeletorConteudo();
      cloze.abrirCriadorNovo();
    });

    const btnPdf = document.createElement("button");
    btnPdf.type = "button";
    btnPdf.className = "btn btn-secondary btn-sm";
    btnPdf.textContent = "Trazer de um PDF";
    btnPdf.addEventListener("click", () => {
      fecharSeletorConteudo();
      selecionarAba("pdf");
    });

    dom.seletorConteudoRodape.append(btnNovo, btnPdf, btnAgoraNao);
  } else if (modulo === "cruzadas") {
    dom.seletorConteudoEyebrow.textContent = "Palavras Cruzadas Acadêmicas";
    dom.seletorConteudoTitulo.textContent = "Qual conteúdo você quer nas Cruzadas?";
    dom.seletorConteudoDesc.textContent = "Gere uma grade automática a partir de qualquer baralho da Estante ou escolha uma cruzada temática pronta.";

    const baralhos = ordenarCatalogoLocalPrimeiro();
    if (baralhos.length > 0) {
      dom.seletorConteudoCorpo.appendChild(
        criarGrupoSeletor(
          "Gerar automaticamente de um baralho",
          baralhos.map((item) =>
            criarBotaoOpcaoSeletor({
              titulo: item.titulo,
              meta: `${item.disciplina} · ${item.totalCartas || 0} cartas`,
              badge: item.origem === "local" ? "Importado" : "Baralho",
              local: item.origem === "local",
              onClick: async () => {
                fecharSeletorConteudo();
                await crossword.gerarDeBaralhoPorId(item.id);
              }
            })
          )
        )
      );
    }

    const curadas = crossword.listarCuradas();
    if (curadas.length > 0) {
      dom.seletorConteudoCorpo.appendChild(
        criarGrupoSeletor(
          "Cruzadas temáticas prontas",
          curadas.map((p) =>
            criarBotaoOpcaoSeletor({
              titulo: p.titulo,
              meta: `${p.disciplina}${p.totalPalavras ? ` · ${p.totalPalavras} termos` : ""}`,
              badge: "Pronta",
              onClick: () => {
                crossword.selecionarCuradaPorId(p.id);
                fecharSeletorConteudo();
              }
            })
          )
        )
      );
    }

    dom.seletorConteudoRodape.append(btnAgoraNao);
  } else if (modulo === "simulado") {
    dom.seletorConteudoEyebrow.textContent = "Simulado (Prova Real)";
    dom.seletorConteudoTitulo.textContent = "Quais conteúdos entram neste Simulado?";
    dom.seletorConteudoDesc.textContent = "Marque um ou mais baralhos abaixo para montar sua prova cronometrada.";

    const baralhos = ordenarCatalogoLocalPrimeiro();
    const checkboxes = [];

    const quickBar = document.createElement("div");
    quickBar.className = "picker-quick-bar";

    const hasLocal = baralhos.some((b) => b.origem === "local");
    if (hasLocal) {
      const btnSoLocais = document.createElement("button");
      btnSoLocais.type = "button";
      btnSoLocais.className = "btn btn-secondary btn-sm";
      btnSoLocais.textContent = "Só meus importados";
      btnSoLocais.addEventListener("click", () => {
        for (const item of checkboxes) item.chk.checked = item.local;
      });
      quickBar.appendChild(btnSoLocais);
    }

    const btnTodos = document.createElement("button");
    btnTodos.type = "button";
    btnTodos.className = "btn btn-ghost btn-sm";
    btnTodos.textContent = "Marcar todos";
    btnTodos.addEventListener("click", () => {
      for (const item of checkboxes) item.chk.checked = true;
    });

    const btnLimpar = document.createElement("button");
    btnLimpar.type = "button";
    btnLimpar.className = "btn btn-ghost btn-sm";
    btnLimpar.textContent = "Limpar";
    btnLimpar.addEventListener("click", () => {
      for (const item of checkboxes) item.chk.checked = false;
    });

    quickBar.append(btnTodos, btnLimpar);
    dom.seletorConteudoCorpo.appendChild(quickBar);

    const listWrap = document.createElement("div");
    listWrap.className = "picker-list";

    baralhos.forEach((b, idx) => {
      const row = document.createElement("label");
      row.className = "picker-check-row";
      const chk = document.createElement("input");
      chk.type = "checkbox";
      chk.value = b.id;
      chk.checked = hasLocal ? b.origem === "local" : idx === 0;
      checkboxes.push({ chk, local: b.origem === "local" });

      const copy = document.createElement("span");
      copy.className = "picker-item-copy";
      const t = document.createElement("span");
      t.className = "picker-item-title";
      t.textContent = b.titulo;
      const m = document.createElement("span");
      m.className = "picker-item-meta";
      m.textContent = `${b.disciplina} · ${b.totalCartas || 0} cartas · ${b.origem === "local" ? "Importado" : "Integrado"}`;
      copy.append(t, m);

      row.append(chk, copy);
      listWrap.appendChild(row);
    });
    dom.seletorConteudoCorpo.appendChild(listWrap);

    const btnAplicar = document.createElement("button");
    btnAplicar.type = "button";
    btnAplicar.className = "btn btn-primary btn-sm";
    btnAplicar.textContent = "Aplicar no Simulado";
    btnAplicar.addEventListener("click", () => {
      const selecionados = checkboxes.filter((x) => x.chk.checked).map((x) => x.chk.value);
      if (selecionados.length === 0) {
        mostrarToast("Marque pelo menos um baralho para montar o Simulado.");
        return;
      }
      exam.selecionarBaralhos(selecionados);
      fecharSeletorConteudo();
      mostrarToast(`${selecionados.length} baralho(s) selecionado(s) para o Simulado.`);
    });

    dom.seletorConteudoRodape.append(btnAplicar, btnAgoraNao);
  }

  dom.modalEscolherConteudo.hidden = false;
  dom.btnFecharSeletorConteudo.focus();
}

/* --- NOTA TÉCNICA SOBRE O IDEALIZADOR --- */
function abrirModalAutor(openerEl) {
  fecharMenuHamburguer();
  autorLastOpener = openerEl || document.activeElement || null;

  dom.autorModalEyebrow.textContent = AUTOR_CONFIG.titulo || "Nota Técnica sobre o Idealizador";
  dom.autorModalTitulo.textContent = AUTOR_CONFIG.nome || "Emerson Balbueno Teles";
  dom.autorModalSubtitulo.textContent = AUTOR_CONFIG.formacao || "Graduando em Biblioteconomia";
  dom.autorModalNota.textContent = AUTOR_CONFIG.notaTecnica || "";

  dom.autorModalPrincipios.replaceChildren();
  const principios = Array.isArray(AUTOR_CONFIG.principios) ? AUTOR_CONFIG.principios : [];
  dom.autorModalPrincipiosWrap.hidden = principios.length === 0;
  for (const item of principios) {
    const li = document.createElement("li");
    li.textContent = item;
    dom.autorModalPrincipios.appendChild(li);
  }

  dom.autorModalProjetos.replaceChildren();
  const projetos = Array.isArray(AUTOR_CONFIG.projetosRelacionados) ? AUTOR_CONFIG.projetosRelacionados : [];
  dom.autorModalProjetosWrap.hidden = projetos.length === 0;
  for (const proj of projetos) {
    const li = document.createElement("li");
    if (proj.url && /^https?:\/\//i.test(proj.url)) {
      const a = document.createElement("a");
      a.href = proj.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = proj.nome || proj.url;
      li.appendChild(a);
      if (proj.descricao) {
        li.appendChild(document.createTextNode(` — ${proj.descricao}`));
      }
    } else {
      li.textContent = proj.descricao ? `${proj.nome} — ${proj.descricao}` : String(proj.nome || "");
    }
    dom.autorModalProjetos.appendChild(li);
  }

  dom.modalAutor.hidden = false;
  dom.btnFecharAutor.focus();
}

function fecharModalAutor() {
  if (dom.modalAutor.hidden) return;
  dom.modalAutor.hidden = true;
  if (autorLastOpener && typeof autorLastOpener.focus === "function" && document.body.contains(autorLastOpener)) {
    autorLastOpener.focus();
  }
  autorLastOpener = null;
}

/* --- APOIO VOLUNTÁRIO (PIX SOLIDÁRIO) --- */
function abrirModalPix() {
  fecharMenuHamburguer();
  const chave = String(PIX_CONFIG.chave || "").trim();
  const qr = String(PIX_CONFIG.qrImagem || "").trim();
  dom.pixMensagem.textContent = PIX_CONFIG.mensagem || "";

  if (chave) {
    dom.pixBlocoAtivo.hidden = false;
    dom.pixBlocoPendente.hidden = true;
    dom.pixBeneficiario.textContent = `Beneficiário: ${PIX_CONFIG.beneficiario || "Emerson Balbueno Teles"}`;
    dom.pixTipoLabel.textContent = PIX_CONFIG.tipoChave || "Chave Pix";
    dom.pixChaveTexto.textContent = chave;
    if (qr) {
      dom.pixQrImg.src = qr;
      dom.pixQrWrap.hidden = false;
    } else {
      dom.pixQrWrap.hidden = true;
    }
  } else {
    dom.pixBlocoAtivo.hidden = true;
    dom.pixBlocoPendente.hidden = false;
  }

  dom.modalPix.hidden = false;
  dom.btnFecharPix.focus();
}

async function copiarChavePix() {
  const chave = String(PIX_CONFIG.chave || "").trim();
  if (!chave) return;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(chave);
      mostrarToast("Chave Pix copiada! Obrigado pelo apoio.");
      return;
    }
  } catch {
    // Fallback abaixo
  }
  const ta = document.createElement("textarea");
  ta.value = chave;
  ta.setAttribute("readonly", "");
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand("copy");
    mostrarToast("Chave Pix copiada! Obrigado pelo apoio.");
  } catch {
    mostrarToast("Não foi possível copiar automaticamente. Selecione a chave manualmente.");
  }
  ta.remove();
}

async function acionarInstalacaoPwa() {
  fecharMenuHamburguer();
  if (deferredInstallPrompt) {
    try {
      deferredInstallPrompt.prompt();
      const res = await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      atualizarEstadoPwaUI();
      if (res && res.outcome === "accepted") {
        mostrarToast("Caderno de Estudo instalado com sucesso!");
        dom.modalInstalarPwa.hidden = true;
      }
      return;
    } catch {
      // Fallback para o modal de instruções
    }
  }
  atualizarEstadoPwaUI();
  dom.modalInstalarPwa.hidden = false;
}

function selecionarAba(nomeAba, { pularSeletor = false } = {}) {
  if (state.baralhoAtivo) {
    limparSessaoAtiva();
    engine.destruir();
    state.baralhoAtivo = null;
  }
  state.abaAtiva = nomeAba;
  dom.telaEstudo.hidden = true;
  dom.btnVoltarInicio.hidden = true;
  dom.indicadorSecaoAtiva.textContent = TAB_LABELS[nomeAba] || "Estante";
  fecharMenuHamburguer();

  dom.telaBiblioteca.hidden = nomeAba !== "estante";
  dom.telaLacunas.hidden = nomeAba !== "lacunas";
  dom.telaCruzadas.hidden = nomeAba !== "cruzadas";
  dom.telaSimulado.hidden = nomeAba !== "simulado";
  dom.telaPdf.hidden = nomeAba !== "pdf";
  if (nomeAba !== "simulado") exam.pararTimerSeAtivo();
  dom.telaAnotacoes.hidden = nomeAba !== "anotacoes";
  dom.telaAgenda.hidden = nomeAba !== "agenda";
  dom.telaPesquisa.hidden = nomeAba !== "pesquisa";
  dom.telaGuia.hidden = nomeAba !== "guia";

  for (const btn of dom.tabButtons) {
    btn.setAttribute("aria-selected", String(btn.getAttribute("data-tab") === nomeAba));
  }

  if (nomeAba === "estante") {
    renderBiblioteca();
  } else if (nomeAba === "lacunas") {
    if (!pularSeletor) abrirSeletorConteudo("lacunas");
  } else if (nomeAba === "cruzadas") {
    crossword.atualizarListaBaralhos();
    if (!pularSeletor) abrirSeletorConteudo("cruzadas");
  } else if (nomeAba === "simulado") {
    exam.atualizarListaBaralhos();
    if (!pularSeletor) abrirSeletorConteudo("simulado");
  } else if (nomeAba === "agenda") {
    workspace.renderCalendario();
    workspace.renderAgenda();
  }
}

function atualizarBotoesHeader() {
  const skinAtual = prefs.skin || "editorial";
  for (const btn of dom.skinButtons) {
    const ativo = btn.getAttribute("data-skin-option") === skinAtual;
    btn.setAttribute("aria-pressed", String(ativo));
  }

  const isDark =
    prefs.theme === "dark" ||
    (prefs.theme === "auto" && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  dom.btnTema.setAttribute("aria-pressed", String(isDark));
  dom.btnTema.textContent = isDark ? "Noturno" : "Claro";

  dom.btnSom.setAttribute("aria-pressed", String(prefs.soundEnabled));
  dom.btnSom.textContent = prefs.soundEnabled ? "Som: On" : "Som: Off";

  dom.btnTtsMudo.setAttribute("aria-pressed", String(prefs.ttsMuted));
  dom.btnTtsMudo.textContent = prefs.ttsMuted ? "Voz: Off" : "Voz: On";

  atualizarPainelA11yUI();
}

let a11yPreviewAtivo = false;
let a11yLastOpener = null;

function popularListaVozesA11y() {
  const select = dom.selectA11yVoice;
  if (!select) return;
  const lista = a11y.listarVozesPt();
  const ativa = a11y.obterVozAtiva();
  select.replaceChildren();

  const optAuto = document.createElement("option");
  optAuto.value = "";
  optAuto.textContent = `Automática · ${ativa ? ativa.name : "Melhor voz disponível (pt-BR)"}`;
  select.appendChild(optAuto);

  for (const v of lista) {
    const opt = document.createElement("option");
    opt.value = v.voiceURI;
    opt.textContent = `${v.name} (${v.lang})`;
    select.appendChild(opt);
  }
  select.value = prefs.voiceURI || "";
  if (dom.a11yVoiceStatus) {
    dom.a11yVoiceStatus.textContent = lista.length > 0
      ? `${lista.length} voz(es) em português detectada(s)`
      : "Usando voz padrão do navegador (pt-BR)";
  }
}

function atualizarPainelA11yUI() {
  const highC = prefs.contrast === "high";
  const easyR = Boolean(prefs.easyRead);
  const lowS = a11y.isLowSensoryEfetivo();
  const suportaTts = a11y.suportaTTS();
  const autoT = suportaTts && Boolean(prefs.autoTts);
  const scaleAtual = prefs.fontScale || "md";
  const vStyleAtual = prefs.voiceStyle || "equilibrada";

  dom.btnA11yContrast.setAttribute("aria-checked", String(highC));
  dom.btnA11yContrast.textContent = highC ? "Ativo" : "Desligado";

  for (const btn of dom.a11yScaleButtons) {
    const val = btn.getAttribute("data-a11y-scale");
    btn.setAttribute("aria-pressed", String(scaleAtual === val));
  }

  dom.btnA11yAutoTts.disabled = !suportaTts;
  dom.btnA11yAutoTts.setAttribute("aria-checked", String(autoT));
  dom.btnA11yAutoTts.textContent = autoT ? "Ativo" : "Desligado";
  dom.a11yVoiceControls.hidden = !suportaTts;
  if (!suportaTts) {
    dom.a11yTtsSupportDesc.textContent = "Este navegador não disponibiliza leitura em voz alta.";
  } else {
    dom.a11yTtsSupportDesc.textContent = "Lê automaticamente o código, enunciado e alternativas ao abrir cada carta.";
  }

  for (const btn of dom.a11yVStyleButtons) {
    const st = btn.getAttribute("data-a11y-vstyle");
    btn.setAttribute("aria-pressed", String(vStyleAtual === st));
  }

  dom.btnA11yEasyRead.setAttribute("aria-checked", String(easyR));
  dom.btnA11yEasyRead.textContent = easyR ? "Ativo" : "Desligado";

  dom.btnA11yLowSensory.setAttribute("aria-checked", String(lowS));
  dom.btnA11yLowSensory.textContent = lowS ? "Ativo" : "Desligado";

  const ativo = a11y.temAcessibilidadeAtiva();
  dom.dotA11yAtivo.hidden = !ativo;
  dom.btnAbrirA11y.setAttribute("aria-expanded", String(!dom.modalA11y.hidden));
}

function abrirPainelA11y(openerEl) {
  fecharMenuHamburguer();
  a11yLastOpener = openerEl || document.activeElement || dom.btnAbrirA11y;
  popularListaVozesA11y();
  atualizarPainelA11yUI();
  dom.modalA11y.hidden = false;
  dom.btnAbrirA11y.setAttribute("aria-expanded", "true");
  dom.btnFecharA11y.focus();
  if (a11y.suportaTTS()) {
    window.setTimeout(popularListaVozesA11y, 350);
  }
}

function fecharPainelA11y() {
  if (dom.modalA11y.hidden) return;
  if (a11yPreviewAtivo) {
    a11y.pararLeitura();
    a11yPreviewAtivo = false;
    dom.btnA11yPreviewVoice.setAttribute("aria-pressed", "false");
    dom.btnA11yPreviewVoice.textContent = "Ouvir prévia da voz";
  }
  dom.modalA11y.hidden = true;
  dom.btnAbrirA11y.setAttribute("aria-expanded", "false");
  if (a11yLastOpener && typeof a11yLastOpener.focus === "function" && document.body.contains(a11yLastOpener)) {
    a11yLastOpener.focus();
  }
  a11yLastOpener = null;
}

function montarTextoLeituraCarta(snap) {
  if (!snap || !snap.cartaAtual) return "";
  const c = snap.cartaAtual;
  let texto = `Carta ${c.codigo}. ${c.enunciado}.`;
  if (snap.modo === "quiz" && snap.estadoCarta === "FRENTE") {
    texto += ` Alternativa A: ${c.quiz.alternativas.A}. Alternativa B: ${c.quiz.alternativas.B}. Alternativa C: ${c.quiz.alternativas.C}. Alternativa D: ${c.quiz.alternativas.D}.`;
  } else if (snap.rodadaCarta && snap.rodadaCarta.versoVisivel) {
    texto += ` Gabarito: ${c.quiz.gabarito}. ${c.verso.justificativaCorreta}`;
  }
  return texto;
}

function atualizarStatusRede() {
  dom.statusRede.textContent = navigator.onLine ? "Online" : "Offline";
}

async function carregarCatalogo() {
  const itens = [];

  try {
    const resp = await fetch("./estudos/index.json");
    if (resp.ok) {
      const manifesto = await resp.json();
      if (Array.isArray(manifesto.baralhos)) {
        for (const item of manifesto.baralhos) {
          itens.push({ ...item, origem: "repositorio" });
        }
      }
    }
  } catch {
    // Offline sem cache do manifesto: continua com baralhos importados localmente
  }

  const importados = getImportedDecksMap();
  for (const deckData of Object.values(importados)) {
    const b = deckData.baralho;
    const idxExistente = itens.findIndex((i) => i.id === b.id);
    const resumo = {
      id: b.id,
      arquivo: null,
      titulo: b.titulo,
      disciplina: b.disciplina,
      periodo: b.periodo,
      prova: b.prova,
      tags: Array.isArray(b.tags) ? b.tags : [],
      totalCartas: deckData.cartas.length,
      atualizadoEm: b.atualizadoEm || "",
      origem: "local"
    };
    if (idxExistente >= 0) {
      itens[idxExistente] = resumo;
    } else {
      itens.unshift(resumo);
    }
  }

  state.catalogo = itens;
  popularOpcoesFiltros();
  workspace.atualizarCatalogoVinculado();
  crossword.atualizarListaBaralhos();
  exam.atualizarListaBaralhos();
  renderBiblioteca();
}

function popularOpcoesFiltros() {
  const preencherSelect = (selectEl, labelTodas, valores) => {
    const valorAtual = selectEl.value;
    selectEl.replaceChildren(criarElemento("option", { text: labelTodas, attrs: { value: "" } }));
    const unicos = [...new Set(valores.filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR"));
    for (const v of unicos) {
      selectEl.appendChild(criarElemento("option", { text: v, attrs: { value: v } }));
    }
    selectEl.value = unicos.includes(valorAtual) ? valorAtual : "";
  };

  preencherSelect(dom.filtroDisciplina, "Todas as disciplinas", state.catalogo.map((i) => i.disciplina));
  preencherSelect(dom.filtroPeriodo, "Todos os períodos", state.catalogo.map((i) => i.periodo));
  preencherSelect(dom.filtroProva, "Todas as provas", state.catalogo.map((i) => i.prova));
}

function calcularResumoProgresso(baralhoId, totalCartas) {
  const prog = getDeckProgress(baralhoId);
  const valores = Object.values(prog);
  const emRevisao = valores.filter((p) => p.emRevisao).length;
  const dominadas = valores.filter((p) => p.status === "dominada" && !p.emRevisao).length;
  return { emRevisao, dominadas, totalCartas };
}

function atualizarMetricasHero() {
  let totalDominadas = 0;
  let totalRevisao = 0;
  for (const item of state.catalogo) {
    const stats = calcularResumoProgresso(item.id, item.totalCartas);
    totalDominadas += stats.dominadas;
    totalRevisao += stats.emRevisao;
  }
  dom.statTotalBaralhos.textContent = String(state.catalogo.length);
  dom.statTotalDominadas.textContent = String(totalDominadas);
  dom.statTotalRevisao.textContent = String(totalRevisao);
  workspace.atualizarContadoresEBanner();
}


function renderDiagnosticoErros() {
  const log = getErrorLog();
  if (!Array.isArray(log) || log.length === 0) {
    dom.painelDiagnosticoErros.hidden = true;
    return;
  }
  dom.painelDiagnosticoErros.hidden = false;
  const counts = { atencao: 0, conceito: 0, memoria: 0 };
  for (const item of log) {
    if (Object.prototype.hasOwnProperty.call(counts, item.causa)) {
      counts[item.causa] += 1;
    }
  }
  dom.diagMetricas.replaceChildren(
    criarStatBox(counts.atencao, "Falta de atenção / leitura"),
    criarStatBox(counts.conceito, "Confusão entre conceitos"),
    criarStatBox(counts.memoria, "Lacuna de dado / regra")
  );

  const maior = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  const dicas = {
    atencao: "Padrão principal: leitura apressada. Experimente ler o enunciado inteiro antes de olhar as alternativas e usar o botão Ouvir em questões longas.",
    conceito: "Padrão principal: conceitos parecidos se misturando. Use o Modo Flashcard (Explique em 3 linhas) e Palavras Cruzadas para diferenciar termos.",
    memoria: "Padrão principal: retenção de dados/regras. Use Complete as Lacunas e agende revisões D+1, D+3 e D+7 na Agenda."
  };
  dom.diagRecomendacao.textContent = `Total analisado: ${log.length} erro(s). ${dicas[maior[0]] || ""}`;
}

function renderBiblioteca() {
  atualizarMetricasHero();
  renderDiagnosticoErros();
  const buscaNorm = normalizarTexto(state.filtros.busca);

  const filtrados = state.catalogo.filter((item) => {
    if (state.filtros.disciplina && item.disciplina !== state.filtros.disciplina) return false;
    if (state.filtros.periodo && item.periodo !== state.filtros.periodo) return false;
    if (state.filtros.prova && item.prova !== state.filtros.prova) return false;

    const stats = calcularResumoProgresso(item.id, item.totalCartas);
    if (state.filtros.apenasRevisao && stats.emRevisao === 0) return false;

    if (buscaNorm) {
      const alvo = normalizarTexto(
        `${item.titulo} ${item.disciplina} ${item.periodo} ${item.prova} ${(item.tags || []).join(" ")}`
      );
      if (!alvo.includes(buscaNorm)) return false;
    }
    return true;
  });

  dom.listaBaralhos.replaceChildren();
  dom.estadoVazioBiblioteca.hidden = filtrados.length > 0;

  for (const item of filtrados) {
    const stats = calcularResumoProgresso(item.id, item.totalCartas);
    const pctDominio = item.totalCartas > 0 ? Math.round((stats.dominadas / item.totalCartas) * 100) : 0;
    const proxEvento = workspace.obterProximoEventoPorBaralho(item.id);

    const badges = [
      criarElemento("span", { className: "badge badge-discipline", text: item.disciplina }),
      criarElemento("span", { className: "badge badge-period", text: `${item.periodo} · ${item.prova}` })
    ];
    if (item.origem === "local") {
      badges.push(criarElemento("span", { className: "badge badge-local", text: "Importado" }));
    }
    if (proxEvento) {
      const partes = proxEvento.data.split("-");
      badges.push(
        criarElemento("span", {
          className: "badge badge-period",
          text: `Agenda: ${partes[2]}/${partes[1]}`
        })
      );
    }
    if (stats.emRevisao > 0) {
      badges.push(
        criarElemento("span", {
          className: "badge badge-review",
          text: `⚠ ${stats.emRevisao} para revisar`
        })
      );
    }

    const btnQuiz = criarElemento("button", {
      className: "btn btn-primary",
      text: "Estudar Quiz",
      attrs: { type: "button" }
    });
    btnQuiz.addEventListener("click", () => abrirBaralho(item, "quiz", false));

    const btnFlash = criarElemento("button", {
      className: "btn btn-secondary",
      text: "Flashcards",
      attrs: { type: "button" }
    });
    btnFlash.addEventListener("click", () => abrirBaralho(item, "flashcard", false));

    const btnPdf = criarElemento("button", {
      className: "btn btn-ghost btn-sm",
      text: "PDF",
      attrs: { type: "button", "aria-label": `Exportar baralho ${item.titulo} em PDF` }
    });
    btnPdf.addEventListener("click", async () => {
      const fullDeck = await carregarBaralhoCompletoPorId(item.id);
      if (!fullDeck) {
        mostrarToast("Não foi possível carregar este baralho para exportar em PDF.");
        return;
      }
      if (exportarBaralhoPDF(fullDeck)) {
        mostrarToast(`Baralho "${item.titulo}" exportado em PDF (.pdf)!`);
      }
    });

    const acoes = [btnQuiz, btnFlash, btnPdf];

    if (stats.emRevisao > 0) {
      const btnRev = criarElemento("button", {
        className: "btn btn-wrong",
        text: `Revisar (${stats.emRevisao})`,
        attrs: { type: "button" }
      });
      btnRev.addEventListener("click", () => abrirBaralho(item, "quiz", true));
      acoes.push(btnRev);
    }

    if (item.origem === "local") {
      const btnRemover = criarElemento("button", {
        className: "btn btn-ghost",
        text: "Remover",
        attrs: { type: "button", "aria-label": `Remover baralho importado ${item.titulo}` }
      });
      btnRemover.addEventListener("click", () => {
        removeImportedDeck(item.id);
        mostrarToast("Baralho importado removido do aparelho.");
        carregarCatalogo();
crossword.inicializar();
cloze.inicializar();
pdfLib.inicializar();
atualizarEstadoPwaUI();
      });
      acoes.push(btnRemover);
    }

    const isWhiteDeck = item.id === "cartas-brancas-biblio-memoria-v1" || (item.tags || []).includes("cartas-brancas");
    const card = criarElemento("article", { className: isWhiteDeck ? "deck-card is-white-deck" : "deck-card" }, [
      criarElemento("div", {}, [
        criarElemento("div", { className: "deck-meta" }, badges),
        criarElemento("h3", { className: "deck-title", text: item.titulo }),
        criarElemento("div", { className: "deck-progress-wrap" }, [
          criarElemento("p", {
            className: "deck-stats",
            text: `${item.totalCartas} cartas · ${stats.dominadas} dominadas (${pctDominio}%) · ${stats.emRevisao} em revisão`
          }),
          criarElemento("progress", {
            className: "deck-progress",
            attrs: {
              value: String(stats.dominadas),
              max: String(Math.max(1, item.totalCartas)),
              "aria-label": `Domínio do baralho ${item.titulo}: ${pctDominio}%`
            }
          })
        ])
      ]),
      criarElemento("div", { className: "deck-actions" }, acoes)
    ]);

    dom.listaBaralhos.appendChild(card);
  }
}

async function abrirBaralho(item, modo, somenteRevisao) {
  limparSessaoAtiva();

  let deckData = null;
  if (item.origem === "local") {
    deckData = getImportedDecksMap()[item.id] || null;
  } else if (item.arquivo) {
    try {
      const resp = await fetch(item.arquivo);
      if (!resp.ok) throw new Error("Falha ao carregar baralho.");
      deckData = await resp.json();
    } catch {
      mostrarToast("Não foi possível carregar este baralho offline.");
      return;
    }
  }

  const validacao = validarBaralhoJSON(deckData);
  if (!validacao.valido) {
    mostrarToast(`Baralho inválido: ${validacao.erros[0]}`);
    return;
  }

  state.baralhoAtivo = deckData;
  state.modo = modo;
  state.somenteRevisao = Boolean(somenteRevisao);

  dom.telaBiblioteca.hidden = true;
  dom.telaLacunas.hidden = true;
  dom.telaCruzadas.hidden = true;
  dom.telaSimulado.hidden = true;
  dom.telaPdf.hidden = true;
  exam.pararTimerSeAtivo();
  dom.telaAnotacoes.hidden = true;
  dom.telaAgenda.hidden = true;
  dom.telaPesquisa.hidden = true;
  dom.indicadorSecaoAtiva.textContent = "Estudo";
  fecharMenuHamburguer();
  dom.telaEstudo.hidden = false;
  dom.btnVoltarInicio.hidden = false;

  vincularListenersSessao();
  iniciarRodadaAtual();
  dom.estudoTituloBaralho.focus?.();
}

function iniciarRodadaAtual() {
  if (!state.baralhoAtivo) return;
  a11y.pararLeitura();
  state.ultimaCartaFaladaId = null;
  fecharNotaCarta();
  dom.fcFeynmanInput.value = "";
  const progresso = getDeckProgress(state.baralhoAtivo.baralho.id);
  engine.iniciarSessao({
    baralho: state.baralhoAtivo,
    modo: state.modo,
    somenteRevisao: state.somenteRevisao,
    embaralhar: state.embaralhar,
    progressoBaralho: progresso
  });
}

function fecharNotaCarta() {
  dom.blocoNotaCarta.hidden = true;
  dom.btnAnotarCarta.setAttribute("aria-expanded", "false");
  dom.inputNotaCarta.value = "";
}

function vincularListenersSessao() {
  if (sessionAbortController) {
    sessionAbortController.abort();
  }
  sessionAbortController = new AbortController();
  const { signal } = sessionAbortController;

  dom.btnModoQuiz.addEventListener("click", () => {
    if (state.modo === "quiz") return;
    state.modo = "quiz";
    iniciarRodadaAtual();
  }, { signal });

  dom.btnModoFlashcard.addEventListener("click", () => {
    if (state.modo === "flashcard") return;
    state.modo = "flashcard";
    iniciarRodadaAtual();
  }, { signal });

  dom.btnFiltroFila.addEventListener("click", () => {
    state.somenteRevisao = !state.somenteRevisao;
    iniciarRodadaAtual();
  }, { signal });

  dom.btnEmbaralhar.addEventListener("click", () => {
    state.embaralhar = !state.embaralhar;
    iniciarRodadaAtual();
  }, { signal });

  dom.btnReiniciarSessao.addEventListener("click", () => {
    iniciarRodadaAtual();
    mostrarToast("Rodada reiniciada.");
  }, { signal });

  dom.btnAnotarCarta.addEventListener("click", () => {
    const abrindo = dom.blocoNotaCarta.hidden;
    dom.blocoNotaCarta.hidden = !abrindo;
    dom.btnAnotarCarta.setAttribute("aria-expanded", String(abrindo));
    if (abrindo) dom.inputNotaCarta.focus();
  }, { signal });

  dom.btnFecharNotaCarta.addEventListener("click", fecharNotaCarta, { signal });

  dom.btnSalvarNotaCarta.addEventListener("click", () => {
    const snap = engine.getSnapshot();
    if (!snap.cartaAtual || !snap.baralho) return;
    const ok = workspace.adicionarNotaRapidaDaCarta({
      disciplina: snap.baralho.disciplina,
      codigo: snap.cartaAtual.codigo,
      tema: snap.cartaAtual.tema,
      referencia: snap.cartaAtual.verso?.fonteArtigo?.referencia || "",
      localizacao: snap.cartaAtual.verso?.fonteArtigo?.localizacao || "",
      texto: dom.inputNotaCarta.value
    });
    if (ok) {
      fecharNotaCarta();
      mostrarToast("Apontamento salvo na aba Apontamentos com a fonte da carta!");
    } else {
      mostrarToast("Digite um texto antes de salvar o apontamento.");
    }
  }, { signal });

  for (const btn of dom.confButtons) {
    btn.addEventListener("click", () => {
      const nivel = btn.getAttribute("data-conf");
      if (engine.definirConfianca(nivel)) {
        a11y.tocarFeedback("flip");
      }
    }, { signal });
  }

  dom.btnFcSalvarFeynman.addEventListener("click", () => {
    const snap = engine.getSnapshot();
    const texto = dom.fcFeynmanInput.value.trim();
    if (!snap.cartaAtual || !snap.baralho || !texto) return;
    const ok = workspace.adicionarNotaRapidaDaCarta({
      disciplina: snap.baralho.disciplina,
      codigo: snap.cartaAtual.codigo,
      tema: `Feynman · ${snap.cartaAtual.tema}`,
      referencia: snap.cartaAtual.verso?.fonteArtigo?.referencia || "",
      localizacao: snap.cartaAtual.verso?.fonteArtigo?.localizacao || "",
      texto: `Minha explicação: ${texto}`
    });
    if (ok) mostrarToast("Sua explicação Feynman foi salva nos Apontamentos!");
  }, { signal });

  for (const btn of dom.errCauseButtons) {
    btn.addEventListener("click", () => {
      const snap = engine.getSnapshot();
      if (!snap.cartaAtual || !snap.baralho) return;
      const causa = btn.getAttribute("data-err-cause");
      registrarCausaErro({
        baralhoId: snap.baralho.id,
        cartaId: snap.cartaAtual.id,
        codigo: snap.cartaAtual.codigo,
        disciplina: snap.baralho.disciplina,
        causa
      });
      for (const b of dom.errCauseButtons) {
        b.disabled = true;
        b.setAttribute("aria-pressed", String(b === btn));
      }
      dom.msgCausaErroSalva.textContent = `Causa registrada: "${btn.textContent}". Diagnóstico atualizado na Estante.`;
      dom.msgCausaErroSalva.hidden = false;
      a11y.tocarFeedback("flip");
    }, { signal });
  }

  dom.btnAgendarRevisaoRodada.addEventListener("click", () => {
    const snap = engine.getSnapshot();
    if (!snap.baralho) return;
    const n = workspace.agendarRevisaoEspacada({
      titulo: snap.baralho.titulo,
      disciplina: snap.baralho.disciplina,
      baralhoId: snap.baralho.id
    });
    mostrarToast(
      n > 0
        ? `${n} revisão(ões) espaçada(s) (D+1, D+3, D+7) adicionada(s) à Agenda!`
        : "As revisões D+1, D+3 e D+7 deste baralho já estão na sua Agenda."
    );
  }, { signal });

  dom.btnAjudaDica.addEventListener("click", () => {
    if (engine.usarAjuda("dica")) {
      a11y.tocarFeedback("hint");
      mostrarToast("Dica exibida. Carta marcada em 'Revisar antes da prova'.");
    }
  }, { signal });

  dom.btnAjuda5050.addEventListener("click", () => {
    if (engine.usarAjuda("cinquenta")) {
      a11y.tocarFeedback("hint");
      mostrarToast("Ajuda 50/50 aplicada. Carta marcada em 'Revisar antes da prova'.");
    }
  }, { signal });

  dom.btnAjudaPista.addEventListener("click", () => {
    if (engine.usarAjuda("pista")) {
      a11y.tocarFeedback("hint");
      mostrarToast("Pista do artigo exibida. Carta marcada em 'Revisar antes da prova'.");
    }
  }, { signal });

  dom.btnVirarFlashcard.addEventListener("click", () => {
    if (engine.virarFlashcard()) {
      a11y.tocarFeedback("flip");
    }
  }, { signal });

  dom.btnFcAcertei.addEventListener("click", () => {
    if (engine.avaliarFlashcard(true)) {
      a11y.tocarFeedback("correct");
    }
  }, { signal });

  dom.btnFcRevisar.addEventListener("click", () => {
    if (engine.avaliarFlashcard(false)) {
      a11y.tocarFeedback("wrong");
    }
  }, { signal });

  dom.btnCopiarVideVerso.addEventListener("click", async () => {
    const snap = engine.getSnapshot();
    if (!snap.cartaAtual) return;
    const vv = extrairVideVerso(snap.cartaAtual);
    if (!vv.disponivel) return;
    const ref = snap.cartaAtual.verso?.fonteArtigo?.referencia || "";
    const loc = snap.cartaAtual.verso?.fonteArtigo?.localizacao || "";
    const fonteFmt = [ref, loc].filter(Boolean).join(", ");
    const textoCopia = vv.tipo === "literal"
      ? `"${vv.trecho}" (${fonteFmt})`
      : `${vv.trecho} (${fonteFmt})`;
    try {
      await navigator.clipboard.writeText(textoCopia);
      mostrarToast("Trecho do Vide Verso copiado!");
    } catch {
      mostrarToast("Não foi possível copiar automaticamente neste navegador.");
    }
  }, { signal });

  dom.btnFicharVideVerso.addEventListener("click", () => {
    const snap = engine.getSnapshot();
    if (!snap.cartaAtual || !snap.baralho) return;
    const vv = extrairVideVerso(snap.cartaAtual);
    if (!vv.disponivel) return;
    const ok = workspace.adicionarNotaRapidaDaCarta({
      disciplina: snap.baralho.disciplina,
      codigo: snap.cartaAtual.codigo,
      tema: snap.cartaAtual.tema,
      referencia: snap.cartaAtual.verso?.fonteArtigo?.referencia || "",
      localizacao: snap.cartaAtual.verso?.fonteArtigo?.localizacao || "",
      citacao: vv.tipo === "literal" ? vv.trecho : "",
      texto: vv.tipo === "literal"
        ? snap.cartaAtual.verso?.justificativaCorreta || ""
        : vv.trecho
    });
    if (ok) {
      mostrarToast("Trecho do Vide Verso salvo como fichamento em Apontamentos!");
    }
  }, { signal });

  dom.btnProximaCarta.addEventListener("click", () => {
    a11y.pararLeitura();
    fecharNotaCarta();
    dom.fcFeynmanInput.value = "";
    engine.proximaCarta();
  }, { signal });

  dom.btnLerCarta.addEventListener("click", () => {
    const snap = engine.getSnapshot();
    if (!snap.cartaAtual) return;
    const texto = montarTextoLeituraCarta(snap);
    if (!a11y.falar(texto)) {
      mostrarToast("Leitura em voz alta silenciada ou indisponível neste navegador.");
    }
  }, { signal });

  dom.btnRevisarPendentes.addEventListener("click", () => {
    state.somenteRevisao = true;
    iniciarRodadaAtual();
  }, { signal });

  dom.btnNovaRodada.addEventListener("click", () => {
    state.somenteRevisao = false;
    iniciarRodadaAtual();
  }, { signal });

  dom.btnResumoBiblioteca.addEventListener("click", voltarParaBiblioteca, { signal });

  document.addEventListener("keydown", (event) => {
    if (dom.telaEstudo.hidden) return;
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;

    const snap = engine.getSnapshot();
    const key = event.key.toLowerCase();

    if (snap.estadoCarta === "FRENTE" && snap.modo === "quiz") {
      const mapaQuiz = { "1": "A", a: "A", "2": "B", b: "B", "3": "C", c: "C", "4": "D", d: "D" };
      if (mapaQuiz[key]) {
        event.preventDefault();
        if (engine.responderQuiz(mapaQuiz[key])) {
          const depois = engine.getSnapshot();
          a11y.tocarFeedback(depois.rodadaCarta.acertouRodada ? "correct" : "wrong");
        }
        return;
      }
      if (key === "5") {
        event.preventDefault();
        dom.btnAjuda5050.click();
        return;
      }
    }

    if (snap.estadoCarta === "FRENTE") {
      if (key === "h") {
        event.preventDefault();
        dom.btnAjudaDica.click();
      } else if (key === "p") {
        event.preventDefault();
        dom.btnAjudaPista.click();
      } else if (snap.modo === "flashcard" && (key === " " || key === "enter")) {
        event.preventDefault();
        dom.btnVirarFlashcard.click();
      }
    } else if (snap.estadoCarta === "RESPONDIDA" && (key === "enter" || key === "arrowright")) {
      event.preventDefault();
      dom.btnProximaCarta.click();
    }
  }, { signal });
}

function voltarParaBiblioteca() {
  fecharNotaCarta();
  selecionarAba("estante");
}

function renderEstudo(snap) {
  if (!snap.baralho) return;

  dom.estudoMetaDisciplina.textContent = `${snap.baralho.disciplina} · ${snap.baralho.periodo} · ${snap.baralho.prova}`;
  dom.estudoTituloBaralho.textContent = snap.baralho.titulo;

  dom.btnModoQuiz.setAttribute("aria-pressed", String(snap.modo === "quiz"));
  dom.btnModoFlashcard.setAttribute("aria-pressed", String(snap.modo === "flashcard"));
  dom.btnFiltroFila.setAttribute("aria-pressed", String(snap.somenteRevisao));
  dom.contadorFila.textContent = String(snap.totalEmRevisao);
  dom.btnEmbaralhar.setAttribute("aria-pressed", String(snap.embaralhar));
  dom.btnEmbaralhar.textContent = snap.embaralhar ? "Ordem: Embaralhada" : "Ordem: Artigo";

  const respondidas =
    snap.estadoCarta === "CONCLUIDA"
      ? snap.totalFila
      : snap.estadoCarta === "RESPONDIDA"
        ? snap.indiceAtual + 1
        : snap.indiceAtual;

  const pct = snap.totalFila > 0 ? Math.round((respondidas / snap.totalFila) * 100) : 100;
  dom.barraProgresso.value = pct;
  dom.placarSessao.textContent = `Acertos: ${snap.placar.acertos} · Erros: ${snap.placar.erros} · Ajuda: ${snap.placar.comAjuda} · Chute: ${snap.placar.chutes || 0}`;

  if (snap.estadoCarta === "CONCLUIDA") {
    dom.progressoTexto.textContent =
      snap.totalFila === 0 ? "Nenhuma carta nesta fila" : `Concluído (${snap.totalFila} de ${snap.totalFila})`;
    dom.containerCarta.hidden = true;
    dom.resumoRodada.hidden = false;

    if (snap.totalFila === 0 && snap.somenteRevisao) {
      dom.textoResumoRodada.textContent =
        "Não há cartas pendentes na fila 'Revisar antes da prova' para este baralho.";
    } else {
      dom.textoResumoRodada.textContent =
        "Você finalizou todas as cartas desta rodada. Cartas erradas ou respondidas com ajuda permanecem na fila de revisão até serem acertadas de primeira sem ajuda.";
    }

    dom.metricasResumo.replaceChildren(
      criarStatBox(snap.placar.acertos, "Acertos na rodada"),
      criarStatBox(snap.placar.erros, "Erros na rodada"),
      criarStatBox(snap.placar.comAjuda, "Acertos/erros com ajuda"),
      criarStatBox(snap.totalEmRevisao, "Na fila de revisão")
    );

    dom.btnRevisarPendentes.hidden = snap.totalEmRevisao === 0;
    return;
  }

  dom.containerCarta.hidden = false;
  dom.resumoRodada.hidden = true;
  dom.progressoTexto.textContent = `Carta ${snap.indiceAtual + 1} de ${snap.totalFila}`;

  const c = snap.cartaAtual;
  const r = snap.rodadaCarta;
  const emRevisao = Boolean(snap.progressoAtual?.emRevisao);

  dom.cartaCodigo.textContent = c.codigo;
  dom.cartaTema.textContent = c.tema;
  dom.cartaDificuldade.textContent = DIFF_LABELS[c.dificuldade] || c.dificuldade;
  const diffNorm = c.dificuldade || "facil";
  dom.cartaDificuldade.setAttribute("data-diff", diffNorm);
  dom.containerCarta.setAttribute("data-diff", diffNorm);
  dom.cartaStatusRevisao.hidden = !emRevisao;
  dom.cartaEnunciado.textContent = c.enunciado;

  if (prefs.autoTts && !prefs.ttsMuted && snap.estadoCarta === "FRENTE" && state.ultimaCartaFaladaId !== c.id) {
    state.ultimaCartaFaladaId = c.id;
    const txtAuto = montarTextoLeituraCarta(snap);
    window.setTimeout(() => {
      if (!dom.telaEstudo.hidden && engine.getSnapshot().cartaAtual?.id === c.id) {
        a11y.falar(txtAuto);
      }
    }, 180);
  }

  const bloqueadoParaAjudas = snap.estadoCarta !== "FRENTE";
  const bloqueadoConfianca = snap.estadoCarta !== "FRENTE" && snap.estadoCarta !== "AVALIACAO";
  dom.painelConfianca.hidden = snap.estadoCarta === "RESPONDIDA";
  for (const btn of dom.confButtons) {
    const val = btn.getAttribute("data-conf");
    btn.disabled = bloqueadoConfianca;
    btn.setAttribute("aria-pressed", String(r.confianca === val));
  }
  dom.btnAjudaDica.disabled = bloqueadoParaAjudas || r.ajudasUsadas.dica;
  dom.btnAjuda5050.hidden = snap.modo !== "quiz";
  dom.btnAjuda5050.disabled = bloqueadoParaAjudas || r.ajudasUsadas.cinquenta;
  dom.btnAjudaPista.disabled = bloqueadoParaAjudas || r.ajudasUsadas.pista;

  dom.caixaDica.hidden = !r.ajudasUsadas.dica;
  dom.textoDica.textContent = c.ajudas.dicaConceitual;

  dom.caixaPista.hidden = !r.ajudasUsadas.pista;
  dom.textoPista.textContent = c.ajudas.pistaArtigo;

  if (snap.modo === "quiz") {
    dom.areaQuiz.hidden = false;
    dom.areaFlashcard.hidden = true;
    renderAlternativasQuiz(snap);
  } else {
    dom.areaQuiz.hidden = true;
    dom.areaFlashcard.hidden = false;
    dom.fcFeynmanBox.hidden = snap.estadoCarta !== "FRENTE";
    dom.btnVirarFlashcard.hidden = snap.estadoCarta !== "FRENTE";
    dom.flashcardAutoavaliacao.hidden = snap.estadoCarta !== "AVALIACAO";
    dom.flashcardRespostaAberta.textContent = c.respostaAberta;
    const textoFeynman = dom.fcFeynmanInput.value.trim();
    dom.fcFeynmanComparacao.hidden = !(snap.estadoCarta === "AVALIACAO" && textoFeynman.length > 0);
    dom.fcFeynmanSuaResposta.textContent = textoFeynman;
    dom.btnFcAcertei.disabled = snap.estadoCarta !== "AVALIACAO";
    dom.btnFcRevisar.disabled = snap.estadoCarta !== "AVALIACAO";
  }

  if (snap.estadoCarta === "RESPONDIDA") {
    dom.versoCarta.hidden = false;
    renderVerso(snap);
  } else {
    dom.versoCarta.hidden = true;
  }
}

function criarStatBox(valor, label) {
  return criarElemento("div", { className: "stat-box" }, [
    criarElemento("span", { className: "stat-value", text: String(valor) }),
    criarElemento("span", { className: "stat-label", text: label })
  ]);
}

function renderAlternativasQuiz(snap) {
  const c = snap.cartaAtual;
  const r = snap.rodadaCarta;
  const respondida = snap.estadoCarta === "RESPONDIDA";

  dom.areaQuiz.replaceChildren();

  for (const letra of ["A", "B", "C", "D"]) {
    const eliminada = r.alternativasEliminadas.includes(letra);
    const ehGabarito = letra === c.quiz.gabarito;
    const foiEscolhida = letra === r.alternativaEscolhida;

    let classes = "quiz-option";
    let tagTexto = "";

    if (eliminada) {
      classes += " is-eliminated";
      tagTexto = "Eliminada";
    }
    if (respondida && ehGabarito) {
      classes += " is-correct";
      tagTexto = "✓ Correta";
    } else if (respondida && foiEscolhida && !ehGabarito) {
      classes += " is-wrong";
      tagTexto = "✕ Sua escolha";
    }

    const btn = criarElemento(
      "button",
      {
        className: classes,
        attrs: {
          type: "button",
          disabled: respondida || eliminada ? "" : null
        }
      },
      [
        criarElemento("span", { className: "quiz-letter", text: letra }),
        criarElemento("span", { text: c.quiz.alternativas[letra] }),
        criarElemento("span", { className: "quiz-tag", text: tagTexto })
      ]
    );

    if (!respondida && !eliminada) {
      btn.addEventListener("click", () => {
        if (engine.responderQuiz(letra)) {
          const depois = engine.getSnapshot();
          a11y.tocarFeedback(depois.rodadaCarta.acertouRodada ? "correct" : "wrong");
        }
      });
    }

    dom.areaQuiz.appendChild(btn);
  }
}


function extrairVideVerso(carta) {
  const fa = carta?.verso?.fonteArtigo || {};
  const alias = carta?.verso?.videVerso;
  let trecho = "";
  let tipo = fa.tipoTrecho || "";

  if (typeof fa.trechoOriginal === "string" && fa.trechoOriginal.trim()) {
    trecho = fa.trechoOriginal.trim();
  } else if (typeof alias === "string" && alias.trim()) {
    trecho = alias.trim();
  } else if (alias && typeof alias === "object" && typeof alias.trechoOriginal === "string" && alias.trechoOriginal.trim()) {
    trecho = alias.trechoOriginal.trim();
    if (!tipo && typeof alias.tipoTrecho === "string") tipo = alias.tipoTrecho;
  }

  if (!trecho) {
    return { disponivel: false, trecho: "", tipo: "ausente" };
  }
  return {
    disponivel: true,
    trecho,
    tipo: tipo === "sintese_fiel" ? "sintese_fiel" : "literal"
  };
}

function renderVerso(snap) {
  const c = snap.cartaAtual;
  const r = snap.rodadaCarta;
  const usouAjuda = r.ajudasUsadas.dica || r.ajudasUsadas.cinquenta || r.ajudasUsadas.pista;

  const foiChute = r.confianca === "chute";
  dom.bannerResultado.className = "result-banner";
  if (r.acertouRodada && !usouAjuda && !foiChute) {
    dom.bannerResultado.classList.add("is-correct");
    dom.bannerResultado.textContent = "✓ Acerto limpo! Carta removida da fila 'Revisar antes da prova'.";
  } else if (r.acertouRodada && foiChute && !usouAjuda) {
    dom.bannerResultado.classList.add("is-hint");
    dom.bannerResultado.textContent = "⚠ Acerto no chute! Mantida em 'Revisar antes da prova' para consolidar de verdade.";
  } else if (r.acertouRodada && usouAjuda) {
    dom.bannerResultado.classList.add("is-hint");
    dom.bannerResultado.textContent = "⚠ Acerto com ajuda. Mantida em 'Revisar antes da prova' até acertar sem ajuda.";
  } else {
    dom.bannerResultado.classList.add("is-wrong");
    dom.bannerResultado.textContent = "✕ Precisa revisar. Adicionada à fila 'Revisar antes da prova'.";
  }

  // Caderno de Erros Explicados: aparece quando errou
  if (!r.acertouRodada) {
    dom.blocoCausaErro.hidden = false;
    dom.msgCausaErroSalva.hidden = true;
    for (const b of dom.errCauseButtons) {
      b.disabled = false;
      b.setAttribute("aria-pressed", "false");
    }
  } else {
    dom.blocoCausaErro.hidden = true;
  }

  dom.versoGabarito.textContent =
    snap.modo === "quiz"
      ? `Gabarito: Alternativa ${c.quiz.gabarito} — ${c.quiz.alternativas[c.quiz.gabarito]}`
      : `Síntese esperada: ${c.respostaAberta}`;

  dom.versoJustificativa.textContent = c.verso.justificativaCorreta;

  const errosObj = c.verso.errosDasDemais;
  const entradasErros =
    errosObj && typeof errosObj === "object"
      ? Object.entries(errosObj).filter(([, texto]) => typeof texto === "string" && texto.trim())
      : [];

  if (entradasErros.length > 0) {
    dom.blocoErrosDemais.hidden = false;
    dom.listaErrosDemais.replaceChildren();
    for (const [alt, motivo] of entradasErros) {
      dom.listaErrosDemais.appendChild(
        criarElemento("li", {}, [
          criarElemento("strong", { text: `${alt}: ` }),
          document.createTextNode(motivo)
        ])
      );
    }
  } else {
    dom.blocoErrosDemais.hidden = true;
    dom.listaErrosDemais.replaceChildren();
  }

  const vv = extrairVideVerso(c);
  const refTexto = c.verso.fonteArtigo.referencia || "";
  const locTexto = c.verso.fonteArtigo.localizacao || "Localização não informada no texto-base";

  dom.versoTipoTrecho.className = "badge vide-verso-badge";
  if (vv.disponivel && vv.tipo === "literal") {
    dom.versoTipoTrecho.classList.add("is-literal");
    dom.versoTipoTrecho.textContent = "Transcrição literal";
    dom.versoTrechoOriginal.classList.remove("is-empty");
    dom.versoTrechoOriginal.textContent = `“${vv.trecho}”`;
    dom.versoVideMeta.textContent = `Conferência direta: ${refTexto} · ${locTexto}`;
    dom.btnCopiarVideVerso.hidden = false;
    dom.btnFicharVideVerso.hidden = false;
  } else if (vv.disponivel && vv.tipo === "sintese_fiel") {
    dom.versoTipoTrecho.classList.add("is-sintese");
    dom.versoTipoTrecho.textContent = "Síntese referencial";
    dom.versoTrechoOriginal.classList.remove("is-empty");
    dom.versoTrechoOriginal.textContent = vv.trecho;
    dom.versoVideMeta.textContent = `Base referencial (não é transcrição literal de PDF): ${refTexto} · ${locTexto}`;
    dom.btnCopiarVideVerso.hidden = false;
    dom.btnFicharVideVerso.hidden = false;
  } else {
    dom.versoTipoTrecho.classList.add("is-ausente");
    dom.versoTipoTrecho.textContent = "Trecho não incluído";
    dom.versoTrechoOriginal.classList.add("is-empty");
    dom.versoTrechoOriginal.textContent = "Este baralho não incluiu o trecho do documento-base no Vide Verso. Confira pela seção e página indicadas abaixo ou regenere usando o Prompt Mestre v3.1.";
    dom.versoVideMeta.textContent = `${refTexto} · ${locTexto}`;
    dom.btnCopiarVideVerso.hidden = true;
    dom.btnFicharVideVerso.hidden = true;
  }

  dom.versoFonteArtigo.textContent = c.verso.fonteArtigo.referencia;
  dom.versoFonteLocalizacao.textContent = c.verso.fonteArtigo.localizacao
    ? `Localização: ${c.verso.fonteArtigo.localizacao}`
    : "Localização: não informada no texto-base.";

  const compl = Array.isArray(c.verso.fontesComplementares) ? c.verso.fontesComplementares : [];
  dom.versoFontesComplementares.replaceChildren();
  if (compl.length > 0) {
    dom.versoSemComplementares.hidden = true;
    for (const item of compl) {
      const li = criarElemento("li", {}, [
        criarElemento("strong", { text: item.referencia || "Referência complementar" }),
        item.observacao ? document.createTextNode(` — ${item.observacao}`) : null
      ]);
      dom.versoFontesComplementares.appendChild(li);
    }
  } else {
    dom.versoSemComplementares.hidden = false;
  }

  dom.btnProximaCarta.textContent =
    snap.indiceAtual + 1 < snap.totalFila ? "Próxima carta →" : "Finalizar rodada →";
}


let cartasBrancasCache = null;
let cartaBrancaAtual = null;

async function carregarCartasBrancas() {
  if (Array.isArray(cartasBrancasCache) && cartasBrancasCache.length > 0) {
    return cartasBrancasCache;
  }
  try {
    const resp = await fetch("./estudos/baralho-cartas-brancas-biblio-memoria.json");
    if (resp.ok) {
      const data = await resp.json();
      if (Array.isArray(data.cartas) && data.cartas.length > 0) {
        cartasBrancasCache = data.cartas;
        return cartasBrancasCache;
      }
    }
  } catch {
    // Fallback embutido se offline sem cache prévio
  }
  cartasBrancasCache = [
    {
      codigo: "CB-01",
      tema: "Curiosidade · As Cinco Leis de Ranganathan",
      enunciado: "As Cinco Leis da Biblioteconomia (1931): 1. Os livros são para uso; 2. A cada leitor seu livro; 3. A cada livro seu leitor; 4. Poupe o tempo do leitor; 5. A biblioteca é um organismo em crescimento.",
      respostaAberta: "Mnemônica rápida de prova: L-L-L-T-C (Livros para uso, Leitor, Livro, Tempo do leitor, Crescimento).",
      verso: {
        justificativaCorreta: "Ranganathan (1931) colocou o uso e o leitor no centro de toda a prática biblioteconômica.",
        fonteArtigo: { referencia: "RANGANATHAN (1931)", localizacao: "Curiosidade Histórica" }
      }
    }
  ];
  return cartasBrancasCache;
}

async function abrirCartaBrancaAleatoria() {
  const lista = await carregarCartasBrancas();
  if (!lista.length) return;
  let candidata = lista[Math.floor(Math.random() * lista.length)];
  if (lista.length > 1 && cartaBrancaAtual && candidata.codigo === cartaBrancaAtual.codigo) {
    const idx = lista.findIndex((x) => x.codigo === cartaBrancaAtual.codigo);
    candidata = lista[(idx + 1) % lista.length];
  }
  cartaBrancaAtual = candidata;
  const ehMemoria = normalizarTexto(candidata.tema).includes("memorizacao");
  dom.cbSelo.textContent = ehMemoria ? "MEMORIZAÇÃO" : "CURIOSIDADE";
  dom.cbCodigo.textContent = candidata.codigo || "CB";
  dom.cbCategoria.textContent = candidata.tema || "Carta Branca";
  dom.cbTitulo.textContent = candidata.tema.replace(/^[^·]+·\s*/, "") || candidata.tema;
  dom.cbConteudo.textContent = candidata.respostaAberta || candidata.enunciado;
  dom.cbDica.textContent = candidata.verso?.justificativaCorreta || "";
  const ref = candidata.verso?.fonteArtigo?.referencia || "";
  const loc = candidata.verso?.fonteArtigo?.localizacao || "";
  dom.cbFonte.textContent = [ref, loc].filter(Boolean).join(" · ");
  dom.modalCartaBranca.hidden = false;
  a11y.tocarFeedback("flip");
}

function fecharCartaBranca() {
  dom.modalCartaBranca.hidden = true;
}

function inicializarEventosGlobais() {
  dom.btnVoltarInicio.addEventListener("click", voltarParaBiblioteca);

  for (const btn of dom.tabButtons) {
    btn.addEventListener("click", () => {
      const tab = btn.getAttribute("data-tab");
      if (tab) selecionarAba(tab);
    });
  }

  for (const btn of dom.skinButtons) {
    btn.addEventListener("click", () => {
      const nextSkin = btn.getAttribute("data-skin-option");
      if (!nextSkin || nextSkin === prefs.skin) return;
      prefs = savePrefs({ skin: nextSkin });
      a11y.atualizarPrefs(prefs);
      atualizarBotoesHeader();
      mostrarToast(`Estilo visual: ${SKIN_NAMES[nextSkin] || nextSkin}`);
    });
  }

  dom.btnFontDown.addEventListener("click", () => {
    const next = a11y.alterarFonte(-1);
    prefs = savePrefs({ fontScale: next });
    a11y.atualizarPrefs(prefs);
  });

  dom.btnFontUp.addEventListener("click", () => {
    const next = a11y.alterarFonte(1);
    prefs = savePrefs({ fontScale: next });
    a11y.atualizarPrefs(prefs);
  });

  dom.btnTema.addEventListener("click", () => {
    const next = a11y.alternarTema();
    prefs = savePrefs({ theme: next });
    a11y.atualizarPrefs(prefs);
    atualizarBotoesHeader();
  });

  dom.btnSom.addEventListener("click", () => {
    prefs = savePrefs({ soundEnabled: !prefs.soundEnabled });
    a11y.atualizarPrefs(prefs);
    atualizarBotoesHeader();
  });

  dom.btnTtsMudo.addEventListener("click", () => {
    prefs = savePrefs({ ttsMuted: !prefs.ttsMuted });
    a11y.atualizarPrefs(prefs);
    atualizarBotoesHeader();
  });

  dom.filtroBusca.addEventListener("input", () => {
    if (searchDebounceId !== null) window.clearTimeout(searchDebounceId);
    searchDebounceId = window.setTimeout(() => {
      searchDebounceId = null;
      state.filtros.busca = dom.filtroBusca.value;
      renderBiblioteca();
    }, 200);
  });

  dom.filtroDisciplina.addEventListener("change", () => {
    state.filtros.disciplina = dom.filtroDisciplina.value;
    renderBiblioteca();
  });

  dom.filtroPeriodo.addEventListener("change", () => {
    state.filtros.periodo = dom.filtroPeriodo.value;
    renderBiblioteca();
  });

  dom.filtroProva.addEventListener("change", () => {
    state.filtros.prova = dom.filtroProva.value;
    renderBiblioteca();
  });

  dom.filtroApenasRevisao.addEventListener("change", () => {
    state.filtros.apenasRevisao = dom.filtroApenasRevisao.checked;
    renderBiblioteca();
  });

  dom.btnLimparFiltros.addEventListener("click", () => {
    state.filtros = { busca: "", disciplina: "", periodo: "", prova: "", apenasRevisao: false };
    dom.filtroBusca.value = "";
    dom.filtroDisciplina.value = "";
    dom.filtroPeriodo.value = "";
    dom.filtroProva.value = "";
    dom.filtroApenasRevisao.checked = false;
    renderBiblioteca();
  });

  dom.inputImportarJson.addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      const texto = await file.text();
      const parsed = JSON.parse(texto);
      const validacao = validarBaralhoJSON(parsed);
      if (!validacao.valido) {
        mostrarToast(`Erro na importação: ${validacao.erros[0]}`);
        return;
      }
      const salvou = saveImportedDeck(parsed);
      if (!salvou) {
        mostrarToast(
          "Espaço local cheio (~5 MB do navegador). O baralho não pôde ser salvo — remova baralhos importados antigos ou faça backup."
        );
        return;
      }
      const totalC = Array.isArray(parsed.cartas) ? parsed.cartas.length : 0;
      const temCruzadaCurada = Array.isArray(parsed.cruzadas) && parsed.cruzadas.length >= 4;
      if (totalC > 55 || texto.length > 350000) {
        mostrarToast(
          `Baralho "${parsed.baralho.titulo}" importado (${totalC} cartas). Dica: para revisão mais ágil e economia de espaço local, prefira dividir apostilas longas em blocos de 25 a 40 cartas.`
        );
      } else if (temCruzadaCurada) {
        mostrarToast(
          `Baralho "${parsed.baralho.titulo}" importado com ${totalC} cartas + cruzada curada pronta!`
        );
      } else {
        mostrarToast(`Baralho "${parsed.baralho.titulo}" importado com sucesso (${totalC} cartas).`);
      }
      await carregarCatalogo();
      crossword.recarregarDoStorage();
      cloze.recarregarDoStorage();
    } catch {
      mostrarToast("Arquivo inválido. Verifique a sintaxe do JSON.");
    }
  });

  dom.btnBaixarModelo.addEventListener("click", () => {
    const modelo = criarModeloJSON();
    const blob = new Blob([JSON.stringify(modelo, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "modelo-baralho-caderno-estudo.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTrackedTimeout(() => URL.revokeObjectURL(url), 1000);
    mostrarToast("Modelo .json baixado.");
  });



  dom.btnAbrirMenu.addEventListener("click", () => {
    if (dom.drawerMenu.hidden) abrirMenuHamburguer();
    else fecharMenuHamburguer();
  });
  dom.btnFecharMenu.addEventListener("click", fecharMenuHamburguer);
  dom.drawerBackdrop.addEventListener("click", fecharMenuHamburguer);

  dom.btnDrawerFoco.addEventListener("click", () => {
    fecharMenuHamburguer();
    document.getElementById("btn-toggle-foco")?.click();
  });

  document.getElementById("btn-toggle-backup")?.addEventListener("click", () => {
    fecharMenuHamburguer();
  });

  dom.btnIrLacunas.addEventListener("click", () => selecionarAba("lacunas"));

  dom.btnAbrirA11y.addEventListener("click", () => {
    if (dom.modalA11y.hidden) abrirPainelA11y(dom.btnAbrirA11y);
    else fecharPainelA11y();
  });
  dom.btnDrawerA11y.addEventListener("click", () => abrirPainelA11y(dom.btnAbrirMenu));
  dom.btnFecharA11y.addEventListener("click", fecharPainelA11y);
  dom.btnA11yConcluir.addEventListener("click", fecharPainelA11y);
  dom.modalA11y.addEventListener("click", (e) => {
    if (e.target === dom.modalA11y) fecharPainelA11y();
  });

  dom.btnA11yContrast.addEventListener("click", () => {
    const next = prefs.contrast === "high" ? "normal" : "high";
    prefs = savePrefs({ contrast: next });
    a11y.atualizarPrefs(prefs);
    atualizarBotoesHeader();
    mostrarToast(next === "high" ? "Alto contraste WCAG AAA ativado." : "Contraste padrão restaurado.");
  });

  for (const btn of dom.a11yScaleButtons) {
    btn.addEventListener("click", () => {
      const next = btn.getAttribute("data-a11y-scale") || "md";
      prefs = savePrefs({ fontScale: next });
      a11y.atualizarPrefs(prefs);
      atualizarBotoesHeader();
      const rot = next === "xl" ? "130%" : next === "lg" ? "115%" : "100%";
      mostrarToast(`Escala de fonte definida para ${rot}.`);
    });
  }

  dom.btnA11yAutoTts.addEventListener("click", () => {
    const next = !prefs.autoTts;
    prefs = savePrefs({ autoTts: next, ttsMuted: next ? false : prefs.ttsMuted });
    a11y.atualizarPrefs(prefs);
    atualizarBotoesHeader();
    mostrarToast(next ? "Leitura automática ao abrir carta ativada." : "Leitura automática desativada.");
  });

  dom.btnA11yPreviewVoice.addEventListener("click", () => {
    if (a11yPreviewAtivo) {
      a11y.pararLeitura();
      a11yPreviewAtivo = false;
      dom.btnA11yPreviewVoice.setAttribute("aria-pressed", "false");
      dom.btnA11yPreviewVoice.textContent = "Ouvir prévia da voz";
      return;
    }
    const ok = a11y.falar(
      "Bem-vindo ao Caderno de Estudo. Leitura acessível, revisão ativa e foco em cada questão.",
      {
        ignorarMudo: true,
        onStart: () => {
          a11yPreviewAtivo = true;
          dom.btnA11yPreviewVoice.setAttribute("aria-pressed", "true");
          dom.btnA11yPreviewVoice.textContent = "Parar prévia";
        },
        onEnd: () => {
          a11yPreviewAtivo = false;
          dom.btnA11yPreviewVoice.setAttribute("aria-pressed", "false");
          dom.btnA11yPreviewVoice.textContent = "Ouvir prévia da voz";
        },
        onError: () => {
          a11yPreviewAtivo = false;
          dom.btnA11yPreviewVoice.setAttribute("aria-pressed", "false");
          dom.btnA11yPreviewVoice.textContent = "Ouvir prévia da voz";
        }
      }
    );
    if (!ok) {
      mostrarToast("Prévia de voz indisponível neste navegador.");
    }
  });

  for (const btn of dom.a11yVStyleButtons) {
    btn.addEventListener("click", () => {
      const next = btn.getAttribute("data-a11y-vstyle") || "equilibrada";
      prefs = savePrefs({ voiceStyle: next });
      a11y.atualizarPrefs(prefs);
      atualizarBotoesHeader();
    });
  }

  dom.selectA11yVoice.addEventListener("change", () => {
    prefs = savePrefs({ voiceURI: dom.selectA11yVoice.value });
    a11y.atualizarPrefs(prefs);
  });

  dom.btnA11yEasyRead.addEventListener("click", () => {
    const next = !prefs.easyRead;
    prefs = savePrefs({ easyRead: next });
    a11y.atualizarPrefs(prefs);
    atualizarBotoesHeader();
    mostrarToast(next ? "Modo Leitura Facilitada ativado." : "Modo Leitura Facilitada desativado.");
  });

  dom.btnA11yLowSensory.addEventListener("click", () => {
    const atual = a11y.isLowSensoryEfetivo();
    const next = !atual;
    prefs = savePrefs({
      lowSensory: next,
      soundEnabled: next ? false : true
    });
    a11y.atualizarPrefs(prefs);
    atualizarBotoesHeader();
    mostrarToast(
      next
        ? "Baixo estímulo sensorial ativado. Animações reduzidas e sons silenciados."
        : "Baixo estímulo sensorial desativado."
    );
  });

  dom.btnA11yReset.addEventListener("click", () => {
    a11y.pararLeitura();
    a11yPreviewAtivo = false;
    dom.btnA11yPreviewVoice.setAttribute("aria-pressed", "false");
    dom.btnA11yPreviewVoice.textContent = "Ouvir prévia da voz";
    prefs = savePrefs({
      contrast: "normal",
      fontScale: "md",
      easyRead: false,
      lowSensory: false,
      autoTts: false,
      ttsMuted: false,
      soundEnabled: true,
      voiceStyle: "equilibrada",
      voiceURI: ""
    });
    a11y.atualizarPrefs(prefs);
    popularListaVozesA11y();
    atualizarBotoesHeader();
    mostrarToast("Preferências de acessibilidade restauradas ao padrão.");
  });

  dom.btnEscolherBaralho.addEventListener("click", () => abrirSeletorConteudo("baralho", dom.btnEscolherBaralho));
  dom.btnEstudoTrocarConteudo.addEventListener("click", () => abrirSeletorConteudo("baralho", dom.btnEstudoTrocarConteudo));
  dom.btnLacunasTrocarConteudo.addEventListener("click", () => abrirSeletorConteudo("lacunas", dom.btnLacunasTrocarConteudo));
  dom.btnCruzadasTrocarConteudo.addEventListener("click", () => abrirSeletorConteudo("cruzadas", dom.btnCruzadasTrocarConteudo));
  dom.btnSimuladoTrocarConteudo.addEventListener("click", () => abrirSeletorConteudo("simulado", dom.btnSimuladoTrocarConteudo));
  dom.btnFecharSeletorConteudo.addEventListener("click", fecharSeletorConteudo);
  dom.modalEscolherConteudo.addEventListener("click", (e) => {
    if (e.target === dom.modalEscolherConteudo) fecharSeletorConteudo();
  });
  for (const btn of dom.pickerStudyModeButtons) {
    btn.addEventListener("click", () => {
      pickerStudyMode = btn.getAttribute("data-picker-study-mode") || "quiz";
      atualizarBotoesModoSeletor();
    });
  }

  dom.btnAutorDrawer.addEventListener("click", () => abrirModalAutor(dom.btnAbrirMenu));
  dom.btnAutorFooter.addEventListener("click", () => abrirModalAutor(dom.btnAutorFooter));
  dom.btnGuiaAbrirAutor.addEventListener("click", () => abrirModalAutor(dom.btnGuiaAbrirAutor));
  dom.btnFecharAutor.addEventListener("click", fecharModalAutor);
  dom.btnAutorConcluir.addEventListener("click", fecharModalAutor);
  dom.modalAutor.addEventListener("click", (e) => {
    if (e.target === dom.modalAutor) fecharModalAutor();
  });

  dom.btnPixDrawer.addEventListener("click", abrirModalPix);
  dom.btnPixTopo.addEventListener("click", abrirModalPix);
  dom.btnCopiarPix.addEventListener("click", copiarChavePix);
  dom.btnFecharPix.addEventListener("click", () => {
    dom.modalPix.hidden = true;
  });
  dom.modalPix.addEventListener("click", (e) => {
    if (e.target === dom.modalPix) dom.modalPix.hidden = true;
  });
  dom.btnInstalarTopo.addEventListener("click", acionarInstalacaoPwa);
  dom.btnInstalarDrawer.addEventListener("click", acionarInstalacaoPwa);
  dom.btnPwaInstalarAgora.addEventListener("click", acionarInstalacaoPwa);
  dom.btnFecharPwa.addEventListener("click", () => {
    dom.modalInstalarPwa.hidden = true;
  });
  dom.modalInstalarPwa.addEventListener("click", (e) => {
    if (e.target === dom.modalInstalarPwa) dom.modalInstalarPwa.hidden = true;
  });

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    atualizarEstadoPwaUI();
  });

  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    atualizarEstadoPwaUI();
    mostrarToast("Caderno de Estudo instalado!");
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!dom.drawerMenu.hidden) fecharMenuHamburguer();
      if (!dom.modalInstalarPwa.hidden) dom.modalInstalarPwa.hidden = true;
      if (!dom.modalPix.hidden) dom.modalPix.hidden = true;
      if (!dom.modalA11y.hidden) fecharPainelA11y();
      if (!dom.modalEscolherConteudo.hidden) fecharSeletorConteudo();
      if (!dom.modalAutor.hidden) fecharModalAutor();
    } else if (e.altKey && e.key.toLowerCase() === "m") {
      e.preventDefault();
      if (dom.drawerMenu.hidden) abrirMenuHamburguer();
      else fecharMenuHamburguer();
    }
  });

  for (const btn of dom.guiaTabButtons) {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-guia-tab") || "modulos";
      selecionarSubAbaGuia(target);
    });
  }
  for (const btn of dom.guiaGoButtons) {
    btn.addEventListener("click", () => {
      const destino = btn.getAttribute("data-guia-go");
      if (destino) selecionarAba(destino);
    });
  }
  dom.btnGuiaAbrirA11y.addEventListener("click", () => abrirPainelA11y(dom.btnGuiaAbrirA11y));
  dom.btnGuiaAbrirBackup.addEventListener("click", () => {
    const painelBackup = document.getElementById("painel-backup");
    if (painelBackup) {
      painelBackup.hidden = false;
      painelBackup.scrollIntoView({ behavior: a11y.isLowSensoryEfetivo() ? "auto" : "smooth", block: "start" });
    }
  });
  dom.btnGuiaCopiarPromptChat.addEventListener("click", () => {
    carregarDocumentoGuia("./prompts/PROMPT-MESTRE-CHAT-PDF.md", "Prompt Mestre (Chat com PDF)", true);
  });
  dom.btnGuiaCopiarPromptNlm.addEventListener("click", () => {
    carregarDocumentoGuia("./prompts/PROMPT-MESTRE-NOTEBOOKLM.md", "Prompt Mestre (NotebookLM)", true);
  });
  dom.btnGuiaBaixarModelo.addEventListener("click", () => {
    dom.btnBaixarModelo.click();
  });
  dom.btnGuiaVerVideVerso.addEventListener("click", () => {
    if (!dom.guiaViewerWrap.hidden && dom.guiaViewerTitulo.textContent === "Guia de Conferência — Vide Verso") {
      dom.guiaViewerWrap.hidden = true;
      dom.btnGuiaVerVideVerso.setAttribute("aria-expanded", "false");
      return;
    }
    carregarDocumentoGuia("./prompts/GUIA-CONFERENCIA-VIDE-VERSO.md", "Guia de Conferência — Vide Verso", false);
  });
  dom.btnGuiaFecharViewer.addEventListener("click", () => {
    dom.guiaViewerWrap.hidden = true;
    dom.btnGuiaVerVideVerso.setAttribute("aria-expanded", "false");
  });
  dom.btnGuiaCopiarLacuna.addEventListener("click", () => {
    copiarTextoSeguro(dom.guiaExemploLacuna.textContent, "Exemplo de lacunas com 3 dicas copiado!");
  });

  dom.btnIrCruzadas.addEventListener("click", () => selecionarAba("cruzadas"));
  dom.btnIrSimulado.addEventListener("click", () => selecionarAba("simulado"));
  dom.btnIrPdf.addEventListener("click", () => selecionarAba("pdf"));
  dom.btnZerarDiagnostico.addEventListener("click", () => {
    limparErrorLog();
    renderDiagnosticoErros();
    mostrarToast("Histórico do Caderno de Erros zerado.");
  });
  dom.btnSortearCartaBranca.addEventListener("click", abrirCartaBrancaAleatoria);
  dom.btnCbSortear.addEventListener("click", abrirCartaBrancaAleatoria);
  dom.btnFecharCb.addEventListener("click", fecharCartaBranca);
  dom.modalCartaBranca.addEventListener("click", (e) => {
    if (e.target === dom.modalCartaBranca) fecharCartaBranca();
  });
  dom.btnCbAnotar.addEventListener("click", () => {
    if (!cartaBrancaAtual) return;
    const ok = workspace.adicionarNotaRapidaDaCarta({
      disciplina: "Curiosidades & Memorização",
      codigo: cartaBrancaAtual.codigo,
      tema: cartaBrancaAtual.tema,
      referencia: cartaBrancaAtual.verso?.fonteArtigo?.referencia || "",
      localizacao: cartaBrancaAtual.verso?.fonteArtigo?.localizacao || "",
      texto: `${cartaBrancaAtual.respostaAberta}\n\n${cartaBrancaAtual.verso?.justificativaCorreta || ""}`
    });
    if (ok) {
      mostrarToast("Carta Branca salva na aba Apontamentos!");
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !dom.modalCartaBranca.hidden) {
      fecharCartaBranca();
    }
  });

  window.addEventListener("caderno:storage-error", () => {
    avisarErroArmazenamento();
  });
  window.addEventListener("online", atualizarStatusRede);
  window.addEventListener("offline", atualizarStatusRede);
}

function registrarServiceWorker() {
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {
        // Ambiente sem contexto seguro (ex.: file://)
      });
    });
  }
}

atualizarBotoesHeader();
atualizarStatusRede();
inicializarEventosGlobais();
registrarServiceWorker();
carregarCatalogo();
crossword.inicializar();
cloze.inicializar();
pdfLib.inicializar();
atualizarEstadoPwaUI();
