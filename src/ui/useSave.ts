import { useSyncExternalStore } from 'react';
import { getSave, subscribeSave } from '../storage.ts';

export const useSave = () => useSyncExternalStore(subscribeSave, getSave);
