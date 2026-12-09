import { questions } from "./questions.js";
import { renderQuestion, renderTree } from "./game.js";

const treeElement = document.querySelector("#tree");
const panelElement = document.querySelector("#quiz-panel");
const progressElement = document.querySelector("#progress");
const musicElement = document.querySelector("#background-music");
const musicToggle = document.querySelector("#music-toggle");
const musicPlayIcon = document.querySelector("#music-play-icon");
const musicPauseIcon = document.querySelector("#music-pause-icon");
const resetButton = document.querySelector("#reset-game");
const storageNotice = document.querySelector("#storage-notice");

if (!(treeElement instanceof HTMLElement)
  || !(panelElement instanceof HTMLElement)
  || !(progressElement instanceof HTMLElement)
  || !(musicElement instanceof HTMLAudioElement)
  || !(musicToggle instanceof HTMLButtonElement)
  || !(musicPlayIcon instanceof SVGElement)
  || !(musicPauseIcon instanceof SVGElement)
  || !(resetButton instanceof HTMLButtonElement)
  || !(storageNotice instanceof HTMLElement)) {
  throw new Error("Não foi possível iniciar o jogo: elementos da página não encontrados.");
}

const progressStorageKey = "case-natalino-progress-v1";

function showStorageNotice(message) {
  storageNotice.textContent = message;
  storageNotice.hidden = false;
}

function reportStorageError(message, error) {
  showStorageNotice(message);
  console.error(message, error);
}

function updateMusicToggle(isPlaying) {
  const label = isPlaying ? "Pausar música" : "Ativar música";
  musicPlayIcon.toggleAttribute("hidden", isPlaying);
  musicPauseIcon.toggleAttribute("hidden", !isPlaying);
  musicToggle.setAttribute("aria-label", label);
  musicToggle.title = label;
  musicToggle.setAttribute("aria-pressed", String(isPlaying));
}

function playMusic() {
  musicElement.play()
    .then(() => updateMusicToggle(true))
    .catch((error) => {
      updateMusicToggle(false);
      if (error instanceof DOMException && error.name === "NotAllowedError") return;

      musicToggle.setAttribute("aria-label", "Erro ao reproduzir música");
      musicToggle.title = "Erro ao reproduzir música";
      console.error("Não foi possível reproduzir a música de fundo.", error);
    });
}

musicToggle.addEventListener("click", () => {
  if (musicElement.paused) {
    playMusic();
  } else {
    musicElement.pause();
    updateMusicToggle(false);
  }
});

musicElement.addEventListener("play", () => updateMusicToggle(true));
musicElement.addEventListener("pause", () => updateMusicToggle(false));
playMusic();

const answers = Array(questions.length).fill(null);
let selectedQuestion = null;
const initialPanelContent = Array.from(
  panelElement.childNodes,
  (node) => node.cloneNode(true),
);

function loadProgress() {
  let savedProgress;

  try {
    const serializedProgress = window.localStorage.getItem(progressStorageKey);
    if (serializedProgress === null) return;
    savedProgress = JSON.parse(serializedProgress);
  } catch (error) {
    reportStorageError("Não foi possível carregar o progresso salvo.", error);
    return;
  }

  const answersAreValid = Array.isArray(savedProgress?.answers)
    && savedProgress.answers.length === questions.length
    && savedProgress.answers.every((answer, index) => (
      answer === null
      || (Number.isInteger(answer) && answer >= 0 && answer < questions[index].options.length)
    ));
  const selectedQuestionIsValid = savedProgress?.selectedQuestion === null
    || (Number.isInteger(savedProgress?.selectedQuestion)
      && savedProgress.selectedQuestion >= 0
      && savedProgress.selectedQuestion < questions.length);

  if (savedProgress?.version !== 1 || !answersAreValid || !selectedQuestionIsValid) {
    reportStorageError(
      "O progresso salvo está inválido. Use o botão de reinício para começar uma nova partida.",
      new Error("Formato de progresso salvo inválido."),
    );
    return;
  }

  answers.splice(0, answers.length, ...savedProgress.answers);
  selectedQuestion = savedProgress.selectedQuestion;
}

function saveProgress() {
  try {
    window.localStorage.setItem(progressStorageKey, JSON.stringify({
      version: 1,
      answers,
      selectedQuestion,
    }));
  } catch (error) {
    reportStorageError("Não foi possível salvar o progresso neste navegador.", error);
  }
}

function getProgress() {
  const answeredCount = answers.filter((answer) => answer !== null).length;
  const correctAnswers = answers.reduce(
    (total, answer, index) => total + (answer === questions[index].answer ? 1 : 0),
    0,
  );

  return { answeredCount, correctAnswers };
}

function updateProgress() {
  const { answeredCount } = getProgress();
  progressElement.textContent = `${answeredCount} de ${questions.length} perguntas respondidas`;
}

function updateTreeState() {
  treeElement.querySelectorAll(".ornament").forEach((ornament, index) => {
    ornament.classList.toggle("is-selected", index === selectedQuestion);
    ornament.classList.toggle("is-answered", answers[index] !== null);
    ornament.setAttribute(
      "aria-label",
      `Pergunta ${index + 1}${answers[index] !== null ? ", respondida" : ""}`,
    );
    ornament.setAttribute("aria-current", index === selectedQuestion ? "true" : "false");
  });
}

function showSelectedQuestion() {
  if (selectedQuestion === null) return;

  const progress = getProgress();
  const isComplete = progress.answeredCount === questions.length;
  renderQuestion(
    panelElement,
    questions[selectedQuestion],
    selectedQuestion,
    answers[selectedQuestion],
    submitAnswer,
    isComplete ? { ...progress, totalQuestions: questions.length } : null,
  );
  updateTreeState();
}

function returnToInitialPanel() {
  selectedQuestion = null;
  panelElement.replaceChildren(
    ...initialPanelContent.map((node) => node.cloneNode(true)),
  );
  updateTreeState();
  saveProgress();
}

document.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  if (event.target.closest("#quiz-panel, .ornament, #reset-game")) return;

  returnToInitialPanel();
}, true);

function selectQuestion(questionIndex) {
  selectedQuestion = questionIndex;
  saveProgress();
  showSelectedQuestion();
}

function submitAnswer(answerIndex) {
  if (selectedQuestion === null || answers[selectedQuestion] !== null) return;
  answers[selectedQuestion] = answerIndex;
  saveProgress();
  updateProgress();
  showSelectedQuestion();
}

resetButton.addEventListener("click", () => {
  const confirmed = window.confirm(
    "Deseja reiniciar o jogo e apagar todas as respostas salvas?",
  );
  if (!confirmed) return;

  try {
    window.localStorage.removeItem(progressStorageKey);
  } catch (error) {
    reportStorageError("Não foi possível apagar o progresso salvo.", error);
    return;
  }

  window.location.reload();
});

loadProgress();
renderTree(treeElement, questions, selectQuestion);
updateProgress();
updateTreeState();
showSelectedQuestion();
