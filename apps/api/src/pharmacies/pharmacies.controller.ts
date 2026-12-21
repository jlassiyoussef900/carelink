import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { CurrentUser, type AuthUser } from '../common/current-user.js';
import {
  createPharmacySchema,
  dutyIdSchema,
  dutySchema,
  hoursSchema,
  medicineIdSchema,
  pharmacistSchema,
  pharmacyIdSchema,
  searchPharmaciesSchema,
  stockSchema,
  type CreatePharmacy,
  type DutyInput,
  type HoursInput,
  type PharmacistInput,
  type SearchPharmacies,
  type StockInput,
} from './pharmacies.schemas.js';
import { PharmaciesService } from './pharmacies.service.js';

/**
 * Searching and reading a pharmacy is public. Its pharmacists manage hours,
 * duties and stock (404 for a pharmacy they don't work in). The admin creates
 * pharmacies and pharmacist accounts.
 */
@Controller('pharmacies')
export class PharmaciesController {
  constructor(private readonly pharmacies: PharmaciesService) {}

  @Get()
  search(@Query({ schema: searchPharmaciesSchema }) query: SearchPharmacies) {
    return this.pharmacies.search(query);
  }

  // Before ':id', so "mine" is not read as an id.
  @Get('mine')
  mine(@CurrentUser('pharmacist') user: AuthUser) {
    return this.pharmacies.mine(user);
  }

  @Post()
  create(
    @CurrentUser('admin') admin: AuthUser,
    @Body({ schema: createPharmacySchema }) dto: CreatePharmacy,
  ) {
    return this.pharmacies.create(admin, dto);
  }

  @Get(':id')
  findOne(@Param('id', { schema: pharmacyIdSchema }) id: string) {
    return this.pharmacies.findOne(id);
  }

  @Get(':id/manage')
  manage(
    @CurrentUser('pharmacist') user: AuthUser,
    @Param('id', { schema: pharmacyIdSchema }) id: string,
  ) {
    return this.pharmacies.manage(user, id);
  }

  @Put(':id/hours')
  setHours(
    @CurrentUser('pharmacist') user: AuthUser,
    @Param('id', { schema: pharmacyIdSchema }) id: string,
    @Body({ schema: hoursSchema }) dto: HoursInput,
  ) {
    return this.pharmacies.setHours(user, id, dto);
  }

  @Post(':id/duties')
  addDuty(
    @CurrentUser('pharmacist') user: AuthUser,
    @Param('id', { schema: pharmacyIdSchema }) id: string,
    @Body({ schema: dutySchema }) dto: DutyInput,
  ) {
    return this.pharmacies.addDuty(user, id, dto);
  }

  @Delete(':id/duties/:dutyId')
  @HttpCode(204)
  removeDuty(
    @CurrentUser('pharmacist') user: AuthUser,
    @Param('id', { schema: pharmacyIdSchema }) id: string,
    @Param('dutyId', { schema: dutyIdSchema }) dutyId: string,
  ) {
    return this.pharmacies.removeDuty(user, id, dutyId);
  }

  @Put(':id/stock/:medicineId')
  setStock(
    @CurrentUser('pharmacist') user: AuthUser,
    @Param('id', { schema: pharmacyIdSchema }) id: string,
    @Param('medicineId', { schema: medicineIdSchema }) medicineId: string,
    @Body({ schema: stockSchema }) dto: StockInput,
  ) {
    return this.pharmacies.setStock(user, id, medicineId, dto);
  }

  @Delete(':id/stock/:medicineId')
  @HttpCode(204)
  removeStock(
    @CurrentUser('pharmacist') user: AuthUser,
    @Param('id', { schema: pharmacyIdSchema }) id: string,
    @Param('medicineId', { schema: medicineIdSchema }) medicineId: string,
  ) {
    return this.pharmacies.removeStock(user, id, medicineId);
  }

  @Post(':id/pharmacists')
  addPharmacist(
    @CurrentUser('admin') admin: AuthUser,
    @Param('id', { schema: pharmacyIdSchema }) id: string,
    @Body({ schema: pharmacistSchema }) dto: PharmacistInput,
  ) {
    return this.pharmacies.addPharmacist(admin, id, dto);
  }
}
