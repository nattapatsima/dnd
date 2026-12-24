// Victor's page (/dnd/victor/). Shares the app; saves under its own name.
import { VICTOR } from '../js/characters/victor.js';
import { start } from '../js/start.js';

start(VICTOR, { swUrl: '../sw.js' });
