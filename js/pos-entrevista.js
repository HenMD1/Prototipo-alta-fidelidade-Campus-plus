/* ==========================================================
   Pós-entrevista — visão do ofertante
   Métodos Ofertante.aprovarCandidatura / rejeitarCandidatura:
   a decisão só é possível depois da entrevista realizada.
   - A decidir: entrevista realizada, aguardando a decisão
   - Próximas:  entrevista marcada, ainda não realizada
   - Decididos: aprovados e não aprovados depois da entrevista
   Candidatos e decisões: js/selecao.js
   ========================================================== */

const CRITERIOS = [
  { id: "tecnica", nome: "Conhecimento técnico", ajuda: "Domínio do que a vaga pede" },
  { id: "comunicacao", nome: "Comunicação", ajuda: "Clareza ao explicar ideias e experiências" },
  { id: "interesse", nome: "Interesse na vaga", ajuda: "Motivação e conhecimento da oportunidade" },
  { id: "disponibilidade", nome: "Disponibilidade", ajuda: "Horários compatíveis com a vaga" },
];
const params = new URLSearchParams(location.search);
let filtroVaga = Number(params.get("vaga")) || 0;   // 0 = todas
let chaveInicial = params.get("c");
let aba = "decidir";
let atualId = null;                                  // "<vaga>|<chave>"

/* ---------- Lista ---------- */
function grupoDe(k, vid) {
  if (k.fase === "avaliacao") return "decidir";
  if (k.fase === "preselecionado" && podeRealizar(k)) return "proximas";
  return decididoAposEntrevista(k, vid) ? "decididos" : null;
}
function todos() {
  return minhasVagasDoOfertante()
    .filter((v) => !filtroVaga || v.id === filtroVaga)
    .flatMap((v) => candidatos(v.id).map((k) => ({ ...k, vid: v.id, id: `${v.id}|${k.chave}`, grupo: grupoDe(k, v.id) })))
    .filter((k) => k.grupo);
}
function atual() { return todos().find((k) => k.id === atualId); }

/* ---------- Avaliação (interna do ofertante) ---------- */
function chaveAvaliacao(k) { return `${k.vid}-${k.demo ? ID_ESTUDANTE : k.ref.id}`; }
function avaliacaoDe(k) { return triagem.avaliacoes[chaveAvaliacao(k)] || { notas: {}, anotacoes: "" }; }
function media(k) {
  const n = Object.values(avaliacaoDe(k).notas);
  return n.length ? n.reduce((s, x) => s + x, 0) / n.length : null;
}
const fmtMedia = (m) => m.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function etiquetas(k) {
  const m = media(k), tags = [];
  if (k.grupo === "decidir") tags.push(`<span class="etiqueta alerta"><i class="ti ti-clock"></i>Decidir até ${Radar.fmtDia(prazoDecisao(k))}</span>`);
  if (k.grupo === "proximas") tags.push(`<span class="etiqueta info"><i class="ti ti-calendar-event"></i>${k.entrevista || "A combinar"}</span>`);
  if (k.grupo === "decididos") tags.push(k.fase === "aprovado" ? '<span class="etiqueta sucesso"><i class="ti ti-trophy"></i>Aprovado</span>' : '<span class="etiqueta neutra"><i class="ti ti-mail"></i>Não aprovado</span>');
  if (m !== null) tags.push(`<span class="etiqueta neutra"><i class="ti ti-star"></i>${fmtMedia(m)}</span>`);
  return tags.join("");
}
function prazoDecisao(k) { return Radar.somarDias(Radar.hoje(), Math.max(0, PRAZO_RESULTADO_DIAS - (k.realizadaHaDias || 0))); }
function realizadaQuando(k) { const d = k.realizadaHaDias || 0; return d === 0 ? "hoje" : d === 1 ? "ontem" : `há ${d} dias`; }

function renderFiltro() {
  const vagas = minhasVagasDoOfertante();
  if (!vagas.some((v) => v.id === filtroVaga)) filtroVaga = 0;
  $("#filtro-vaga").innerHTML = `<option value="0">Todas as vagas</option>` + vagas.map((v) => `<option value="${v.id}" ${v.id === filtroVaga ? "selected" : ""}>${esc(v.titulo)}</option>`).join("");
}

function renderLista() {
  const ts = todos();
  ["decidir", "proximas", "decididos"].forEach((g) => ($(`#qtd-${g}`).textContent = `(${ts.filter((k) => k.grupo === g).length})`));
  document.querySelectorAll("#abas button").forEach((b) => b.setAttribute("aria-selected", b.dataset.aba === aba));
  const lista = ts.filter((k) => k.grupo === aba);
  if (!lista.some((k) => k.id === atualId)) atualId = lista[0]?.id || null;
  $("#lista").innerHTML = lista.length ? lista.map((k) => `
    <button class="item-cand ${k.id === atualId ? "ativo" : ""}" data-id="${k.id}">
      <span class="av-c" style="background:${k.demo ? "#1d7a5a" : cor(k.nome)}">${iniciais(k.nome)}</span>
      <span class="item-cand-texto">
        <span class="card-nome">${esc(k.nome)}${k.demo ? `<span class="selo-demo">${SELO_EST}</span>` : ""}</span>
        <span class="card-curso" style="display:block">${esc(vaga(k.vid).titulo)}</span>
        <span class="card-tags">${etiquetas(k)}</span>
      </span>
    </button>`).join("")
    : `<p class="lista-vazia">${{ decidir: "Nenhum candidato aguardando a sua decisão.", proximas: "Nenhuma entrevista marcada.", decididos: "Nenhuma decisão registrada ainda." }[aba]}</p>`;
}

