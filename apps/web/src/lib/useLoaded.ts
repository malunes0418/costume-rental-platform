import { useCallback, useEffect, useEffectEvent, useState } from "react";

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

  useEffect(() => {
    let current = true;
    read().then(
      (data) => {
        if (current) setState({ key, data, failed: false });
      },
      () => {
        if (current) setState((last) => ({ key, data: last?.key === key ? last.data : null, failed: true }));
      }
    );
    return () => {
      current = false;
    };
  }, [key, turn]);

  const reload = useCallback(() => setTurn((value) => value + 1), []);
  const answer = state?.key === key ? state : null;
  return { data: answer?.data ?? null, loading: !answer, failed: Boolean(answer?.failed && !answer.data), reload };
}
