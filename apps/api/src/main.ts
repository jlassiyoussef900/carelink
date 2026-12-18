import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configureApp } from './setup.js';
import { startTreatmentReminders } from './treatments/treatment-reminders.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  configureApp(app);
  startTreatmentReminders(app);
  await app.listen(process.env.PORT ?? 4000);
}
await bootstrap();
