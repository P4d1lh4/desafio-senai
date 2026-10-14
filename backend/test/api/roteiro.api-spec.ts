import { requireApi } from './support/probe';
import './stages/01-jogadores-validacao';
import './stages/01-jogadores-regras';
import './stages/02-clubes';
import './stages/03-compra';
import './stages/04-venda';
import './stages/05-clubes-com-elenco';
import './stages/06-historico';
import './stages/07-liga';

beforeAll(requireApi);
