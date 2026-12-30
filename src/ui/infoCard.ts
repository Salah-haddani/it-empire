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

/** Plain DOM overlay showing a station's title, info text and quiz. */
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

  const title = document.createElement('h2');
  title.className = 'info-card-title';

  const text = document.createElement('p');
  text.className = 'info-card-text';

  const quiz = document.createElement('div');
  quiz.className = 'info-card-quiz';
  quiz.hidden = true;

  const prompt = document.createElement('p');
  prompt.className = 'quiz-prompt';

  const answerList = document.createElement('div');
  answerList.className = 'quiz-options';

  const feedback = document.createElement('p');
  feedback.className = 'quiz-feedback';
  feedback.setAttribute('aria-live', 'polite');

  quiz.append(prompt, answerList, feedback);

  const closeButton = document.createElement('button');
  closeButton.type = 'button';
  closeButton.className = 'info-card-close';
  closeButton.textContent = 'Close';

  card.append(title, text, quiz, closeButton);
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
      button.textContent = option;
      button.addEventListener('click', () => {
        if (solved) {
          return;
        }
        if (isCorrect(question, index)) {
          solved = true;
          button.classList.add('correct');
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
      resetQuiz(station);
      overlay.hidden = false;
      isOpen = true;
      options.onOpenChange?.(true, station);
      closeButton.focus({ preventScroll: true });
    },
    close,
  };
}
