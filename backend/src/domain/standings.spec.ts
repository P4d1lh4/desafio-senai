import { rankStandings } from './standings';

describe('rankStandings (RN21)', () => {
  it('ordena o exemplo de 6 clubes e 4 partidas do enunciado', () => {
    const clubs = [
      { id: 1, name: 'Águias FC' },
      { id: 2, name: 'Delta FC' },
      { id: 3, name: 'Gama SC' },
      { id: 4, name: 'Épsilon EC' },
      { id: 5, name: 'Tubarões EC' },
      { id: 6, name: 'Mangue FC' },
    ];
    const matches = [
      { homeClubId: 1, awayClubId: 2, homeGoals: 1, awayGoals: 2 },
      { homeClubId: 3, awayClubId: 4, homeGoals: 2, awayGoals: 1 },
      { homeClubId: 4, awayClubId: 1, homeGoals: 3, awayGoals: 2 },
      { homeClubId: 2, awayClubId: 3, homeGoals: 0, awayGoals: 1 },
    ];

    expect(
      rankStandings(clubs, matches).map((row) => [
        row.position,
        row.clubName,
        row.points,
        row.goalDifference,
        row.goalsFor,
      ]),
    ).toEqual([
      [1, 'Gama SC', 6, 2, 3],
      [2, 'Épsilon EC', 3, 0, 4],
      [3, 'Delta FC', 3, 0, 2],
      [4, 'Mangue FC', 0, 0, 0],
      [5, 'Tubarões EC', 0, 0, 0],
      [6, 'Águias FC', 0, -2, 3],
    ]);
  });

  it('devolve o exemplo de 2.4.3, com o clube que ainda não jogou zerado', () => {
    const clubs = [
      { id: 1, name: 'Águias FC' },
      { id: 2, name: 'Delta FC' },
      { id: 3, name: 'Gama SC' },
    ];
    const matches = [
      { homeClubId: 1, awayClubId: 2, homeGoals: 1, awayGoals: 2 },
    ];

    expect(rankStandings(clubs, matches)).toEqual([
      {
        position: 1,
        clubId: 2,
        clubName: 'Delta FC',
        played: 1,
        wins: 1,
        draws: 0,
        losses: 0,
        goalsFor: 2,
        goalsAgainst: 1,
        goalDifference: 1,
        points: 3,
      },
      {
        position: 2,
        clubId: 3,
        clubName: 'Gama SC',
        played: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        goalDifference: 0,
        points: 0,
      },
      {
        position: 3,
        clubId: 1,
        clubName: 'Águias FC',
        played: 1,
        wins: 0,
        draws: 0,
        losses: 1,
        goalsFor: 1,
        goalsAgainst: 2,
        goalDifference: -1,
        points: 0,
      },
    ]);
  });

  it('conta empate como 1 ponto e desempata nomes iguais pelo id', () => {
    const clubs = [
      { id: 7, name: 'Águias FC' },
      { id: 2, name: 'Aguias FC' },
    ];
    const matches = [
      { homeClubId: 7, awayClubId: 2, homeGoals: 1, awayGoals: 1 },
    ];

    expect(
      rankStandings(clubs, matches).map((row) => [
        row.clubId,
        row.draws,
        row.points,
      ]),
    ).toEqual([
      [2, 1, 1],
      [7, 1, 1],
    ]);
  });
});
