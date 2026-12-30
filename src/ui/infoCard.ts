import type { Station } from '../game/stations';
import { isCorrect, questionForStation } from '../game/quiz';

export interface InfoCardOptions {
  onCorrectAnswer?: (station: Station) => number;
  onOpenChange?: (open: boolean, station: Station | null) => void;
}

export interface InfoCard {
  open(station: Station): void;
  close(): void;
}

/** Accent color per station id, from docs/ART.md. */
const STATION_ACCENTS: Readonly<Record<string, string>> = {
  hardware: '#ff8a3d',
  software: '#a78bfa',
  networks: '#35f2e0',
};
const DEFAULT_ACCENT = '#35f2e0';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

const ICON_STROKE =
  'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

const CHECK_ICON = `<svg ${ICON_STROKE} stroke-width="3"><path d="M4 12.5 9.5 18 20 6"/></svg>`;
const CROSS_ICON = `<svg ${ICON_STROKE} stroke-width="3"><path d="M6 6l12 12M18 6 6 18"/></svg>`;
const CLOSE_ICON = `<svg ${ICON_STROKE} stroke-width="2.5"><path d="M6 6l12 12M18 6 6 18"/></svg>`;

function markIcon(correct: boolean): HTMLSpanElement {
  const mark = document.createElement('span');
  mark.className = 'quiz-mark';
  mark.innerHTML = correct ? CHECK_ICON : CROSS_ICON;
  return mark;
}

/** Bottom sheet with a station's lesson, then its quiz. */
export function createInfoCard(
  container: HTMLElement,
  options: InfoCardOptions = {},
): InfoCard {
  const overlay = document.createElement('div');
  overlay.className = 'info-card-overlay';
  overlay.hidden = true;

  const card = document.createElement('div');
  card.className = 'info-card';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'true');

  const header = document.createElement('div');
  header.className = 'info-card-header';

  const title = document.createElement('h2');
  title.className = 'info-card-title';

  const closeButton = document.createElement('button');
  closeButton.type = 'button';
  closeButton.className = 'icon-button info-card-close';
  closeButton.setAttribute('aria-label', 'Close lesson');
  closeButton.innerHTML = CLOSE_ICON;
  header.append(title, closeButton);

  const text = document.createElement('p');
  text.className = 'info-card-text';

  const quiz = document.createElement('div');
  quiz.className = 'info-card-quiz';
  quiz.hidden = true;

  const quizHeading = document.createElement('p');
  quizHeading.className = 'quiz-heading';
  quizHeading.textContent = 'Quiz';

  const prompt = document.createElement('p');
  prompt.className = 'quiz-prompt';

  const answerList = document.createElement('div');
  answerList.className = 'quiz-options';
  answerList.setAttribute('role', 'group');
  answerList.setAttribute('aria-label', 'Quiz answers');

  const feedback = document.createElement('p');
  feedback.className = 'quiz-feedback';
  feedback.setAttribute('aria-live', 'polite');

  quiz.append(quizHeading, prompt, answerList, feedback);
  card.append(header, text, quiz);
  overlay.append(card);
  container.append(overlay);

  let solved = false;
  let isOpen = false;

  function resetQuiz(station: Station): void {
    solved = false;
    feedback.textContent = '';
    feedback.className = 'quiz-feedback';
    answerList.replaceChildren();

    const question = questionForStation(station.id);
    if (!question) {
      quiz.hidden = true;
      return;
    }

    quiz.hidden = false;
    prompt.textContent = question.prompt;
    const buttons: HTMLButtonElement[] = [];

    question.options.forEach((option, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'quiz-option';

      const letter = document.createElement('span');
      letter.className = 'quiz-letter';
      letter.textContent = OPTION_LETTERS[index] ?? '?';

      const label = document.createElement('span');
      label.className = 'quiz-text';
      label.textContent = option;

      button.append(letter, label);
      button.addEventListener('click', () => {
        if (solved) {
          return;
        }
        if (isCorrect(question, index)) {
          solved = true;
          button.classList.add('correct');
          button.append(markIcon(true));
          for (const other of buttons) {
            other.disabled = true;
          }
          const awarded = options.onCorrectAnswer?.(station) ?? 0;
          feedback.textContent =
            awarded > 0
              ? `Correct! +${awarded} coins`
              : options.onCorrectAnswer
                ? 'Correct! Coins already earned for this station.'
                : 'Correct!';
          feedback.className = 'quiz-feedback correct';
        } else {
          button.classList.add('wrong');
          button.append(markIcon(false));
          button.disabled = true;
          feedback.textContent = 'Not quite. Try again.';
          feedback.className = 'quiz-feedback wrong';
        }
      });
      buttons.push(button);
      answerList.append(button);
    });
  }

  function close(): void {
    const wasOpen = isOpen;
    isOpen = false;
    overlay.hidden = true;
    solved = false;
    if (wasOpen) {
      options.onOpenChange?.(false, null);
    }
  }

  closeButton.addEventListener('click', close);

  overlay.addEventListener('pointerdown', (event) => {
    if (event.target === overlay) {
      close();
    }
  });

  card.addEventListener('pointerdown', (event) => {
    event.stopPropagation();
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !overlay.hidden) {
      event.preventDefault();
      close();
    }
  });

  return {
    open(station: Station): void {
      title.textContent = station.title;
      text.textContent = station.text;
      card.style.setProperty(
        '--station-accent',
        STATION_ACCENTS[station.id] ?? DEFAULT_ACCENT,
      );
      resetQuiz(station);
      overlay.hidden = false;
      isOpen = true;
      options.onOpenChange?.(true, station);
      closeButton.focus({ preventScroll: true });
    },
    close,
  };
}
