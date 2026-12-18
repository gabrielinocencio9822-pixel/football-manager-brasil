import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  MessageSquareQuote,
  Mic,
  Newspaper,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  CareerSave,
  Club,
  MatchFixture,
  NewsItem,
  Player,
  SeasonState,
} from '../types/game';
import { formatCurrency, formatDateBR } from '../utils/formatters';
import { sortStandingsRows } from '../engine/seasonEngine';
import { ClubBadge } from './ClubBadge';

interface AnswerOption {
  id: string;
  tone: string;
  text: string;
  pressReaction: string;
  boardDelta: number;
  moraleDelta: number;
  repDelta: number;
  headlineSnippet: string;
}

interface InterviewQuestion {
  id: string;
  journalist: string;
  outlet: string;
  topic: string;
  prompt: string;
  options: AnswerOption[];
}

export interface InterviewOutcome {
  boardConfidenceDelta: number;
  squadMoraleDelta: number;
  reputationDelta: number;
  newsItem: NewsItem;
}

interface PressInterviewModalProps {
  save: CareerSave;
  currentClub: Club;
  clubs: Club[];
  squad: Player[];
  seasonState: SeasonState;
  currencySymbol: string;
  lastFixture?: MatchFixture | null;
  nextFixture?: MatchFixture | null;
  onCompleteInterview: (outcome: InterviewOutcome) => void;
  onClose: () => void;
}

