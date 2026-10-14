import { centsToAmount } from '../domain/money';
import type { Condition, Position } from '../domain/player';
import type { PlayerPage } from '../domain/player-listing';
import type { PlayerView } from './player.record';

export interface PlayerResponse {
  id: number;
  name: string;
  position: Position;
  agility: number;
  age: number;
  condition: Condition;
  base_value: number;
  market_value: number;
  pace: number;
  shooting: number;
  passing: number;
  dribbling: number;
  defending: number;
  physical: number;
  potential: number;
  overall: number;
  club_id: number | null;
  club_name: string | null;
  club_acronym: string | null;
}

export function presentPlayer(player: PlayerView): PlayerResponse {
  return {
    id: player.id,
    name: player.name,
    position: player.position,
    agility: player.agility,
    age: player.age,
    condition: player.condition,
    base_value: centsToAmount(player.baseValue),
    market_value: centsToAmount(player.marketValue),
    ...player.attributes,
    potential: player.potential,
    overall: player.overall,
    club_id: player.clubId,
    club_name: player.club?.name ?? null,
    club_acronym: player.club?.acronym ?? null,
  };
}

export interface PlayerPageResponse {
  data: PlayerResponse[];
  meta: {
    page: number;
    limit: number;
    total_items: number;
    total_pages: number;
  };
}

export function presentPlayerPage(
  page: PlayerPage<PlayerView>,
): PlayerPageResponse {
  return {
    data: page.items.map(presentPlayer),
    meta: {
      page: page.page,
      limit: page.limit,
      total_items: page.totalItems,
      total_pages: page.totalPages,
    },
  };
}