/* ---------- Detalhe ---------- */
function renderDetalhe() {
  const k = atual();
  if (!k) {
    $("#detalhe").innerHTML = `<div class="bloco estado"><div class="estado-icone neutro"><i class="ti ti-clipboard-check"></i></div>
      <h3>${aba === "decidir" ? "Nada para decidir agora" : "Nenhum candidato aqui"}</h3>
      <p>Depois de cada entrevista, marque-a como realizada: o candidato aparece em “A decidir”.</p>
      <div class="acoes"><a class="btn btn-primario" href="agenda-ofertante.html"><i class="ti ti-calendar-cog"></i> Ver entrevistas</a></div></div>`;
    return;
  }
  const v = vaga(k.vid), av = avaliacaoDe(k), m = media(k), aberto = k.grupo === "decidir";
  const situacao = {
    decidir: ["alerta", "ti-clipboard-check", `Entrevista realizada ${realizadaQuando(k)}. O candidato espera o resultado até ${Radar.fmtDiaLongo(prazoDecisao(k))}.`],
    proximas: ["info", "ti-calendar-event", k.entrevista ? `Entrevista marcada: ${k.entrevista}. Depois dela, marque como realizada para avaliar.` : "Entrevista combinada fora da agenda. Depois dela, marque como realizada para avaliar."],
    decididos: k.fase === "aprovado"
      ? ["sucesso", "ti-trophy", "Aprovado. O termo de compromisso foi enviado para assinatura."]
      : ["neutro", "ti-mail", `Não aprovado. Retorno enviado: “${esc(k.motivo)}”`],
  }[k.grupo];

  $("#detalhe").innerHTML = `
    <div class="bloco">
      <div class="pos-cab">
        <span class="av-c" style="background:${k.demo ? "#1d7a5a" : cor(k.nome)}">${iniciais(k.nome)}</span>
        <div class="info"><h2>${esc(k.nome)}</h2><p>${esc(k.curso)}${k.semestre ? ` · ${k.semestre}º semestre` : ""} · ${esc(v.titulo)}</p></div>
        <div class="acoes">
          ${k.conversa ? `<a class="btn" href="mensagens.html?perfil=ofertante&conversa=${k.conversa}"><i class="ti ti-message-circle"></i> Mensagem</a>` : ""}
          <a class="btn" href="candidatos.html?vaga=${k.vid}&c=${k.chave}"><i class="ti ti-id"></i> Ver ficha</a>
        </div>
      </div>
      <div class="situacao-box ${situacao[0]}" style="margin-top:14px"><i class="ti ${situacao[1]}"></i><span>${situacao[2]}</span></div>
    </div>
    ${k.grupo === "proximas" ? `
    <div class="bloco decisao"><span>A avaliação é liberada depois da entrevista.</span>
      <button class="btn btn-primario" data-acao="realizada"><i class="ti ti-check"></i> Entrevista realizada</button></div>` : `
    <div class="bloco">
      <h3 class="secao"><i class="ti ti-star"></i> Avaliação da entrevista ${m !== null ? `<span class="media-geral">Média ${fmtMedia(m)}</span>` : ""}</h3>
      <p class="secao-sub">Opcional e visível só para você. 1 é fraco, 5 é excelente.</p>
      ${CRITERIOS.map((c) => `
      <div class="criterio" role="group" aria-label="${c.nome}">
        <span class="nome">${c.nome}<small>${c.ajuda}</small></span>
        <span class="notas">${[1, 2, 3, 4, 5].map((n) => `<button data-criterio="${c.id}" data-nota="${n}" aria-pressed="${av.notas[c.id] === n}" aria-label="${c.nome}: nota ${n}" ${aberto ? "" : "disabled"}>${n}</button>`).join("")}</span>
      </div>`).join("")}
      <label class="rotulo-anot" for="anotacoes">Anotações internas</label>
      <textarea class="anotacoes" id="anotacoes" placeholder="Pontos fortes, dúvidas, comparação com outros candidatos" ${aberto ? "" : "readonly"}>${esc(av.anotacoes)}</textarea>
    </div>
    ${aberto ? `
    <div class="bloco decisao"><span>O candidato é avisado assim que você decidir.</span>
      <button class="btn btn-texto perigo" style="color:var(--perigo)" data-acao="recusar">Não aprovar</button>
      <button class="btn btn-primario" data-acao="aprovar"><i class="ti ti-trophy"></i> Aprovar</button></div>` : ""}`}`;
}

