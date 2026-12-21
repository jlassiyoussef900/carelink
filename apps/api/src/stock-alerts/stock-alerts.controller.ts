import { Controller, Delete, Get, HttpCode, Param, Put } from '@nestjs/common';
import { CurrentUser, type AuthUser } from '../common/current-user.js';
import { alertMedicineIdSchema } from './stock-alerts.schemas.js';
import { StockAlertsService } from './stock-alerts.service.js';

/**
 * "Me prévenir quand il revient". A patient's own alerts: not open to family
 * members (no `@ActsFor`), and nobody else ever sees them.
 */
@Controller('stock-alerts')
export class StockAlertsController {
  constructor(private readonly alerts: StockAlertsService) {}

  @Get()
  list(@CurrentUser('patient') user: AuthUser) {
    return this.alerts.list(user);
  }

  /** Asking twice changes nothing. */
  @Put(':medicineId')
  @HttpCode(204)
  async add(
    @CurrentUser('patient') user: AuthUser,
    @Param('medicineId', { schema: alertMedicineIdSchema }) medicineId: string,
  ) {
    await this.alerts.add(user, medicineId);
  }

  @Delete(':medicineId')
  @HttpCode(204)
  async remove(
    @CurrentUser('patient') user: AuthUser,
    @Param('medicineId', { schema: alertMedicineIdSchema }) medicineId: string,
  ) {
    await this.alerts.remove(user, medicineId);
  }
}
