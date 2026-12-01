/* ==========================================================
   Seleção — o que as telas Candidatos e Pós-entrevista do
   ofertante têm em comum: a lista de candidatos de cada vaga e
   as decisões (entrevista realizada, aprovar, não selecionar).

   Fontes dos candidatos de cada vaga:
   - em análise (fictícios):        radar:triagem
   - pré-selecionados (agenda):     radar:ofertante
   - João na vaga 1:                radar:agenda (tela de entrevistas);
     depois da entrevista passa para radar:minhas
   - João em outras vagas:          radar:minhas (Minhas candidaturas)
   Avaliações da entrevista (só o ofertante vê): radar:triagem
   ========================================================== */

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const clonar = (x) => JSON.parse(JSON.stringify(x));
const OF_ID = Radar.ofertanteId();   // TechSul na demonstração; a empresa criada no teste do zero
const EST = Radar.estudante();
const SELO_EST = Radar.ambiente === "demo" ? "conta demo" : "conta de teste";
const CORES = ["#2b8a4b", "#5b3fbf", "#c2611f", "#1d8f8f", "#b4416b", "#3a6fd8", "#7a4b2a", "#6b3fa0"];
const cor = (n) => CORES[[...n].reduce((s, c) => s + c.charCodeAt(0), 0) % CORES.length];
const iniciais = (n) => n.split(" ").map((p) => p[0]).slice(0, 2).join("");
const vaga = (id) => OPORTUNIDADES.find((o) => o.id === id);

let triagem, ofs, agenda, minhas;

/* ---------- Estado ---------- */
function carregar() {
  triagem = Radar.ler("radar:triagem", null) || clonar(TRIAGEM_INICIAL);
  ofs = Radar.ler("radar:ofertante", null) || clonar(OFERTANTE_INICIAL);
  agenda = Radar.ler("radar:agenda", null) || clonar(CANDIDATURAS_INICIAIS);
  minhas = Radar.ler("radar:minhas", null) || clonar(CANDIDATURAS_ESTUDANTE);
  triagem.avaliacoes = triagem.avaliacoes || {};
  // Candidaturas feitas no mural que "Minhas candidaturas" ainda não registrou
  Radar.ler("radar:candidaturas", []).forEach((vid) => {
    if (VINCULADAS_AGENDA[vid] || minhas.some((c) => c.vaga === vid && c.situacao !== "retirada")) return;
    const v = vaga(vid);
    if (!v) return;
    minhas = minhas.filter((c) => c.vaga !== vid);
    minhas.unshift({ id: `m-${vid}`, vaga: vid, etapa: 0, situacao: "andamento", enviadaHaDias: 0,
      docs: v.documentos.map((nome) => ({ nome, status: "pendente" })), historico: [{ haDias: 0, icone: "ti-send", texto: "Inscrição iniciada pelo mural" }] });
  });
}
function salvar() {
  Radar.salvar("radar:triagem", triagem);
  Radar.salvar("radar:ofertante", ofs);
  Radar.salvar("radar:agenda", agenda);
  Radar.salvar("radar:minhas", minhas);
}

function perfilEstudante() {
  const p = Radar.ler("radar:perfil-estudante", null);
  return { curso: p?.curso || EST.curso || "Ciência da Computação", semestre: p?.semestre || EST.semestre || 5, horas: p?.horas || 20, dias: p?.dias || ["seg", "ter", "qua", "qui", "sex"] };
}

// Horários da agenda de uma vaga: ficam na candidatura do estudante real, se houver, ou no registro da vaga.
function horariosDaVaga(vid) {
  return agenda.find((x) => x.oportunidade === vid)?.horarios || ofs.vagas[vid]?.horarios || [];
}
function textoEntrevista(h) {
  return h ? `${Radar.fmtDia(Radar.somarDias(Radar.proximaSegunda(), h.d))}, ${h.ini}` : null;
}

