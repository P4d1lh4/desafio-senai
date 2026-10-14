import { NotFoundException, type PipeTransform } from '@nestjs/common';

export const MAX_ID = 2_147_483_647;
export const ID_PATTERN = /^[1-9][0-9]*$/;

export class ParseIdPipe implements PipeTransform<string, number> {
  transform(value: string): number {
    if (!ID_PATTERN.test(value) || Number(value) > MAX_ID) {
      throw new NotFoundException(`Nenhum registro com o id "${value}".`);
    }
    return Number(value);
  }
}
