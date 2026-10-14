import type { LoyaltyEnd } from './dates';
import { CLUB_NAME_60, type PlayerBody } from './factories';
import { api, type ApiResponse } from './http';
import { id, obj, objects, str, type Json, type JsonObject } from './json';
import {
  compareNames,
  positionRank,
  type Condition,
  type Position,
} from './money';

export interface ClubPlan {
  name: string;
  acronym: string;
  sent?: string;
}

export const CLUBS = {
  aguias: { name: 'Águias FC', acronym: 'AGU' },
  aguiasSemAcento: { name: 'Aguias FC', acronym: 'AGF' },
  anaLima: { name: 'Ana Lima EC', acronym: 'ALE' },
  anaHifenLima: { name: 'Ana-Lima EC', acronym: 'ANE' },
  delta: { name: 'Delta FC', acronym: 'DEL' },
  epsilon: { name: 'Épsilon EC', acronym: 'EPS' },
  gama: { name: 'Gama SC', acronym: 'GAM' },
  tubaroes: { name: 'Tubarões EC', acronym: 'TUB' },
  mangue: { name: 'Mangue FC', acronym: 'MAN' },
  corujas: { name: 'Corujas do Cabo', acronym: 'CDC' },
  falcoes: { name: 'Falcões do Agreste', acronym: 'FDA' },
  leoes: { name: 'Leões da Serra', acronym: 'LDS' },
  gavioes: { name: 'Gaviões do Sertão', acronym: 'GDS' },
  vilaNova: {
    name: 'Vila Nova EC',
    acronym: 'VNE',
    sent: '  Vila   Nova   EC ',
  },
  saoPaulo: { name: 'São-Paulo F.C.', acronym: 'SPF' },
  bravos: { name: CLUB_NAME_60, acronym: 'BDN' },
  urubus: { name: 'Urubus da Mata', acronym: 'UDM' },
  onda: { name: 'Onda Verde FC', acronym: 'OVF' },
  xavante: { name: 'Xavante Clube', acronym: 'XAC' },
  zebra: { name: 'Zebra Azul FC', acronym: 'ZAF' },
} as const satisfies Record<string, ClubPlan>;

export type ClubKey = keyof typeof CLUBS;

export function ensureStatusBody(
  response: ApiResponse,
  status: number,
  label: string,
): Json | undefined {
  if (response.status !== status) {
    throw new Error(
      `${label} respondeu ${response.status} em vez de ${status}: ${response.text}`,
    );
  }
  return response.body;
}

export function ensureStatus(
  response: ApiResponse,
  status: number,
  label: string,
): JsonObject {
  return obj(ensureStatusBody(response, status, label));
}

export async function ensureClub(key: ClubKey): Promise<number> {
  const plan: ClubPlan = CLUBS[key];
  const listing = ensureStatusBody(await api.get('/clubs'), 200, 'GET /clubs');
  const existing = objects(listing).find((club) => club.name === plan.name);
  if (existing) {
    return id(existing.id);
  }
  const created = ensureStatus(
    await api.post('/clubs', {
      name: plan.sent ?? plan.name,
      acronym: plan.acronym,
    }),
    201,
    `POST /clubs (${plan.name})`,
  );
  return id(created.id);
}

export async function createPlayer(body: PlayerBody): Promise<JsonObject> {
  return ensureStatus(
    await api.post('/players', body),
    201,
    `POST /players (${body.name})`,
  );
}

export async function createPlayerId(body: PlayerBody): Promise<number> {
  return id((await createPlayer(body)).id);
}

export async function getPlayer(playerId: number): Promise<JsonObject> {
  return ensureStatus(
    await api.get(`/players/${playerId}`),
    200,
    `GET /players/${playerId}`,
  );
}

export async function getClub(clubId: number): Promise<JsonObject> {
  return ensureStatus(
    await api.get(`/clubs/${clubId}`),
    200,
    `GET /clubs/${clubId}`,
  );
}

export interface PlayerEdit {
  name: string;
  position: Position;
  agility: number;
  age: number;
}

export async function editPlayer(
  playerId: number,
  edit: PlayerEdit,
): Promise<JsonObject> {
  return ensureStatus(
    await api.put(`/players/${playerId}`, edit),
    200,
    `PUT /players/${playerId}`,
  );
}

export async function editPlayerFields(
  playerId: number,
  changes: Partial<PlayerEdit>,
): Promise<JsonObject> {
  const current = await getPlayer(playerId);
  return editPlayer(playerId, {
    name: str(current.name),
    position: str(current.position) as Position,
    agility: id(current.agility),
    age: id(current.age),
    ...changes,
  });
}

export async function setCondition(
  playerId: number,
  condition: Condition,
): Promise<JsonObject> {
  return ensureStatus(
    await api.patch(`/players/${playerId}/condition`, { condition }),
    200,
    `PATCH /players/${playerId}/condition (${condition})`,
  );
}

export async function deletePlayer(playerId: number): Promise<void> {
  const response = await api.delete(`/players/${playerId}`);
  if (response.status !== 204) {
    throw new Error(
      `DELETE /players/${playerId} respondeu ${response.status}: ${response.text}`,
    );
  }
}

export async function buy(
  playerId: number,
  clubId: number,
  loyalty: LoyaltyEnd,
): Promise<JsonObject> {
  return ensureStatus(
    await api.post(`/players/${playerId}/buy`, {
      club_id: clubId,
      loyalty_until: loyalty.sent,
    }),
    200,
    `POST /players/${playerId}/buy (clube ${clubId})`,
  );
}

export async function sell(playerId: number): Promise<JsonObject> {
  return ensureStatus(
    await api.post(`/players/${playerId}/sell`),
    200,
    `POST /players/${playerId}/sell`,
  );
}

export interface LineupBody {
  formation: string;
  player_ids: number[];
}

export async function setLineup(
  clubId: number,
  lineup: LineupBody,
): Promise<JsonObject> {
  return ensureStatus(
    await api.put(`/clubs/${clubId}/lineup`, lineup),
    200,
    `PUT /clubs/${clubId}/lineup`,
  );
}

export async function playMatch(
  homeClubId: number,
  awayClubId: number,
): Promise<JsonObject> {
  return ensureStatus(
    await api.post('/matches', {
      home_club_id: homeClubId,
      away_club_id: awayClubId,
    }),
    201,
    `POST /matches (${homeClubId} x ${awayClubId})`,
  );
}

export function compareSquad(a: JsonObject, b: JsonObject): number {
  return (
    positionRank(str(a.position)) - positionRank(str(b.position)) ||
    compareNames(str(a.name), str(b.name)) ||
    id(a.id) - id(b.id)
  );
}

export function compareClubsByName(a: JsonObject, b: JsonObject): number {
  return compareNames(str(a.name), str(b.name)) || id(a.id) - id(b.id);
}
