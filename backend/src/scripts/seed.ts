import { getDatabase } from '../storage';
import { getInitialSeedData } from '../storage/seed-data';

async function runSeed() {
  console.log('[Seed] Seeding NEERTRACE INDIA Mysuru Pilot data...');
  const db = await getDatabase();
  const seed = getInitialSeedData();

  for (const user of seed.users) {
    await db.saveUser(user);
  }
  for (const wp of seed.waterPoints) {
    await db.saveWaterPoint(wp);
  }
  for (const inc of seed.incidents) {
    await db.saveIncident(inc);
  }
  for (const rep of seed.reports) {
    await db.saveReport(rep);
  }
  for (const ver of seed.verifications) {
    await db.saveVerification(ver);
  }
  for (const job of seed.maintenanceJobs) {
    await db.saveMaintenanceJob(job);
  }
  for (const rst of seed.restorationProofs) {
    await db.saveRestorationProof(rst);
  }

  console.log('[Seed] Successfully seeded Mysuru pilot dataset!');
  console.log(`- ${seed.waterPoints.length} verified public water points across 15 wards`);
  console.log(`- ${seed.users.length} user roles (Super Admin, Ops Manager, Field Workers, Citizens)`);
  console.log(`- ${seed.incidents.length} active demo incidents`);
}

runSeed().catch(console.error);
