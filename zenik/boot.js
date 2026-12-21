// Zenik's page (/dnd/zenik/). Shares the app; saves under its own name.
import { ZENIK } from '../js/characters/zenik.js';
import { start } from '../js/start.js';

start(ZENIK, { swUrl: '../sw.js' });
