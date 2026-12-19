export interface Debounced {
  (): void;
  /** Drops the pending call; later calls are debounced again. */
  cancel(): void;
}

/** Runs `run` once calls stop for `delay` ms. */
export function debounce(delay: number, run: () => void): Debounced {
  let timer: ReturnType<typeof setTimeout> | undefined;

  const debounced = (): void => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      timer = undefined;
      run();
    }, delay);
  };
  debounced.cancel = (): void => {
    clearTimeout(timer);
    timer = undefined;
  };

  return debounced;
}
