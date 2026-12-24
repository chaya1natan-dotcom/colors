window.ColorGameAudio = (() => {
  let audioContext;
  let currentTrackId;
  let backgroundSoundEnabled = false;

  const musicTrackSelect = document.getElementById("music-track");
  const backgroundSoundButton = document.getElementById("background-sound");
  const backgroundAudio = document.getElementById("background-track");
  const bonusAudio = document.getElementById("bonus-sound");
  const audioStatusElement = document.getElementById("audio-status");
  backgroundAudio.volume = 0.35;
  bonusAudio.volume = 0.7;

  async function startBackgroundSound() {
    if (!backgroundSoundEnabled) return;
    const trackId = musicTrackSelect.value;
    const track = window.ColorGameData.musicTracks[trackId];
    if (currentTrackId !== trackId) {
      backgroundAudio.src = track.src;
      backgroundAudio.load();
      currentTrackId = trackId;
    }
    try {
      await backgroundAudio.play();
      audioStatusElement.hidden = true;
      audioStatusElement.textContent = "";
    } catch (error) {
      backgroundSoundEnabled = false;
      backgroundSoundButton.textContent = "🔇";
      backgroundSoundButton.setAttribute("aria-label", "הפעלת מוזיקת רקע");
      audioStatusElement.textContent = "לא ניתן לנגן את קובץ המוזיקה בדפדפן הזה.";
      audioStatusElement.hidden = false;
      console.error(`Could not play background track "${trackId}".`, error);
    }
  }

  function stopBackgroundSound() {
    backgroundAudio.pause();
  }

  async function playGameSound(sound) {
    if (sound === "bonus") {
      bonusAudio.currentTime = 0;
      try {
        await bonusAudio.play();
      } catch (error) {
        console.error("Could not play the bonus bell.", error);
      }
      return;
    }

    if (!audioContext) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      audioContext = new AudioContextClass();
    }
    if (audioContext.state === "suspended") await audioContext.resume();

    const sounds = {
      correct: [523, 784],
      incorrect: [180, 150, 120, 90],
      horn: [392, 523, 659, 784, 988, 1175],
    };
    const now = audioContext.currentTime;

    sounds[sound].forEach((frequency, index) => {
      const startTime = now + index * (sound === "incorrect" ? 0.09 : sound === "horn" ? 0.11 : 0.12);
      const oscillator = audioContext.createOscillator();
      const volume = audioContext.createGain();
      oscillator.type = sound === "incorrect" ? "sawtooth" : sound === "horn" ? "triangle" : "sine";
      oscillator.frequency.setValueAtTime(frequency, startTime);
      volume.gain.setValueAtTime(0.0001, startTime);
      volume.gain.exponentialRampToValueAtTime(
        sound === "incorrect" ? 0.5 : sound === "correct" ? 0.35 : sound === "horn" ? 0.32 : 0.12,
        startTime + 0.015
      );
      volume.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.24);
      oscillator.connect(volume);
      volume.connect(audioContext.destination);
      oscillator.start(startTime);
      oscillator.stop(startTime + 0.25);
    });
  }

  musicTrackSelect.addEventListener("change", () => {
    if (!backgroundSoundEnabled) return;
    stopBackgroundSound();
    startBackgroundSound();
  });

  backgroundSoundButton.addEventListener("click", () => {
    backgroundSoundEnabled = !backgroundSoundEnabled;
    backgroundSoundButton.textContent = backgroundSoundEnabled ? "🔊" : "🔇";
    backgroundSoundButton.setAttribute(
      "aria-label",
      backgroundSoundEnabled ? "כיבוי מוזיקת רקע" : "הפעלת מוזיקת רקע"
    );
    if (backgroundSoundEnabled) startBackgroundSound();
    else stopBackgroundSound();
  });

  return { playGameSound };
})();
