import { Body, Controller, Get, Param, Post, Query, Res } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { ApiZodBody, ApiZodQuery } from '../http/api-docs';
import { resourceLocation } from '../http/location';
import { ParseIdPipe } from '../http/parse-id.pipe';
import { ZodValidationPipe } from '../http/zod-validation.pipe';
import {
  matchesQuerySchema,
  matchSchema,
  type MatchesQuery,
  type MatchRequest,
} from './league.schemas';
import {
  presentMatchDetails,
  presentMatchSummary,
  type MatchDetailsResponse,
  type MatchSummaryResponse,
} from './match.presenter';
import { MatchesService } from './matches.service';

@ApiTags('Liga')
@Controller('matches')
export class MatchesController {
  constructor(private readonly matches: MatchesService) {}

  @Post()
  @ApiOperation({
    summary: 'Joga uma partida pelos 6 duelos e grava o resultado (RN20)',
  })
  @ApiZodBody(matchSchema)
  async play(
    @Body(new ZodValidationPipe(matchSchema)) request: MatchRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<MatchDetailsResponse> {
    const match = await this.matches.play(request);
    response.location(resourceLocation('matches', match.id));
    return presentMatchDetails(match);
  }

  @Get()
  @ApiOperation({
    summary: 'Histórico de partidas, da mais recente para a mais antiga (RN21)',
  })
  @ApiZodQuery(matchesQuerySchema)
  async list(
    @Query(new ZodValidationPipe(matchesQuerySchema)) query: MatchesQuery,
  ): Promise<MatchSummaryResponse[]> {
    return (await this.matches.list(query)).map(presentMatchSummary);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Partida com os 6 duelos (RN21)' })
  async findOne(
    @Param('id', ParseIdPipe) id: number,
  ): Promise<MatchDetailsResponse> {
    return presentMatchDetails(await this.matches.findOne(id));
  }
}
