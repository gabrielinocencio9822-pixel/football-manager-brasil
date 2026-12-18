import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  Check,
  RefreshCw,
  Trash2,
  Upload,
  User,
  Users,
} from 'lucide-react';
import {
  CoachProfile,
  CoachReputationTier,
  CoachingStyle,
  StaffMember,
} from '../types/game';
import { NATIONALITIES } from '../data/countriesAndLeagues';
import { calculateAgeFromBirth, compressImageFile } from '../utils/formatters';
import { generateCoachStaff } from '../utils/staffGenerator';
import {
  deleteSavedCoachPreset,
  listSavedCoachPresets,
  SavedCoachPreset,
  upsertSavedCoachPreset,
} from '../utils/gameSettings';
import { soundEngine } from '../utils/soundEngine';

interface CoachCreatorProps {
  coachNumber?: number;
  initialSaveName?: string;
  standaloneMode?: boolean;
  onCancel: () => void;
  onComplete: (coach: CoachProfile, staff: StaffMember[], saveName: string) => void;
}

const COACHING_STYLES: { style: CoachingStyle; summary: string }[] = [
  { style: 'Ofensivo', summary: 'Prioriza posse no campo adversário, laterais avançados e criação constante.' },
  { style: 'Equilibrado', summary: 'Alterna compactação defensiva com transições rápidas conforme o placar.' },
  { style: 'Defensivo', summary: 'Linhas baixas organizadas, marcação rígida e exploração de erros rivais.' },
  { style: 'Posse de Bola', summary: 'Construção paciente desde a defesa com passes curtos e superioridade no meio.' },
  { style: 'Contra-Ataque', summary: 'Atrai a pressão e aciona atacantes velozes em verticalidade imediata.' },
  { style: 'Pressão Alta', summary: 'Marcação adiantada na saída de bola adversária e recuperação no terço final.' },
];

const REPUTATION_TIERS: { tier: CoachReputationTier; score: number; staffOffset: number; desc: string }[] = [
  { tier: 'Novato / Promessa', score: 35, staffOffset: -2, desc: 'Início de carreira sem renome prévio. Exige conquistas nas divisões de base ou acesso.' },
  { tier: 'Treinador Regional', score: 52, staffOffset: 0, desc: 'Experiência estadual e em divisões intermediárias, boa aceitação em clubes médios.' },
  { tier: 'Treinador Licenciado PRO', score: 68, staffOffset: 1, desc: 'Formação tática de elite reconhecida por diretorias da Série A e Europa.' },
  { tier: 'Ex-Jogador Mundial', score: 82, staffOffset: 2, desc: 'Prestígio imediato com vestiário, torcida e clubes de grande orçamento.' },
];

const PRESET_PORTRAIT = '/src/assets/images/coach_preset_portrait_1797031003658.jpg';

