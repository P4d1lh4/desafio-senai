import { Body, Controller, Get, Param, Post, Query, Res } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { ApiZodBody, ApiZodQuery } from '../http/api-docs';
import { resourceLocation } from '../http/location';
import { ParseIdPipe } from '../http/parse-id.pipe';
import { ZodValidationPipe } from '../http/zod-validation.pipe';
import {
  presentClub,
  presentClubDetails,
  type ClubDetailsResponse,
  type ClubResponse,
} from './club.presenter';
import {
  createClubSchema,
  listClubsQuerySchema,
  type ClubListQuery,
  type ClubRegistration,
} from './clubs.schemas';
import { ClubsService } from './clubs.service';

@ApiTags('Clubes')
@Controller('clubs')
export class ClubsController {
  constructor(private readonly clubs: ClubsService) {}

  @Get()
  @ApiOperation({
    summary: 'Lista os clubes ordenados pelo nome ou pelo patrimônio (RN11)',
  })
  @ApiZodQuery(listClubsQuerySchema)
  async list(
    @Query(new ZodValidationPipe(listClubsQuerySchema))
    { sort }: ClubListQuery,
  ): Promise<ClubResponse[]> {
    return (await this.clubs.list(sort)).map(presentClub);
  }

  @Post()
  @ApiOperation({ summary: 'Cria um clube com 300,00 em caixa (RN10)' })
  @ApiZodBody(createClubSchema)
  async create(
    @Body(new ZodValidationPipe(createClubSchema))
    registration: ClubRegistration,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ClubResponse> {
    const club = await this.clubs.create(registration);
    response.location(resourceLocation('clubs', club.id));
    return presentClub(club);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Consulta o clube com elenco, contratos e patrimônio (RN11)',
  })
  async findOne(
    @Param('id', ParseIdPipe) id: number,
  ): Promise<ClubDetailsResponse> {
    return presentClubDetails(await this.clubs.findOne(id));
  }
}
