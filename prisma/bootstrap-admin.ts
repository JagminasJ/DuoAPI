import { db } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";

async function main() {
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL;
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  const name = process.env.BOOTSTRAP_ADMIN_NAME ?? "Bootstrap Admin";

  if (!email || !password) {
    console.log("Skipping bootstrap admin creation because BOOTSTRAP_ADMIN_EMAIL or BOOTSTRAP_ADMIN_PASSWORD is missing.");
    return;
  }

  const passwordHash = await hashPassword(password);

  await db.appUser.upsert({
    where: { email: email.toLowerCase() },
    update: {
      name,
      passwordHash,
      role: "admin",
      active: true,
    },
    create: {
      email: email.toLowerCase(),
      name,
      passwordHash,
      role: "admin",
      active: true,
    },
  });

  console.log(`Bootstrap admin ensured for ${email.toLowerCase()}.`);
}

main()
  .then(async () => {
    await db.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await db.$disconnect();
    process.exit(1);
  });
