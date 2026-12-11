import { connectionSource } from '../ormconfig-test';

describe('migrations', () => {
  beforeAll(async () => {
    await connectionSource.initialize();
  });

  afterAll(async () => {
    if (connectionSource.isInitialized) {
      await connectionSource.runMigrations();
      await connectionSource.destroy();
    }
  });

  it('reverts and reapplies every migration', async () => {
    const before = await executedCount();
    expect(before).toBeGreaterThan(0);

    for (let index = 0; index < before; index++) {
      await connectionSource.undoLastMigration();
    }
    expect(await executedCount()).toBe(0);

    await connectionSource.runMigrations();

    const tables: { table_name: string }[] = await connectionSource.query(
      `SELECT table_name FROM information_schema.tables
       WHERE table_schema = 'public'
       AND table_name IN ('users', 'users-consents')`,
    );
    expect(tables.map((table) => table.table_name).sort()).toEqual([
      'users',
      'users-consents',
    ]);
  });
});

async function executedCount(): Promise<number> {
  const rows: { count: string }[] = await connectionSource.query(
    `SELECT COUNT(*)::text AS count FROM "migrations"`,
  );
  return Number(rows[0]?.count ?? 0);
}
