import type {
  ClubSort,
  Condition,
  ContractStatus,
  DuelAttribute,
  MatchResult,
  PlayerSort,
  Position,
  TransactionType,
} from './api/types'

export const POSITION_LABELS: Record<Position, string> = {
  GOL: 'Goleiro',
  ZAG: 'Zagueiro',
  LAT: 'Lateral',
  MEI: 'Meia',
  ATA: 'Atacante',
}

export const CONDITION_LABELS: Record<Condition, string> = {
  APTO: 'Apto',
  MAL_CONDICIONADO: 'Mal condicionado',
  DOENTE: 'Doente',
}

export const PLAYER_SORT_LABELS: Record<PlayerSort, string> = {
  name: 'Nome',
  value_desc: 'Maior valor de mercado',
  value_asc: 'Menor valor de mercado',
  age_asc: 'Mais novos',
  age_desc: 'Mais velhos',
  position: 'Posição',
}

export const CLUB_SORT_LABELS: Record<ClubSort, string> = {
  name: 'Nome',
  net_worth_desc: 'Maior patrimônio',
  net_worth_asc: 'Menor patrimônio',
}

export const TRANSACTION_TYPE_LABELS: Record<TransactionType, string> = {
  COMPRA: 'Compra',
  VENDA: 'Venda',
}

export const CONTRACT_STATUS_LABELS: Record<ContractStatus, string> = {
  ATIVO: 'Ativo',
  ENCERRADO: 'Encerrado',
  RESCINDIDO: 'Rescindido',
}

export const MATCH_RESULT_LABELS: Record<MatchResult, string> = {
  MANDANTE: 'Vitória do mandante',
  VISITANTE: 'Vitória do visitante',
  EMPATE: 'Empate',
}

export const DUEL_ATTRIBUTE_LABELS: Record<DuelAttribute, string> = {
  shooting: 'Finalização',
  passing: 'Passe',
  dribbling: 'Drible',
  defending: 'Defesa',
}
