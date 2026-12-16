/**
 * Every tunable number in the game. Edit here to change the difficulty.
 * Times are in seconds, speeds in pixels per second, distances in pixels.
 */
export const CONFIG = {
  shiftSeconds: 300,

  // Random events: how often on average, and how likely each kind is.
  eventsPerMinute: 4,
  eventWeights: { spill: 1, cart: 1, thief: 1 },

  // Customers
  spawnSeconds: [3, 7], // a new customer every 3–7 s ...
  maxCustomers: 10, // ... up to this many in the store
  itemsPerCustomer: [2, 6], // shopping-list length, inclusive
  browseSeconds: [1, 2.5],
  paySeconds: 2,
  customerSpeed: 28,
  slipSeconds: 1.5, // how long a slipped customer is down
  detourTolerance: 4, // a route longer than this many extra tiles counts as blocked
  giveUpSeconds: 6, // how long a customer waits for a route before trying elsewhere

  // The clerk
  playerSpeed: 64,
  pushSpeed: { cart: 48, bucket: 52 },
  mopSeconds: 1.5,
  reach: 20, // how close a spill or thief must be to mop or confront it

  points: {
    spillCleaned: 10,
    cartReturned: 10,
    thiefCaught: 25,
    slip: -15,
    blocked: -10,
    thiefEscaped: -30,
  },

  // Final grade: the first [minimum score, grade] reached; below them all is an F.
  grades: [[250, 'A'], [150, 'B'], [75, 'C'], [0, 'D']],
};
