import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { presentStanding, type StandingResponse } from './match.presenter';
import { StandingsService } from './standings.service';

@ApiTags('Liga')
@Controller('standings')
export class StandingsController {
  constructor(private readonly standings: StandingsService) {}

  @Get()
  @ApiOperation({ summary: 'Classificação de todos os clubes (RN21)' })
  async list(): Promise<StandingResponse[]> {
    return (await this.standings.standings()).map(presentStanding);
  }
}
