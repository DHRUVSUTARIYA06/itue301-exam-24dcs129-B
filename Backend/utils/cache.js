import NodeCache from 'node-cache';

export const CACHE_KEYS = {
  DOCTORS_ALL: 'doctors:all',
};

export const cache = new NodeCache({ stdTTL: 60 });
