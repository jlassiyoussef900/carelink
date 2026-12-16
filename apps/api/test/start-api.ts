import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { NextFunction, Request, Response } from 'express';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import type { AuthUser } from '../src/common/current-user.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/** Starts the API on `db`, with `user` already logged in. */
export async function startApi(db: unknown, user?: AuthUser) {
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PrismaService)
    .useValue(db)
    .compile();
  const app: INestApplication<App> = module.createNestApplication();
  app.use((req: Request, _: Response, next: NextFunction) => {
    Object.assign(req, { user });
    next();
  });
  await app.init();
  return request(app.getHttpServer());
}