export const PressInterviewModal: React.FC<PressInterviewModalProps> = ({
  save,
  currentClub,
  clubs,
  squad,
  seasonState,
  currencySymbol,
  lastFixture,
  nextFixture,
  onCompleteInterview,
  onClose,
}) => {
  const clubsMap = useMemo(() => new Map(clubs.map((c) => [c.id, c])), [clubs]);

  const contextData = useMemo(() => {
    const standings = sortStandingsRows(
      seasonState.standings[currentClub.divisionId] || [],
      clubsMap
    );
    const posIndex = standings.findIndex((r) => r.clubId === currentClub.id);
    const leaguePos = posIndex >= 0 ? posIndex + 1 : null;

    const topPlayer = [...squad].sort((a, b) => b.overall - a.overall)[0] || null;

    const nextOpp = nextFixture
      ? clubsMap.get(
          nextFixture.homeClubId === currentClub.id
            ? nextFixture.awayClubId
            : nextFixture.homeClubId
        ) || null
      : null;

    const recentUserFx =
      lastFixture ||
      [...seasonState.fixtures]
        .filter(
          (f) =>
            f.played &&
            (f.homeClubId === currentClub.id || f.awayClubId === currentClub.id)
        )
        .sort((a, b) => b.date.localeCompare(a.date))[0] ||
      null;

    let matchResultType: 'win' | 'draw' | 'loss' | 'none' = 'none';
    let scoreText = '';
    let lastOppName = '';
    if (recentUserFx) {
      const isHome = recentUserFx.homeClubId === currentClub.id;
      const ug = (isHome ? recentUserFx.homeGoals : recentUserFx.awayGoals) ?? 0;
      const og = (isHome ? recentUserFx.awayGoals : recentUserFx.homeGoals) ?? 0;
      const opp = clubsMap.get(isHome ? recentUserFx.awayClubId : recentUserFx.homeClubId);
      lastOppName = opp?.name || 'adversário';
      scoreText = `${ug} x ${og}`;
      matchResultType = ug > og ? 'win' : ug === og ? 'draw' : 'loss';
    }

    return {
      leaguePos,
      topPlayer,
      nextOpp,
      recentUserFx,
      matchResultType,
      scoreText,
      lastOppName,
    };
  }, [seasonState, currentClub, clubsMap, squad, lastFixture, nextFixture]);

  const questions: InterviewQuestion[] = useMemo(() => {
    const {
      leaguePos,
      topPlayer,
      nextOpp,
      recentUserFx,
      matchResultType,
      scoreText,
      lastOppName,
    } = contextData;

    const q1: InterviewQuestion =
      recentUserFx && matchResultType === 'win'
        ? {
            id: 'q_match_win',
            journalist: 'Rafael Oliveira',
            outlet: 'Gazeta Esportiva',
            topic: 'Análise do Resultado',
            prompt: `${save.coach.name}, vitória importante por ${scoreText} diante do ${lastOppName} (${recentUserFx.competitionName}). O desempenho dentro de campo correspondeu ao plano tático da semana?`,
            options: [
              {
                id: 'win_humble',
                tone: 'Equilibrado',
                text: 'Os jogadores executaram o plano com disciplina. Celebramos hoje, mas já pensamos no próximo treino.',
                pressReaction: 'Imprensa elogiou a serenidade e o foco no trabalho diário.',
                boardDelta: 2,
                moraleDelta: 2,
                repDelta: 2,
                headlineSnippet: 'pede pés no chão após vitória sólida',
              },
              {
                id: 'win_bold',
                tone: 'Confiante',
                text: 'Mostramos a força do nosso elenco e vamos brigar na parte de cima em todas as competições.',
                pressReaction: 'Declaração forte inflamou a torcida nas redes sociais.',
                boardDelta: 3,
                moraleDelta: 3,
                repDelta: 3,
                headlineSnippet: 'crava ambição de título após triunfo',
              },
              {
                id: 'win_squad',
                tone: 'Protetor do Grupo',
                text: 'O mérito é 100% desse grupo trabalhador. Cada reserva que entrou manteve a intensidade lá em cima.',
                pressReaction: 'Vestiário recebeu muito bem o reconhecimento público do treinador.',
                boardDelta: 1,
                moraleDelta: 5,
                repDelta: 1,
                headlineSnippet: 'exalta força do vestiário após vitória',
              },
              {
                id: 'win_demanding',
                tone: 'Exigente',
                text: 'Vencemos, mas ainda cometemos erros de marcação que precisamos corrigir imediatamente.',
                pressReaction: 'Postura rigorosa agradou analistas táticos, embora tenha cobrado o elenco.',
                boardDelta: 2,
                moraleDelta: -1,
                repDelta: 2,
                headlineSnippet: 'cobra evolução defensiva mesmo com os 3 pontos',
              },
            ],
          }
        : recentUserFx && matchResultType === 'loss'
        ? {
            id: 'q_match_loss',
            journalist: 'Mariana Costa',
            outlet: 'Rádio Central',
            topic: 'Pressão Pós-Derrota',
            prompt: `Professor ${save.coach.name}, o placar de ${scoreText} contra o ${lastOppName} frustrou o torcedor do ${currentClub.shortName}. O que precisa mudar para a equipe reagir rápido?`,
            options: [
              {
                id: 'loss_resp',
                tone: 'Assume Responsabilidade',
                text: 'Assumo total responsabilidade pelas escolhas. Vamos ajustar a postura tática e responder já no próximo jogo.',
                pressReaction: 'Liderança transparente blindou os atletas da pressão externa.',
                boardDelta: 1,
                moraleDelta: 4,
                repDelta: 2,
                headlineSnippet: 'assume responsabilidade e blinda o elenco',
              },
              {
                id: 'loss_demand',
                tone: 'Cobrança Direta',
                text: 'Faltou competitividade nos duelos decisivos. Quem vestir a camisa do clube precisa entregar o máximo os 90 minutos.',
                pressReaction: 'Cobrança dura gerou repercussão no vestiário e sinalizou pulso firme à diretoria.',
                boardDelta: 3,
                moraleDelta: -3,
                repDelta: 1,
                headlineSnippet: 'sobe o tom e cobra entrega máxima do grupo',
              },
              {
                id: 'loss_calm',
                tone: 'Analítico',
                text: 'Criamos chances suficientes para outro resultado. Precisamos calibrar a finalização sem perder a convicção na ideia de jogo.',
                pressReaction: 'Resposta racional acalmou o ambiente após o tropeço.',
                boardDelta: 1,
                moraleDelta: 2,
                repDelta: 1,
                headlineSnippet: 'defende modelo de jogo após revés',
              },
              {
                id: 'loss_tense',
                tone: 'Tenso com Arbitragem',
                text: 'Preferia não comentar decisões externas de campo, mas alguns lances condicionaram completamente a partida.',
                pressReaction: 'Crítica velada rendeu manchetes polêmicas nos programas esportivos.',
                boardDelta: -1,
                moraleDelta: 1,
                repDelta: 0,
                headlineSnippet: 'contesta condução da partida após derrota',
              },
            ],
          }
        : {
            id: 'q_club_project',
            journalist: 'Carlos Eduardo',
            outlet: 'Portal Placar Brasil',
            topic: 'Projeto da Temporada',
            prompt: `${save.coach.name}, a expectativa da diretoria do ${currentClub.name} é "${currentClub.boardExpectation}"${
              leaguePos ? `, e hoje o clube ocupa o ${leaguePos}º lugar` : ''
            }. Como avalia a evolução do time até aqui?`,
            options: [
              {
                id: 'proj_ambitious',
                tone: 'Ambicioso',
                text: 'Estamos construindo um time competitivo para superar a meta da diretoria e brigar por taças.',
                pressReaction: 'Diretoria e torcida aprovaram a confiança no projeto.',
                boardDelta: 3,
                moraleDelta: 3,
                repDelta: 2,
                headlineSnippet: 'promete equipe protagonista na temporada',
              },
              {
                id: 'proj_balanced',
                tone: 'Realista',
                text: 'Sabemos da responsabilidade que o calendário exige. Vamos jogo a jogo mantendo regularidade.',
                pressReaction: 'Discurso equilibrado manteve expectativas sob controle.',
                boardDelta: 2,
                moraleDelta: 2,
                repDelta: 1,
                headlineSnippet: 'destaca regularidade como chave do trabalho',
              },
              {
                id: 'proj_youth',
                tone: 'Desenvolvimento',
                text: 'Queremos consolidar o modelo tático e dar minutos reais aos atletas com potencial do grupo e da base.',
                pressReaction: 'Torcedores jovens vibraram com a valorização da formação.',
                boardDelta: 2,
                moraleDelta: 3,
                repDelta: 1,
                headlineSnippet: 'garante espaço para evolução e juventude no elenco',
              },
              {
                id: 'proj_cautious',
                tone: 'Cauteloso',
                text: 'A temporada é longa e dura; nossa prioridade absoluta é solidez defensiva antes de pensar lá na frente.',
                pressReaction: 'Abordagem conservadora dividiu opiniões entre os comentaristas.',
                boardDelta: 0,
                moraleDelta: 1,
                repDelta: 0,
                headlineSnippet: 'prioriza segurança tática na sequência do ano',
              },
            ],
          };

    const q2: InterviewQuestion = {
      id: 'q_market',
      journalist: 'Fernanda Lins',
      outlet: 'Mercado da Bola TV',
      topic: 'Mercado & Orçamento',
      prompt: `Com caixa disponível de ${formatCurrency(
        currentClub.budget,
        currencySymbol
      )}, a torcida pergunta sobre reforços. Você pretende ir ao mercado ou aposta no elenco atual?`,
      options: [
        {
          id: 'mkt_sign',
          tone: 'Aberto a Reforços',
          text: 'Monitoramos o mercado o tempo todo. Se surgir uma peça que eleve o nível técnico dentro do orçamento, vamos agir.',
          pressReaction: 'Diretoria gostou da responsabilidade financeira aliada à busca por qualidade.',
          boardDelta: 2,
          moraleDelta: 0,
          repDelta: 2,
          headlineSnippet: 'admite busca pontual por reforços no mercado',
        },
        {
          id: 'mkt_trust',
          tone: 'Confia no Elenco',
          text: 'Temos um grupo capaz de responder em campo. Nossa prioridade é potencializar quem já está trabalhando conosco.',
          pressReaction: 'Atletas atuais sentiram respaldo total da comissão técnica.',
          boardDelta: 1,
          moraleDelta: 4,
          repDelta: 1,
          headlineSnippet: 'fecha grupo e banca confiança no elenco atual',
        },
        {
          id: 'mkt_pressure',
          tone: 'Pede Investimento',
          text: 'Para competir nos três turnos do calendário real, precisamos de mais opções de qualidade no banco.',
          pressReaction: 'Recado público colocou leve pressão sobre a cúpula de futebol.',
          boardDelta: -2,
          moraleDelta: 1,
          repDelta: 1,
          headlineSnippet: 'cobra reforços para encorpar elenco',
        },
        {
          id: 'mkt_sell',
          tone: 'Gestão Financeira',
          text: 'Equilíbrio financeiro também ganha campeonato. Negociações só ocorrem quando forem vantajosas para o clube.',
          pressReaction: 'Conselho e diretoria elogiaram o alinhamento administrativo.',
          boardDelta: 3,
          moraleDelta: 0,
          repDelta: 1,
          headlineSnippet: 'reforça compromisso com saúde financeira do clube',
        },
      ],
    };

    const q3: InterviewQuestion = {
      id: 'q_star_squad',
      journalist: 'Lucas Mendes',
      outlet: 'Esporte Debate',
      topic: 'Lideranças & Escalacão',
      prompt: topPlayer
        ? `${topPlayer.name} (OVR ${topPlayer.overall}) tem sido uma das principais referências técnicas do ${currentClub.shortName}. Como você gerencia o protagonismo e a parte física do elenco?`
        : `Como está a disputa por posição e o controle de desgaste físico do elenco nesta fase da temporada?`,
      options: [
        {
          id: 'sq_merit',
          tone: 'Meritocracia',
          text: 'Aqui joga quem entrega nos treinos e nos jogos. Ninguém tem cadeira cativa, mas quem produz tem todo apoio.',
          pressReaction: 'Mensagem clara aumentou a competitividade saudável nos treinos.',
          boardDelta: 2,
          moraleDelta: 2,
          repDelta: 2,
          headlineSnippet: 'reforça meritocracia na escalação titular',
        },
        {
          id: 'sq_praise',
          tone: 'Valoriza Referências',
          text: `${
            topPlayer ? topPlayer.name : 'Nosso setor ofensivo'
          } é decisivo e faz o coletivo crescer. Nosso papel é criar contexto tático para ele brilhar.`,
          pressReaction: 'Referências do elenco corresponderam com ótimo ambiente interno.',
          boardDelta: 1,
          moraleDelta: 4,
          repDelta: 1,
          headlineSnippet: 'enaltece liderança técnica de seus principais nomes',
        },
        {
          id: 'sq_rotation',
          tone: 'Gestão de Energia',
          text: 'Com jogos a cada três dias, rodar o elenco e controlar energia é obrigatório para não perdermos jogadores por lesão.',
          pressReaction: 'Departamento físico e comissão médica aplaudiram a estratégia.',
          boardDelta: 2,
          moraleDelta: 2,
          repDelta: 2,
          headlineSnippet: 'defende rodízio inteligente para evitar desgaste',
        },
        {
          id: 'sq_strict',
          tone: 'Disciplina Tática',
          text: 'Talento individual só funciona quando todo mundo corre para marcar sem a bola.',
          pressReaction: 'Discurso tático ganhou respeito entre analistas.',
          boardDelta: 2,
          moraleDelta: -1,
          repDelta: 2,
          headlineSnippet: 'exige entrega coletiva sem a bola',
        },
      ],
    };

    const q4: InterviewQuestion = {
      id: 'q_next_match',
      journalist: 'Paulo Henrique',
      outlet: 'Canal Futebol Ao Vivo',
      topic: 'Próximo Desafio',
      prompt: nextFixture && contextData.nextOpp
        ? `Já pensando no confronto contra o ${contextData.nextOpp.name} (${formatDateBR(
            nextFixture.date
          )} · ${nextFixture.competitionName}), o que o torcedor pode esperar da postura do ${currentClub.shortName}?`
        : `Para encerrar, que mensagem deixa ao torcedor do ${currentClub.name} para a sequência do calendário ${seasonState.seasonYear}?`,
      options: [
        {
          id: 'nxt_attack',
          tone: 'Ofensivo',
          text: 'Vamos entrar para propor o jogo, pressionar alto e buscar a vitória desde o primeiro minuto.',
          pressReaction: 'Torcida se animou com a postura agressiva prometida.',
          boardDelta: 2,
          moraleDelta: 3,
          repDelta: 2,
          headlineSnippet: 'promete equipe ofensiva no próximo compromisso',
        },
        {
          id: 'nxt_tactical',
          tone: 'Estratégico',
          text: 'Estudamos os pontos fortes do adversário e prepararemos ajustes específicos para neutralizá-los.',
          pressReaction: 'Demonstrou preparo tático e respeito ao oponente.',
          boardDelta: 2,
          moraleDelta: 2,
          repDelta: 3,
          headlineSnippet: 'destaca preparação tática específica para próximo duelo',
        },
        {
          id: 'nxt_fans',
          tone: 'Convoca Torcida',
          text: 'Precisamos das arquibancadas pulsando junto com o time. Em casa ou fora, essa conexão faz diferença.',
          pressReaction: 'Chamado emocionou os torcedores e impulsionou o clima do estádio.',
          boardDelta: 2,
          moraleDelta: 4,
          repDelta: 1,
          headlineSnippet: 'convoca apoio da arquibancada para a sequência',
        },
        {
          id: 'nxt_short',
          tone: 'Discreto',
          text: 'Preferimos falar dentro das quatro linhas. O trabalho da semana vai mostrar nossa resposta em campo.',
          pressReaction: 'Encerramento direto e objetivo da coletiva.',
          boardDelta: 1,
          moraleDelta: 1,
          repDelta: 1,
          headlineSnippet: 'encera coletiva com foco total no campo',
        },
      ],
    };

    return [q1, q2, q3, q4];
  }, [contextData, save.coach.name, currentClub, currencySymbol, seasonState.seasonYear, nextFixture]);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, AnswerOption>>({});
  const [customQuote, setCustomQuote] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const currentQuestion = questions[currentIdx];
  const answeredCount = Object.keys(selectedAnswers).length;
  const allAnswered = answeredCount === questions.length;

  const totals = useMemo(() => {
    return Object.values(selectedAnswers).reduce(
      (acc, ans) => ({
        board: acc.board + ans.boardDelta,
        morale: acc.morale + ans.moraleDelta,
        rep: acc.rep + ans.repDelta,
      }),
      { board: 0, morale: 0, rep: 0 }
    );
  }, [selectedAnswers]);

  const handleSelectOption = (qId: string, opt: AnswerOption) => {
    if (submitted) return;
    setSelectedAnswers((prev) => ({ ...prev, [qId]: opt }));
  };

  const handleFinishConference = () => {
    if (!allAnswered || submitted) return;
    const answersList = questions.map((q) => selectedAnswers[q.id]);
    const mainSnippet = answersList[0]?.headlineSnippet || 'concede entrevista coletiva';
    const quoteText = customQuote.trim()
      ? `"${customQuote.trim()}"`
      : `"${answersList[0]?.text || 'Seguimos focados nos objetivos do clube.'}"`;

    const newsItem: NewsItem = {
      id: `news_press_${Date.now()}`,
      date: save.currentDate,
      category: 'Clube',
      title: `Coletiva de ${save.coach.name} ${mainSnippet}`,
      summary: `${quoteText} — Impacto no ${currentClub.shortName}: Diretoria ${
        totals.board >= 0 ? `+${totals.board}` : totals.board
      }, Moral ${totals.morale >= 0 ? `+${totals.morale}` : totals.morale}, Reputação ${
        totals.rep >= 0 ? `+${totals.rep}` : totals.rep
      }.`,
      read: false,
    };

    setSubmitted(true);
    onCompleteInterview({
      boardConfidenceDelta: totals.board,
      squadMoraleDelta: totals.morale,
      reputationDelta: totals.rep,
      newsItem,
    });
  };

  const activeChoice = currentQuestion ? selectedAnswers[currentQuestion.id] : undefined;

  return (
    <div className="fixed inset-0 z-[65] flex items-center justify-center bg-black/80 p-3 sm:p-5">
      <div className="w-full max-w-3xl rounded-xl border border-white/15 club-workspace-bg text-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 club-card-header px-5 py-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <ClubBadge
              crest={currentClub.crest}
              shortName={currentClub.shortName}
              clubId={currentClub.id}
              size={30}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-semibold text-amber-400">
                <Mic className="h-3.5 w-3.5" />
                <span>
                  Sala de Imprensa · {currentClub.name} · {formatDateBR(save.currentDate)}
                </span>
              </div>
              <h2 className="font-display text-xl font-bold text-white truncate">
                Coletiva de Imprensa — {save.coach.name}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/15 club-card p-1.5 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Fechar coletiva"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Question Stepper */}
        <div className="flex items-center justify-between gap-2 border-b border-white/10 club-card px-5 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            {questions.map((q, idx) => {
              const isDone = Boolean(selectedAnswers[q.id]);
              const isCurr = idx === currentIdx;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  className={`rounded-md px-3 py-1 font-semibold cursor-pointer transition-colors ${
                    isCurr
                      ? 'club-btn-primary'
                      : isDone
                      ? 'border club-btn-soft'
                      : 'border border-white/10 club-card-header text-slate-300 hover:text-white'
                  }`}
                >
                  {idx + 1}. {q.topic}
                </button>
              );
            })}
          </div>
          <span className="font-mono text-slate-400 tabular-nums shrink-0">
            {answeredCount}/{questions.length} respondidas
          </span>
        </div>

        {/* Main Content */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4">
          {!submitted && currentQuestion && (
            <>
              {/* Journalist Prompt Card */}
              <div className="rounded-xl border border-white/10 club-card p-4 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="font-semibold club-text-accent">
                    {currentQuestion.journalist} · {currentQuestion.outlet}
                  </span>
                  <span className="font-mono">
                    Pergunta {currentIdx + 1} de {questions.length}
                  </span>
                </div>
                <p className="text-sm sm:text-base font-semibold text-white leading-relaxed">
                  &ldquo;{currentQuestion.prompt}&rdquo;
                </p>
              </div>

              {/* Response Choices */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-400">
                  Escolha sua resposta como técnico:
                </p>
                {currentQuestion.options.map((opt) => {
                  const isSel = activeChoice?.id === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectOption(currentQuestion.id, opt)}
                      className={`w-full rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                        isSel
                          ? 'club-border-accent club-bg-soft'
                          : 'border-white/10 club-card club-hover-border'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[11px] font-bold uppercase tracking-wide text-amber-300">
                          Tom: {opt.tone}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                          Dir {opt.boardDelta >= 0 ? `+${opt.boardDelta}` : opt.boardDelta} · Moral{' '}
                          {opt.moraleDelta >= 0 ? `+${opt.moraleDelta}` : opt.moraleDelta} · Rep{' '}
                          {opt.repDelta >= 0 ? `+${opt.repDelta}` : opt.repDelta}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">
                        &ldquo;{opt.text}&rdquo;
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Live Reaction after selecting an answer */}
              {activeChoice && (
                <div className="rounded-lg border club-border-accent club-bg-soft px-4 py-3 text-xs text-slate-100 flex items-start gap-2.5">
                  <Newspaper className="h-4 w-4 club-text-accent shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-white">Repercussão imediata da imprensa</p>
                    <p className="text-slate-300 mt-0.5">{activeChoice.pressReaction}</p>
                  </div>
                </div>
              )}

              {/* Optional Custom Quote on Final Question */}
              {currentIdx === questions.length - 1 && (
                <div className="rounded-lg border border-white/10 club-card p-3.5 space-y-1.5">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                    <MessageSquareQuote className="h-3.5 w-3.5 club-text-accent" />
                    Frase de destaque para a manchete (opcional)
                  </label>
                  <input
                    type="text"
                    maxLength={140}
                    value={customQuote}
                    onChange={(e) => setCustomQuote(e.target.value)}
                    placeholder="Ex: Esse grupo tem fome de vitória e vai honrar essa camisa até o fim!"
                    className="w-full rounded-lg border border-white/15 club-card-header club-focus px-3 py-2 text-xs text-white placeholder:text-slate-500"
                  />
                </div>
              )}
            </>
          )}

          {/* Post-Submission Summary */}
          {submitted && (
            <div className="rounded-xl border club-border-accent club-bg-soft p-5 space-y-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-7 w-7 club-text-accent shrink-0" />
                <div>
                  <h3 className="font-display text-2xl font-bold text-white">
                    Coletiva Encerrada e Publicada
                  </h3>
                  <p className="text-xs text-slate-300">
                    Suas declarações foram registradas no noticiário e refletiram no vestiário e na diretoria.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs">
                <div className="rounded-lg border border-white/10 club-card-header p-3">
                  <span className="text-slate-400 block">Confiança da Diretoria</span>
                  <strong className="font-mono text-lg font-bold club-text-accent tabular-nums">
                    {totals.board >= 0 ? `+${totals.board}` : totals.board}
                  </strong>
                </div>
                <div className="rounded-lg border border-white/10 club-card-header p-3">
                  <span className="text-slate-400 block">Moral do Elenco</span>
                  <strong className="font-mono text-lg font-bold club-text-secondary tabular-nums">
                    {totals.morale >= 0 ? `+${totals.morale}` : totals.morale}
                  </strong>
                </div>
                <div className="rounded-lg border border-white/10 club-card-header p-3">
                  <span className="text-slate-400 block">Reputação do Técnico</span>
                  <strong className="font-mono text-lg font-bold text-amber-400 tabular-nums">
                    {totals.rep >= 0 ? `+${totals.rep}` : totals.rep}
                  </strong>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 club-card-header px-5 py-3 text-xs">
          <div className="flex items-center gap-2 font-mono text-slate-300 tabular-nums">
            <TrendingUp className="h-3.5 w-3.5 club-text-accent" />
            <span>
              Impacto parcial: Dir {totals.board >= 0 ? `+${totals.board}` : totals.board} · Moral{' '}
              {totals.morale >= 0 ? `+${totals.morale}` : totals.morale} · Rep{' '}
              {totals.rep >= 0 ? `+${totals.rep}` : totals.rep}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {!submitted ? (
              <>
                {currentIdx > 0 && (
                  <button
                    type="button"
                    onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                    className="rounded-lg border border-white/15 club-card px-3 py-1.5 font-semibold text-slate-200 hover:brightness-125 cursor-pointer"
                  >
                    Anterior
                  </button>
                )}
                {currentIdx < questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                    className="rounded-lg club-btn-primary px-4 py-1.5 font-bold cursor-pointer"
                  >
                    Próxima Pergunta
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!allAnswered}
                    onClick={handleFinishConference}
                    className="inline-flex items-center gap-1.5 rounded-lg club-btn-primary px-4 py-1.5 font-bold disabled:opacity-45 cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Encerrar e Publicar Entrevista
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg club-btn-primary px-5 py-1.5 font-bold cursor-pointer"
              >
                Concluir
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
