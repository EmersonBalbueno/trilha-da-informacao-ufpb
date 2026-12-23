/**
 * Preparação Offline de Conteúdo (Diagnóstico de Extensão, Divisão em Blocos e Resumo Extrativo)
 * Executa 100% no navegador sem dependências externas ou envio de dados para servidores.
 */

const STOP_PREP = new Set([
  "A", "O", "AS", "OS", "UM", "UMA", "UNS", "UMAS", "DE", "DO", "DA", "DOS", "DAS",
  "EM", "NO", "NA", "NOS", "NAS", "POR", "PELO", "PELA", "PELOS", "PELAS", "PARA",
  "COM", "SEM", "SOB", "SOBRE", "ENTRE", "ATE", "APOS", "ANTES", "DEPOIS", "DESDE",
  "QUE", "QUAL", "QUAIS", "QUEM", "ONDE", "QUANDO", "COMO", "PORQUE", "POIS", "MAS",
  "POREM", "CONTUDO", "TODAVIA", "ENTRETANTO", "PORTANTO", "ASSIM", "TAMBEM", "AINDA",
  "JA", "NAO", "SIM", "NEM", "OU", "SE", "MAIS", "MENOS", "MUITO", "POUCO", "ESSE",
  "ESSA", "ESSES", "ESSAS", "ESTE", "ESTA", "ESTES", "ESTAS", "ISSO", "ISTO", "AQUILO",
  "AQUELE", "AQUELA", "SEU", "SUA", "SEUS", "SUAS", "MEU", "MINHA", "NOSSO", "NOSSA",
  "CADA", "TODO", "TODA", "TODOS", "TODAS", "OUTRO", "OUTRA", "OUTROS", "OUTRAS",
  "MESMO", "MESMA", "APENAS", "SOMENTE", "SENDO", "SIDO", "SER", "ESTAR", "TER",
  "HAVER", "FAZER", "PODER", "DEVER", "FOI", "FORAM", "ERA", "ERAM", "SAO", "ESTA",
  "ESTAO", "TEM", "TINHA", "PODE", "PODEM", "DEVE", "DEVEM", "FOR", "ALEM", "PAGINA"
]);

const ABREV_REGEX = /\b(?:p|pp|pg|pag|ex|vs|cap|art|inc|par|obs|fig|tab|vol|ed|n|nr|sr|sra|dr|dra|prof|etc|tel|ref)\.$/i;

