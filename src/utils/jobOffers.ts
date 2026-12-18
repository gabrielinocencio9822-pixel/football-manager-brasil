import { Club, CoachProfile, JobOffer } from '../types/game';
import { COUNTRIES, DIVISIONS } from '../data/countriesAndLeagues';

export function generateJobOffersForCoach(
  coach: CoachProfile,
  clubs: Club[],
  currentDate: string,
  excludeClubId: string | null = null
): JobOffer[] {
  const playableCountryIds = new Set(COUNTRIES.filter((c) => c.playable).map((c) => c.id));
  const minRep = Math.max(55, coach.reputationScore - 18);
  const maxRep = Math.min(98, coach.reputationScore + 12);

  const candidates = clubs
    .filter(
      (c) =>
        playableCountryIds.has(c.countryId) &&
        c.divisionId !== 'reserve_pool' &&
        c.id !== excludeClubId &&
        c.reputation >= minRep &&
        c.reputation <= maxRep
    )
    .sort(() => Math.random() - 0.5);

  const fallback =
    candidates.length >= 3
      ? candidates
      : clubs
          .filter((c) => playableCountryIds.has(c.countryId) && c.divisionId !== 'reserve_pool' && c.id !== excludeClubId)
          .sort((a, b) => Math.abs(a.reputation - coach.reputationScore) - Math.abs(b.reputation - coach.reputationScore));

  return fallback.slice(0, 4).map((club, idx) => {
    const country = COUNTRIES.find((c) => c.id === club.countryId);
    const division = DIVISIONS.find((d) => d.id === club.divisionId);
    const weeklySalary = Math.max(8000, Math.round((club.reputation * 750) / 500) * 500);
    return {
      id: `offer_${club.id}_${Date.now()}_${idx}`,
      clubId: club.id,
      clubName: club.name,
      countryName: country?.name || 'Brasil',
      divisionName: division?.name || 'Divisão Nacional',
      weeklySalary,
      transferBudget: club.budget,
      objective: club.boardExpectation,
      date: currentDate,
    };
  });
}
