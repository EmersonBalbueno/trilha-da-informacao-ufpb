import { exportarSimuladoPDF } from "./pdf-export.js";
import { getDeckProgress, saveCardProgress } from "./storage.js";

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

function embaralhar(lista) {
  const arr = [...lista];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function formatarMinSeg(seg) {
  const s = Math.max(0, Math.floor(seg));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

export class ExamModule {
  constructor({ mostrarToast, a11y, getCatalogo, carregarBaralhoCompleto, onProgressoAtualizado, onAgendarRevisao }) {
    this._toast = mostrarToast;
    this._a11y = a11y;
    this._getCatalogo = getCatalogo;
    this._carregarBaralhoCompleto = carregarBaralhoCompleto;
    this._onProgressoAtualizado = onProgressoAtualizado;
    this._onAgendarRevisao = onAgendarRevisao;

    this._estado = "CONFIG"; // "CONFIG" | "ATIVO" | "RESULTADO"
    this._questoes = []; // [{ deckId, deckTitulo, disciplina, carta }]
    this._respostas = {}; // idx -> "A"|"B"|"C"|"D"
    this._indice = 0;
    this._limiteSeg = 0;
    this._restanteSeg = 0;
    this._decorridoSeg = 0;
    this._timerId = null;
    this._ultimoResultado = null;

    this._dom = {
      painelConfig: document.getElementById("sim-painel-config"),
      painelAtivo: document.getElementById("sim-painel-ativo"),
      painelResultado: document.getElementById("sim-painel-resultado"),

      listaBaralhos: document.getElementById("sim-lista-baralhos"),
      selectQtd: document.getElementById("sim-select-qtd"),
      selectTempo: document.getElementById("sim-select-tempo"),
      btnIniciar: document.getElementById("btn-sim-iniciar"),

      relogio: document.getElementById("sim-relogio"),
      progressoLabel: document.getElementById("sim-progresso-label"),
      barraProgresso: document.getElementById("sim-barra-progresso"),
      navegador: document.getElementById("sim-navegador"),
      questaoMeta: document.getElementById("sim-questao-meta"),
      questaoEnunciado: document.getElementById("sim-questao-enunciado"),
      questaoOpcoes: document.getElementById("sim-questao-opcoes"),
      btnAnterior: document.getElementById("btn-sim-anterior"),
      btnProxima: document.getElementById("btn-sim-proxima"),
      btnEntregar: document.getElementById("btn-sim-entregar"),
      btnCancelar: document.getElementById("btn-sim-cancelar"),

      resumoHeadline: document.getElementById("sim-resumo-headline"),
      resumoStats: document.getElementById("sim-resumo-stats"),
      boletimDisciplinas: document.getElementById("sim-boletim-disciplinas"),
      revisaoLista: document.getElementById("sim-revisao-lista"),
      btnEnviarErros: document.getElementById("btn-sim-enviar-erros"),
      btnAgendarRev: document.getElementById("btn-sim-agendar-rev"),
      btnExportarPdf: document.getElementById("btn-sim-exportar-pdf"),
      btnNovoSimulado: document.getElementById("btn-sim-novo")
    };

    this._vincularEventos();
  }

  atualizarListaBaralhos() {
    const cat = this._getCatalogo();
    const box = this._dom.listaBaralhos;
    const marcadosAntes = new Set(
      [...box.querySelectorAll('input[type="checkbox"]:checked')].map((el) => el.value)
    );
    box.replaceChildren();

    if (cat.length === 0) {
      box.appendChild(criarEl("p", { className: "cw-meta-sub", text: "Nenhum baralho disponível na Estante." }));
      return;
    }

    cat.forEach((item, idx) => {
      const idDom = `sim-chk-${item.id}`;
      const checked = marcadosAntes.size > 0 ? marcadosAntes.has(item.id) : idx < 2;
      const inp = criarEl("input", {
        attrs: { type: "checkbox", id: idDom, value: item.id }
      });
      inp.checked = checked;

      const label = criarEl("label", { className: "sim-deck-item", attrs: { for: idDom } }, [
        inp,
        criarEl("div", { className: "sim-deck-copy" }, [
          criarEl("strong", { text: item.titulo }),
          criarEl("span", { className: "cw-meta-sub", text: `${item.disciplina} · ${item.totalCartas} cartas` })
        ])
      ]);
      box.appendChild(label);
    });
  }

  selecionarBaralhos(idsSelecionados) {
    this.atualizarListaBaralhos();
    const alvo = new Set(Array.isArray(idsSelecionados) ? idsSelecionados : []);
    const checks = this._dom.listaBaralhos.querySelectorAll('input[type="checkbox"]');
    for (const chk of checks) {
      chk.checked = alvo.has(chk.value);
    }
    this._mostrarEstado("config");
  }

  pararTimerSeAtivo() {
    if (this._timerId !== null) {
      window.clearInterval(this._timerId);
      this._timerId = null;
    }
  }

  _vincularEventos() {
    const d = this._dom;

    d.btnIniciar.addEventListener("click", () => this._iniciarSimulado());
    d.btnAnterior.addEventListener("click", () => {
      if (this._indice > 0) {
        this._indice -= 1;
        this._renderQuestaoAtiva();
      }
    });
    d.btnProxima.addEventListener("click", () => {
      if (this._indice < this._questoes.length - 1) {
        this._indice += 1;
        this._renderQuestaoAtiva();
      }
    });
    d.btnEntregar.addEventListener("click", () => this._finalizarSimulado(false));
    d.btnCancelar.addEventListener("click", () => {
      this.pararTimerSeAtivo();
      this._mostrarEstado("CONFIG");
      this._toast("Simulado encerrado sem salvar boletim.");
    });

    d.btnEnviarErros.addEventListener("click", () => this._enviarErrosParaFilaRevisao());
    d.btnAgendarRev.addEventListener("click", () => {
      if (!this._ultimoResultado || typeof this._onAgendarRevisao !== "function") return;
      const discs = [...new Set(this._ultimoResultado.itens.map((x) => x.disciplina))].join(", ");
      const n = this._onAgendarRevisao({
        titulo: `Revisão pós-Simulado (${this._ultimoResultado.pct}%)`,
        disciplina: discs
      });
      this._toast(
        n > 0
          ? `${n} revisão(ões) espaçada(s) (D+1, D+3, D+7) adicionada(s) à Agenda!`
          : "Revisões já agendadas para estas datas."
      );
    });
    d.btnExportarPdf.addEventListener("click", () => {
      if (!this._ultimoResultado) return;
      if (exportarSimuladoPDF(this._ultimoResultado)) {
        this._toast("Boletim do simulado exportado em PDF (.pdf)!");
      }
    });

    d.btnNovoSimulado.addEventListener("click", () => {
      this._mostrarEstado("CONFIG");
      this.atualizarListaBaralhos();
    });
  }

  _mostrarEstado(estado) {
    this._estado = estado;
    this._dom.painelConfig.hidden = estado !== "CONFIG";
    this._dom.painelAtivo.hidden = estado !== "ATIVO";
    this._dom.painelResultado.hidden = estado !== "RESULTADO";
  }

  async _iniciarSimulado() {
    const selecionados = [
      ...this._dom.listaBaralhos.querySelectorAll('input[type="checkbox"]:checked')
    ].map((el) => el.value);

    if (selecionados.length === 0) {
      this._toast("Marque pelo menos 1 baralho para montar o simulado.");
      return;
    }

    const pool = [];
    for (const id of selecionados) {
      const deckData = await this._carregarBaralhoCompleto(id);
      if (!deckData || !Array.isArray(deckData.cartas)) continue;
      for (const carta of deckData.cartas) {
        pool.push({
          deckId: deckData.baralho.id,
          deckTitulo: deckData.baralho.titulo,
          disciplina: deckData.baralho.disciplina,
          carta
        });
      }
    }

    if (pool.length === 0) {
      this._toast("Não foi possível carregar questões dos baralhos selecionados.");
      return;
    }

    const qtdSel = Number(this._dom.selectQtd.value) || 0;
    const embaralhadas = embaralhar(pool);
    this._questoes = qtdSel > 0 ? embaralhadas.slice(0, Math.min(qtdSel, embaralhadas.length)) : embaralhadas;
    this._respostas = {};
    this._indice = 0;

    const minLimite = Number(this._dom.selectTempo.value) || 0;
    this._limiteSeg = minLimite * 60;
    this._restanteSeg = this._limiteSeg;
    this._decorridoSeg = 0;

    this.pararTimerSeAtivo();
    this._atualizarRelogio();
    this._timerId = window.setInterval(() => {
      this._decorridoSeg += 1;
      if (this._limiteSeg > 0) {
        this._restanteSeg -= 1;
        this._atualizarRelogio();
        if (this._restanteSeg <= 0) {
          this._finalizarSimulado(true);
        }
      } else {
        this._atualizarRelogio();
      }
    }, 1000);

    this._mostrarEstado("ATIVO");
    this._renderQuestaoAtiva();
    this._toast(`Simulado iniciado com ${this._questoes.length} questões. Boa prova!`);
  }

  _atualizarRelogio() {
    if (this._limiteSeg > 0) {
      this._dom.relogio.textContent = `Tempo restante: ${formatarMinSeg(this._restanteSeg)}`;
    } else {
      this._dom.relogio.textContent = `Tempo decorrido: ${formatarMinSeg(this._decorridoSeg)}`;
    }
  }

  _renderQuestaoAtiva() {
    const total = this._questoes.length;
    const item = this._questoes[this._indice];
    if (!item) return;

    const respondidas = Object.keys(this._respostas).length;
    const pct = total > 0 ? Math.round((respondidas / total) * 100) : 0;
    this._dom.progressoLabel.textContent = `Questão ${this._indice + 1} de ${total} · ${respondidas} respondida(s)`;
    this._dom.barraProgresso.value = pct;

    // Navegador de questões
    this._dom.navegador.replaceChildren();
    for (let i = 0; i < total; i += 1) {
      const resp = this._respostas[i];
      let cls = "sim-nav-pill";
      if (i === this._indice) cls += " is-current";
      if (resp) cls += " is-answered";
      const btn = criarEl("button", {
        className: cls,
        text: String(i + 1),
        attrs: { type: "button", "aria-label": `Ir para questão ${i + 1}${resp ? " (respondida)" : ""}` }
      });
      btn.addEventListener("click", () => {
        this._indice = i;
        this._renderQuestaoAtiva();
      });
      this._dom.navegador.appendChild(btn);
    }

    const c = item.carta;
    this._dom.questaoMeta.textContent = `${item.disciplina} · ${c.codigo} · ${c.tema}`;
    this._dom.questaoEnunciado.textContent = c.enunciado;

    this._dom.questaoOpcoes.replaceChildren();
    const escolhaAtual = this._respostas[this._indice] || null;
    for (const letra of ["A", "B", "C", "D"]) {
      const selecionada = escolhaAtual === letra;
      const btn = criarEl(
        "button",
        {
          className: selecionada ? "quiz-option is-selected-sim" : "quiz-option",
          attrs: { type: "button", "aria-pressed": String(selecionada) }
        },
        [
          criarEl("span", { className: "quiz-letter", text: letra }),
          criarEl("span", { text: c.quiz.alternativas[letra] }),
          criarEl("span", { className: "quiz-tag", text: selecionada ? "Marcada" : "" })
        ]
      );
      btn.addEventListener("click", () => {
        this._respostas[this._indice] = letra;
        this._renderQuestaoAtiva();
      });
      this._dom.questaoOpcoes.appendChild(btn);
    }

    this._dom.btnAnterior.disabled = this._indice === 0;
    this._dom.btnProxima.disabled = this._indice === total - 1;
  }

  _finalizarSimulado(porTempo) {
    this.pararTimerSeAtivo();
    const total = this._questoes.length;
    let acertos = 0;
    let erros = 0;
    let emBranco = 0;
    const porDisciplina = new Map();
    const itens = [];

    this._questoes.forEach((item, idx) => {
      const escolha = this._respostas[idx] || null;
      const gab = item.carta.quiz.gabarito;
      const acertou = escolha === gab;
      if (!escolha) emBranco += 1;
      else if (acertou) acertos += 1;
      else erros += 1;

      if (!porDisciplina.has(item.disciplina)) {
        porDisciplina.set(item.disciplina, { total: 0, acertos: 0 });
      }
      const stat = porDisciplina.get(item.disciplina);
      stat.total += 1;
      if (acertou) stat.acertos += 1;

      itens.push({ ...item, escolha, gab, acertou });
    });

    const pct = total > 0 ? Math.round((acertos / total) * 100) : 0;
    this._ultimoResultado = { total, acertos, erros, emBranco, pct, decorridoSeg: this._decorridoSeg, itens };

    this._dom.resumoHeadline.textContent = porTempo
      ? `Tempo esgotado! Você acertou ${acertos} de ${total} questões (${pct}%).`
      : `Simulado entregue em ${formatarMinSeg(this._decorridoSeg)}: ${acertos} de ${total} acertos (${pct}%).`;

    const mkStat = (val, lbl) =>
      criarEl("div", { className: "stat-box" }, [
        criarEl("span", { className: "stat-value", text: String(val) }),
        criarEl("span", { className: "stat-label", text: lbl })
      ]);

    this._dom.resumoStats.replaceChildren(
      mkStat(`${pct}%`, "Aproveitamento"),
      mkStat(acertos, "Acertos"),
      mkStat(erros, "Erros"),
      mkStat(emBranco, "Em branco")
    );

    // Boletim por disciplina
    this._dom.boletimDisciplinas.replaceChildren();
    for (const [disc, st] of porDisciplina.entries()) {
      const pDisc = Math.round((st.acertos / st.total) * 100);
      this._dom.boletimDisciplinas.appendChild(
        criarEl("div", { className: "sim-disc-row" }, [
          criarEl("div", { className: "sim-disc-top" }, [
            criarEl("strong", { text: disc }),
            criarEl("span", { className: "badge badge-period", text: `${st.acertos}/${st.total} (${pDisc}%)` })
          ]),
          criarEl("progress", {
            className: "deck-progress",
            attrs: { value: String(st.acertos), max: String(st.total) }
          })
        ])
      );
    }

    // Revisão comentada questão a questão (com Vide Verso)
    this._dom.revisaoLista.replaceChildren();
    itens.forEach((it, i) => {
      const c = it.carta;
      const statusTxt = it.acertou
        ? "✓ Acertou"
        : it.escolha
          ? `✕ Marcou ${it.escolha} · Gabarito ${it.gab}`
          : `○ Em branco · Gabarito ${it.gab}`;

      const trecho = c.verso?.fonteArtigo?.trechoOriginal || "";
      const ref = c.verso?.fonteArtigo?.referencia || "";
      const loc = c.verso?.fonteArtigo?.localizacao || "";

      const filhos = [
        criarEl("div", { className: "sim-rev-head" }, [
          criarEl("span", { className: "badge badge-discipline", text: `Q${i + 1} · ${it.disciplina} (${c.codigo})` }),
          criarEl("span", { className: it.acertou ? "badge sim-badge-ok" : "badge badge-review", text: statusTxt })
        ]),
        criarEl("p", { className: "sim-rev-q", text: c.enunciado }),
        criarEl("p", { className: "sim-rev-ans", text: `Gabarito (${it.gab}): ${c.quiz.alternativas[it.gab]}` }),
        criarEl("p", { className: "note-body", text: c.verso?.justificativaCorreta || "" })
      ];

      if (trecho) {
        filhos.push(criarEl("blockquote", { className: "vide-verso-quote", text: `“${trecho}”` }));
      }
      if (ref || loc) {
        filhos.push(criarEl("p", { className: "trace-loc", text: `§ ${[ref, loc].filter(Boolean).join(" · ")}` }));
      }

      this._dom.revisaoLista.appendChild(
        criarEl("article", { className: it.acertou ? "note-card is-resumo" : "note-card is-fichamento" }, filhos)
      );
    });

    const totalParaRevisar = erros + emBranco;
    this._dom.btnEnviarErros.hidden = totalParaRevisar === 0;
    this._dom.btnEnviarErros.textContent = `Enviar ${totalParaRevisar} erro(s) para 'Revisar antes da prova'`;

    this._a11y.tocarFeedback(pct >= 70 ? "bell" : "hint");
    this._mostrarEstado("RESULTADO");
  }

  _enviarErrosParaFilaRevisao() {
    if (!this._ultimoResultado) return;
    let marcados = 0;
    for (const it of this._ultimoResultado.itens) {
      if (it.acertou) continue;
      const progMapa = getDeckProgress(it.deckId);
      const atual = progMapa[it.carta.id] || {
        status: "nova",
        tentativas: 0,
        acertosSemAjuda: 0,
        emRevisao: false,
        ultimaRespostaEm: null
      };
      saveCardProgress(it.deckId, it.carta.id, {
        ...atual,
        tentativas: (Number(atual.tentativas) || 0) + 1,
        emRevisao: true,
        status: "revisar_erro",
        ultimaRespostaEm: new Date().toISOString()
      });
      marcados += 1;
    }
    this._dom.btnEnviarErros.hidden = true;
    if (typeof this._onProgressoAtualizado === "function") {
      this._onProgressoAtualizado();
    }
    this._toast(`${marcados} questão(ões) adicionada(s) à fila 'Revisar antes da prova' na Estante!`);
  }
}
