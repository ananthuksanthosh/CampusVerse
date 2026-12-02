import { PrismaClient, RoomType } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Seed characters (original/licensed-style fictional avatars)
  const characters = [
    { name: 'Guardian', displayName: 'The Guardian', avatarUrl: '/avatars/guardian.svg' },
    { name: 'Sage', displayName: 'The Sage', avatarUrl: '/avatars/sage.svg' },
    { name: 'Spark', displayName: 'Spark', avatarUrl: '/avatars/spark.svg' },
    { name: 'Nova', displayName: 'Nova', avatarUrl: '/avatars/nova.svg' },
    { name: 'Echo', displayName: 'Echo', avatarUrl: '/avatars/echo.svg' },
    { name: 'Orbit', displayName: 'Orbit', avatarUrl: '/avatars/orbit.svg' },
    { name: 'Pixel', displayName: 'Pixel', avatarUrl: '/avatars/pixel.svg' },
    { name: 'Zephyr', displayName: 'Zephyr', avatarUrl: '/avatars/zephyr.svg' },
    { name: 'Prism', displayName: 'Prism', avatarUrl: '/avatars/prism.svg' },
    { name: 'Flux', displayName: 'Flux', avatarUrl: '/avatars/flux.svg' },
    { name: 'Aura', displayName: 'Aura', avatarUrl: '/avatars/aura.svg' },
    { name: 'Koda', displayName: 'Koda', avatarUrl: '/avatars/koda.svg' },
    { name: 'Luma', displayName: 'Luma', avatarUrl: '/avatars/luma.svg' },
    { name: 'Vex', displayName: 'Vex', avatarUrl: '/avatars/vex.svg' },
    { name: 'Juno', displayName: 'Juno', avatarUrl: '/avatars/juno.svg' },
  ];

  for (const c of characters) {
    await prisma.character.upsert({
      where: { name: c.name },
      update: {},
      create: c,
    });
  }

  // Seed departments
  const departments = [
    { name: 'Computer Science', code: 'CSE' },
    { name: 'Computer Applications', code: 'BCA' },
    { name: 'Electronics', code: 'ECE' },
    { name: 'Electrical', code: 'EEE' },
    { name: 'Mechanical', code: 'ME' },
    { name: 'Civil', code: 'CE' },
    { name: 'Commerce', code: 'COM' },
    { name: 'Management', code: 'MGT' },
    { name: 'Mathematics', code: 'MATH' },
    { name: 'Physics', code: 'PHY' },
    { name: 'Chemistry', code: 'CHEM' },
    { name: 'Other', code: 'OTH' },
  ];

  for (const d of departments) {
    await prisma.department.upsert({
      where: { name: d.name },
      update: {},
      create: d,
    });
  }

  // Seed academic years
  const years = [
    { name: 'First Year', level: 1 },
    { name: 'Second Year', level: 2 },
    { name: 'Third Year', level: 3 },
    { name: 'Fourth Year', level: 4 },
    { name: 'Postgraduate', level: 5 },
  ];

  for (const y of years) {
    await prisma.academicYear.upsert({
      where: { name: y.name },
      update: {},
      create: y,
    });
  }

  // Seed chat rooms
  const rooms = [
    { name: 'General Campus', slug: 'general', type: RoomType.GENERAL, description: 'Main public discussion room for all students' },
    { name: 'Campus Confessions', slug: 'confessions', type: RoomType.CONFESSIONS, description: 'Anonymous public confessions and thoughts' },
    { name: 'Announcements', slug: 'announcements', type: RoomType.ANNOUNCEMENTS, description: 'Admin-only announcements', isPrivate: true },
  ];

  for (const r of rooms) {
    await prisma.chatRoom.upsert({
      where: { slug: r.slug },
      update: {},
      create: r,
    });
  }

  // Create a default admin user (for development only)
  const adminEmail = 'admin@campusverse.internal';
  let admin = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!admin) {
    admin = await prisma.user.create({
      data: {
        email: adminEmail,
        isAdmin: true,
      },
    });
  }

  console.log('Seed completed successfully');
  console.log(`- ${characters.length} characters`);
  console.log(`- ${departments.length} departments`);
  console.log(`- ${years.length} academic years`);
  console.log(`- ${rooms.length} chat rooms`);
  console.log(`- Admin user: ${adminEmail}`);
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
