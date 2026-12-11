import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { SessionGuard } from '../auth/guards/session/session.guard';
import { WriteOriginGuard } from '../auth/guards/write-origin.guard';
import type { SessionRequest } from '../auth/session-request';
import { sessionUserId } from '../auth/session-user-id';
import { ZodValidationPipe } from '../common/pipes/zod-validation/zod-validation.pipe';
import {
  createAddressSchema,
  emptyAddressBodySchema,
  updateAddressSchema,
} from './address.schema';
import type { CreateAddressInput, UpdateAddressInput } from './address.schema';
import { AddressesService } from './addresses.service';

@Controller('addresses')
@UseGuards(SessionGuard)
export class AddressesController {
  constructor(private readonly addresses: AddressesService) {}

  @Get()
  findAll(@Req() request: SessionRequest) {
    return this.addresses.findAll(sessionUserId(request));
  }

  @Post()
  @UseGuards(WriteOriginGuard)
  async create(
    @Req() request: SessionRequest,
    @Body(new ZodValidationPipe(createAddressSchema)) input: CreateAddressInput,
    @Res({ passthrough: true }) response: Response,
  ) {
    const address = await this.addresses.create(sessionUserId(request), input);
    response.location(`/addresses/${address.id}`);
    return address;
  }

  @Patch(':id')
  @UseGuards(WriteOriginGuard)
  update(
    @Req() request: SessionRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body(new ZodValidationPipe(updateAddressSchema)) input: UpdateAddressInput,
  ) {
    return this.addresses.update(sessionUserId(request), id, input);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(WriteOriginGuard)
  remove(
    @Req() request: SessionRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body(new ZodValidationPipe(emptyAddressBodySchema)) _body: unknown,
  ) {
    void _body;
    return this.addresses.remove(sessionUserId(request), id);
  }
}
