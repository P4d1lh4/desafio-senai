import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Res,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { ApiZodBody } from '../http/api-docs';
import { resourceLocation } from '../http/location';
import { ParseIdPipe } from '../http/parse-id.pipe';
import { ZodValidationPipe } from '../http/zod-validation.pipe';
import { presentPlayer, type PlayerResponse } from './player.presenter';
import {
  conditionChangeSchema,
  createPlayerSchema,
  updatePlayerSchema,
  type ConditionChange,
  type PlayerEdit,
  type PlayerRegistration,
} from './players.schemas';
import { PlayersService } from './players.service';

@ApiTags('Jogadores')
@Controller('players')
export class PlayersController {
  constructor(private readonly players: PlayersService) {}

  @Get(':id')
  @ApiOperation({
    summary: 'Consulta o jogador com valor de mercado e overall do momento',
  })
  async findOne(@Param('id', ParseIdPipe) id: number): Promise<PlayerResponse> {
    return presentPlayer(await this.players.findOne(id));
  }

  @Post()
  @ApiOperation({
    summary: 'Cadastra um jogador livre e APTO, com o valor base (RN06)',
  })
  @ApiZodBody(createPlayerSchema)
  async create(
    @Body(new ZodValidationPipe(createPlayerSchema))
    registration: PlayerRegistration,
    @Res({ passthrough: true }) response: Response,
  ): Promise<PlayerResponse> {
    const player = await this.players.create(registration);
    response.location(resourceLocation('players', player.id));
    return presentPlayer(player);
  }

  @Put(':id')
  @ApiOperation({
    summary: 'Edita nome, posição, agilidade e idade do jogador (RN08)',
  })
  @ApiZodBody(updatePlayerSchema)
  async update(
    @Param('id', ParseIdPipe) id: number,
    @Body(new ZodValidationPipe(updatePlayerSchema)) edit: PlayerEdit,
  ): Promise<PlayerResponse> {
    return presentPlayer(await this.players.update(id, edit));
  }

  @Patch(':id/condition')
  @ApiOperation({ summary: 'Altera a condição física do jogador' })
  @ApiZodBody(conditionChangeSchema)
  async changeCondition(
    @Param('id', ParseIdPipe) id: number,
    @Body(new ZodValidationPipe(conditionChangeSchema))
    { condition }: ConditionChange,
  ): Promise<PlayerResponse> {
    return presentPlayer(await this.players.changeCondition(id, condition));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Exclui logicamente um jogador livre (RN09)' })
  async remove(@Param('id', ParseIdPipe) id: number): Promise<void> {
    await this.players.remove(id);
  }
}
