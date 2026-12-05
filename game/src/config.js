// config.js — tuning constants for Starlight Prospector.
export const WORLD = { w: 5200, h: 3600 };
export const SEED = 20261204;
export const SHIP = {
  accel: 260,          // px/s^2 while thrusting
  turn: 3.4,           // rad/s
  drag: 0.35,          // velocity damping /s
  maxSpeed: 430,
  radius: 14,
  fuelMax: 100,
  fuelBurn: 5.5,       // per second of thrust
  hullMax: 100,
};
export const SURVEY_TIME = 2.6;      // seconds holding E to survey a world
export const DOCK_SPEED = 70;        // max speed to dock/survey
export const REFUEL_COST = 10;       // credits for a full tank
export const RELIC_BONUS = 150;      // credits per relic
export const COLORS = {
  bg: '#04060c',
  panel: 'rgb(8, 16, 32)',
  panelEdge: '#2a4a6b',
  text: '#dfe9f5',
  dim: '#8fa8c4',
  accent: '#ffd166',
  good: '#5ee6a8',
  warn: '#ff9f43',
  bad: '#ff5d5d',
  fuel: '#ffb347',
  hull: '#5ee6a8',
};
