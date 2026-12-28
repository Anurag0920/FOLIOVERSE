import { AppRoute } from '../types/document';
import { routeToHash } from './documentUtils';

export const MAX_NAV_HISTORY = 40;

export interface NavHistoryState {
  stack: AppRoute[];
  /** Number of in-app push navigations ahead of the initial entry in this tab session. */
  depth: number;
}

export function createInitialNavHistory(): NavHistoryState {
  return { stack: [], depth: 0 };
}

/**
 * Sensible parent destination when a user lands directly on a route
 * (e.g. deep link, bookmark, or fresh tab with no in-app history).
 */
export function getFallbackRoute(route: AppRoute): AppRoute {
  switch (route.page) {
    case 'editor':
      return { page: 'documents' };
    case 'templates':
    case 'resume-builder':
    case 'cv-builder':
    case 'cover-letter-builder':
    case 'documents':
    case 'settings':
    case 'help':
    case 'about':
    case 'not-found':
    case 'home':
    default:
      return { page: 'home' };
  }
}

/**
 * Records a forward in-app navigation transition from `current` to `next`.
 * Deduplicates consecutive identical routes to prevent redundant Back presses.
 */
export function pushNavHistory(
  state: NavHistoryState,
  current: AppRoute,
  next: AppRoute
): NavHistoryState {
  const currentHash = routeToHash(current);
  const nextHash = routeToHash(next);
  if (currentHash === nextHash) {
    return state;
  }

  const nextStack = [...state.stack, current].slice(-MAX_NAV_HISTORY);
  return {
    stack: nextStack,
    depth: state.depth + 1,
  };
}

/**
 * Synchronizes in-app history state when the browser fires `hashchange`
 * (e.g. browser Back/Forward buttons or manual hash edits).
 */
export function syncNavHistoryOnHashChange(
  state: NavHistoryState,
  current: AppRoute,
  incoming: AppRoute
): NavHistoryState {
  const currentHash = routeToHash(current);
  const incomingHash = routeToHash(incoming);
  if (currentHash === incomingHash) {
    return state;
  }

  // If the incoming hash matches the last route on our stack, treat it as a Back step.
  const prev = state.stack[state.stack.length - 1];
  if (prev && routeToHash(prev) === incomingHash) {
    return {
      stack: state.stack.slice(0, -1),
      depth: Math.max(0, state.depth - 1),
    };
  }

  // Otherwise treat it as Forward or a direct hash jump while preserving return path.
  const nextStack = [...state.stack, current].slice(-MAX_NAV_HISTORY);
  return {
    stack: nextStack,
    depth: state.depth + 1,
  };
}

/**
 * Decides whether clicking an in-app Back button should call `history.back()`
 * or navigate directly to a safe fallback route.
 */
export function resolveBackAction(
  state: NavHistoryState,
  current: AppRoute,
  explicitFallback?: AppRoute
): { type: 'history-back' } | { type: 'fallback'; target: AppRoute } {
  const top = state.stack[state.stack.length - 1];
  const currentHash = routeToHash(current);

  if (state.depth > 0 && top && routeToHash(top) !== currentHash) {
    return { type: 'history-back' };
  }

  const candidate = explicitFallback ?? getFallbackRoute(current);
  // Loop guard: never fall back to the exact same route the user is already on.
  if (routeToHash(candidate) === currentHash) {
    return { type: 'fallback', target: { page: 'home' } };
  }
  return { type: 'fallback', target: candidate };
}
