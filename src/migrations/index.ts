import * as migration_20261220_084719_initial from './20261220_084719_initial';

export const migrations = [
  {
    up: migration_20261220_084719_initial.up,
    down: migration_20261220_084719_initial.down,
    name: '20261220_084719_initial'
  },
];
