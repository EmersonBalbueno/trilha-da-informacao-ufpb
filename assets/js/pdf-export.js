/**
 * Gerador nativo de arquivos PDF 1.4 (100% offline, zero dependências externas).
 * Suporta integralmente acentuação em português (WinAnsiEncoding), quebra automática de linha,
 * cabeçalho editorial metálico e paginação A4 com rodapé.
 */

const WINANSI_EXT = new Map([
  [0x20AC, 0x80], [0x201A, 0x82], [0x0192, 0x83], [0x201E, 0x84], [0x2026, 0x85],
  [0x2020, 0x86], [0x2021, 0x87], [0x02C6, 0x88], [0x2030, 0x89], [0x0160, 0x8A],
  [0x2039, 0x8B], [0x0152, 0x8C], [0x017D, 0x8E], [0x2018, 0x91], [0x2019, 0x92],
  [0x201C, 0x93], [0x201D, 0x94], [0x2022, 0x95], [0x2013, 0x96], [0x2014, 0x97],
  [0x02DC, 0x98], [0x2122, 0x99], [0x0161, 0x9A], [0x203A, 0x9B], [0x0153, 0x9C],
  [0x017E, 0x9E], [0x0178, 0x9F]
]);

function sanitizarSimbolos(texto) {
  return String(texto || "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/✓|✔/g, "[OK]")
    .replace(/✕|✖|✗/g, "[X]")
    .replace(/◆|◈|✦/g, "*")
    .replace(/→/g, "->")
    .replace(/←/g, "<-")
    .replace(/⚠/g, "[!]")
    .replace(/○/g, "( )")
    .replace(/[\u200B-\u200D\uFEFF]/g, "");
}

function codificarWinAnsiEscapado(texto) {
  const limpo = sanitizarSimbolos(texto);
  let out = "";
  for (let i = 0; i < limpo.length; i += 1) {
    const cp = limpo.codePointAt(i);
    if (cp > 0xFFFF) i += 1;
    let byte = 0x3F; // '?'
    if ((cp >= 0x20 && cp <= 0x7E) || (cp >= 0xA0 && cp <= 0xFF)) {
      byte = cp;
    } else if (WINANSI_EXT.has(cp)) {
      byte = WINANSI_EXT.get(cp);
    } else if (cp === 0x09) {
      out += "    ";
      continue;
    }
    if (byte === 0x28 || byte === 0x29 || byte === 0x5C) {
      out += "\\" + String.fromCharCode(byte);
    } else if (byte < 0x20 || byte > 0x7E) {
      out += "\\" + byte.toString(8).padStart(3, "0");
    } else {
      out += String.fromCharCode(byte);
    }
  }
  return out;
}

function quebrarLinhas(texto, maxChars) {
  const paragrafos = sanitizarSimbolos(texto).split("\n");
  const resultado = [];
  for (const par of paragrafos) {
    const p = par.trim();
    if (!p) {
      resultado.push("");
      continue;
    }
    const palavras = p.split(/\s+/);
    let atual = "";
    for (const pal of palavras) {
      if (!atual) {
        if (pal.length <= maxChars) {
          atual = pal;
        } else {
          for (let j = 0; j < pal.length; j += maxChars) {
            const pedaco = pal.slice(j, j + maxChars);
            if (j + maxChars < pal.length) resultado.push(pedaco);
            else atual = pedaco;
          }
        }
      } else if (atual.length + 1 + pal.length <= maxChars) {
        atual += " " + pal;
      } else {
        resultado.push(atual);
        if (pal.length <= maxChars) {
          atual = pal;
        } else {
          atual = "";
          for (let j = 0; j < pal.length; j += maxChars) {
            const pedaco = pal.slice(j, j + maxChars);
            if (j + maxChars < pal.length) resultado.push(pedaco);
            else atual = pedaco;
          }
        }
      }
    }
    if (atual) resultado.push(atual);
  }
  return resultado;
}

class SimplePDFBuilder {
  constructor({ titulo, subtitulo = "" }) {
    this._width = 595.28;
    this._height = 841.89;
    this._marginX = 50;
    this._topY = 790;
    this._bottomY = 58;
    this._pages = [];
    this._cmds = [];
    this._y = this._topY;
    this._titulo = titulo || "Caderno de Estudo";
    this._subtitulo = subtitulo || "";
    this._novaPagina(true);
  }

  _novaPagina(comBanner = false) {
    if (this._cmds.length > 0) {
      this._pages.push(this._cmds);
    }
    this._cmds = [];
    this._y = this._topY;

    if (comBanner) {
      const boxW = this._width - this._marginX * 2;
      const tituloLinhas = quebrarLinhas(this._titulo, 54).slice(0, 2);
      const subLinhas = this._subtitulo ? quebrarLinhas(this._subtitulo, 76).slice(0, 2) : [];
      const bannerH = 26 + tituloLinhas.length * 18 + subLinhas.length * 13;
      const boxY = this._height - 40 - bannerH;

      // Fundo grafite-petróleo metálico + filete dourado
      this._cmds.push(`0.09 0.16 0.22 rg ${this._marginX} ${boxY.toFixed(2)} ${boxW.toFixed(2)} ${bannerH.toFixed(2)} re f`);
      this._cmds.push(`0.86 0.65 0.20 rg ${this._marginX} ${(boxY - 3).toFixed(2)} ${boxW.toFixed(2)} 3 re f`);
      this._cmds.push(`0.76 0.35 0.18 rg ${this._marginX} ${(boxY - 5).toFixed(2)} ${(boxW * 0.35).toFixed(2)} 2 re f`);

      let ty = boxY + bannerH - 22;
      for (const ln of tituloLinhas) {
        this._cmds.push(`BT /F2 14 Tf 1 1 1 rg ${(this._marginX + 14).toFixed(2)} ${ty.toFixed(2)} Td (${codificarWinAnsiEscapado(ln)}) Tj ET`);
        ty -= 18;
      }
      for (const sln of subLinhas) {
        this._cmds.push(`BT /F1 9.5 Tf 0.84 0.90 0.95 rg ${(this._marginX + 14).toFixed(2)} ${ty.toFixed(2)} Td (${codificarWinAnsiEscapado(sln)}) Tj ET`);
        ty -= 13;
      }
      this._y = boxY - 22;
    } else {
      // Filete discreto no topo das páginas seguintes
      const boxW = this._width - this._marginX * 2;
      this._cmds.push(`0.86 0.65 0.20 rg ${this._marginX} 808 ${boxW.toFixed(2)} 1.2 re f`);
      const curto = this._titulo.length > 78 ? this._titulo.slice(0, 75) + "..." : this._titulo;
      this._cmds.push(`BT /F1 8.5 Tf 0.36 0.42 0.48 rg ${this._marginX} 814 Td (${codificarWinAnsiEscapado(curto)}) Tj ET`);
      this._y = 788;
    }
  }

  _garantirEspaco(alturaNecessaria) {
    if (this._y - alturaNecessaria < this._bottomY) {
      this._novaPagina(false);
    }
  }

  espaco(pts = 8) {
    this._y -= pts;
    if (this._y < this._bottomY) {
      this._novaPagina(false);
    }
  }

  linhaDivisoria() {
    this._garantirEspaco(14);
    const w = this._width - this._marginX * 2;
    this._cmds.push(`0.78 0.83 0.88 rg ${this._marginX} ${(this._y - 3).toFixed(2)} ${w.toFixed(2)} 0.8 re f`);
    this._y -= 12;
  }

  secao(titulo) {
    const linhas = quebrarLinhas(titulo, 68);
    this._garantirEspaco(linhas.length * 16 + 14);
    this._y -= 6;
    const w = this._width - this._marginX * 2;
    this._cmds.push(`0.92 0.95 0.97 rg ${this._marginX} ${(this._y - linhas.length * 15 - 4).toFixed(2)} ${w.toFixed(2)} ${(linhas.length * 15 + 8).toFixed(2)} re f`);
    this._cmds.push(`0.76 0.35 0.18 rg ${this._marginX} ${(this._y - linhas.length * 15 - 4).toFixed(2)} 3.5 ${(linhas.length * 15 + 8).toFixed(2)} re f`);
    for (const ln of linhas) {
      this._y -= 14;
      this._cmds.push(`BT /F2 11.5 Tf 0.06 0.27 0.41 rg ${(this._marginX + 10).toFixed(2)} ${this._y.toFixed(2)} Td (${codificarWinAnsiEscapado(ln)}) Tj ET`);
    }
    this._y -= 10;
  }

  paragrafo(texto, { fonte = "F1", tamanho = 10.5, cor = "0.10 0.14 0.18", recuo = 0, entrelinha = 14.5 } = {}) {
    const maxChars = Math.max(32, Math.floor((this._width - this._marginX * 2 - recuo) / (tamanho * 0.52)));
    const linhas = quebrarLinhas(texto, maxChars);
    for (const ln of linhas) {
      if (ln === "") {
        this.espaco(7);
        continue;
      }
      this._garantirEspaco(entrelinha + 2);
      this._y -= entrelinha;
      this._cmds.push(`BT /${fonte} ${tamanho} Tf ${cor} rg ${(this._marginX + recuo).toFixed(2)} ${this._y.toFixed(2)} Td (${codificarWinAnsiEscapado(ln)}) Tj ET`);
    }
    this._y -= 4;
  }

  citacao(texto, rotulo = "") {
    if (rotulo) {
      this.paragrafo(rotulo, { fonte: "F2", tamanho: 9, cor: "0.52 0.28 0.08", recuo: 12, entrelinha: 12.5 });
    }
    const maxChars = 76;
    const linhas = quebrarLinhas(texto, maxChars);
    for (const ln of linhas) {
      if (ln === "") {
        this.espaco(5);
        continue;
      }
      this._garantirEspaco(15);
      this._y -= 13.5;
      this._cmds.push(`0.86 0.65 0.20 rg ${(this._marginX + 8).toFixed(2)} ${(this._y - 2).toFixed(2)} 2.2 13 re f`);
      this._cmds.push(`BT /F3 9.8 Tf 0.18 0.24 0.30 rg ${(this._marginX + 17).toFixed(2)} ${this._y.toFixed(2)} Td (${codificarWinAnsiEscapado(ln)}) Tj ET`);
    }
    this._y -= 6;
  }

  gerarUint8Array() {
    if (this._cmds.length > 0) {
      this._pages.push(this._cmds);
      this._cmds = [];
    }

    const totalPages = this._pages.length;
    const dataBR = new Date().toLocaleDateString("pt-BR");

    // Adiciona rodapé com numeração em todas as páginas
    const pageStreams = this._pages.map((cmds, idx) => {
      const footer = `Caderno de Estudo (Offline-First) — Exportado em ${dataBR} — Página ${idx + 1} de ${totalPages}`;
      const w = this._width - this._marginX * 2;
      const all = [
        ...cmds,
        `0.82 0.86 0.90 rg ${this._marginX} 42 ${w.toFixed(2)} 0.7 re f`,
        `BT /F1 8.5 Tf 0.40 0.46 0.52 rg ${this._marginX} 30 Td (${codificarWinAnsiEscapado(footer)}) Tj ET`
      ];
      return all.join("\n");
    });

    // Objetos PDF: 1=Catalog, 2=Pages, 3=F1(Helvetica), 4=F2(Bold), 5=F3(Oblique), depois pares (Page, Content)
    const objs = [];
    const pageObjNums = [];
    for (let i = 0; i < totalPages; i += 1) {
      pageObjNums.push(6 + i * 2);
    }

    objs.push(`1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`);
    objs.push(`2 0 obj\n<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(" ")}] /Count ${totalPages} >>\nendobj\n`);
    objs.push(`3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n`);
    objs.push(`4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n`);
    objs.push(`5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>\nendobj\n`);

    for (let i = 0; i < totalPages; i += 1) {
      const pageNum = 6 + i * 2;
      const contentNum = pageNum + 1;
      const stream = pageStreams[i];
      objs.push(
        `${pageNum} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${this._width} ${this._height}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents ${contentNum} 0 R >>\nendobj\n`
      );
      objs.push(
        `${contentNum} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`
      );
    }

    const header = "%PDF-1.4\n%CE\n";
    let body = header;
    const offsets = [0];
    for (const obj of objs) {
      offsets.push(body.length);
      body += obj;
    }

    const xrefStart = body.length;
    body += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i < offsets.length; i += 1) {
      body += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
    }
    body += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

    const bytes = new Uint8Array(body.length);
    for (let i = 0; i < body.length; i += 1) {
      bytes[i] = body.charCodeAt(i) & 0xFF;
    }
    return bytes;
  }
}

