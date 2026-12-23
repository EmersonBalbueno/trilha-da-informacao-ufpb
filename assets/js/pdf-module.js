/**
 * Módulo de Biblioteca & Leitor de PDF Offline (IndexedDB) + Extrator de Texto PDF puro em JS.
 * Guarda PDFs completos localmente sem ocupar o limite de 5 MB do localStorage.
 */

import { analisarExtensaoTexto, dividirEmBlocos, gerarResumoExtrativo, limparTextoExtraido } from "./text-prep.js";

const DB_NAME = "caderno_estudo_pdfs_v1";
const DB_VERSION = 1;
const STORE_NAME = "pdfs";

function abrirBancoPDF() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(new Error("IndexedDB indisponível neste navegador."));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("Erro ao abrir banco de PDFs."));
  });
}

async function listarPDFsDB() {
  const db = await abrirBancoPDF();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => {
      const itens = Array.isArray(req.result) ? req.result : [];
      itens.sort((a, b) => String(b.salvoEm || "").localeCompare(String(a.salvoEm || "")));
      resolve(itens);
    };
    req.onerror = () => reject(req.error);
  });
}

async function salvarPDFDB(registro) {
  const db = await abrirBancoPDF();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(registro);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

async function excluirPDFDB(id) {
  const db = await abrirBancoPDF();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

/* =====================================================================
   EXTRATOR DE TEXTO PDF PURO EM JS (DecompressionStream + CMap + WinAnsi)
   ===================================================================== */
const WINANSI_DECODE = {
  0x80: "€", 0x82: "‚", 0x83: "ƒ", 0x84: "„", 0x85: "…", 0x86: "†", 0x87: "‡",
  0x88: "ˆ", 0x89: "‰", 0x8A: "Š", 0x8B: "‹", 0x8C: "Œ", 0x8E: "Ž", 0x91: "‘",
  0x92: "’", 0x93: "“", 0x94: "”", 0x95: "•", 0x96: "–", 0x97: "—", 0x98: "˜",
  0x99: "™", 0x9A: "š", 0x9B: "›", 0x9C: "œ", 0x9E: "ž", 0x9F: "Ÿ"
};

function bytesParaLatin1(u8) {
  let out = "";
  const chunk = 0x8000;
  for (let i = 0; i < u8.length; i += chunk) {
    out += String.fromCharCode.apply(null, u8.subarray(i, i + chunk));
  }
  return out;
}

async function descomprimirFlate(u8) {
  if (typeof DecompressionStream === "undefined") return null;
  for (const fmt of ["deflate", "deflate-raw"]) {
    try {
      const input = fmt === "deflate-raw" && u8.length > 2 ? u8.subarray(2) : u8;
      const ds = new DecompressionStream(fmt);
      const writer = ds.writable.getWriter();
      writer.write(input);
      writer.close();
      const resp = new Response(ds.readable);
      const ab = await resp.arrayBuffer();
      return new Uint8Array(ab);
    } catch {
      // tenta próximo formato
    }
  }
  return null;
}

function parseCMap(textoCMap, mapaGlobal) {
  const bfCharBlocks = textoCMap.match(/beginbfchar[\s\S]*?endbfchar/g) || [];
  for (const blk of bfCharBlocks) {
    const pares = blk.matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g);
    for (const m of pares) {
      const k = m[1].toUpperCase();
      const vHex = m[2];
      let uni = "";
      for (let i = 0; i < vHex.length; i += 4) {
        const code = parseInt(vHex.slice(i, i + 4), 16);
        if (!Number.isNaN(code) && code > 0) uni += String.fromCharCode(code);
      }
      if (uni) mapaGlobal.set(k, uni);
    }
  }
  const bfRangeBlocks = textoCMap.match(/beginbfrange[\s\S]*?endbfrange/g) || [];
  for (const blk of bfRangeBlocks) {
    const linhas = blk.matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g);
    for (const m of linhas) {
      const inicio = parseInt(m[1], 16);
      const fim = parseInt(m[2], 16);
      let dest = parseInt(m[3], 16);
      const hexLen = m[1].length;
      if (fim - inicio <= 256) {
        for (let c = inicio; c <= fim; c += 1) {
          mapaGlobal.set(c.toString(16).toUpperCase().padStart(hexLen, "0"), String.fromCharCode(dest));
          dest += 1;
        }
      }
    }
  }
}

