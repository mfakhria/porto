import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import { NestExpressApplication } from '@nestjs/platform-express';
import express from 'express';
import { join } from 'path';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { seedAdmin } from '../src/seed/admin.seed';

let cachedServer: express.Express | null = null;

function normalizeOrigin(origin?: string) {
  return (origin || '').replace(/\/$/, '');
}

async function bootstrap(): Promise<express.Express> {
  const server = express();
  const app = await NestFactory.create<NestExpressApplication>(
    AppModule,
    new ExpressAdapter(server),
  );

  const prisma = app.get(PrismaService);
  await seedAdmin(prisma);

  app.useStaticAssets(join(process.cwd(), 'public'));
  const frontendOrigin = normalizeOrigin(process.env.FRONTEND_URL || 'http://localhost:5173');
  app.enableCors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      return callback(null, normalizeOrigin(origin) === frontendOrigin);
    },
    credentials: true,
  });

  await app.init();
  return server;
}

export default async function handler(req: express.Request, res: express.Response) {
  if (!cachedServer) {
    cachedServer = await bootstrap();
  }

  return cachedServer(req, res);
}
