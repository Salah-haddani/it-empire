import { describe, expect, it } from 'vitest';
import { STATIONS } from './stations';
import {
  isCorrect,
  QUIZ_QUESTIONS,
  questionForStation,
} from './quiz';

describe('quiz', () => {
  it('has a valid question for every station', () => {
    for (const station of STATIONS) {
      const question = questionForStation(station.id);
      expect(question).not.toBeNull();
      if (!question) {
        continue;
      }
      expect(question.stationId).toBe(station.id);
      expect(question.prompt.trim().length).toBeGreaterThan(0);
      expect(question.options.length).toBeGreaterThanOrEqual(3);
      expect(
        question.options.every((option) => option.trim().length > 0),
      ).toBe(true);
      expect(new Set(question.options).size).toBe(question.options.length);
      expect(question.correctIndex).toBeGreaterThanOrEqual(0);
      expect(question.correctIndex).toBeLessThan(question.options.length);
    }
  });

  it('only has questions for known stations', () => {
    const stationIds = new Set(STATIONS.map((station) => station.id));
    for (const id of Object.keys(QUIZ_QUESTIONS)) {
      expect(stationIds.has(id)).toBe(true);
    }
    expect(questionForStation('unknown')).toBeNull();
  });

  it('checks answers against the correct index', () => {
    for (const question of Object.values(QUIZ_QUESTIONS)) {
      for (let index = 0; index < question.options.length; index += 1) {
        expect(isCorrect(question, index)).toBe(
          index === question.correctIndex,
        );
      }
      expect(isCorrect(question, -1)).toBe(false);
      expect(isCorrect(question, question.options.length)).toBe(false);
    }
  });
});
