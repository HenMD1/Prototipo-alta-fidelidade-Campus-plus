/* ==========================================================
   Dados fictícios — Minhas candidaturas (estudante)
   Classes do diagrama: Candidatura, Documento, Oportunidade.

   Vagas 1, 2 e 3 vêm da tela de entrevistas (radar:agenda):
   a etapa delas é calculada a partir do estado da entrevista.
   As demais ficam guardadas aqui.
   ========================================================== */

const ETAPAS = ["Inscrição", "Análise", "Entrevista", "Avaliação", "Resultado", "Termo de compromisso", "Início"];
const ETAPA = { INSCRICAO: 0, ANALISE: 1, ENTREVISTA: 2, AVALIACAO: 3, RESULTADO: 4, TERMO: 5, INICIO: 6 };
// Prazo do ofertante para divulgar o resultado depois da entrevista
const PRAZO_RESULTADO_DIAS = 7;

// Vagas cujo andamento vem da tela de entrevistas: vaga → id da candidatura em agenda-dados.js
const VINCULADAS_AGENDA = { 1: 1, 2: 2, 3: 3 };

const CANDIDATURAS_ESTUDANTE = [
  {
    id: "c-ic", vaga: 8, etapa: 0, situacao: "andamento", enviadaHaDias: 2,
    docs: [
      { nome: "Histórico escolar", status: "recusado", arquivo: "historico.pdf",
        obs: "O arquivo está ilegível. Envie o histórico emitido pelo portal do aluno." },
      { nome: "Carta de motivação", status: "pendente" },
      { nome: "Atestado de matrícula", status: "aprovado", arquivo: "atestado_matricula.pdf" },
    ],
    historico: [
      { haDias: 2, icone: "ti-send", texto: "Inscrição iniciada" },
      { haDias: 1, icone: "ti-file-x", texto: "Histórico escolar recusado pelo ofertante" },
    ],
  },
  {
    id: "c-prograd", vaga: 11, etapa: 1, situacao: "andamento", enviadaHaDias: 5,
    docs: [
      { nome: "Atestado de matrícula", status: "aprovado", arquivo: "atestado_matricula.pdf" },
      { nome: "Comprovante de conta bancária", status: "aprovado", arquivo: "comprovante_conta.pdf" },
    ],
    historico: [
      { haDias: 5, icone: "ti-send", texto: "Inscrição enviada" },
      { haDias: 4, icone: "ti-file-check", texto: "Documentos aprovados" },
      { haDias: 4, icone: "ti-eye", texto: "Perfil em análise pela Pró-Reitoria de Graduação" },
    ],
  },
  {
    id: "c-agro", vaga: 14, etapa: ETAPA.TERMO, situacao: "aprovada", enviadaHaDias: 18,
    docs: [
      { nome: "Histórico escolar", status: "aprovado", arquivo: "historico.pdf" },
      { nome: "Currículo", status: "aprovado", arquivo: "curriculo_joao.pdf" },
    ],
    tce: {
      inicioEmDias: 14, vigenciaMeses: 6, apolice: "Seguro nº 0457.2026.118",
      supervisor: "Rafael Menezes, cientista de dados", orientador: "Profa. Juliana Ferraz (INF)",
      assinaturas: { ofertante: 1, estudante: null, universidade: null }, // dias atrás em que assinou
    },
    historico: [
      { haDias: 18, icone: "ti-send", texto: "Inscrição enviada" },
      { haDias: 12, icone: "ti-user-check", texto: "Aprovado na pré-seleção" },
      { haDias: 6, icone: "ti-video", texto: "Entrevista realizada" },
      { haDias: 2, icone: "ti-trophy", texto: "Aprovado para a vaga" },
      { haDias: 1, icone: "ti-signature", texto: "Termo de compromisso assinado pela AgroData Analytics" },
    ],
  },
  {
    id: "c-pixel", vaga: 6, etapa: ETAPA.RESULTADO, situacao: "nao-selecionado", enviadaHaDias: 25,
    docs: [
      { nome: "Portfólio", status: "aprovado", arquivo: "portfolio_joao.pdf" },
      { nome: "Currículo", status: "aprovado", arquivo: "curriculo_joao.pdf" },
      { nome: "Atestado de matrícula", status: "aprovado", arquivo: "atestado_matricula.pdf" },
    ],
    feedback: "Obrigado pela participação! Seguimos com um candidato com mais experiência em pesquisa com usuários. Seu portfólio foi muito bem avaliado e esperamos ver você em próximas vagas.",
    historico: [
      { haDias: 25, icone: "ti-send", texto: "Inscrição enviada" },
      { haDias: 20, icone: "ti-user-check", texto: "Aprovado na pré-seleção" },
      { haDias: 14, icone: "ti-video", texto: "Entrevista realizada" },
      { haDias: 9, icone: "ti-mood-empty", texto: "Resultado divulgado: não selecionado" },
    ],
  },
];