function dispararDownloadPDF(bytes, nomeArquivo) {
  const blob = new Blob([bytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nomeArquivo.endsWith(".pdf") ? nomeArquivo : `${nomeArquivo}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function slugSeguro(texto) {
  return String(texto || "documento")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "documento";
}

function dataISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function exportarApontamentosPDF(notas) {
  if (!Array.isArray(notas) || notas.length === 0) return false;
  const pdf = new SimplePDFBuilder({
    titulo: "Caderno de Apontamentos & Fichamento",
    subtitulo: `${notas.length} registro(s) exportado(s) do Caderno de Estudo`
  });

  const tipoMap = { apontamento: "Apontamento", fichamento: "Fichamento", resumo: "Resumo" };
  for (const n of notas) {
    pdf.secao(`${n.titulo} [${tipoMap[n.tipo] || n.tipo}]`);
    const meta = [
      n.disciplina ? `Disciplina: ${n.disciplina}` : "",
      n.referencia || n.pagina ? `Fonte: ${[n.referencia, n.pagina].filter(Boolean).join(" · ")}` : "",
      n.tags?.length ? `Tags: ${n.tags.join(", ")}` : ""
    ].filter(Boolean).join("  |  ");
    if (meta) pdf.paragrafo(meta, { fonte: "F2", tamanho: 9, cor: "0.35 0.42 0.48" });
    if (n.citacao) pdf.citacao(`“${n.citacao}”`, "Citação literal:");
    pdf.paragrafo(n.conteudo || "");
    pdf.espaco(4);
  }

  dispararDownloadPDF(pdf.gerarUint8Array(), `apontamentos-caderno-${dataISO()}.pdf`);
  return true;
}

export function exportarLacunasPDF(textoItem, parsed) {
  if (!textoItem || !parsed) return false;
  const pdf = new SimplePDFBuilder({
    titulo: `Complete as Lacunas — ${textoItem.titulo}`,
    subtitulo: [textoItem.disciplina, textoItem.fonte, `${parsed.lacunas.length} lacunas`].filter(Boolean).join(" · ")
  });

  pdf.secao("1. Texto para Estudo (Preencha as Lacunas)");
  let textoComEspacos = "";
  for (const seg of parsed.segmentos) {
    if (seg.tipo === "texto") {
      textoComEspacos += seg.valor;
    } else {
      const n = seg.lacuna.numero;
      const tracos = "_".repeat(Math.min(18, Math.max(6, seg.lacuna.resposta.length)));
      textoComEspacos += `[${n}] ${tracos} (${seg.lacuna.resposta.length}l)`;
    }
  }
  pdf.paragrafo(textoComEspacos, { tamanho: 10.5, entrelinha: 16 });

  pdf.espaco(6);
  pdf.secao("2. Banco de Dicas por Lacuna");
  for (const lac of parsed.lacunas) {
    const dicasTxt = lac.dicas && lac.dicas.length > 0
      ? lac.dicas.join(" | ")
      : "Use o contexto da frase para recordar o conceito.";
    pdf.paragrafo(`Lacuna #${lac.numero} (${lac.resposta.length} caracteres): ${dicasTxt}`, { tamanho: 9.5, entrelinha: 13.5 });
  }

  pdf.espaco(6);
  pdf.linhaDivisoria();
  pdf.secao("3. Gabarito para Conferência");
  const gabLinha = parsed.lacunas.map((l) => `(${l.numero}) ${l.resposta}`).join("   ·   ");
  pdf.paragrafo(gabLinha, { fonte: "F2", tamanho: 10, cor: "0.06 0.36 0.22" });

  dispararDownloadPDF(pdf.gerarUint8Array(), `lacunas-${slugSeguro(textoItem.titulo)}.pdf`);
  return true;
}

export function exportarBaralhoPDF(deckData) {
  if (!deckData || !deckData.baralho || !Array.isArray(deckData.cartas)) return false;
  const b = deckData.baralho;
  const pdf = new SimplePDFBuilder({
    titulo: b.titulo,
    subtitulo: `${b.disciplina} · ${b.periodo} · ${b.prova} · ${deckData.cartas.length} cartas`
  });

  if (b.artigoBase?.referencia) {
    pdf.paragrafo(`Referência-base: ${b.artigoBase.referencia}`, { fonte: "F2", tamanho: 9.5, cor: "0.30 0.36 0.42" });
    pdf.espaco(4);
  }

  const diffMap = { facil: "Fácil", media: "Média", dificil: "Difícil", branca: "Carta Branca" };
  for (const c of deckData.cartas) {
    pdf.secao(`${c.codigo} — ${c.tema} (${diffMap[c.dificuldade] || c.dificuldade})`);
    pdf.paragrafo(c.enunciado, { fonte: "F2", tamanho: 10.5 });
    for (const letra of ["A", "B", "C", "D"]) {
      if (c.quiz?.alternativas?.[letra]) {
        pdf.paragrafo(`${letra}) ${c.quiz.alternativas[letra]}`, { tamanho: 9.8, recuo: 10, entrelinha: 13.5 });
      }
    }
    pdf.paragrafo(`Gabarito: ${c.quiz?.gabarito || "-"} — ${c.verso?.justificativaCorreta || ""}`, {
      fonte: "F2",
      tamanho: 9.5,
      cor: "0.06 0.36 0.22",
      entrelinha: 13.5
    });
    const fa = c.verso?.fonteArtigo || {};
    if (fa.trechoOriginal) {
      const selo = fa.tipoTrecho === "sintese_fiel" ? "Vide Verso (Síntese referencial):" : "Vide Verso (Transcrição literal):";
      pdf.citacao(fa.tipoTrecho === "sintese_fiel" ? fa.trechoOriginal : `“${fa.trechoOriginal}”`, selo);
    }
    const loc = [fa.referencia, fa.localizacao].filter(Boolean).join(" · ");
    if (loc) pdf.paragrafo(`Fonte: ${loc}`, { fonte: "F3", tamanho: 8.8, cor: "0.45 0.30 0.10" });
    pdf.espaco(4);
  }

  dispararDownloadPDF(pdf.gerarUint8Array(), `baralho-${slugSeguro(b.id || b.titulo)}.pdf`);
  return true;
}

export function exportarSimuladoPDF(resultado) {
  if (!resultado || !Array.isArray(resultado.itens)) return false;
  const pdf = new SimplePDFBuilder({
    titulo: `Boletim de Simulado — Aproveitamento: ${resultado.pct}%`,
    subtitulo: `${resultado.acertos} acerto(s) · ${resultado.erros} erro(s) · ${resultado.emBranco} em branco · Total: ${resultado.total} questões`
  });

  pdf.secao("Revisão Comentada Questão a Questão");
  resultado.itens.forEach((it, idx) => {
    const c = it.carta;
    const st = it.acertou ? "[OK] Acertou" : it.escolha ? `[X] Marcou ${it.escolha} (Gabarito: ${it.gab})` : `[ ] Em branco (Gabarito: ${it.gab})`;
    pdf.paragrafo(`Q${idx + 1} · ${it.disciplina} (${c.codigo}) — ${st}`, {
      fonte: "F2",
      tamanho: 10,
      cor: it.acertou ? "0.06 0.36 0.22" : "0.58 0.10 0.16"
    });
    pdf.paragrafo(c.enunciado, { tamanho: 9.8 });
    pdf.paragrafo(`Resposta correta (${it.gab}): ${c.quiz.alternativas[it.gab]}`, { fonte: "F2", tamanho: 9.5, recuo: 8 });
    if (c.verso?.justificativaCorreta) {
      pdf.paragrafo(c.verso.justificativaCorreta, { tamanho: 9.3, recuo: 8 });
    }
    const fa = c.verso?.fonteArtigo || {};
    if (fa.trechoOriginal) {
      pdf.citacao(`“${fa.trechoOriginal}”`, `Vide Verso (${[fa.referencia, fa.localizacao].filter(Boolean).join(" · ")}):`);
    }
    pdf.linhaDivisoria();
  });

  dispararDownloadPDF(pdf.gerarUint8Array(), `boletim-simulado-${dataISO()}.pdf`);
  return true;
}