/* ---------- Lista única de candidatos de uma vaga ---------- */
function candidatos(vid) {
  const v = vaga(vid);
  const lista = [];
  const docsOk = () => docsAprovados(v);

  (triagem.inscritos[vid] || []).forEach((k) => lista.push({
    chave: `t-${k.id}`, origem: "triagem", ref: k, nome: k.nome, curso: k.curso, semestre: k.semestre,
    horas: k.horas, dias: k.dias, docs: k.docs, fase: k.fase, motivo: k.motivo, enviadaHaDias: k.enviadaHaDias,
  }));

  (ofs.vagas[vid]?.candidatos || []).forEach((k) => {
    if (k.id === ID_ESTUDANTE) {
      const c = agenda.find((x) => x.oportunidade === vid);
      if (!c || minhas.some((m) => m.vaga === vid && m.situacao !== "retirada")) return;
      const p = perfilEstudante();
      const h = c.horarios.find((x) => x.id === c.entrevista);
      lista.push({
        chave: "est-agenda", origem: "est-agenda", ref: c, nome: EST.nome, demo: true, ...p, docs: docsOk(),
        fase: ["desistiu", "cancelada"].includes(c.status) ? "rejeitado" : "preselecionado",
        statusAgenda: c.status, entrevista: h ? `${Radar.fmtDia(Radar.somarDias(Radar.proximaSegunda(), h.d))}, ${h.ini}` : null,
        motivo: c.status === "desistiu" ? "O candidato desistiu da vaga." : c.status === "cancelada" ? "Não escolheu horário até o prazo." : null,
        conversa: `${vid}-estudante`,
      });
      return;
    }
    const dec = triagem.decisoes[`${vid}-${k.id}`];
    const [curso, sem] = k.curso.split(" · ");
    const h = horariosDaVaga(vid).find((x) => x.id === k.slot);
    lista.push({
      chave: `p-${k.id}`, origem: "pre", ref: k, nome: k.nome, curso, semestre: parseInt(sem, 10) || null,
      horas: v.cargaHoraria, dias: v.dias, docs: docsOk(), fase: dec?.fase || (k.realizada ? "avaliacao" : "preselecionado"), motivo: dec?.motivo, realizadaHaDias: k.realizadaHaDias || 0,
      statusAgenda: k.status, entrevista: h ? `${Radar.fmtDia(Radar.somarDias(Radar.proximaSegunda(), h.d))}, ${h.ini}` : null,
      conversa: `${vid}-${k.id}`,
    });
  });

  minhas.filter((c) => c.vaga === vid && c.situacao !== "retirada").forEach((c) => {
    const ag = agenda.find((x) => x.oportunidade === vid);
    let fase = c.situacao === "nao-selecionado" ? "rejeitado" : c.etapa >= ETAPA.TERMO ? "aprovado" : c.etapa === ETAPA.AVALIACAO ? "avaliacao" : c.etapa === ETAPA.ENTREVISTA ? "preselecionado" : "analise";
    if (ag && [ETAPA.ENTREVISTA, ETAPA.AVALIACAO].includes(c.etapa) && ["desistiu", "cancelada"].includes(ag.status)) fase = "rejeitado";
    lista.push({
      chave: "est-minhas", origem: "est-minhas", ref: c, nome: EST.nome, demo: true, ...perfilEstudante(),
      docs: c.docs, fase, motivo: c.feedback || (ag?.status === "desistiu" ? "O candidato desistiu da vaga." : ag?.status === "cancelada" ? "Não escolheu horário até o prazo." : null),
      enviadaHaDias: c.enviadaHaDias, tce: c.tce, realizadaHaDias: 0,
      statusAgenda: ag?.status, entrevista: ag ? textoEntrevista(ag.horarios.find((x) => x.id === ag.entrevista)) : null,
      conversa: ag ? `${vid}-estudante` : null,
    });
  });
  return lista;
}

function minhasVagasDoOfertante() {
  return OPORTUNIDADES.filter((o) => o.ofertante === OF_ID && o.status !== "rascunho");
}

/* ---------- Entrevista realizada e decisão ---------- */
// Só há o que avaliar depois que o candidato teve um horário de entrevista.
// (Exceção: pré-seleção simulada pelo estudante, em que a entrevista é combinada fora da agenda.)
function podeRealizar(k) {
  return k.fase === "preselecionado" && (!!k.entrevista || (k.origem === "est-minhas" && !k.statusAgenda));
}

function marcarRealizada(k, vid) {
  if (!podeRealizar(k)) return;
  const v = vaga(vid);
  if (k.origem === "pre") {
    k.ref.realizada = true;
    k.ref.realizadaHaDias = 0;
  } else {
    const c = registrarEntrevistaRealizada(agenda, minhas, vid);
    Radar.notificar(`Entrevista realizada em <b>${esc(v.titulo)}</b>. <b>${esc(OFERTANTES[OF_ID].nome)}</b> vai avaliar e divulgar o resultado.`, "ti-clipboard-check", `candidaturas.html?c=${c.id}`, "estudante");
  }
  salvar();
}

// Aprovar só depois da entrevista (fase "avaliacao")
function aprovar(k, vid) {
  if (k.fase !== "avaliacao") return false;
  const v = vaga(vid);
  if (k.origem === "est-minhas") {
    const resp = Radar.conta("ofertante");
    aprovarCandidatura(k.ref, OFERTANTES[OF_ID].nome, resp ? `${resp.responsavel}, ${OFERTANTES[OF_ID].nome}` : "Mariana Souza, tech lead");
    Radar.notificar(`Você foi aprovado em <b>${esc(v.titulo)}</b>! Assine o termo de compromisso.`, "ti-trophy", `candidaturas.html?c=${k.ref.id}`, "estudante");
  } else {
    triagem.decisoes[`${vid}-${k.ref.id}`] = { fase: "aprovado", aposEntrevista: true };
  }
  salvar();
  return true;
}

function rejeitar(k, vid, motivo) {
  if (k.origem === "est-minhas") {
    recusarCandidatura(k.ref, motivo);
    Radar.notificar(`Resultado de <b>${esc(vaga(vid).titulo)}</b> divulgado.`, "ti-mail", `candidaturas.html?c=${k.ref.id}`, "estudante");
  } else if (k.origem === "pre") {
    triagem.decisoes[`${vid}-${k.ref.id}`] = { fase: "rejeitado", motivo, aposEntrevista: !!k.ref.realizada };
  } else {
    k.ref.fase = "rejeitado";
    k.ref.motivo = motivo;
  }
  salvar();
}

// A decisão veio depois da entrevista? (aprovado sempre; não selecionado, só se chegou à avaliação)
function decididoAposEntrevista(k, vid) {
  if (k.fase === "aprovado") return true;
  if (k.fase !== "rejeitado") return false;
  if (k.origem === "est-minhas") return k.ref.etapaAnterior === ETAPA.AVALIACAO;
  return k.origem === "pre" && !!triagem.decisoes[`${vid}-${k.ref.id}`]?.aposEntrevista;
}
