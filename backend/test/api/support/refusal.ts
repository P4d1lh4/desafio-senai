import { api, type ApiResponse } from './http';
import { obj, type Json } from './json';

export type Observation = () => Promise<unknown>;

export function expectRefusalBody(response: ApiResponse, status: number): void {
  expect(response.status).toBe(status);
  const body = obj(response.body);
  expect(typeof body.message).toBe('string');
  expect(body.message).not.toBe('');
}

export async function expectRefusal(
  status: number,
  request: () => Promise<ApiResponse>,
  observe: Observation,
): Promise<ApiResponse> {
  const before = await observe();
  const response = await request();
  expectRefusalBody(response, status);
  const after = await observe();
  expect(after).toEqual(before);
  return response;
}

async function bodyOf(path: string): Promise<Json | undefined> {
  return (await api.get(path)).body;
}

export const observe = {
  player:
    (playerId: number): Observation =>
    () =>
      bodyOf(`/players/${playerId}`),
  club:
    (clubId: number): Observation =>
    () =>
      bodyOf(`/clubs/${clubId}`),
  clubs: (): Observation => () => bodyOf('/clubs'),
  transactions:
    (clubId: number): Observation =>
    () =>
      bodyOf(`/clubs/${clubId}/transactions`),
  lineup:
    (clubId: number): Observation =>
    () =>
      bodyOf(`/clubs/${clubId}/lineup`),
  matches: (): Observation => () => bodyOf('/matches'),
  players:
    (query: string): Observation =>
    () =>
      bodyOf(`/players?${query}`),
  all:
    (...observations: Observation[]): Observation =>
    () =>
      Promise.all(observations.map((observation) => observation())),
};
