import { Controller, Get, Query } from '@nestjs/common';
import { CurrentUser, type AuthUser } from '../common/current-user.js';
import {
  historySchema,
  insightsSchema,
  type HistoryQuery,
  type InsightsQuery,
} from './insights.schemas.js';
import { InsightsService } from './insights.service.js';

/** Admin only, and read-only: nobody can change the history. */
@Controller('admin')
export class InsightsController {
  constructor(private readonly insights: InsightsService) {}

  @Get('insights')
  numbers(
    @CurrentUser('admin') _user: AuthUser,
    @Query({ schema: insightsSchema }) query: InsightsQuery,
  ) {
    return this.insights.numbers(query);
  }

  @Get('history')
  history(
    @CurrentUser('admin') _user: AuthUser,
    @Query({ schema: historySchema }) query: HistoryQuery,
  ) {
    return this.insights.history(query);
  }
}
