export interface NoThanksPlayerView {
  id: string;
  name: string;
  color: string;
  chips: number;
  cards: number[];
  score: number;
}

export interface NoThanksViewState {
  roomCode: string;
  players: NoThanksPlayerView[];
  deckCount: number;
  currentCard: number | null;
  chipsOnCard: number;
  activePlayerIndex: number;
  finished: boolean;
  winnerIds: string[];
  logs: string[];
}

/** Gom các lá liên tiếp thành dãy — dùng để tô màu cho dễ nhìn "đầu dãy". */
export function gomDay(cards: number[]): number[][] {
  const sorted = [...cards].sort((a, b) => a - b);
  const days: number[][] = [];
  sorted.forEach((n) => {
    const cuoi = days[days.length - 1];
    if (cuoi && n === cuoi[cuoi.length - 1] + 1) cuoi.push(n);
    else days.push([n]);
  });
  return days;
}
