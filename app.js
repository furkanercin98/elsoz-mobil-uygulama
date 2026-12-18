const welcomeScreen = document.getElementById("welcomeScreen");
const mainScreen = document.getElementById("mainScreen");
const startButton = document.getElementById("startButton");
const backButton = document.getElementById("backButton");
const recordButton = document.getElementById("recordButton");
const repeatButton = document.getElementById("repeatButton");
const statusPill = document.getElementById("statusPill");
const statusText = document.getElementById("statusText");
const recordTitle = document.getElementById("recordTitle");
const recordHint = document.getElementById("recordHint");
const transcript = document.getElementById("transcript");
const wordCount = document.getElementById("wordCount");
const handAura = document.getElementById("handAura");
const handEmoji = document.getElementById("handEmoji");
const gestureLabel = document.getElementById("gestureLabel");

const demoSentences = [
  "Merhaba",
  "Nasılsın",
  "Güzel bir gün",
  "İyi akşamlar",
  "Birlikte öğrenelim"
];

const gestureMap = [
  { words: ["merhaba", "selam"], pose: "wave", label: "Merhaba" },
  { words: ["nasılsın", "iyi", "güzel"], pose: "thumb", label: "Nasıl? / İyi" },
  { words: ["gün", "günaydın"], pose: "point", label: "Gün" },
  { words: ["akşam", "iyi akşamlar"], pose: "peace", label: "Akşam" },
  { words: ["birlikte", "öğrenelim"], pose: "open", label: "Birlikte" },
  { words: ["teşekkür", "sağol"], pose: "fist", label: "Teşekkür" }
];

let isListening = false;
let demoIndex = -1;
let recognition = null;

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

function setHandPose(pose) {
  handEmoji.className = `hand-emoji pose-${pose}`;
  const labels = {
    open: "Açık el",
    thumb: "Beğeni işareti",
    point: "İşaret parmağı",
    peace: "Barış işareti",
    fist: "Yumruk",
    wave: "El sallama"
  };
  handEmoji.setAttribute("aria-label", labels[pose] || "İşaret eli");
}

startButton.addEventListener("click", () => {
  welcomeScreen.classList.add("hidden");
  mainScreen.classList.remove("hidden");
});

backButton.addEventListener("click", () => {
  if (isListening) {
    stopListening(false);
  }

  mainScreen.classList.add("hidden");
  welcomeScreen.classList.remove("hidden");
});

let pointerListening = false;

recordButton.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  pointerListening = true;
  if (!isListening) startListening();
});

recordButton.addEventListener("pointerup", () => {
  if (pointerListening) {
    pointerListening = false;
    if (isListening) stopListening();
  }
});

recordButton.addEventListener("pointercancel", () => {
  pointerListening = false;
  if (isListening) stopListening();
});

recordButton.addEventListener("pointerleave", (event) => {
  if (event.buttons === 0 && pointerListening) {
    pointerListening = false;
    if (isListening) stopListening();
  }
});

recordButton.addEventListener("click", (event) => {
  if (event.detail === 0) {
    if (!isListening) startListening();
    else stopListening();
  }
});

repeatButton.addEventListener("click", () => {
  if (!transcript.dataset.words) return;
  playGestureSequence(transcript.dataset.words);
});

function startListening() {
  isListening = true;
  recordButton.classList.add("listening");
  statusPill.classList.add("listening");
  handAura.classList.add("recording");
  recordButton.setAttribute("aria-label", "Konuşmayı durdur");
  statusText.textContent = "Dinleniyor";
  recordTitle.textContent = "Konuşmayı bitir";
  recordHint.textContent = "Tekrar dokun";
  gestureLabel.textContent = "Dinliyorum...";
  setHandPose("open");

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SpeechRecognition) {
    recognition = new SpeechRecognition();
    recognition.lang = "tr-TR";
    recognition.continuous = false;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let finalText = "";
      let interimText = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          finalText += event.results[i][0].transcript;
        } else {
          interimText += event.results[i][0].transcript;
        }
      }

      if (finalText) {
        demoIndex = (demoIndex + 1) % demoSentences.length;
        updateTranscript(finalText.trim() || demoSentences[demoIndex]);
      } else if (interimText) {
        updateTranscript(interimText.trim(), false);
      }
    };

    recognition.onerror = (event) => {
      if (event.error === "no-speech" && isListening) return;
      if (event.error === "aborted" && isListening) return;
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        statusText.textContent = "İzin gerekli";
        recordHint.textContent = "Mikrofon izni ver";
      }
    };

    recognition.onend = () => {
      if (isListening && recognition) {
        try {
          recognition.start();
        } catch {
          // Basılı tutma devam eder; kullanıcı kaldırdığında dinleme tamamlanır.
        }
      }
    };

    try {
      recognition.start();
    } catch {
      stopListening(false);
    }
  } else {
    demoIndex = (demoIndex + 1) % demoSentences.length;
    updateTranscript(demoSentences[demoIndex], false);
  }
}

function stopListening(useFallback = true) {
  isListening = false;
  recordButton.classList.remove("listening");
  statusPill.classList.remove("listening");
  handAura.classList.remove("recording");
  recordButton.setAttribute("aria-label", "Konuşmayı başlat");
  statusText.textContent = "Hazır";
  recordTitle.textContent = "Konuşmaya başla";
  recordHint.textContent = "Mikrofona dokun";
  gestureLabel.textContent = "İşaret tamamlandı";

  if (recognition) {
    recognition.onend = null;
    recognition.stop();
  }

  if (useFallback && !transcript.dataset.words) {
    demoIndex = (demoIndex + 1) % demoSentences.length;
    updateTranscript(demoSentences[demoIndex]);
  }

  if (transcript.dataset.words) {
    playGestureSequence(transcript.dataset.words);
  }
}

function updateTranscript(text, animate = true) {
  const cleanText = text.trim();
  if (!cleanText) return;

  transcript.dataset.words = cleanText;
  transcript.innerHTML = "";
  const paragraph = document.createElement("p");
  paragraph.textContent = cleanText;
  transcript.appendChild(paragraph);

  const count = cleanText.split(/\s+/).filter(Boolean).length;
  wordCount.textContent = `${count} kelime`;
  repeatButton.disabled = false;

  if (animate) {
    playGestureSequence(cleanText);
  }
}

function playGestureSequence(text) {
  const words = text.toLocaleLowerCase("tr-TR").split(/\s+/).filter(Boolean);
  let index = 0;
  let timer;

  const showNext = () => {
    if (index >= words.length) {
      clearInterval(timer);
      gestureLabel.textContent = "İşaret tamamlandı";
      return;
    }

    const found = gestureMap.find((entry) =>
      entry.words.some((word) => words[index].includes(word))
    );

    if (found) {
      setHandPose(found.pose);
      gestureLabel.textContent = found.label;
    } else {
      const fallbacks = ["open", "point", "peace", "thumb"];
      setHandPose(fallbacks[index % fallbacks.length]);
      gestureLabel.textContent = words[index];
    }

    handAura.classList.remove("signing");
    void handAura.offsetWidth;
    handAura.classList.add("signing");
    index++;
  };

  showNext();
  if (words.length > 1) {
    timer = setInterval(showNext, 1250);
  }
}
