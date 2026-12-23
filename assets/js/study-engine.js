/**
 * Motor puro de sessão de estudo (sem acesso ao DOM).
 * Estados de carta: "OCIOSA" | "FRENTE" | "AVALIACAO" | "RESPONDIDA" | "CONCLUIDA"
 */
export class StudyEngine {
  constructor({ onStateChange, onPersistCardProgress } = {}) {
    this._onStateChange = typeof onStateChange === "function" ? onStateChange : () => {};
    this._onPersistCardProgress = typeof onPersistCardProgress === "function" ? onPersistCardProgress : () => {};
    this._resetInterno();
  }

  _resetInterno() {
    this._baralho = null;
    this._modo = "quiz";
    this._somenteRevisao = false;
    this._embaralhar = false;
    this._progressoMapa = {};
    this._fila = [];
    this._indiceAtual = 0;
    this._estadoCarta = "OCIOSA";
    this._rodadaCarta = this._criarEstadoCartaLimpo();
    this._placar = { acertos: 0, erros: 0, comAjuda: 0, chutes: 0 };
  }

  _criarEstadoCartaLimpo() {
    return {
      ajudasUsadas: { dica: false, cinquenta: false, pista: false },
      alternativasEliminadas: [],
      alternativaEscolhida: null,
      confianca: null, // null | "chute" | "duvida" | "certeza"
      acertouRodada: null,
      versoVisivel: false
    };
  }

