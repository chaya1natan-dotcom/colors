(() => {
  const { colors, colorNames, compliments, correctEmojis, difficulties } = window.ColorGameData;
  const { playGameSound } = window.ColorGameAudio;
  const container = document.getElementById("icons");
  const prompt = document.getElementById("prompt");
  const scoreElement = document.getElementById("score");
  const difficultySelect = document.getElementById("difficulty-level");
  const roundTimerElement = document.getElementById("round-timer");
  const bestScoreKey = "colorGameBestScore";

  let targetColor;
  let score = 0;
  const savedBestScore = Number(localStorage.getItem(bestScoreKey));
  let bestScore = Number.isSafeInteger(savedBestScore) && savedBestScore >= 0 ? savedBestScore : 0;
  let complimentIndex = 0;
  let roundCompleted = false;
  let activeColors = [...colors];
  let roundTimeLimit = 0;
  let remainingSeconds = 0;
  let roundTimer;
  let nextRoundTimeout;
  let successfulAnswers = 0;
  let gtaBonusElement;
  let gtaBonusSeconds = 3;
  let gtaBonusTimer;
  let correctEmojiIndex = 0;
  let wrongAnswers = 0;
  let wrongLimitShown = false;
  let buttonMotionTimer;
  let hundredCelebrated = false;
  let avatarBonusUses = 5;
  let avatarBonusReady = true;
  let avatarRecoveryTimer;
  const backgroundAvatar = document.querySelector(".background-avatar");
  const avatarCount = document.querySelector(".avatar-count");

  function resetAvatarBonus() {
    if (avatarRecoveryTimer) clearInterval(avatarRecoveryTimer);
    avatarRecoveryTimer = null;
    avatarBonusUses = 5;
    avatarBonusReady = true;
    avatarCount.textContent = "5";
    backgroundAvatar.disabled = false;
  }

  function handleAvatarBonusClick(event) {
    if (!avatarBonusReady || avatarBonusUses <= 0) return;
    avatarBonusReady = false;
    avatarBonusUses--;
    avatarCount.textContent = String(avatarBonusUses);

    if (avatarBonusUses === 0) {
      backgroundAvatar.disabled = true;
      let recoverySeconds = 5;
      avatarCount.textContent = String(recoverySeconds);
      avatarRecoveryTimer = setInterval(() => {
        recoverySeconds--;
        if (recoverySeconds > 0) {
          avatarCount.textContent = String(recoverySeconds);
          return;
        }
        resetAvatarBonus();
      }, 1000);
    }

    score += 3;
    updateScoreDisplay();
    playGameSound("horn");
    showJumpingEmoji(event, "💖 +3");

    backgroundAvatar.classList.remove("avatar-bonus");
    void backgroundAvatar.offsetWidth;
    backgroundAvatar.classList.add("avatar-bonus");
    setTimeout(() => {
      backgroundAvatar.classList.remove("avatar-bonus");
      if (avatarBonusUses > 0) avatarBonusReady = true;
    }, 650);
  }

  function updateScoreDisplay() {
    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem(bestScoreKey, String(bestScore));
    }
    scoreElement.textContent = `נקודות: ${score} | שיא אישי: ${bestScore}`;
  }

  function showJumpingEmoji(event, emojiText) {
    const emoji = document.createElement("span");
    emoji.className = "jumping-emoji";
    emoji.textContent = emojiText;
    emoji.style.left = `${event.clientX}px`;
    emoji.style.top = `${event.clientY}px`;
    document.body.appendChild(emoji);
    emoji.addEventListener("animationend", () => emoji.remove());
  }

  function showWrongAnswerLimit() {
    const limitMessage = document.createElement("div");
    limitMessage.className = "wrong-limit-message";
    limitMessage.setAttribute("role", "alert");
    limitMessage.innerHTML = "<span>😮</span><strong>4 טעויות!</strong><small>את יכולה להמשיך ולהצליח 💪</small>";
    document.body.appendChild(limitMessage);

    document.body.classList.remove("too-many-wrong");
    void document.body.offsetWidth;
    document.body.classList.add("too-many-wrong");
    setTimeout(() => {
      limitMessage.remove();
      document.body.classList.remove("too-many-wrong");
    }, 2500);
  }

  function showCuteMilestone() {
    const milestone = document.createElement("div");
    milestone.className = "cute-milestone";
    milestone.setAttribute("role", "status");
    milestone.setAttribute("aria-live", "polite");
    milestone.innerHTML = `<strong>את אלופה! 🌸</strong><small>הגעת ל־${score} נקודות 💖</small>`;
    document.body.appendChild(milestone);

    const confettiSymbols = ["💖", "🌸", "✨", "🩷", "⭐"];
    for (let i = 0; i < 12; i++) {
      const confetti = document.createElement("span");
      confetti.className = "cute-milestone-confetti";
      confetti.textContent = confettiSymbols[i % confettiSymbols.length];
      confetti.style.left = "50%";
      confetti.style.top = "50%";
      const angle = (Math.PI * 2 * i) / 12;
      const distance = 180 + Math.random() * 100;
      confetti.style.setProperty("--confetti-x", `${Math.cos(angle) * distance}px`);
      confetti.style.setProperty("--confetti-y", `${Math.sin(angle) * distance}px`);
      document.body.appendChild(confetti);
      confetti.addEventListener("animationend", () => confetti.remove());
    }

    milestone.addEventListener("animationend", () => milestone.remove());
  }

  function showHundredMilestone() {
    const milestone = document.createElement("div");
    milestone.className = "hundred-milestone";
    milestone.setAttribute("role", "status");
    milestone.setAttribute("aria-live", "polite");
    milestone.innerHTML = "<strong>100! 🎉</strong><small>הגעת למאה נקודות! את מדהימה 👑💖</small>";
    document.body.appendChild(milestone);

    const confettiSymbols = ["🎉", "💖", "✨", "🌟", "👑", "🌸", "💗"];
    for (let i = 0; i < 28; i++) {
      const confetti = document.createElement("span");
      confetti.className = "hundred-confetti";
      confetti.textContent = confettiSymbols[i % confettiSymbols.length];
      confetti.style.left = `${Math.random() * 100}%`;
      confetti.style.top = "-50px";
      confetti.style.setProperty("--hundred-x", `${Math.round(Math.random() * 160 - 80)}px`);
      confetti.style.animationDelay = `${Math.random() * 900}ms`;
      document.body.appendChild(confetti);
      confetti.addEventListener("animationend", () => confetti.remove());
    }

    milestone.addEventListener("animationend", () => milestone.remove());
  }

  function setPromptColor(color) {
    const promptColors = {
      red: "#e60000",
      orange: "#ff9800",
      yellow: "#f5d400",
      green: "#008000",
      turquoise: "#40e0d0",
      purple: "purple",
      violet: "#8f00ff",
      white: "#555555",
      maroon: "#800000",
      lime: "#00a000",
      silver: "#555555",
      coral: "#ff7f50",
      lavender: "#3f246e",
      mint: "#197451",
    };
    let displayedColor = color;
    if (document.body.classList.contains("impossible-level")) {
      const mismatchedColors = activeColors.filter(activeColor => activeColor !== color);
      if (mismatchedColors.length) {
        displayedColor = mismatchedColors[Math.floor(Math.random() * mismatchedColors.length)];
      }
    }
    prompt.style.background = "none";
    prompt.style.webkitBackgroundClip = "initial";
    prompt.style.webkitTextFillColor = "initial";
    prompt.style.color = promptColors[displayedColor];
  }

  function showGtaBonus() {
    if (gtaBonusElement || successfulAnswers % 3 !== 0) return;
    gtaBonusSeconds = 3;
    gtaBonusElement = document.createElement("button");
    gtaBonusElement.className = "gta-bonus";
    gtaBonusElement.type = "button";
    gtaBonusElement.textContent = `🎁 בונוס - ${gtaBonusSeconds}`;
    gtaBonusElement.setAttribute("aria-label", "בונוס");

    gtaBonusElement.addEventListener("click", () => {
      playGameSound("bonus");
      clearInterval(gtaBonusTimer);
      score += 3;
      updateScoreDisplay();
      prompt.textContent = "בונוס! קיבלת 3 נקודות!";
      setPromptColor(targetColor);
      gtaBonusElement.disabled = true;
      gtaBonusElement.textContent = "🎉 בונוס";
      gtaBonusElement.classList.add("claimed");
      gtaBonusElement.remove();
      gtaBonusElement = null;
    });

    container.appendChild(gtaBonusElement);
    gtaBonusTimer = setInterval(() => {
      gtaBonusSeconds--;
      if (gtaBonusSeconds > 0) {
        gtaBonusElement.textContent = `🎁 בונוס - ${gtaBonusSeconds}`;
        return;
      }
      clearInterval(gtaBonusTimer);
      gtaBonusElement.remove();
      gtaBonusElement = null;
    }, 1000);
  }

  function showNextColor() {
    if (roundTimer) clearInterval(roundTimer);
    roundTimer = null;
    targetColor = activeColors[Math.floor(Math.random() * activeColors.length)];
    roundCompleted = false;
    prompt.textContent = colorNames[targetColor];
    setPromptColor(targetColor);

    if (!roundTimeLimit) {
      roundTimerElement.textContent = "";
      return;
    }

    remainingSeconds = roundTimeLimit;
    roundTimerElement.textContent = `זמן: ${remainingSeconds} שניות`;
    roundTimer = setInterval(() => {
      remainingSeconds--;
      roundTimerElement.textContent = `זמן: ${remainingSeconds} שניות`;
      if (remainingSeconds > 0) return;

      clearInterval(roundTimer);
      roundTimer = null;
      roundCompleted = true;
      roundTimerElement.textContent = "הזמן נגמר";
      prompt.textContent = `נגמר הזמן! התשובה: ${colorNames[targetColor]}`;
      setPromptColor(targetColor);
      playGameSound("incorrect");
      scheduleNextColor(1300);
    }, 1000);
  }

  function scheduleNextColor(delay) {
    if (nextRoundTimeout) clearTimeout(nextRoundTimeout);
    nextRoundTimeout = setTimeout(() => {
      nextRoundTimeout = null;
      showNextColor();
    }, delay);
  }

  function applyDifficulty() {
    const settings = difficulties[difficultySelect.value];
    const isImpossible = difficultySelect.value === "impossible";
    const isEasy = difficultySelect.value === "easy";
    const motionSettings = {
      impossible: { x: 40, y: 24, interval: 1000, duration: 900 },
    };
    const motion = motionSettings[difficultySelect.value];
    activeColors = colors.filter(color => color !== "gold").slice(0, settings.colorCount);
    roundTimeLimit = isImpossible ? 5 : settings.timeLimit;
    document.body.classList.toggle("impossible-level", isImpossible);
    document.body.classList.toggle("easy-level", isEasy);
    document.body.classList.toggle("medium-level", difficultySelect.value === "medium");
    document.body.classList.toggle("hard-level", difficultySelect.value === "hard");
    if (buttonMotionTimer) clearInterval(buttonMotionTimer);
    buttonMotionTimer = null;
    resetAvatarBonus();

    colors.forEach(color => {
      const icon = document.getElementById(color);
      icon.hidden = !activeColors.includes(color);
      if (motion) {
        icon.style.setProperty("--move-x", `${Math.round(Math.random() * motion.x * 2 - motion.x)}px`);
        icon.style.setProperty("--move-y", `${Math.round(Math.random() * motion.y * 2 - motion.y)}px`);
        icon.style.setProperty("--move-delay", `${Math.random() * -motion.duration / 1000}s`);
        icon.style.setProperty("--move-duration", `${motion.duration}ms`);
      }
    });

    if (motion) {
      buttonMotionTimer = setInterval(() => {
        activeColors.forEach(color => {
          const icon = document.getElementById(color);
          icon.style.setProperty("--move-x", `${Math.round(Math.random() * motion.x * 2 - motion.x)}px`);
          icon.style.setProperty("--move-y", `${Math.round(Math.random() * motion.y * 2 - motion.y)}px`);
          icon.style.setProperty("--move-delay", `${Math.random() * -motion.duration / 1000}s`);
        });
      }, motion.interval);
    }

    if (roundTimer) clearInterval(roundTimer);
    if (nextRoundTimeout) clearTimeout(nextRoundTimeout);
    if (gtaBonusTimer) clearInterval(gtaBonusTimer);
    if (gtaBonusElement) gtaBonusElement.remove();
    roundTimer = null;
    nextRoundTimeout = null;
    gtaBonusTimer = null;
    gtaBonusElement = null;

    score = 0;
    successfulAnswers = 0;
    complimentIndex = 0;
    correctEmojiIndex = 0;
    wrongAnswers = 0;
    wrongLimitShown = false;
    hundredCelebrated = false;
    updateScoreDisplay();
    showNextColor();
  }

  colors.forEach(color => {
    const icon = document.createElement("button");
    icon.className = "icon";
    icon.id = color;
    icon.type = "button";
    icon.setAttribute("aria-label", colorNames[color]);
    const iconColors = {
      violet: "#8f00ff",
      mint: "#56bfa6",
      pink: "#ff69b4",
      lavender: "#4b2a78",
    };
    icon.style.backgroundColor = iconColors[color] || color;

    let highlightTimeout;
    icon.addEventListener("click", event => {
      if (roundCompleted) return;

      icon.classList.remove("wiggle");
      void icon.offsetWidth;
      icon.classList.add("wiggle");
      setTimeout(() => icon.classList.remove("wiggle"), 700);

      if (color === targetColor) {
        playGameSound("correct");
        showJumpingEmoji(event, correctEmojis[correctEmojiIndex]);
        correctEmojiIndex = (correctEmojiIndex + 1) % correctEmojis.length;
      } else {
        playGameSound("incorrect");
        showJumpingEmoji(event, "💔");
      }

      icon.style.backgroundImage = "linear-gradient(rgba(255, 255, 255, 0.15), rgba(255, 255, 255, 0.15))";
      clearTimeout(highlightTimeout);
      highlightTimeout = setTimeout(() => {
        icon.style.backgroundImage = "";
      }, 2000);

      if (color === targetColor) {
        wrongAnswers = 0;
        wrongLimitShown = false;
        score++;
        successfulAnswers++;
        updateScoreDisplay();
        if (!hundredCelebrated && score >= 100) {
          hundredCelebrated = true;
          playGameSound("horn");
          showHundredMilestone();
        } else if (score % 10 === 0) {
          showCuteMilestone();
        }
        roundCompleted = true;
        prompt.textContent = compliments[complimentIndex];
        setPromptColor(targetColor);
        complimentIndex = (complimentIndex + 1) % compliments.length;
        showGtaBonus();
        if (roundTimer) clearInterval(roundTimer);
        roundTimer = null;
        roundTimerElement.textContent = "";
        scheduleNextColor(400);
      } else {
        wrongAnswers++;
        prompt.textContent = `לא נכון, נסי שוב: ${colorNames[targetColor]}`;
        setPromptColor(targetColor);
        if (wrongAnswers > 4 && !wrongLimitShown) {
          wrongLimitShown = true;
          playGameSound("incorrect");
          showWrongAnswerLimit();
        }
      }
    });

    container.appendChild(icon);
  });

  backgroundAvatar.addEventListener("click", handleAvatarBonusClick);
  difficultySelect.addEventListener("change", applyDifficulty);
  applyDifficulty();
})();
