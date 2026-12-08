// Shared request/response types between client and server.

/** A question as shown to the player. Never includes the answer. */
export type QuestionView = {
  id: string;
  name: string;
  description: string;
};

export type GameView = {
  status: 'playing' | 'finished';
  round: number;
  totalRounds: number;
  score: number;
  question: QuestionView | null;
};

/** The player's guess. Refers to the issued question by id only. */
export type GuessRequest = {
  questionId: string;
  exists: boolean;
};

/** Real details for a subreddit that exists, shown after a guess. */
export type SubredditReveal = {
  name: string;
  description: string;
  subscribers: number;
  /** Present only when Reddit has banned the subreddit. */
  banned?: true;
};

export type GuessResult = {
  correct: boolean;
  exists: boolean;
  reveal: SubredditReveal | null;
  game: GameView;
};

export type ApiErrorCode =
  | 'unauthorized'
  | 'bad_request'
  | 'not_found'
  | 'conflict'
  | 'rate_limited'
  | 'unavailable'
  | 'internal';

export type ApiError = {
  status: 'error';
  code: ApiErrorCode;
  message: string;
};
