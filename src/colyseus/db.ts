import { GameDatabase, tables } from '@colyseus/database';
import { text, integer } from 'drizzle-orm/sqlite-core';

process.env['JWT_SECRET'] = 'vl34BoY1XEhVqQYM7HANWa16mG7AGth+WAogCTV8R94=';

export const users = tables.sqlite.users('hubs_users', {
  displayName: text('display_name'),
  pronouns: text('pronouns'),
});

export const db = new GameDatabase({ schemas: { users } });
