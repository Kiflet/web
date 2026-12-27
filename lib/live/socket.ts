// The live socket (docs/architecture.md, section 8). It says that something
// changed, never replays what was missed, and may close at any time.

export type LiveState =
  | "connecting"
  | "live"
  // It dropped, and is being opened again.
  | "reconnecting"
  // Three tries in a row failed: what is on screen is fetched every so often
  // instead, until it opens.
  | "polling";

export interface LiveListener {
  state: (state: LiveState) => void;
  message: (message: unknown) => void;
  // Something may have been missed: fetch what is on screen again.
  missed: () => void;
}

const SECOND = 1000;
const LONGEST = 30 * SECOND;
const POLL = 30 * SECOND;
const TRIES = 3;

export function openLive(url: string, listener: LiveListener): () => void {
  let socket: WebSocket | undefined;
  let again: ReturnType<typeof setTimeout> | undefined;
  let poll: ReturnType<typeof setInterval> | undefined;
  let failed = 0;
  let opened = false;
  let stopped = false;

  const open = () => {
    clearTimeout(again);
    again = undefined;
    const current = new WebSocket(url);
    socket = current;
    current.addEventListener("open", () => {
      failed = 0;
      clearInterval(poll);
      poll = undefined;
      listener.state("live");
      // The first time too: the page was drawn before there was a socket to hear what
      // changed since.
      listener.missed();
      opened = true;
    });
    current.addEventListener("message", ({ data }) => {
      let message: unknown;
      try {
        message = JSON.parse(String(data));
      } catch {
        return;
      }
      listener.message(message);
    });
    current.addEventListener("close", () => {
      if (stopped || current !== socket) return;
      // Closed after it had opened: the session may have ended.
      if (failed === 0 && opened) listener.missed();
      failed++;
      if (failed < TRIES) listener.state("reconnecting");
      else if (!poll) {
        listener.state("polling");
        poll = setInterval(listener.missed, POLL);
      }
      // Not all at once after the backend restarts.
      const wait = Math.min(2 ** (failed - 1) * SECOND, LONGEST);
      again = setTimeout(open, wait * (0.5 + Math.random() / 2));
    });
  };

  const online = () => {
    if (again) open();
  };
  window.addEventListener("online", online);
  open();

  return () => {
    stopped = true;
    window.removeEventListener("online", online);
    clearTimeout(again);
    clearInterval(poll);
    socket?.close();
  };
}
