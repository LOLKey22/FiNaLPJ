const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main(){
  // Check if users already exist
  const a = await prisma.user.findUnique({ where: { email: 'admin@example.com' } });
  if (!a) {
    const admin = await prisma.user.create({
      data: {
        email: 'admin@example.com',
        name: 'Admin',
        password: 'adminpass',
        role: 'admin'
      }
    });

    await prisma.task.create({ data: { title: 'Welcome (admin)', description: 'Admin seeded task', ownerId: admin.id } });
  }

  const u = await prisma.user.findUnique({ where: { email: 'user@example.com' } });
  if (!u) {
    const user = await prisma.user.create({
      data: {
        email: 'user@example.com',
        name: 'Demo User',
        password: 'userpass',
        role: 'user'
      }
    });

    await prisma.task.create({ data: { title: 'Welcome (user)', description: 'Your first task', ownerId: user.id } });
  }

  console.log('Seeding finished.');
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
