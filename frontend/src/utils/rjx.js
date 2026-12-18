// Mismo patrón signal() que tu mfe-js/src/utils/rjx.js
const signal = ({ initialValue }) => {
  let state = initialValue;
  const subscribers = new Set();

  const setState = (nextState) => {
    if (Object.is(state, nextState)) return;
    const prevState = state;
    state = nextState;
    subscribers.forEach((fn) => fn(state, prevState));
  };

  const subscribe = (listener, options) => {
    if (typeof listener !== "function") throw new Error("Listener is not a function");
    const unsubscribe = () => subscribers.delete(listener);
    if (options?.signal?.aborted) return unsubscribe;
    options?.signal?.addEventListener("abort", unsubscribe, { once: true });
    subscribers.add(listener);
    return unsubscribe;
  };

  return { setState, subscribe, getState: () => state };
};

export { signal };
