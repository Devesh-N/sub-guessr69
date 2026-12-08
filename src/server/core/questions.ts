import type { QuestionView } from '../../shared/api';

/**
 * A question in the pool. `kind` is what we believe when writing the pool;
 * the answer the player is scored against comes from a live Reddit lookup.
 * Ids are random so they never hint at the answer.
 */
export type PoolEntry = {
  id: string;
  name: string;
  description: string;
  kind: 'real' | 'fake';
};

export const QUESTION_POOL: readonly PoolEntry[] = [
  {
    id: 'q-ab8f3e',
    name: 'Breadstapledtotrees',
    description: 'Bread. Stapled to trees. That is the whole thing.',
    kind: 'real',
  },
  {
    id: 'q-d5eab1',
    name: 'PigeonsWithReceipts',
    description:
      'Photos of city pigeons caught carrying receipts, tickets and other paper scraps.',
    kind: 'fake',
  },
  {
    id: 'q-7180f7',
    name: 'birdswitharms',
    description:
      'Birds, but with arms. Mostly edited, occasionally unsettling.',
    kind: 'real',
  },
  {
    id: 'q-53b964',
    name: 'HaikuParkingTickets',
    description:
      'Parking tickets rewritten as haiku. Five, seven, five, then a fine.',
    kind: 'fake',
  },
  {
    id: 'q-d5bdf0',
    name: 'CatsStandingUp',
    description: 'Cats that are standing up. Every comment is the same word.',
    kind: 'real',
  },
  {
    id: 'q-4ab0a3',
    name: 'RetiredVendingMachine',
    description:
      'Where old vending machines live out their days, in barns, basements and back rooms.',
    kind: 'fake',
  },
  {
    id: 'q-eca899',
    name: 'StoppedWorking',
    description:
      'Things that just stopped working, mid-motion, in the funniest way.',
    kind: 'real',
  },
  {
    id: 'q-3d8609',
    name: 'GrandmasWifiPasswords',
    description:
      'The most baffling Wi-Fi passwords found taped to the fridges of grandparents.',
    kind: 'fake',
  },
  {
    id: 'q-3bc63a',
    name: 'Thisismylifenow',
    description: 'Animals who have fully accepted their strange new situation.',
    kind: 'real',
  },
  {
    id: 'q-94a43c',
    name: 'SpreadsheetConfession',
    description:
      'Anonymous confessions about the spreadsheets that secretly run your workplace.',
    kind: 'fake',
  },
  {
    id: 'q-2c1b0e',
    name: 'TreesSuckingOnThings',
    description:
      'Trees slowly swallowing fences, signs, bikes and anything else.',
    kind: 'real',
  },
  {
    id: 'q-b1c2b1',
    name: 'LostGlovesOfWinter',
    description:
      'Single gloves left on railings and fence posts, waiting for their owners.',
    kind: 'fake',
  },
  {
    id: 'q-97644d',
    name: 'Catswithjobs',
    description:
      'Hardworking cats doing their jobs. Shop cats, office cats, farm cats.',
    kind: 'real',
  },
  {
    id: 'q-7e5f31',
    name: 'ElevatorSmalltalkLogs',
    description:
      'Word-for-word transcripts of awkward elevator small talk, rated by the community.',
    kind: 'fake',
  },
  {
    id: 'q-c21b2f',
    name: 'Pareidolia',
    description: 'Seeing faces in everyday objects: outlets, houses, toast.',
    kind: 'real',
  },
  {
    id: 'q-62f893',
    name: 'SnailRaceResults',
    description:
      'Weekly results, photo finishes and drama from amateur snail racing leagues.',
    kind: 'fake',
  },
  {
    id: 'q-1374bc',
    name: 'MildlyVandalised',
    description: 'Gentle, clever vandalism that makes signs a little better.',
    kind: 'real',
  },
  {
    id: 'q-f093a5',
    name: 'ForkliftPoetry',
    description:
      'Poems written by warehouse workers about the forklifts they love and fear.',
    kind: 'fake',
  },
  {
    id: 'q-313901',
    name: 'AccidentalRenaissance',
    description:
      'Candid photos that accidentally look like Renaissance paintings.',
    kind: 'real',
  },
  {
    id: 'q-5eb4d4',
    name: 'MidnightCerealCrimes',
    description:
      'Confess the cereal combinations you only eat when everyone else is asleep.',
    kind: 'fake',
  },
  {
    id: 'q-eb0c2b',
    name: 'Bossfight',
    description:
      'Strange creatures and people photographed like video game bosses.',
    kind: 'real',
  },
  {
    id: 'q-7a0450',
    name: 'ShoppingListForensics',
    description:
      'Found shopping lists, decoded. What were they cooking, and why so many limes?',
    kind: 'fake',
  },
  {
    id: 'q-d5105e',
    name: 'Fakealbumcovers',
    description:
      'Album covers made from a random band name, title and photo generator.',
    kind: 'real',
  },
  {
    id: 'q-38085b',
    name: 'CloudsLikeStates',
    description:
      'Clouds that look exactly like US states. Bonus points for Rhode Island.',
    kind: 'fake',
  },
  {
    id: 'q-ed5916',
    name: 'DisneyVacation',
    description: 'WikiHow illustrations given new, very wrong captions.',
    kind: 'real',
  },
  {
    id: 'q-15adec',
    name: 'MismatchedSockDiaries',
    description:
      'Daily posts of the mismatched socks people wore, and how the day went.',
    kind: 'fake',
  },
  {
    id: 'q-1bc923',
    name: 'ThreeKings',
    description:
      'Photos where three people line up to form one person, via perspective.',
    kind: 'real',
  },
  {
    id: 'q-9003e2',
    name: 'PotholeGardeners',
    description:
      'Guerrilla gardeners who plant flowers in potholes, and the councils who react.',
    kind: 'fake',
  },
  {
    id: 'q-e4646d',
    name: 'totallynotrobots',
    description:
      'A COMPLETELY NORMAL COMMUNITY OF HUMANS DISCUSSING HUMAN THINGS.',
    kind: 'real',
  },
  {
    id: 'q-638ab0',
    name: 'BusStopFurniture',
    description:
      'Sofas, armchairs and lamps people have added to their local bus stops.',
    kind: 'fake',
  },
];

const POOL_BY_ID: ReadonlyMap<string, PoolEntry> = new Map(
  QUESTION_POOL.map((entry) => [entry.id, entry])
);

export const findQuestion = (id: string): PoolEntry | undefined =>
  POOL_BY_ID.get(id);

export const toQuestionView = (entry: PoolEntry): QuestionView => ({
  id: entry.id,
  name: entry.name,
  description: entry.description,
});