function decodificarLiteralPDF(raw) {
  let out = "";
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (ch === "\\" && i + 1 < raw.length) {
      const nx = raw[i + 1];
      if (nx === "n") { out += "\n"; i += 1; continue; }
      if (nx === "r") { out += "\n"; i += 1; continue; }
      if (nx === "t") { out += " "; i += 1; continue; }
      if (nx === "(" || nx === ")" || nx === "\\") { out += nx; i += 1; continue; }
      if (nx === "\n" || nx === "\r") { i += 1; continue; }
      if (/[0-7]/.test(nx)) {
        const oct = raw.slice(i + 1, i + 4).match(/^[0-7]{1,3}/)[0];
        const code = parseInt(oct, 8);
        out += WINANSI_DECODE[code] || String.fromCharCode(code);
        i += oct.length;
        continue;
      }
    }
    const code = raw.charCodeAt(i);
    out += WINANSI_DECODE[code] || ch;
  }
  return out;
}

function decodificarHexPDF(hexStr, cmap) {
  const clean = hexStr.replace(/\s+/g, "").toUpperCase();
  if (!clean) return "";
  if (clean.startsWith("FEFF")) {
    let u = "";
    for (let i = 4; i + 3 < clean.length; i += 4) {
      u += String.fromCharCode(parseInt(clean.slice(i, i + 4), 16));
    }
    return u;
  }
  if (cmap.size > 0) {
    // Tenta mapeamento de 4 hex (2 bytes) e fallback de 2 hex (1 byte)
    let u4 = "";
    let hits4 = 0;
    if (clean.length % 4 === 0) {
      for (let i = 0; i < clean.length; i += 4) {
        const k = clean.slice(i, i + 4);
        if (cmap.has(k)) { u4 += cmap.get(k); hits4 += 1; }
      }
      if (hits4 > 0) return u4;
    }
    let u2 = "";
    let hits2 = 0;
    for (let i = 0; i + 1 < clean.length; i += 2) {
      const k = clean.slice(i, i + 2);
      if (cmap.has(k)) { u2 += cmap.get(k); hits2 += 1; }
    }
    if (hits2 > 0) return u2;
  }
  let out = "";
  for (let i = 0; i + 1 < clean.length; i += 2) {
    const code = parseInt(clean.slice(i, i + 2), 16);
    if (code >= 0x20) out += WINANSI_DECODE[code] || String.fromCharCode(code);
  }
  return out;
}

function extrairDeConteudoBT(conteudo, cmap) {
  const blocos = conteudo.match(/BT[\s\S]*?ET/g) || [];
  const linhas = [];
  for (const bloco of blocos) {
    let acc = "";
    const ops = bloco.matchAll(/(\[(?:[^\]\\]|\\.|(?:\([^)]*\)))*\]|\((?:\\.|[^()\\])*\)|<[0-9A-Fa-f\s]+>)\s*(TJ|Tj|'|"|TD|Td|T\*)/g);
    for (const m of ops) {
      const token = m[1];
      const op = m[2];
      if (token.startsWith("(") && token.endsWith(")")) {
        acc += decodificarLiteralPDF(token.slice(1, -1));
      } else if (token.startsWith("<") && token.endsWith(">")) {
        acc += decodificarHexPDF(token.slice(1, -1), cmap);
      } else if (token.startsWith("[") && token.endsWith("]")) {
        const internos = token.matchAll(/\((?:\\.|[^()\\])*\)|<[0-9A-Fa-f\s]+>|-?\d+(?:\.\d+)?/g);
        for (const sub of internos) {
          const s = sub[0];
          if (s.startsWith("(")) acc += decodificarLiteralPDF(s.slice(1, -1));
          else if (s.startsWith("<")) acc += decodificarHexPDF(s.slice(1, -1), cmap);
          else {
            const num = Number(s);
            if (num < -120) acc += " ";
          }
        }
      }
      if (op === "'" || op === '"' || op === "T*") acc += "\n";
    }
    const limpo = acc.replace(/[ \t]+/g, " ").trim();
    if (limpo) linhas.push(limpo);
  }
  return linhas.join("\n");
}