export const CoachCreator: React.FC<CoachCreatorProps> = ({
  coachNumber = 1,
  initialSaveName,
  standaloneMode = false,
  onCancel,
  onComplete,
}) => {
  const isAdditionalCoach = coachNumber > 1;
  const [name, setName] = useState(isAdditionalCoach ? `Técnico ${coachNumber}` : 'Gabriel Pinheiro');
  const [saveName, setSaveName] = useState(initialSaveName || 'Carreira Brasil 2027');
  const [nationality, setNationality] = useState('Brasil');
  const [birthDate, setBirthDate] = useState('1988-05-14');
  const [city, setCity] = useState('São Paulo');
  const [style, setStyle] = useState<CoachingStyle>('Equilibrado');
  const [repTier, setRepTier] = useState<CoachReputationTier>('Treinador Licenciado PRO');
  const [photoUrl, setPhotoUrl] = useState<string>(PRESET_PORTRAIT);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [savedPresets, setSavedPresets] = useState<SavedCoachPreset[]>(() => listSavedCoachPresets());
  const [loadedPresetId, setLoadedPresetId] = useState<string | null>(null);

  const selectedRep = REPUTATION_TIERS.find((r) => r.tier === repTier) || REPUTATION_TIERS[2];
  const [staff, setStaff] = useState<StaffMember[]>(() =>
    generateCoachStaff('Brasil', selectedRep.staffOffset)
  );

  const fileInputRef = useRef<HTMLInputElement>(null);
  const calculatedAge = calculateAgeFromBirth(birthDate, '2027-07-01');

  const handleNationalityChange = (newNat: string) => {
    setNationality(newNat);
  };

  const handleRepChange = (tier: CoachReputationTier) => {
    soundEngine.playTabSwitch();
    setRepTier(tier);
    const meta = REPUTATION_TIERS.find((r) => r.tier === tier);
    if (meta) {
      setStaff(generateCoachStaff(nationality, meta.staffOffset));
    }
  };

  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhotoError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 280);
      setPhotoUrl(compressed);
    } catch {
      setPhotoError('Não foi possível carregar a foto selecionada.');
    } finally {
      e.target.value = '';
    }
  };

  const handleStaffNameEdit = (id: string, newName: string) => {
    setStaff((prev) => prev.map((m) => (m.id === id ? { ...m, name: newName } : m)));
  };

  const handleStaffNationalityEdit = (id: string, newNationality: string) => {
    setStaff((prev) =>
      prev.map((m) => (m.id === id ? { ...m, nationality: newNationality } : m))
    );
  };

  const handleRerollStaff = () => {
    soundEngine.playTabSwitch();
    setStaff(generateCoachStaff(nationality, selectedRep.staffOffset));
  };

  const buildCoachObject = (): CoachProfile | null => {
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setNameError('Informe o nome completo do treinador (mínimo 2 caracteres).');
      return null;
    }
    setNameError(null);

    return {
      id: loadedPresetId || `coach_${Date.now()}`,
      name: trimmed,
      nationality,
      birthDate,
      city: city.trim() || 'São Paulo',
      photoUrl,
      style,
      reputationTier: repTier,
      reputationScore: selectedRep.score,
      careerStats: {
        matches: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        titles: 0,
        signings: 0,
        sales: 0,
        youthPromoted: 0,
      },
      jobHistory: [],
      trophies: [],
    };
  };

  const handleSavePresetToGallery = () => {
    const built = buildCoachObject();
    if (!built) return;
    soundEngine.playMenuConfirm();
    const updated = upsertSavedCoachPreset(built, staff);
    setSavedPresets(updated);
    setLoadedPresetId(built.id);
    setSavedNotice(`${built.name} salvo na Galeria de Treinadores.`);
  };

  const handleLoadPreset = (preset: SavedCoachPreset) => {
    soundEngine.playTabSwitch();
    setLoadedPresetId(preset.coach.id);
    setName(preset.coach.name);
    setNationality(preset.coach.nationality);
    setBirthDate(preset.coach.birthDate);
    setCity(preset.coach.city);
    setStyle(preset.coach.style);
    setRepTier(preset.coach.reputationTier);
    setPhotoUrl(preset.coach.photoUrl);
    setStaff(preset.staff);
    setNameError(null);
    setSavedNotice(`Perfil "${preset.coach.name}" carregado.`);
  };

  const handleDeletePreset = (id: string) => {
    soundEngine.playMenuBack();
    const updated = deleteSavedCoachPreset(id);
    setSavedPresets(updated);
    if (loadedPresetId === id) setLoadedPresetId(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const coach = buildCoachObject();
    if (!coach) return;
    soundEngine.playMenuConfirm();
    upsertSavedCoachPreset(coach, staff);
    onComplete(coach, staff, saveName.trim() || `Carreira de ${coach.name}`);
  };

  return (
    <div className="min-h-screen ps2-console-bg ps2-carbon-mesh text-slate-100 ps2-screen-enter">
      {/* Console Top Header Bar */}
      <header className="ps2-header-bar px-6 py-4 lg:px-12 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            data-gp-back="true"
            onClick={() => {
              soundEngine.playMenuBack();
              onCancel();
            }}
            className="inline-flex items-center gap-2 rounded-sm border border-slate-600/60 bg-slate-900/90 px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-slate-200 hover:border-amber-400/60 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar ao Menu
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-wider text-white truncate">
              {standaloneMode
                ? 'Estúdio de Treinador'
                : isAdditionalCoach
                  ? `Criação do Técnico ${coachNumber} de 10`
                  : 'Criação do Treinador'}
            </h1>
            <p className="text-xs text-slate-300">
              {standaloneMode
                ? 'Monte treinadores personalizados, salve na galeria ou inicie uma nova carreira'
                : isAdditionalCoach
                  ? `Save "${saveName}" · Adicione até 10 treinadores humanos no mesmo save`
                  : 'Etapa 1 de 2 · Perfil profissional e comissão técnica própria'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            data-gp-r2="true"
            onClick={handleSavePresetToGallery}
            className="ps2-action-gold inline-flex items-center gap-2 rounded-sm px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookmarkCheck className="h-4 w-4" />
            Salvar na Galeria
          </button>
          <button
            type="submit"
            form="coach-creator-form"
            data-gp-start="true"
            className="ps2-action-primary inline-flex items-center gap-2 rounded-sm px-5 py-2.5 text-sm font-extrabold uppercase tracking-wider text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            {standaloneMode ? 'Escolher Clube e Iniciar' : 'Escolher Clube'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </header>

      <form
        id="coach-creator-form"
        onSubmit={handleSubmit}
        className="mx-auto max-w-6xl px-6 py-8 lg:px-12 grid grid-cols-1 gap-8 lg:grid-cols-12"
      >
        {/* Left: Saved Gallery + Personal Info & Photo */}
        <div className="lg:col-span-7 space-y-6">
          {savedNotice && (
            <div className="ps2-panel rounded-sm border-l-4 club-border-accent px-4 py-2.5 text-xs font-semibold club-text-accent flex items-center justify-between gap-3">
              <span>{savedNotice}</span>
              <button
                type="button"
                onClick={() => setSavedNotice(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                OK
              </button>
            </div>
          )}

          {savedPresets.length > 0 && (
            <section className="ps2-panel rounded-sm overflow-hidden">
              <div className="ps2-plate px-5 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-amber-400" />
                  <h2 className="font-display text-lg font-extrabold uppercase tracking-wider text-white">
                    Galeria de Treinadores Salvos ({savedPresets.length})
                  </h2>
                </div>
                {loadedPresetId && (
                  <button
                    type="button"
                    onClick={() => setLoadedPresetId(null)}
                    className="text-[11px] font-bold uppercase tracking-wider text-amber-300 hover:text-white cursor-pointer"
                  >
                    Novo Perfil
                  </button>
                )}
              </div>
              <div className="p-4 flex flex-wrap gap-2.5 max-h-44 overflow-y-auto">
                {savedPresets.map((preset) => {
                  const active = loadedPresetId === preset.id;
                  return (
                    <div
                      key={preset.id}
                      className={`flex items-center gap-2 rounded-sm border px-3 py-2 text-xs transition-colors ${
                        active
                          ? 'club-border-accent club-bg-soft text-white'
                          : 'border-slate-700/80 club-card-header text-slate-200'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleLoadPreset(preset)}
                        className="flex items-center gap-2 text-left cursor-pointer"
                      >
                        <div className="h-7 w-7 overflow-hidden rounded-sm border border-slate-700 bg-slate-900 flex items-center justify-center shrink-0">
                          {preset.coach.photoUrl ? (
                            <img
                              src={preset.coach.photoUrl}
                              alt={preset.coach.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <User className="h-4 w-4 text-slate-500" />
                          )}
                        </div>
                        <div>
                          <p className="font-bold text-white leading-tight">{preset.coach.name}</p>
                          <p className="text-[11px] text-slate-400">
                            {preset.coach.style} · Rep {preset.coach.reputationScore}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePreset(preset.id)}
                        title="Excluir treinador salvo"
                        className="ml-1 text-slate-500 hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <section className="ps2-panel rounded-sm overflow-hidden">
            <div className="ps2-plate px-6 py-3.5">
              <h2 className="font-display text-xl font-extrabold uppercase tracking-wider text-white">
                Dados Pessoais e Identidade
              </h2>
            </div>

            <div className="p-6 space-y-6">
              {/* Photo Picker */}
              <div className="flex flex-wrap items-center gap-6">
                <div className="h-24 w-24 shrink-0 overflow-hidden rounded-sm border-2 border-slate-600/80 club-card-header flex items-center justify-center shadow-lg">
                  {photoUrl ? (
                    <img
                      src={photoUrl}
                      alt={name || 'Treinador'}
                      referrerPolicy="no-referrer"
                      onError={() => setPhotoUrl('')}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User className="h-10 w-10 text-slate-500" />
                  )}
                </div>

                <div className="space-y-2.5 flex-1 min-w-[200px]">
                  <p className="text-sm font-bold uppercase tracking-wider text-slate-200">
                    Retrato do Treinador
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-2 rounded-sm border border-slate-600/70 club-card-header px-3.5 py-2 text-xs font-semibold text-slate-200 club-hover-border hover:text-white cursor-pointer"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      Enviar da Galeria
                    </button>
                    <button
                      type="button"
                      onClick={() => setPhotoUrl(PRESET_PORTRAIT)}
                      className="rounded-sm border border-slate-600/70 club-card-header px-3.5 py-2 text-xs font-semibold text-slate-300 club-hover-border hover:text-white cursor-pointer"
                    >
                      Usar Retrato Padrão
                    </button>
                    <button
                      type="button"
                      onClick={() => setPhotoUrl('')}
                      className="rounded-sm border border-slate-800 club-card-header px-3 py-2 text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
                    >
                      Sem Foto
                    </button>
                  </div>
                  {photoError && <p className="text-xs text-red-400">{photoError}</p>}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleUploadPhoto}
                    className="hidden"
                  />
                </div>
              </div>

              {/* Form Fields */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="coach-name" className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    Nome do Treinador
                  </label>
                  <input
                    id="coach-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: Telê Santana"
                    className="w-full rounded-sm border border-slate-700 club-card-header px-3.5 py-2.5 text-sm text-white club-focus"
                  />
                  {nameError && <p className="mt-1 text-xs text-red-400">{nameError}</p>}
                </div>

                <div>
                  <label htmlFor="coach-nat" className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    Nacionalidade
                  </label>
                  <select
                    id="coach-nat"
                    value={nationality}
                    onChange={(e) => handleNationalityChange(e.target.value)}
                    className="w-full rounded-sm border border-slate-700 club-card-header px-3.5 py-2.5 text-sm text-white club-focus"
                  >
                    {NATIONALITIES.map((nat) => (
                      <option key={nat} value={nat}>
                        {nat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="coach-city" className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    Cidade
                  </label>
                  <input
                    id="coach-city"
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Ex: Belo Horizonte"
                    className="w-full rounded-sm border border-slate-700 club-card-header px-3.5 py-2.5 text-sm text-white club-focus"
                  />
                </div>

                <div>
                  <label htmlFor="coach-birth" className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    Nascimento <span className="club-text-accent font-mono tabular-nums">({calculatedAge} anos)</span>
                  </label>
                  <input
                    id="coach-birth"
                    type="date"
                    value={birthDate}
                    min="1945-01-01"
                    max="2006-01-01"
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="w-full rounded-sm border border-slate-700 club-card-header px-3.5 py-2.5 text-sm font-mono text-white club-focus"
                  />
                </div>

                {!isAdditionalCoach && (
                  <div>
                    <label htmlFor="save-name" className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                      Nome do Save (Memory Card)
                    </label>
                    <input
                      id="save-name"
                      type="text"
                      value={saveName}
                      onChange={(e) => setSaveName(e.target.value)}
                      placeholder="Ex: Carreira Brasil 2027"
                      className="w-full rounded-sm border border-slate-700 club-card-header px-3.5 py-2.5 text-sm text-white club-focus"
                    />
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Coaching Style & Reputation */}
          <section className="ps2-panel rounded-sm overflow-hidden">
            <div className="ps2-plate px-6 py-3.5">
              <h2 className="font-display text-xl font-extrabold uppercase tracking-wider text-white">
                Estilo Tático e Reputação Inicial
              </h2>
            </div>

            <div className="p-6 space-y-6">
              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-300">Estilo de Treinador</p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {COACHING_STYLES.map((item) => {
                    const active = style === item.style;
                    return (
                      <button
                        key={item.style}
                        type="button"
                        onClick={() => {
                          soundEngine.playTabSwitch();
                          setStyle(item.style);
                        }}
                        className={`rounded-sm border p-3 text-left transition-colors cursor-pointer ${
                          active
                            ? 'club-border-accent club-bg-soft shadow-inner'
                            : 'border-slate-700/80 club-card-header hover:border-slate-500'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-white">{item.style}</span>
                          {active && <Check className="h-4 w-4 club-text-accent" />}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-400">{item.summary}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-300">Nível de Reputação</p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {REPUTATION_TIERS.map((item) => {
                    const active = repTier === item.tier;
                    return (
                      <button
                        key={item.tier}
                        type="button"
                        onClick={() => handleRepChange(item.tier)}
                        className={`rounded-sm border p-3 text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-amber-400 bg-amber-500/15'
                            : 'border-slate-700/80 club-card-header hover:border-slate-500'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-white">{item.tier}</span>
                          <span className="font-mono text-xs font-bold text-amber-400 tabular-nums">
                            Rep {item.score}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-400">{item.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right: Coach Technical Staff (Linked to Coach) */}
        <div className="lg:col-span-5 space-y-6">
          <section className="ps2-panel rounded-sm overflow-hidden">
            <div className="ps2-plate px-5 py-3.5 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-extrabold uppercase tracking-wider text-white">
                  Sua Comissão Técnica
                </h2>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  Vinculada a você — acompanha sua carreira em qualquer clube.
                </p>
              </div>
              <button
                type="button"
                onClick={handleRerollStaff}
                className="inline-flex items-center gap-1.5 rounded-sm border border-slate-600/70 club-card-header px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-slate-200 hover:border-amber-400/60 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Sortear
              </button>
            </div>

            <div className="p-5 space-y-2.5">
              {staff.map((member) => (
                <div
                  key={member.id}
                  className="ps2-panel-dark rounded-sm p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold uppercase tracking-wide club-text-accent">{member.role}</span>
                    <span className="font-mono text-slate-400 tabular-nums">
                      Nível {member.rating}/20 · {member.age} anos
                    </span>
                  </div>
                  <input
                    type="text"
                    value={member.name}
                    onChange={(e) => handleStaffNameEdit(member.id, e.target.value)}
                    aria-label={`Nome do ${member.role}`}
                    className="w-full rounded-sm border border-slate-700 club-card px-2.5 py-1.5 text-sm font-medium text-white club-focus"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <div className="flex items-center gap-1.5">
                      <label
                        htmlFor={`staff_nat_${member.id}`}
                        className="text-[11px] text-slate-400"
                      >
                        Nacionalidade:
                      </label>
                      <select
                        id={`staff_nat_${member.id}`}
                        value={member.nationality}
                        onChange={(e) => handleStaffNationalityEdit(member.id, e.target.value)}
                        aria-label={`Nacionalidade do ${member.role}`}
                        className="rounded-sm border border-slate-700 club-card px-2 py-0.5 text-xs text-white club-focus cursor-pointer"
                      >
                        {!NATIONALITIES.includes(member.nationality) && (
                          <option value={member.nationality}>{member.nationality}</option>
                        )}
                        {NATIONALITIES.map((nat) => (
                          <option key={nat} value={nat}>
                            {nat}
                          </option>
                        ))}
                      </select>
                    </div>
                    <span className="text-xs text-slate-400">
                      Especialidade: <strong className="text-slate-200">{member.specialty}</strong>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <div className="ps2-panel rounded-sm p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold uppercase tracking-wide text-white">Pronto para escolher seu destino?</p>
              <p className="text-xs text-slate-400 mt-0.5">
                Você poderá assumir um clube existente, iniciar desempregado ou criar seu próprio clube.
              </p>
            </div>
            <button
              type="submit"
              className="ps2-action-primary inline-flex items-center gap-2 rounded-sm px-5 py-2.5 text-sm font-extrabold uppercase tracking-wider text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              Avançar
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