  _embaralharSemReposicao(lista) {
    const copia = [...lista];
    for (let i = copia.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
  }

  _obterProgressoCarta(cartaId) {
    const atual = this._progressoMapa[cartaId];
    return atual
      ? { ...atual }
      : {
          status: "nova",
          tentativas: 0,
          acertosSemAjuda: 0,
          emRevisao: false,
          ultimaRespostaEm: null
        };
  }

  _persistirCarta(cartaId, novoProgresso) {
    this._progressoMapa[cartaId] = { ...novoProgresso };
    this._onPersistCardProgress(this._baralho.baralho.id, cartaId, { ...novoProgresso });
  }

  _contarEmRevisao() {
    if (!this._baralho) return 0;
    return this._baralho.cartas.filter((c) => Boolean(this._progressoMapa[c.id]?.emRevisao)).length;
  }

  iniciarSessao({ baralho, modo = "quiz", somenteRevisao = false, embaralhar = false, progressoBaralho = {} }) {
    this._baralho = baralho;
    this._modo = modo === "flashcard" ? "flashcard" : "quiz";
    this._somenteRevisao = Boolean(somenteRevisao);
    this._embaralhar = Boolean(embaralhar);
    this._progressoMapa = structuredClone(progressoBaralho || {});
    this._placar = { acertos: 0, erros: 0, comAjuda: 0, chutes: 0 };

    const base = this._somenteRevisao
      ? baralho.cartas.filter((c) => Boolean(this._progressoMapa[c.id]?.emRevisao))
      : [...baralho.cartas];

    this._fila = this._embaralhar ? this._embaralharSemReposicao(base) : base;
    this._indiceAtual = 0;
    this._rodadaCarta = this._criarEstadoCartaLimpo();
    this._estadoCarta = this._fila.length > 0 ? "FRENTE" : "CONCLUIDA";

    this._emitir();
    return this.getSnapshot();
  }

  definirConfianca(nivel) {
    if (this._estadoCarta !== "FRENTE" && this._estadoCarta !== "AVALIACAO") return false;
    if (nivel !== null && !["chute", "duvida", "certeza"].includes(nivel)) return false;
    this._rodadaCarta.confianca = this._rodadaCarta.confianca === nivel ? null : nivel;
    this._emitir();
    return true;
  }

  usarAjuda(tipo) {
    if (this._estadoCarta !== "FRENTE") return false;
    if (!["dica", "cinquenta", "pista"].includes(tipo)) return false;
    if (tipo === "cinquenta" && this._modo !== "quiz") return false;
    if (this._rodadaCarta.ajudasUsadas[tipo]) return false;

    const carta = this._fila[this._indiceAtual];
    if (!carta) return false;

    this._rodadaCarta.ajudasUsadas[tipo] = true;

    if (tipo === "cinquenta") {
      const gabarito = carta.quiz.gabarito;
      const incorretas = ["A", "B", "C", "D"].filter((k) => k !== gabarito);
      const predefinidas = Array.isArray(carta.quiz.eliminarNo5050)
        ? carta.quiz.eliminarNo5050.filter((k) => incorretas.includes(k))
        : [];

      if (predefinidas.length >= 2) {
        this._rodadaCarta.alternativasEliminadas = predefinidas.slice(0, 2);
      } else {
        this._rodadaCarta.alternativasEliminadas = this._embaralharSemReposicao(incorretas).slice(0, 2);
      }
    }

    // Regra P1: acionar qualquer ajuda marca emRevisao = true e persiste imediatamente
    const prog = this._obterProgressoCarta(carta.id);
    prog.emRevisao = true;
    if (prog.status === "nova" || prog.status === "dominada") {
      prog.status = "revisar_ajuda";
    }
    this._persistirCarta(carta.id, prog);

    this._emitir();
    return true;
  }

  virarFlashcard() {
    if (this._modo !== "flashcard" || this._estadoCarta !== "FRENTE") return false;
    this._estadoCarta = "AVALIACAO";
    this._rodadaCarta.versoVisivel = true;
    this._emitir();
    return true;
  }

  responderQuiz(letra) {
    // Regra P0: trava imediata de input contra cliques duplicados
    if (this._modo !== "quiz" || this._estadoCarta !== "FRENTE") return false;
    if (!["A", "B", "C", "D"].includes(letra)) return false;
    if (this._rodadaCarta.alternativasEliminadas.includes(letra)) return false;

    const carta = this._fila[this._indiceAtual];
    if (!carta) return false;

    this._estadoCarta = "RESPONDIDA";

    const usouAjuda =
      this._rodadaCarta.ajudasUsadas.dica ||
      this._rodadaCarta.ajudasUsadas.cinquenta ||
      this._rodadaCarta.ajudasUsadas.pista;

    const foiChute = this._rodadaCarta.confianca === "chute";
    const acertou = letra === carta.quiz.gabarito;
    const prog = this._obterProgressoCarta(carta.id);
    prog.tentativas += 1;
    prog.ultimaRespostaEm = new Date().toISOString();

    // Regra P1 + Metacognição: sai da fila apenas se acertou sem ajuda e sem marcar "Chutei"
    if (acertou && !usouAjuda && !foiChute) {
      prog.acertosSemAjuda += 1;
      prog.emRevisao = false;
      prog.status = "dominada";
      this._placar.acertos += 1;
    } else if (acertou && foiChute && !usouAjuda) {
      prog.emRevisao = true;
      prog.status = "revisar_chute";
      this._placar.acertos += 1;
      this._placar.chutes += 1;
    } else if (acertou && usouAjuda) {
      prog.emRevisao = true;
      prog.status = "revisar_ajuda";
      this._placar.acertos += 1;
      this._placar.comAjuda += 1;
      if (foiChute) this._placar.chutes += 1;
    } else {
      prog.emRevisao = true;
      prog.status = "revisar_erro";
      this._placar.erros += 1;
      if (usouAjuda) this._placar.comAjuda += 1;
      if (foiChute) this._placar.chutes += 1;
    }

    this._persistirCarta(carta.id, prog);

    this._rodadaCarta.alternativaEscolhida = letra;
    this._rodadaCarta.acertouRodada = acertou;
    this._rodadaCarta.versoVisivel = true;

    this._emitir();
    return true;
  }

  avaliarFlashcard(acertouAutoavaliacao) {
    // Regra P0: trava imediata de input contra cliques duplicados
    if (this._modo !== "flashcard" || this._estadoCarta !== "AVALIACAO") return false;

    const carta = this._fila[this._indiceAtual];
    if (!carta) return false;

    this._estadoCarta = "RESPONDIDA";

    const usouAjuda =
      this._rodadaCarta.ajudasUsadas.dica ||
      this._rodadaCarta.ajudasUsadas.pista;

    const foiChute = this._rodadaCarta.confianca === "chute";
    const acertou = Boolean(acertouAutoavaliacao);
    const prog = this._obterProgressoCarta(carta.id);
    prog.tentativas += 1;
    prog.ultimaRespostaEm = new Date().toISOString();

    if (acertou && !usouAjuda && !foiChute) {
      prog.acertosSemAjuda += 1;
      prog.emRevisao = false;
      prog.status = "dominada";
      this._placar.acertos += 1;
    } else if (acertou && foiChute && !usouAjuda) {
      prog.emRevisao = true;
      prog.status = "revisar_chute";
      this._placar.acertos += 1;
      this._placar.chutes += 1;
    } else if (acertou && usouAjuda) {
      prog.emRevisao = true;
      prog.status = "revisar_ajuda";
      this._placar.acertos += 1;
      this._placar.comAjuda += 1;
      if (foiChute) this._placar.chutes += 1;
    } else {
      prog.emRevisao = true;
      prog.status = "revisar_erro";
      this._placar.erros += 1;
      if (usouAjuda) this._placar.comAjuda += 1;
      if (foiChute) this._placar.chutes += 1;
    }

    this._persistirCarta(carta.id, prog);

    this._rodadaCarta.acertouRodada = acertou;
    this._rodadaCarta.versoVisivel = true;

    this._emitir();
    return true;
  }

  proximaCarta() {
    if (this._estadoCarta !== "RESPONDIDA") return false;
    this._indiceAtual += 1;
    this._rodadaCarta = this._criarEstadoCartaLimpo();
    this._estadoCarta = this._indiceAtual < this._fila.length ? "FRENTE" : "CONCLUIDA";
    this._emitir();
    return true;
  }

  destruir() {
    this._resetInterno();
  }

  getSnapshot() {
    const cartaAtual = this._fila[this._indiceAtual] || null;
    const progressoAtual = cartaAtual ? this._obterProgressoCarta(cartaAtual.id) : null;
    return {
      baralho: this._baralho ? this._baralho.baralho : null,
      modo: this._modo,
      somenteRevisao: this._somenteRevisao,
      embaralhar: this._embaralhar,
      estadoCarta: this._estadoCarta,
      indiceAtual: this._indiceAtual,
      totalFila: this._fila.length,
      totalEmRevisao: this._contarEmRevisao(),
      cartaAtual,
      progressoAtual,
      rodadaCarta: structuredClone(this._rodadaCarta),
      placar: { ...this._placar }
    };
  }

  _emitir() {
    this._onStateChange(this.getSnapshot());
  }
}
