import type { Formation } from '../domain/match';
import {
  presentPlayer,
  type PlayerResponse,
} from '../players/player.presenter';
import type { LineupView } from './lineup.service';

export interface LineupResponse {
  club_id: number;
  formation: Formation | null;
  complete: boolean;
  players: PlayerResponse[];
}

export function presentLineup(lineup: LineupView): LineupResponse {
  return {
    club_id: lineup.clubId,
    formation: lineup.formation,
    complete: lineup.complete,
    players: lineup.players.map(presentPlayer),
  };
}