export async function extrairTextoPDF(arrayBuffer) {
  const u8 = new Uint8Array(arrayBuffer);
  const raw = bytesParaLatin1(u8);
  const pageMatches = raw.match(/\/Type\s*\/Page\b(?!s)/g);
  const paginasEstimadas = pageMatches ? pageMatches.length : 1;

  const cmap = new Map();
  const streamsTexto = [];

  // Localiza blocos stream...endstream no arquivo binário
  let pos = 0;
  let processados = 0;
  while (pos < raw.length && processados < 240) {
    const sIdx = raw.indexOf("stream", pos);
    if (sIdx < 0) break;
    let dataStart = sIdx + 6;
    if (raw[dataStart] === "\r" && raw[dataStart + 1] === "\n") dataStart += 2;
    else if (raw[dataStart] === "\n") dataStart += 1;
    else { pos = sIdx + 6; continue; }

    const eIdx = raw.indexOf("endstream", dataStart);
    if (eIdx < 0) break;

    let dataEnd = eIdx;
    while (dataEnd > dataStart && (raw[dataEnd - 1] === "\n" || raw[dataEnd - 1] === "\r")) {
      dataEnd -= 1;
    }

    const header = raw.slice(Math.max(0, sIdx - 420), sIdx);
    const ehImagem = /\/Subtype\s*\/Image\b/.test(header);
    const ehFlate = /\/FlateDecode\b/.test(header);

    if (!ehImagem && dataEnd > dataStart && (dataEnd - dataStart) < 2_500_000) {
      let textoStream = null;
      if (ehFlate) {
        const dec = await descomprimirFlate(u8.subarray(dataStart, dataEnd));
        if (dec) textoStream = bytesParaLatin1(dec);
      } else {
        textoStream = raw.slice(dataStart, dataEnd);
      }

      if (textoStream) {
        if (textoStream.includes("beginbfchar") || textoStream.includes("beginbfrange")) {
          parseCMap(textoStream, cmap);
        } else if (textoStream.includes("BT") && textoStream.includes("ET")) {
          streamsTexto.push(textoStream);
        }
      }
      processados += 1;
    }
    pos = eIdx + 9;
  }

  const partes = [];
  for (const st of streamsTexto) {
    const t = extrairDeConteudoBT(st, cmap);
    if (t) partes.push(t);
  }

  const textoFinal = partes
    .join("\n\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();

  // Avalia legibilidade real para não entregar lixo de codificação como se fosse texto limpo
  const letras = (textoFinal.match(/[A-Za-zÀ-ÖØ-öø-ÿ0-9]/g) || []).length;
  const ratio = textoFinal.length > 0 ? letras / textoFinal.length : 0;

  let status = "ok";
  if (textoFinal.length < 40 || ratio < 0.45) {
    status = textoFinal.length === 0 ? "imagem" : "parcial";
  }

  return {
    paginasEstimadas,
    texto: status === "imagem" ? "" : textoFinal,
    status
  };
}

function formatarTamanho(bytes) {
  const b = Number(bytes) || 0;
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(2)} MB`;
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

function ehDispositivoMovel() {
  const ua = navigator.userAgent || "";
  const mobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const touchNarrow =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: coarse)").matches &&
    window.innerWidth <= 960;
  return mobileUA || touchNarrow;
}

export class PdfLibraryModule {
  constructor({ mostrarToast, onFicharPagina, onEnviarParaLacunas }) {
    this._toast = mostrarToast;
    this._onFicharPagina = onFicharPagina;
    this._onEnviarParaLacunas = onEnviarParaLacunas;

    this._pdfs = [];
    this._pdfAtivo = null;
    this._blobUrlAtual = null;
    this._modoLeitor = ehDispositivoMovel() ? "leitura" : "visual"; // "leitura" | "visual"
    this._blocosAtivos = [];
    this._blocoSelecionado = "all";
    this._modoResumoAtivo = false;

    this._dom = {
      badgeCount: document.getElementById("badge-count-pdfs"),
      inputUpload: document.getElementById("input-importar-pdf"),
      inputDisciplina: document.getElementById("pdf-input-disciplina"),
      listaPdfs: document.getElementById("lista-pdfs"),
      vazioPdfs: document.getElementById("estado-vazio-pdfs"),
      painelLeitor: document.getElementById("pdf-painel-leitor"),
      leitorTitulo: document.getElementById("pdf-leitor-titulo"),
      leitorMeta: document.getElementById("pdf-leitor-meta"),
      btnModoLeitura: document.getElementById("btn-pdf-modo-leitura"),
      btnModoVisual: document.getElementById("btn-pdf-modo-visual"),
      leituraWrap: document.getElementById("pdf-leitura-wrap"),
      leituraBusca: document.getElementById("pdf-leitura-busca"),
      btnUsarSelecao: document.getElementById("btn-pdf-usar-selecao"),
      leituraCorpo: document.getElementById("pdf-leitura-corpo"),
      leituraVazio: document.getElementById("pdf-leitura-vazio"),
      frameWrap: document.getElementById("pdf-frame-wrap"),
      iframe: document.getElementById("pdf-viewer-iframe"),
      btnAbrirNovaAba: document.getElementById("btn-pdf-abrir-aba"),
      btnBaixar: document.getElementById("btn-pdf-baixar"),
      btnEnviarLacunas: document.getElementById("btn-pdf-enviar-lacunas"),
      btnFecharLeitor: document.getElementById("btn-pdf-fechar-leitor"),
      avisoExtracao: document.getElementById("pdf-aviso-extracao"),
      alertaExtensao: document.getElementById("pdf-alerta-extensao"),
      alertaExtensaoTexto: document.getElementById("pdf-alerta-extensao-texto"),
      prepBar: document.getElementById("pdf-prep-bar"),
      selectBloco: document.getElementById("pdf-select-bloco"),
      btnResumo: document.getElementById("btn-pdf-resumo"),
      btnCopiarBloco: document.getElementById("btn-pdf-copiar-bloco"),
      formFichar: document.getElementById("form-pdf-fichar"),
      inputPagina: document.getElementById("pdf-fichar-pagina"),
      inputTrecho: document.getElementById("pdf-fichar-trecho"),
      inputComentario: document.getElementById("pdf-fichar-comentario")
    };

    this._vincularEventos();
  }

  async inicializar() {
    try {
      this._pdfs = await listarPDFsDB();
    } catch {
      this._pdfs = [];
    }
    this._renderLista();
  }

  async importarArquivoPDF(file, disciplina = "") {
    if (!file) return null;
    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      this._toast("Selecione um arquivo no formato .pdf.");
      return null;
    }

    const buffer = await file.arrayBuffer();
    const { paginasEstimadas, texto, status } = await extrairTextoPDF(buffer);

    const registro = {
      id: `pdf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      nome: file.name,
      disciplina: String(disciplina || "").trim() || "Acervo PDF",
      tamanho: file.size,
      paginasEstimadas,
      textoExtraido: texto,
      extracaoStatus: status,
      salvoEm: new Date().toISOString(),
      blob: new Blob([buffer], { type: "application/pdf" })
    };

    try {
      await salvarPDFDB(registro);
      this._pdfs.unshift(registro);
      this._renderLista();
      this.abrirLeitor(registro);
      if (status === "ok") {
        this._toast(`PDF "${file.name}" salvo offline com texto extraído!`);
      } else {
        this._toast(`PDF "${file.name}" salvo offline para leitura! (Texto escaneado ou protegido).`);
      }
      return registro;
    } catch {
      this._toast("Não foi possível salvar este PDF no armazenamento local do navegador.");
      return null;
    }
  }

  _revogarBlobUrl() {
    if (this._blobUrlAtual) {
      URL.revokeObjectURL(this._blobUrlAtual);
      this._blobUrlAtual = null;
    }
  }

  _aplicarModoLeitor(modo) {
    this._modoLeitor = modo === "visual" ? "visual" : "leitura";
    const d = this._dom;
    const emLeitura = this._modoLeitor === "leitura";

    d.btnModoLeitura.setAttribute("aria-pressed", String(emLeitura));
    d.btnModoVisual.setAttribute("aria-pressed", String(!emLeitura));
    d.leituraWrap.hidden = !emLeitura;
    d.frameWrap.hidden = emLeitura;

    if (emLeitura) {
      d.iframe.removeAttribute("src");
      this._renderModoLeitura();
    } else if (this._blobUrlAtual) {
      d.iframe.src = this._blobUrlAtual;
    }
  }

  _obterTextoPreparadoAtivo() {
    if (!this._pdfAtivo) return { tituloSufixo: "", texto: "" };
    const textoBase = limparTextoExtraido(this._pdfAtivo.textoExtraido || "");
    if (!textoBase) return { tituloSufixo: "", texto: "" };

    let origem = textoBase;
    let tituloSufixo = "";

    if (this._blocoSelecionado !== "all") {
      const idx = Number(this._blocoSelecionado);
      const bloco = this._blocosAtivos[idx];
      if (bloco) {
        origem = bloco.texto;
        tituloSufixo = ` (Parte ${bloco.indice}/${bloco.total})`;
      }
    }

    const filtro = String(this._dom.leituraBusca.value || "").trim().toLowerCase();
    if (filtro) {
      const filtrados = origem
        .split(/\n{2,}/)
        .map((p) => p.replace(/\n+/g, " ").replace(/\s{2,}/g, " ").trim())
        .filter((p) => p.toLowerCase().includes(filtro));
      origem = filtrados.join("\n\n");
      tituloSufixo += ` · Filtro "${this._dom.leituraBusca.value.trim()}"`;
    }

    if (this._modoResumoAtivo && origem.length >= 120) {
      const { resumo } = gerarResumoExtrativo(origem, 10);
      return {
        tituloSufixo: `${tituloSufixo} — Resumo Extrativo`,
        texto: resumo
      };
    }

    return { tituloSufixo, texto: origem };
  }

  _prepararBlocosPdf(item) {
    const d = this._dom;
    const textoLimpo = limparTextoExtraido(item.textoExtraido || "");
    const diag = analisarExtensaoTexto(textoLimpo, item.paginasEstimadas || 0);

    this._blocosAtivos = textoLimpo.length >= 30 ? dividirEmBlocos(textoLimpo, 2800) : [];
    this._modoResumoAtivo = false;
    d.btnResumo.setAttribute("aria-pressed", "false");
    d.btnResumo.textContent = "Resumo extrativo";

    d.selectBloco.replaceChildren();
    if (this._blocosAtivos.length > 1) {
      this._blocosAtivos.forEach((b, idx) => {
        d.selectBloco.appendChild(
          criarEl("option", {
            text: `Parte ${b.indice}/${b.total} (~${b.words} palavras) — ${b.previa}`,
            attrs: { value: String(idx) }
          })
        );
      });
      d.selectBloco.appendChild(
        criarEl("option", {
          text: `Texto completo (${diag.words.toLocaleString("pt-BR")} palavras — não recomendado p/ Lacunas)`,
          attrs: { value: "all" }
        })
      );
      this._blocoSelecionado = "0";
      d.selectBloco.value = "0";
    } else {
      d.selectBloco.appendChild(
        criarEl("option", {
          text: `Texto completo (${diag.words.toLocaleString("pt-BR")} palavras)`,
          attrs: { value: "all" }
        })
      );
      this._blocoSelecionado = "all";
      d.selectBloco.value = "all";
    }

    d.prepBar.hidden = textoLimpo.length < 30;
    if (diag.nivel === "extenso" && textoLimpo.length >= 30) {
      d.alertaExtensao.hidden = false;
      d.alertaExtensaoTexto.textContent =
        `${diag.mensagem} O leitor já dividiu automaticamente este PDF em ${this._blocosAtivos.length} parte(s) no seletor abaixo — selecione a parte desejada ou ative "Resumo extrativo" antes de enviar para Lacunas.`;
    } else if (item.paginasEstimadas > 15 && textoLimpo.length < 30) {
      d.alertaExtensao.hidden = false;
      d.alertaExtensaoTexto.textContent =
        `PDF extenso (${item.paginasEstimadas} pág. estimadas) sem texto extraível direto. Para gerar baralhos .json com IA (Gemini/NotebookLM), envie em blocos de 15 a 30 páginas usando os Prompts Mestres no Guia.`;
    } else {
      d.alertaExtensao.hidden = true;
    }
  }

  _renderModoLeitura() {
    const d = this._dom;
    d.leituraCorpo.replaceChildren();
    if (!this._pdfAtivo) return;

    const textoBruto = String(this._pdfAtivo.textoExtraido || "").trim();
    if (textoBruto.length < 30) {
      d.leituraVazio.hidden = false;
      d.leituraCorpo.hidden = true;
      return;
    }

    d.leituraVazio.hidden = true;
    d.leituraCorpo.hidden = false;

    const { texto } = this._obterTextoPreparadoAtivo();
    if (!texto) {
      d.leituraCorpo.appendChild(
        criarEl("p", {
          className: "cw-meta-sub",
          text: `Nenhum parágrafo encontrado contendo "${d.leituraBusca.value.trim()}".`
        })
      );
      return;
    }

    if (this._modoResumoAtivo) {
      d.leituraCorpo.appendChild(
        criarEl("p", {
          className: "pdf-summary-banner",
          text: "Resumo extrativo offline: frases-chave selecionadas diretamente do trecho ativo, sem alterar a autoria original."
        })
      );
    }

    const paragrafos = texto
      .split(/\n{2,}/)
      .map((p) => p.replace(/\n+/g, " ").replace(/\s{2,}/g, " ").trim())
      .filter(Boolean);

    for (const par of paragrafos) {
      d.leituraCorpo.appendChild(criarEl("p", { className: "pdf-reading-p", text: par }));
    }
  }

  abrirLeitor(item) {
    this._revogarBlobUrl();
    this._pdfAtivo = item;
    this._blobUrlAtual = URL.createObjectURL(item.blob);

    const d = this._dom;
    d.painelLeitor.hidden = false;
    d.leitorTitulo.textContent = item.nome;
    d.leitorMeta.textContent = `${item.disciplina} · ${item.paginasEstimadas} pág. (estim.) · ${formatarTamanho(item.tamanho)}`;
    d.leituraBusca.value = "";
    this._prepararBlocosPdf(item);

    const temTexto = Boolean(item.textoExtraido && item.textoExtraido.trim().length >= 30);
    d.btnEnviarLacunas.disabled = !temTexto;

    const isMobile = ehDispositivoMovel();
    if (item.extracaoStatus === "ok") {
      d.avisoExtracao.textContent = isMobile
        ? "Modo Leitura Leve ativado automaticamente para celular. Use 'Abrir PDF original' se quiser ver as páginas originais."
        : "Texto extraído localmente: alterne entre Modo Leitura Leve e PDF Original, envie para Lacunas ou fiche qualquer página abaixo.";
    } else if (item.extracaoStatus === "parcial") {
      d.avisoExtracao.textContent =
        "Extração parcial (PDF com codificação complexa): confira o texto no Modo Leitura ou abra o PDF original.";
    } else {
      d.avisoExtracao.textContent =
        "Este PDF parece escaneado (imagem) ou protegido sem texto selecionável. Ele continua salvo offline — toque em 'Abrir PDF original' ou 'Baixar' para visualizar.";
    }

    // No celular, abre sempre no Modo Leitura Leve para evitar a caixa branca bloqueada do Chrome Android
    const modoInicial = isMobile ? "leitura" : "visual";
    this._aplicarModoLeitor(modoInicial);
    d.painelLeitor.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  fecharLeitor() {
    this._revogarBlobUrl();
    this._pdfAtivo = null;
    this._dom.iframe.removeAttribute("src");
    this._dom.leituraCorpo.replaceChildren();
    this._dom.painelLeitor.hidden = true;
  }

  _vincularEventos() {
    const d = this._dom;

    d.inputUpload.addEventListener("change", async (e) => {
      const files = [...(e.target.files || [])];
      e.target.value = "";
      if (files.length === 0) return;
      const disc = d.inputDisciplina.value.trim();
      for (const f of files) {
        await this.importarArquivoPDF(f, disc);
      }
    });

    d.btnModoLeitura.addEventListener("click", () => this._aplicarModoLeitor("leitura"));
    d.btnModoVisual.addEventListener("click", () => {
      this._aplicarModoLeitor("visual");
      if (ehDispositivoMovel()) {
        this._toast("Dica: navegadores de celular podem bloquear PDF embutido. Se ficar em branco, use 'Modo Leitura Leve' ou 'Abrir PDF original'.");
      }
    });

    d.leituraBusca.addEventListener("input", () => this._renderModoLeitura());

    d.btnUsarSelecao.addEventListener("click", () => {
      const sel = window.getSelection ? String(window.getSelection()).trim() : "";
      if (!sel) {
        this._toast("Selecione um trecho do texto acima primeiro para enviá-lo à citação.");
        return;
      }
      d.inputTrecho.value = sel;
      d.inputComentario.focus();
      this._toast("Trecho copiado para o campo de citação literal!");
    });

    d.btnFecharLeitor.addEventListener("click", () => this.fecharLeitor());

    d.btnAbrirNovaAba.addEventListener("click", () => {
      if (!this._blobUrlAtual) return;
      window.open(this._blobUrlAtual, "_blank", "noopener,noreferrer");
    });

    d.btnBaixar.addEventListener("click", () => {
      if (!this._pdfAtivo || !this._blobUrlAtual) return;
      const a = document.createElement("a");
      a.href = this._blobUrlAtual;
      a.download = this._pdfAtivo.nome;
      document.body.appendChild(a);
      a.click();
      a.remove();
    });

    d.selectBloco.addEventListener("change", () => {
      this._blocoSelecionado = d.selectBloco.value;
      this._renderModoLeitura();
    });

    d.btnResumo.addEventListener("click", () => {
      this._modoResumoAtivo = !this._modoResumoAtivo;
      d.btnResumo.setAttribute("aria-pressed", String(this._modoResumoAtivo));
      d.btnResumo.textContent = this._modoResumoAtivo ? "Ver texto integral do bloco" : "Resumo extrativo";
      this._renderModoLeitura();
    });

    d.btnCopiarBloco.addEventListener("click", async () => {
      const { texto } = this._obterTextoPreparadoAtivo();
      if (!texto) {
        this._toast("Não há texto disponível neste bloco para copiar.");
        return;
      }
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(texto);
          this._toast("Trecho copiado! Cole na sua IA junto com o Prompt Mestre do Guia.");
          return;
        }
      } catch {
        // Fallback abaixo
      }
      const ta = document.createElement("textarea");
      ta.value = texto;
      ta.setAttribute("readonly", "");
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        this._toast("Trecho copiado! Cole na sua IA junto com o Prompt Mestre do Guia.");
      } catch {
        this._toast("Não foi possível copiar automaticamente.");
      }
      ta.remove();
    });

    d.btnEnviarLacunas.addEventListener("click", () => {
      if (!this._pdfAtivo || !this._pdfAtivo.textoExtraido) {
        this._toast("Este PDF não possui texto extraível automaticamente.");
        return;
      }
      const { tituloSufixo, texto } = this._obterTextoPreparadoAtivo();
      if (!texto || texto.length < 30) {
        this._toast("Não há texto suficiente no bloco ou filtro atual para enviar.");
        return;
      }
      if (typeof this._onEnviarParaLacunas === "function") {
        this._onEnviarParaLacunas({
          titulo: `${this._pdfAtivo.nome.replace(/\.pdf$/i, "")}${tituloSufixo}`,
          disciplina: this._pdfAtivo.disciplina,
          fonte: this._pdfAtivo.nome,
          texto
        });
      }
    });

    d.formFichar.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!this._pdfAtivo) return;
      const pag = d.inputPagina.value.trim();
      const trecho = d.inputTrecho.value.trim();
      const com = d.inputComentario.value.trim();
      if (!trecho && !com) {
        this._toast("Informe uma citação ou um comentário para fichar.");
        return;
      }
      const ok = this._onFicharPagina({
        disciplina: this._pdfAtivo.disciplina,
        codigo: pag ? `p.${pag}` : "PDF",
        tema: this._pdfAtivo.nome.replace(/\.pdf$/i, ""),
        referencia: this._pdfAtivo.nome,
        localizacao: pag ? `p. ${pag}` : "Leitor PDF",
        citacao: trecho,
        texto: com || "Trecho fichado a partir da Biblioteca PDF."
      });
      if (ok) {
        d.formFichar.reset();
        this._toast("Página fichada na aba Apontamentos!");
      }
    });
  }

  _renderLista() {
    const d = this._dom;
    d.badgeCount.textContent = String(this._pdfs.length);
    d.listaPdfs.replaceChildren();
    d.vazioPdfs.hidden = this._pdfs.length > 0;

    for (const item of this._pdfs) {
      const btnLer = criarEl("button", {
        className: "btn btn-primary btn-sm",
        text: "Ler PDF",
        attrs: { type: "button" }
      });
      btnLer.addEventListener("click", () => this.abrirLeitor(item));

      const btnLac = criarEl("button", {
        className: "btn btn-secondary btn-sm",
        text: "Enviar p/ Lacunas",
        attrs: {
          type: "button",
          disabled: item.textoExtraido && item.textoExtraido.length >= 30 ? null : ""
        }
      });
      btnLac.addEventListener("click", () => {
        if (typeof this._onEnviarParaLacunas === "function") {
          this._onEnviarParaLacunas({
            titulo: item.nome.replace(/\.pdf$/i, ""),
            disciplina: item.disciplina,
            fonte: item.nome,
            texto: item.textoExtraido
          });
        }
      });

      const btnDel = criarEl("button", {
        className: "btn btn-ghost btn-sm",
        text: "Remover",
        attrs: { type: "button" }
      });
      btnDel.addEventListener("click", async () => {
        if (this._pdfAtivo && this._pdfAtivo.id === item.id) {
          this.fecharLeitor();
        }
        await excluirPDFDB(item.id);
        this._pdfs = this._pdfs.filter((x) => x.id !== item.id);
        this._renderLista();
        this._toast("PDF removido do aparelho.");
      });

      const statusLabel =
        item.extracaoStatus === "ok"
          ? "Texto extraível"
          : item.extracaoStatus === "parcial"
            ? "Texto parcial"
            : "Somente leitura";

      const card = criarEl("article", { className: "deck-card" }, [
        criarEl("div", {}, [
          criarEl("div", { className: "deck-meta" }, [
            criarEl("span", { className: "badge badge-discipline", text: item.disciplina }),
            criarEl("span", { className: "badge badge-period", text: `${item.paginasEstimadas} pág. · ${formatarTamanho(item.tamanho)}` }),
            criarEl("span", { className: "badge", text: statusLabel })
          ]),
          criarEl("h3", { className: "deck-title", text: item.nome })
        ]),
        criarEl("div", { className: "deck-actions" }, [btnLer, btnLac, btnDel])
      ]);
      d.listaPdfs.appendChild(card);
    }
  }
}
