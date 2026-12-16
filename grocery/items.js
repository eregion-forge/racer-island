/**
 * Parked items: abandoned carts and the mop bucket when it is set down.
 * Each one fills a tile and blocks customers (and the clerk). Placing or
 * removing one bumps state.obstacleVersion so customers re-plan their routes.
 */
import { isCustomerFloor } from './store.js';

export function itemAt(state, x, y) {
  return state.items.find((i) => i.x === x && i.y === y);
}

export function placeItem(state, kind, x, y) {
  const item = { id: state.nextId++, kind, x, y };
  state.items.push(item);
  state.obstacleVersion += 1;
  return item;
}

export function removeItem(state, item) {
  state.items = state.items.filter((i) => i !== item);
  state.obstacleVersion += 1;
}

/** passable(x, y) for customer path-finding, given what is parked right now. */
export function customerCanEnter(state) {
  return (x, y) => isCustomerFloor(x, y) && !itemAt(state, x, y);
}

export function spillAt(state, x, y) {
  return state.spills.find((s) => s.x === x && s.y === y);
}
