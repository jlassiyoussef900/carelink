import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  medicineIdSchema,
  searchMedicinesSchema,
  type SearchMedicines,
} from './medicines.schemas.js';
import { MedicinesService } from './medicines.service.js';

/** Public: no login needed to look for a medicine. */
@Controller('medicines')
export class MedicinesController {
  constructor(private readonly medicines: MedicinesService) {}

  @Get()
  search(@Query({ schema: searchMedicinesSchema }) query: SearchMedicines) {
    return this.medicines.search(query);
  }

  @Get(':id')
  findOne(@Param('id', { schema: medicineIdSchema }) id: string) {
    return this.medicines.findOne(id);
  }
}
