import * as migration_20261220_084719_initial from './20261220_084719_initial';
import * as migration_20261223_050620_demo_newsroom from './20261223_050620_demo_newsroom';

export const migrations = [
  {
    up: migration_20261220_084719_initial.up,
    down: migration_20261220_084719_initial.down,
    name: '20261220_084719_initial',
  },
  {
    up: migration_20261223_050620_demo_newsroom.up,
    down: migration_20261223_050620_demo_newsroom.down,
    name: '20261223_050620_demo_newsroom'
  },
];
