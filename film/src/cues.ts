/**
 * Every moment in the film, in seconds. The picture and make-sound.mjs both
 * read this file, so moving a cue moves its sound with it.
 *
 * The music is 80 BPM: one bar is 3 seconds, and bars start at `click`.
 */
export const FPS = 60;
export const DURATION = 27;

export const BAR = 3;
export const BEAT = BAR / 4;

export const cue = {
  words: [0.2, 0.7, 1.2, 1.7],
  campus: 2.2,
  unplugged: 2.95,
  wake: 2.9,
  crouch: 3.45,
  lunge: 3.8,
  click: 4,
  surge: 4.08,
  hit: 4.42,
  capLand: 5.125,
  rev: 6.45,
  go: 7,

  find: 7,
  tapSearch: 8.35,
  results: 8.5,
  tapProduct: 9.55,

  chat: 10,
  bubbles: [10.375, 11.125, 11.875, 12.4375],

  order: 13,
  tapPlus: 13.75,
  typeFrom: 14.125,
  typeTo: 14.7,
  tapPlace: 15.25,

  collect: 16,
  preparing: 16.375,
  ready: 17.125,
  completed: 17.875,

  sell: 19,
  shutters: [19.1, 19.2875, 19.475, 19.6625],

  end: 22,
  endCap: 22.9,
  endLine: 23.125,
  endNote: 24.25,
} as const;
