import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

function getEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is required`);
  }
  return value;
}

async function main() {
  const sourceUrl = getEnv('SOURCE_DATABASE_URL');
  const targetUrl = getEnv('TARGET_DATABASE_URL');

  const source = new PrismaClient({
    datasources: { db: { url: sourceUrl } },
  });

  const target = new PrismaClient({
    datasources: { db: { url: targetUrl } },
  });

  try {
    console.log('Reading data from source database...');
    const [admins, experiences, projects, tools] = await Promise.all([
      source.admin.findMany(),
      source.experience.findMany(),
      source.project.findMany(),
      source.tool.findMany(),
    ]);

    console.log('Preparing target database (truncate logical data)...');
    await target.$transaction([
      target.admin.deleteMany(),
      target.experience.deleteMany(),
      target.project.deleteMany(),
      target.tool.deleteMany(),
    ]);

    console.log('Inserting data into target database...');
    await target.$transaction([
      target.admin.createMany({ data: admins }),
      target.experience.createMany({ data: experiences }),
      target.project.createMany({ data: projects }),
      target.tool.createMany({ data: tools }),
    ]);

    console.log('Data migration completed successfully.');
    console.log(
      `Rows migrated -> admins: ${admins.length}, experiences: ${experiences.length}, projects: ${projects.length}, tools: ${tools.length}`,
    );
  } finally {
    await source.$disconnect();
    await target.$disconnect();
  }
}

main().catch((error) => {
  console.error('Data migration failed:', error);
  process.exit(1);
});
