import { CHAPTERS_1_3 } from './chapters/ch1_3.js';
import { CHAPTERS_4_6 } from './chapters/ch4_6.js';
import { CHAPTERS_7_9 } from './chapters/ch7_9.js';

export const COURSE = [...CHAPTERS_1_3, ...CHAPTERS_4_6, ...CHAPTERS_7_9];

export const LESSONS = COURSE.flatMap((ch) =>
  ch.lessons.map((entry) => ({ ...entry.lesson, chapter: ch }))
);