function render() { renderFiltro(); renderLista(); renderDetalhe(); }

/* ---------- Ações ---------- */
function guardarAvaliacao(k, mudar) {
  const av = clonar(avaliacaoDe(k));
  mudar(av);
  triagem.avaliacoes[chaveAvaliacao(k)] = av;
  salvar();
}

$("#detalhe").addEventListener("click", (e) => {
  const k = atual();
  if (!k) return;
  const n = e.target.closest("[data-nota]");
  if (n) {
    const { criterio, nota } = n.dataset;
    guardarAvaliacao(k, (av) => { if (av.notas[criterio] === Number(nota)) delete av.notas[criterio]; else av.notas[criterio] = Number(nota); });
    renderLista(); renderDetalhe();
    $(`[data-criterio="${criterio}"][data-nota="${nota}"]`)?.focus();
    return;
  }
  const b = e.target.closest("[data-acao]");
  if (!b) return;
  if (b.dataset.acao === "realizada") {
    marcarRealizada(k, k.vid);
    aba = "decidir";
    atualId = `${k.vid}|${k.origem === "est-agenda" ? "est-minhas" : k.chave}`;
    render();
    Radar.toast(`Entrevista com ${k.nome} realizada. Agora registre a decisão.`, "ti-clipboard-check");
  }
  if (b.dataset.acao === "aprovar") {
    $("#map-titulo").textContent = `Aprovar ${k.nome}?`;
    $("#map-texto").textContent = `${k.nome} recebe o resultado de “${vaga(k.vid).titulo}” e o termo de compromisso segue para assinatura, já assinado pela sua organização.`;
    $("#modal-aprovar").showModal();
  }
  if (b.dataset.acao === "recusar") {
    $("#mrc-titulo").textContent = `Não aprovar ${k.nome}?`;
    $("#mrc-motivo").value = "";
    $("#mrc-erro").textContent = "";
    $("#modal-recusar").showModal();
    setTimeout(() => $("#mrc-motivo").focus(), 50);
  }
});
$("#detalhe").addEventListener("input", (e) => {
  if (e.target.id === "anotacoes") guardarAvaliacao(atual(), (av) => { av.anotacoes = e.target.value; });
});

$("#map-confirmar").addEventListener("click", () => {
  const k = atual();
  $("#modal-aprovar").close();
  if (!k || !aprovar(k, k.vid)) return render();
  aba = "decididos";
  render();
  Radar.toast(`${k.nome} foi aprovado para a vaga. O termo de compromisso foi enviado para assinatura.`, "ti-trophy");
});
$("#mrc-confirmar").addEventListener("click", () => {
  const texto = $("#mrc-motivo").value.trim();
  if (texto.length < 10) { $("#mrc-erro").textContent = "Escreva pelo menos uma frase explicando ao candidato."; $("#mrc-motivo").focus(); return; }
  const k = atual();
  $("#modal-recusar").close();
  if (!k || k.grupo !== "decidir") return render();
  rejeitar(k, k.vid, texto);
  aba = "decididos";
  render();
  Radar.toast(`Retorno enviado a ${k.nome}.`, "ti-mail");
});
$("#mrc-motivo").addEventListener("input", () => ($("#mrc-erro").textContent = ""));
document.querySelectorAll("dialog.modal").forEach((d) =>
  d.addEventListener("click", (e) => { if (e.target === d || e.target.closest("[data-fechar]")) d.close(); }));

/* ---------- Navegação ---------- */
$("#abas").addEventListener("click", (e) => {
  const b = e.target.closest("[data-aba]");
  if (b) { aba = b.dataset.aba; atualId = null; render(); }
});
$("#lista").addEventListener("click", (e) => {
  const b = e.target.closest("[data-id]");
  if (b) { atualId = b.dataset.id; renderLista(); renderDetalhe(); }
});
$("#filtro-vaga").addEventListener("change", (e) => {
  filtroVaga = Number(e.target.value);
  history.replaceState(null, "", filtroVaga ? `?vaga=${filtroVaga}` : location.pathname);
  render();
});

function abrirPelaUrl() {
  const p = new URLSearchParams(location.search);
  filtroVaga = Number(p.get("vaga")) || 0;
  chaveInicial = p.get("c");
  const alvo = chaveInicial && todos().find((k) => k.vid === filtroVaga && k.chave === chaveInicial);
  aba = alvo ? alvo.grupo : "decidir";
  atualId = alvo ? alvo.id : null;
  render();
}
window.addEventListener("radar:navegar", abrirPelaUrl);
window.addEventListener("radar:sincronizar", (e) => {
  if (["radar:triagem", "radar:ofertante", "radar:agenda", "radar:minhas", "radar:candidaturas", "radar:vagas", null].includes(e.detail)) { carregar(); render(); }
});

carregar();
abrirPelaUrl();