function normWord(w) {
  return String(w || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

export function limparTextoExtraido(raw) {
  const linhas = String(raw || "").replace(/\r\n/g, "\n").split("\n");
  const limpas = [];
  for (const linha of linhas) {
    const t = linha.trim();
    if (!t) {
      limpas.push("");
      continue;
    }
    if (/^p[aá]gina\s+\d+(?:\s+de\s+\d+)?$/i.test(t)) continue;
    if (/^[-_=*•]{4,}$/.test(t)) continue;
    if (/^(?:site:\s*)?(?:https?:\/\/|www\.)\S+$/i.test(t)) continue;
    limpas.push(t);
  }
  return limpas
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function segmentarFrasesSeguras(texto) {
  const limpo = String(texto || "").replace(/\s+/g, " ").trim();
  if (!limpo) return [];

  const frases = [];
  let inicio = 0;
  let depthParen = 0;

  for (let i = 0; i < limpo.length; i += 1) {
    const ch = limpo[i];
    if (ch === "(" || ch === "[") depthParen += 1;
    else if (ch === ")" || ch === "]") depthParen = Math.max(0, depthParen - 1);

    if (depthParen === 0 && (ch === "." || ch === "!" || ch === "?")) {
      const next = limpo[i + 1] || "";
      const afterNext = limpo[i + 2] || "";
      const trechoAtual = limpo.slice(inicio, i + 1);

      if (ch === "." && ABREV_REGEX.test(trechoAtual)) continue;
      if (ch === "." && /\d/.test(limpo[i - 1] || "") && /\d/.test(next)) continue;

      if (!next || (/\s/.test(next) && (!afterNext || /[A-ZÁÀÂÃÉÊÍÓÔÕÚÜ0-9"“'‘(\[]/.test(afterNext)))) {
        const candidata = trechoAtual.trim();
        if (candidata.length > 0) frases.push(candidata);
        inicio = i + 1;
      }
    }
  }

  const resto = limpo.slice(inicio).trim();
  if (resto.length > 0) frases.push(resto);
  return frases;
}

export function analisarExtensaoTexto(texto, paginasInformadas = 0) {
  const limpo = String(texto || "").trim();
  const chars = limpo.length;
  const words = limpo ? (limpo.match(/[A-Za-zÀ-ÖØ-öø-ÿ0-9]+/g) || []).length : 0;
  const paragraphs = limpo ? limpo.split(/\n{2,}/).filter((p) => p.trim().length > 0).length : 0;
  const estPages = paginasInformadas > 0 ? paginasInformadas : Math.max(1, Math.round(words / 320));

  if (chars > 4500 || words > 700 || paginasInformadas > 15) {
    const blocosSugeridos = Math.max(2, Math.ceil(chars / 2800));
    return {
      chars,
      words,
      paragraphs,
      estPages,
      blocosSugeridos,
      nivel: "extenso",
      mensagem:
        `O conteúdo que você pretende enviar é extenso demais (${words.toLocaleString("pt-BR")} palavras · ~${estPages} pág.) para uma única sessão eficiente. Divida em blocos menores (sugestão: ~${blocosSugeridos} partes) ou gere um resumo extrativo para melhorar a qualidade das lacunas, cruzadas e revisões.`
    };
  }

  if (chars > 2800 || words > 430) {
    return {
      chars,
      words,
      paragraphs,
      estPages,
      blocosSugeridos: 2,
      nivel: "atencao",
      mensagem:
        `Texto médio-longo (${words.toLocaleString("pt-BR")} palavras). Funciona bem, mas dividir em 2 blocos ou criar um resumo extrativo deixa o estudo mais ágil.`
    };
  }

  return {
    chars,
    words,
    paragraphs,
    estPages,
    blocosSugeridos: 1,
    nivel: "ok",
    mensagem: `Extensão ideal para estudo ativo (${words.toLocaleString("pt-BR")} palavras).`
  };
}

export function dividirEmBlocos(texto, alvoChars = 2800) {
  const limpo = limparTextoExtraido(texto);
  if (!limpo) return [];
  if (limpo.length <= alvoChars * 1.15) {
    const words = (limpo.match(/[A-Za-zÀ-ÖØ-öø-ÿ0-9]+/g) || []).length;
    return [
      {
        indice: 1,
        total: 1,
        chars: limpo.length,
        words,
        previa: limpo.slice(0, 72).replace(/\s+/g, " "),
        texto: limpo
      }
    ];
  }

  const paragrafosBrutos = limpo
    .split(/\n{2,}/)
    .map((p) => p.replace(/\n+/g, " ").replace(/\s{2,}/g, " ").trim())
    .filter(Boolean);

  const unidades = [];
  for (const par of paragrafosBrutos) {
    if (par.length <= alvoChars) {
      unidades.push(par);
    } else {
      const frases = segmentarFrasesSeguras(par);
      let acc = "";
      for (const fr of frases) {
        if (acc && acc.length + fr.length + 1 > alvoChars) {
          unidades.push(acc.trim());
          acc = fr;
        } else {
          acc = acc ? `${acc} ${fr}` : fr;
        }
      }
      if (acc.trim()) unidades.push(acc.trim());
    }
  }

  const blocosTexto = [];
  let atual = "";
  for (const u of unidades) {
    if (atual && atual.length + u.length + 2 > alvoChars) {
      blocosTexto.push(atual.trim());
      atual = u;
    } else {
      atual = atual ? `${atual}\n\n${u}` : u;
    }
  }
  if (atual.trim()) blocosTexto.push(atual.trim());

  const total = blocosTexto.length;
  return blocosTexto.map((txt, idx) => {
    const words = (txt.match(/[A-Za-zÀ-ÖØ-öø-ÿ0-9]+/g) || []).length;
    const primeiraLinha = txt.split(/\n/)[0].replace(/\s+/g, " ").trim();
    const previa = primeiraLinha.length > 68 ? `${primeiraLinha.slice(0, 65)}...` : primeiraLinha;
    return {
      indice: idx + 1,
      total,
      chars: txt.length,
      words,
      previa,
      texto: txt
    };
  });
}

export function gerarResumoExtrativo(texto, maxFrases = 10) {
  const limpo = limparTextoExtraido(texto);
  if (!limpo) return { resumo: "", totalFrases: 0, selecionadas: 0 };

  const paragrafos = limpo
    .split(/\n{2,}/)
    .map((p) => p.replace(/\n+/g, " ").replace(/\s{2,}/g, " ").trim())
    .filter((p) => p.length >= 25);

  const frasesInfo = [];
  for (let pIdx = 0; pIdx < paragrafos.length; pIdx += 1) {
    const frases = segmentarFrasesSeguras(paragrafos[pIdx]);
    for (let fIdx = 0; fIdx < frases.length; fIdx += 1) {
      const fr = frases[fIdx];
      if (fr.length < 35 || fr.length > 420) continue;
      if (/^(?:exercitando|gabarito|quest[aã]o\s+\d+|assinale\s+a\s+alternativa)/i.test(fr)) continue;
      if (/^[A-E]\)\s/.test(fr)) continue;
      frasesInfo.push({
        ordem: frasesInfo.length,
        texto: fr,
        ehTopicoFrasal: fIdx === 0
      });
    }
  }

  if (frasesInfo.length === 0) {
    return { resumo: limpo.slice(0, 1600), totalFrases: 0, selecionadas: 0 };
  }

  const freq = new Map();
  for (const item of frasesInfo) {
    const tokens = item.texto.match(/[A-Za-zÀ-ÖØ-öø-ÿ]{4,}/g) || [];
    for (const tk of tokens) {
      const n = normWord(tk);
      if (n.length >= 4 && !STOP_PREP.has(n)) {
        freq.set(n, (freq.get(n) || 0) + 1);
      }
    }
  }

  const maxFreq = Math.max(1, ...freq.values());
  const marcadoresDef = /\b(é\s+(?:o|a|um|uma)|consiste\s+em|significa|define-se|caracteriza-se|divide-se|classifica-se|refere-se|corresponde|diferencia|chama-se|denomina-se)\b/i;

  const pontuadas = frasesInfo.map((item) => {
    const tokens = item.texto.match(/[A-Za-zÀ-ÖØ-öø-ÿ]{4,}/g) || [];
    const unicos = new Set();
    let soma = 0;
    for (const tk of tokens) {
      const n = normWord(tk);
      if (n.length >= 4 && !STOP_PREP.has(n) && !unicos.has(n)) {
        unicos.add(n);
        soma += (freq.get(n) || 0) / maxFreq;
      }
    }
    let score = unicos.size > 0 ? soma / Math.sqrt(unicos.size) : 0;
    if (item.ehTopicoFrasal) score += 0.35;
    if (marcadoresDef.test(item.texto)) score += 0.45;
    if (item.texto.length >= 65 && item.texto.length <= 240) score += 0.2;
    return { ...item, score };
  });

  const limite = Math.max(3, Math.min(maxFrases, Math.ceil(frasesInfo.length * 0.35)));
  const escolhidas = pontuadas
    .sort((a, b) => b.score - a.score)
    .slice(0, limite)
    .sort((a, b) => a.ordem - b.ordem);

  const blocos = [];
  for (let i = 0; i < escolhidas.length; i += 2) {
    blocos.push(
      escolhidas
        .slice(i, i + 2)
        .map((x) => x.texto)
        .join(" ")
    );
  }

  return {
    resumo: blocos.join("\n\n"),
    totalFrases: frasesInfo.length,
    selecionadas: escolhidas.length
  };
}
