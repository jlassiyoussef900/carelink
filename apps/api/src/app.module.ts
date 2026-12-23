import { resolve } from 'node:path';
import { Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_PIPE } from '@nestjs/core';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { AccountModule } from './account/account.module.js';
import { AdminModule } from './admin/admin.module.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AppointmentsModule } from './appointments/appointments.module.js';
import { AuthModule } from './auth/auth.module.js';
import { AvailabilityModule } from './availability/availability.module.js';
import { ClinicsModule } from './clinics/clinics.module.js';
import { DoctorsModule } from './doctors/doctors.module.js';
import { CalendarModule } from './doctor-calendar/calendar.module.js';
import { DocumentsModule } from './documents/documents.module.js';
import { ExpensesModule } from './expenses/expenses.module.js';
import { MedicalRecordModule } from './medical-record/medical-record.module.js';
import { FamilyModule } from './family/family.module.js';
import { MedicinesModule } from './medicines/medicines.module.js';
import { LabsModule } from './labs/labs.module.js';
import { PharmaciesModule } from './pharmacies/pharmacies.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';
import { PrescriptionsModule } from './prescriptions/prescriptions.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { SecretariesModule } from './secretaries/secretaries.module.js';
import { StockAlertsModule } from './stock-alerts/stock-alerts.module.js';
import { RemindersModule } from './reminders/reminders.module.js';
import { TreatmentsModule } from './treatments/treatments.module.js';
import { WaitingRoomModule } from './waiting-room/waiting-room.module.js';
import { ReferenceDataModule } from './reference-data/reference-data.module.js';
import { z } from 'zod';

// Some pages show these messages as they are.
z.config(z.locales.fr());

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // Repo root, where `neon init` writes it. Same depth from src/ and dist/.
      envFilePath: resolve(import.meta.dirname, '../../../.env.local'),
    }),
    EventEmitterModule.forRoot(),
    PrismaModule,
    AuthModule,
    AccountModule,
    ReferenceDataModule,
    DoctorsModule,
    CalendarModule,
    DocumentsModule,
    AvailabilityModule,
    AppointmentsModule,
    NotificationsModule,
    SecretariesModule,
    AdminModule,
    FamilyModule,
    MedicinesModule,
    LabsModule,
    ClinicsModule,
    PharmaciesModule,
    StockAlertsModule,
    RemindersModule,
    TreatmentsModule,
    ExpensesModule,
    WaitingRoomModule,
    PrescriptionsModule,
    MedicalRecordModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    // Checks every parameter that declares a `schema`.
    { provide: APP_PIPE, useValue: new StandardSchemaValidationPipe() },
  ],
})
export class AppModule {}
