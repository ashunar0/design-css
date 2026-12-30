// React にも Hono にも依存しない

type AnyRef = ((element: never) => void | (() => void)) | { current: unknown } | null | undefined;

/** 1 つの要素を、いくつかの ref に渡す */
export const composeRefs =
  (...refs: AnyRef[]) =>
  (element: unknown) => {
    const cleanups = refs.map((ref) => {
      if (typeof ref === "function") {
        const cleanup = ref(element as never);
        return cleanup ?? (() => ref(null as never));
      }
      if (ref) ref.current = element;
      return () => {
        if (ref) ref.current = null;
      };
    });
    return () => cleanups.forEach((cleanup) => cleanup());
  };
