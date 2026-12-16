import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

/** Public lists used to fill in forms and search filters. */
@Controller()
export class ReferenceDataController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('specialties')
  specialties() {
    return this.prisma.specialty.findMany({ orderBy: { name: 'asc' } });
  }

  @Get('cities')
  cities() {
    return this.prisma.city.findMany({ orderBy: { name: 'asc' } });
  }
}
