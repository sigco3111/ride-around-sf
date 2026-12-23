import type { Ctx } from './types';
import { start as begin } from './begin';

// The localized build has no telemetry. Only graphics recovery is retained.
export function counting(_ctx: Ctx) {}
export function losing(r: any, _quality: string) {
  const lost = r.onDeviceLost;
  const handle = r.onDeviceLost = (info: unknown) => {
    lost?.call(r, info);
    if (r.onDeviceLost === handle) begin()?.fail('graphics lost');
  };
}
export function cannot(_e: unknown) {
  try { return !document.createElement('canvas').getContext('webgl2'); } catch { return true; }
}
