export interface QuizQuestion {
  stationId: string;
  prompt: string;
  options: readonly string[];
  correctIndex: number;
}

export const QUIZ_QUESTIONS: Readonly<Record<string, QuizQuestion>> = {
  hardware: {
    stationId: 'hardware',
    prompt: 'Which of these is hardware?',
    options: ['CPU', 'A web browser', 'A game', 'An operating system'],
    correctIndex: 0,
  },
  software: {
    stationId: 'software',
    prompt: 'Which of these is software?',
    options: ['Monitor', 'Keyboard', 'Web browser', 'Mouse'],
    correctIndex: 2,
  },
  networks: {
    stationId: 'networks',
    prompt: 'How do computers talk to each other on a network?',
    options: [
      'Using shared rules called protocols',
      'By sharing one keyboard',
      'Using paper notes',
      'By turning off the network',
    ],
    correctIndex: 0,
  },
};

export function questionForStation(stationId: string): QuizQuestion | null {
  return QUIZ_QUESTIONS[stationId] ?? null;
}

export function isCorrect(
  question: QuizQuestion,
  optionIndex: number,
): boolean {
  return optionIndex === question.correctIndex;
}
