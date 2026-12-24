/** Keyboard and gamepad as one input, each axis from -1 to 1. */
export interface Input { x: number; y: number; action: boolean }

const down = new Set<string>();
addEventListener("keydown", (e) => { if (e.metaKey || e.ctrlKey) return; if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); down.add(e.code); });
addEventListener("keyup", (e) => down.delete(e.code));
addEventListener("blur", () => down.clear());

const key = (...codes: string[]) => (codes.some((c) => down.has(c)) ? 1 : 0);
const dead = (v = 0) => (Math.abs(v) < 0.12 ? 0 : v);

export function readInput(): Input {
  const pad = navigator.getGamepads().find((p) => p?.connected && p.mapping === "standard"), clamp = (v: number) => Math.max(-1, Math.min(1, v));
  return {
    x: clamp(key("KeyD", "ArrowRight") - key("KeyA", "ArrowLeft") + dead(pad?.axes[0])),
    y: clamp(key("KeyW", "ArrowUp") - key("KeyS", "ArrowDown") - dead(pad?.axes[1])),
    action: key("Space") === 1 || (pad?.buttons[0]?.pressed ?? false),
  };
}
