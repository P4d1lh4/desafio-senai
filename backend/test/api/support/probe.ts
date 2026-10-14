import { api, API_URL } from './http';

export async function requireApi(): Promise<void> {
  try {
    await api.get('/clubs');
  } catch (error) {
    const cause = error instanceof Error ? error.message : String(error);
    throw new Error(
      `A API não respondeu em ${API_URL}. Suba a API com o banco recém-criado e rode o roteiro de novo. Detalhe: ${cause}`,
    );
  }
}
