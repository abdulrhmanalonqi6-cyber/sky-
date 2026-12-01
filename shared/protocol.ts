// Single source of truth for client <-> server messages.
export const PROTOCOL_VERSION = 1;
export const TICK_HZ = 20;
export const ARENA = 50;      // world is [-ARENA, ARENA] on x and z
export const MAX_SPEED = 8;   // units per second, enforced by the server

export type ClientMsg =
  | { t: 'input'; seq: number; dx: number; dz: number }
  | { t: 'ping'; ts: number };

export interface PlayerState { id: string; name: string; x: number; z: number }

export type ServerMsg =
  | { t: 'welcome'; id: string; v: number; room: string; tickHz: number }
  | { t: 'snap'; tick: number; ack: number; players: PlayerState[] }
  | { t: 'pong'; ts: number }
  | { t: 'error'; msg: string };
