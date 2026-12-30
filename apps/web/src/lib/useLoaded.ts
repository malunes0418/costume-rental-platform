import { useCallback, useEffect, useEffectEvent, useState } from "react";

import { sayPageIsStale } from "./stalePage";

export type Loaded<T> = {
  data: T | null;
  loading: boolean;
  failed: boolean;
  /** Fetches again and keeps showing what is there until it lands. */
  reload: () => void;
};

/** Loads again whenever `key` changes. An answer for an older key is dropped. */
export function useLoaded<T>(key: string, load: () => Promise<T>): Loaded<T> {
  const [turn, setTurn] = useState(0);
  const [state, setState] = useState<{ key: string; data: T | null; failed: boolean } | null>(null);
  const read = useEffectEvent(load);

  const reload = useCallback(() => {
    // With nothing to keep showing, go back to loading so "Try again" visibly does something.
    setState((last) => (last?.failed && !last.data ? null : last));
    setTurn((value) => value + 1);
  }, []);
  const onFailed = useEffectEvent(() => {
    if (state?.key === key && state.data) sayPageIsStale(reload);
    setState((last) => ({ key, data: last?.key === key ? last.data : null, failed: true }));
  });

  useEffect(() => {
    let current = true;
    read().then(
      (data) => {
        if (current) setState({ key, data, failed: false });
      },
      () => {
        if (current) onFailed();
      }
    );
    return () => {
      current = false;
    };
  }, [key, turn]);

  const answer = state?.key === key ? state : null;
  return { data: answer?.data ?? null, loading: !answer, failed: Boolean(answer?.failed && !answer.data), reload };
}
