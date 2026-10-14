import { Body, Controller, Get, Param, Put } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiZodBody } from '../http/api-docs';
import { ParseIdPipe } from '../http/parse-id.pipe';
import { ZodValidationPipe } from '../http/zod-validation.pipe';
import { lineupSchema, type LineupChange } from './league.schemas';
import { presentLineup, type LineupResponse } from './lineup.presenter';
import { LineupService } from './lineup.service';

@ApiTags('Liga')
@Controller('clubs/:id/lineup')
export class LineupController {
  constructor(private readonly lineups: LineupService) {}

  @Put()
  @ApiOperation({
    summary: 'Escolhe a formação e escala os 5 titulares do clube (RN19)',
  })
  @ApiZodBody(lineupSchema)
  async replace(
    @Param('id', ParseIdPipe) clubId: number,
    @Body(new ZodValidationPipe(lineupSchema)) change: LineupChange,
  ): Promise<LineupResponse> {
    return presentLineup(await this.lineups.replace(clubId, change));
  }

  @Get()
  @ApiOperation({ summary: 'Escalação atual do clube, com a formação (RN19)' })
  async find(
    @Param('id', ParseIdPipe) clubId: number,
  ): Promise<LineupResponse> {
    return presentLineup(await this.lineups.find(clubId));
  }
}