// Histórico das candidaturas que vêm da tela de entrevistas
const HISTORICO_AGENDA = {
  1: [
    { haDias: 7, icone: "ti-send", texto: "Inscrição enviada" },
    { haDias: 6, icone: "ti-file-check", texto: "Documentos aprovados" },
    { haDias: 0, icone: "ti-user-check", texto: "Aprovado na pré-seleção" },
  ],
  2: [
    { haDias: 10, icone: "ti-send", texto: "Inscrição enviada" },
    { haDias: 3, icone: "ti-user-check", texto: "Aprovado na pré-seleção" },
    { haDias: 1, icone: "ti-calendar-check", texto: "Entrevista marcada" },
  ],
  3: [
    { haDias: 9, icone: "ti-send", texto: "Inscrição enviada" },
    { haDias: 2, icone: "ti-user-check", texto: "Aprovado na pré-seleção" },
  ],
};

/* ---------- Depois da entrevista (usado pelas telas do estudante e do ofertante) ---------- */
// Documentos já conferidos: para chegar à entrevista, todos precisam estar aprovados
function docsAprovados(v) {
  return v.documentos.map((nome) => ({ nome, status: "aprovado", arquivo: `${nome.toLowerCase().normalize("NFD").replace(/[^a-z ]/g, "").trim().replace(/ /g, "_")}.pdf` }));
}

function entrevistaRealizada(a) { return !!a && a.status === "marcada" && !!a.realizada; }

// A entrevista do estudante aconteceu: a candidatura sai de "Entrevista" e vai para "Avaliação".
// Nas vagas 1–3 a candidatura só existia na agenda; a partir daqui ela passa para radar:minhas.
function registrarEntrevistaRealizada(listaAgenda, listaMinhas, vid) {
  const a = listaAgenda.find((x) => x.oportunidade === vid);
  if (a) a.realizada = true;
  let c = listaMinhas.find((x) => x.vaga === vid && x.situacao !== "retirada");
  if (!c && VINCULADAS_AGENDA[vid]) {
    const historico = JSON.parse(JSON.stringify(HISTORICO_AGENDA[VINCULADAS_AGENDA[vid]]));
    c = { id: `a-${VINCULADAS_AGENDA[vid]}`, vaga: vid, situacao: "andamento", enviadaHaDias: historico[0].haDias,
      docs: docsAprovados(OPORTUNIDADES.find((o) => o.id === vid)), historico };
    listaMinhas.unshift(c);
  }
  if (!c) return null;
  c.etapa = ETAPA.AVALIACAO;
  c.historico.push({ haDias: 0, icone: "ti-video", texto: "Entrevista realizada: em avaliação pelo ofertante" });
  return c;
}

function aprovarCandidatura(c, nomeOfertante, supervisor) {
  c.etapa = ETAPA.TERMO;
  c.situacao = "aprovada";
  c.tce = { inicioEmDias: 21, vigenciaMeses: 6, apolice: "Seguro nº 0981.2026.034", supervisor, orientador: "Prof. Marcelo Antunes (INF)", assinaturas: { ofertante: 0, estudante: null, universidade: null } };
  c.historico.push({ haDias: 0, icone: "ti-trophy", texto: "Aprovado para a vaga" });
  c.historico.push({ haDias: 0, icone: "ti-signature", texto: `Termo de compromisso assinado por ${nomeOfertante}` });
}

function recusarCandidatura(c, retorno) {
  c.etapaAnterior = c.etapa;   // até onde o candidato chegou
  c.etapa = ETAPA.RESULTADO;
  c.situacao = "nao-selecionado";
  c.feedback = retorno;
  c.historico.push({ haDias: 0, icone: "ti-mood-empty", texto: "Resultado divulgado: não selecionado" });
}

// Ambiente "do zero": o estudante criado começa sem candidaturas.
if (Radar.ambiente === "zero") {
  CANDIDATURAS_ESTUDANTE.length = 0;
  Object.keys(VINCULADAS_AGENDA).forEach((k) => delete VINCULADAS_AGENDA[k]);
}
