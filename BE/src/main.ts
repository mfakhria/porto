import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { AppModule } from './app.module';
import { PrismaService } from './prisma/prisma.service';
import { seedAdmin } from './seed/admin.seed';

function normalizeOrigin(origin?: string) {
  return (origin || '').replace(/\/$/, '');
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  const prisma = app.get(PrismaService);
  await seedAdmin(prisma);

  app.useStaticAssets(join(__dirname, '..', 'public'));

  const frontendOrigin = normalizeOrigin(process.env.FRONTEND_URL || 'http://localhost:5173');
  app.enableCors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      return callback(null, normalizeOrigin(origin) === frontendOrigin);
    },
    credentials: true,
  });

  const port = process.env.PORT || 3000;
  await app.listen(port, '0.0.0.0');
  console.log(`Server running on port ${port}`);
}
bootstrap();