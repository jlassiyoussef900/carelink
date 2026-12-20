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
  expenseIdSchema,
  expenseSchema,
  yearSchema,
  type ExpenseInput,
  type YearQuery,
} from './expenses.schemas.js';
import { ExpensesService } from './expenses.service.js';

/** A patient's own health expenses. Not open to family members. */
@Controller('expenses')
export class ExpensesController {
  constructor(private readonly expenses: ExpensesService) {}

  @Get()
  list(
    @CurrentUser('patient') user: AuthUser,
    @Query({ schema: yearSchema }) query: YearQuery,
  ) {
    return this.expenses.list(user, query);
  }

  @Post()
  add(
    @CurrentUser('patient') user: AuthUser,
    @Body({ schema: expenseSchema }) body: ExpenseInput,
  ) {
    return this.expenses.add(user, body);
  }

  /** Replaces the whole expense. */
  @Put(':id')
  change(
    @CurrentUser('patient') user: AuthUser,
    @Param('id', { schema: expenseIdSchema }) id: string,
    @Body({ schema: expenseSchema }) body: ExpenseInput,
  ) {
    return this.expenses.change(user, id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @CurrentUser('patient') user: AuthUser,
    @Param('id', { schema: expenseIdSchema }) id: string,
  ) {
    return this.expenses.remove(user, id);
  }
}
