const answerLetters = ["A", "B", "C", "D"];

function createElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

export function renderTree(treeElement, questions, onSelect) {
  treeElement.replaceChildren();

  let questionIndex = 0;
  for (let rowCount = 1; rowCount <= 6; rowCount += 1) {
    const row = createElement("div", "tree-row");
    row.style.setProperty("--row-count", rowCount);
    row.style.setProperty("--row-width", `${(rowCount / 6) * 100}%`);

    for (let column = 0; column < rowCount; column += 1) {
      const cardIndex = questionIndex;
      const ornament = createElement("button", "ornament", String(cardIndex + 1));
      ornament.classList.add(`ornament--${questions[cardIndex].color}`);
      ornament.type = "button";
      ornament.dataset.questionIndex = String(cardIndex);
      ornament.setAttribute("aria-label", `Pergunta ${cardIndex + 1}`);
      ornament.addEventListener("click", () => onSelect(cardIndex));
      row.append(ornament);
      questionIndex += 1;
    }

    treeElement.append(row);
  }
}

function createResultFrame(isCorrect, question) {
  const frame = createElement(
    "div",
    `result-frame ${isCorrect ? "is-correct" : "is-incorrect"}`,
  );
  frame.setAttribute("role", "status");

  const icon = createElement("span", "result-icon", isCorrect ? "✓" : "✕");
  icon.setAttribute("aria-hidden", "true");
  const copy = document.createElement("div");
  copy.append(
    createElement("strong", "", isCorrect ? "Resposta correta!" : "Quase lá!"),
    createElement(
      "p",
      "",
      isCorrect
        ? "Muito bem! Você acertou essa pergunta."
        : `A resposta certa é: ${question.options[question.answer]}.`,
    ),
  );
  frame.append(icon, copy);
  return frame;
}

function createCompletionMessage(correctAnswers, totalQuestions) {
  const message = createElement(
    "p",
    "completion-message",
    `Árvore completa! Você acertou ${correctAnswers} de ${totalQuestions} perguntas. Feliz Natal!`,
  );
  return message;
}

export function renderQuestion(panel, question, questionIndex, answer, onAnswer, completion) {
  panel.replaceChildren();

  const colorNames = { gold: "Dourada (3 Pontos)", red: "Vermelha (5 Pontos)", green: "Verde (1 Ponto)" };
  const meta = createElement(
    "p",
    `question-meta question-meta--${question.color}`,
    `Pergunta ${questionIndex + 1} de 21 · Bola ${colorNames[question.color]}`,
  );
  const title = createElement("h2", "quiz-title", question.question);
  const answers = createElement("div", "answers");
  answers.setAttribute("aria-label", "Alternativas");

  question.options.forEach((option, optionIndex) => {
    const button = createElement("button", "answer-button");
    button.type = "button";
    button.dataset.answerIndex = String(optionIndex);
    button.disabled = answer !== null;

    if (answer !== null) {
      button.classList.add(optionIndex === question.answer ? "is-correct" : "is-incorrect");
      if (answer === optionIndex) {
        button.setAttribute("aria-pressed", "true");
      }
    }

    const letter = createElement("span", "answer-letter", answerLetters[optionIndex]);
    letter.setAttribute("aria-hidden", "true");
    button.append(letter, document.createTextNode(option));
    button.addEventListener("click", () => onAnswer(optionIndex));
    answers.append(button);
  });

  panel.append(meta, title, answers);

  if (answer !== null) {
    panel.append(createResultFrame(answer === question.answer, question));
    if (completion) {
      panel.append(createCompletionMessage(completion.correctAnswers, completion.totalQuestions));
    }
  }
}
