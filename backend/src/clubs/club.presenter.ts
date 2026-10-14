import { formatBrasiliaDateTime } from '../domain/datetime';
import { centsToAmount } from '../domain/money';
import {
  presentPlayer,
  type PlayerResponse,
} from '../players/player.presenter';
import type { ClubDetails, ClubSummary, SquadMember } from './club.record';

export interface ClubResponse {
  id: number;
  name: string;
  acronym: string;
  cash: number;
  squad_value: number;
  net_worth: number;
}

export interface SquadMemberResponse extends PlayerResponse {
  contract: {
    purchase_value: number;
    loyalty_until: string;
    remaining_days: number;
    penalty_rate: number;
  };
}

export interface ClubDetailsResponse extends ClubResponse {
  players: SquadMemberResponse[];
}

export function presentClub(club: ClubSummary): ClubResponse {
  return {
    id: club.id,
    name: club.name,
    acronym: club.acronym,
    cash: centsToAmount(club.cash),
    squad_value: centsToAmount(club.squadValue),
    net_worth: centsToAmount(club.netWorth),
  };
}

function presentSquadMember(member: SquadMember): SquadMemberResponse {
  return {
    ...presentPlayer(member),
    contract: {
      purchase_value: centsToAmount(member.contract.purchaseValue),
      loyalty_until: formatBrasiliaDateTime(member.contract.loyaltyUntil),
      remaining_days: member.contract.remainingDays,
      penalty_rate: member.contract.penaltyRate,
    },
  };
}

export function presentClubDetails(club: ClubDetails): ClubDetailsResponse {
  return {
    ...presentClub(club),
    players: club.players.map(presentSquadMember),
  };
}
