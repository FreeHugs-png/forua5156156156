const MODEL_URL = "./model/";

const startBtn = document.getElementById("start-btn");
const webcam = document.getElementById("webcam");
const message = document.getElementById("message");
const fruitWord = document.getElementById("fruit-word");

let model;
let running = false;
let cameraStarted = false;
let frozenWord = false;

let stableClass = null;
let stableFrames = 0;

const REQUIRED_CONFIDENCE = 0.75;
const REQUIRED_FRAMES = 5;

const translations = {
  Apple: "Apple",
  Banana: "Banana",
  Orange: "Orange"
};

async function loadModel() {
  if (model) return model;

  const modelURL = MODEL_URL + "model.json";
  const metadataURL = MODEL_URL + "metadata.json";

  model = await tmImage.load(modelURL, metadataURL);
  return model;
}

async function startCamera() {
  if (cameraStarted) return;

  const stream = await navigator.mediaDevices.getUserMedia({
    video: {
      facingMode: "environment"
    },
    audio: false
  });

  webcam.srcObject = stream;
  await webcam.play();

  cameraStarted = true;
}

function resetDetection() {
  frozenWord = false;
  stableClass = null;
  stableFrames = 0;
  fruitWord.textContent = "";
  message.textContent = "Enséñame una fruta";
}

function showCameraError() {
  running = false;
  startBtn.disabled = true;
  message.textContent =
    "La cámara no funciona. Pide ayuda a un adulto.";
  fruitWord.textContent = "";
}

async function beginLooking() {
  resetDetection();

  running = true;
  startBtn.disabled = true;

  if (!cameraStarted) {
    await startCamera();
  }

  requestAnimationFrame(loop);
}

async function loop() {
  if (!running || frozenWord) {
    return;
  }

  try {
    const predictions = await model.predict(webcam);

    let best = null;

    for (const prediction of predictions) {
      if (prediction.className === "Background") {
        continue;
      }

      if (!best || prediction.probability > best.probability) {
        best = prediction;
      }
    }

    if (
      best &&
      best.probability >= REQUIRED_CONFIDENCE
    ) {
      if (stableClass === best.className) {
        stableFrames++;
      } else {
        stableClass = best.className;
        stableFrames = 1;
      }

      if (stableFrames >= REQUIRED_FRAMES) {
        frozenWord = true;
        running = false;

        fruitWord.textContent =
          translations[best.className] || best.className;

        message.textContent = "";

        startBtn.disabled = false;
        startBtn.textContent = "Otra fruta";
        return;
      }
    } else {
      stableClass = null;
      stableFrames = 0;
    }

    requestAnimationFrame(loop);
  } catch (error) {
    console.error(error);
    showCameraError();
  }
}

startBtn.addEventListener("click", async () => {
  try {
    await loadModel();

    if (!cameraStarted) {
      startBtn.textContent = "Empezar";
    }

    await beginLooking();
  } catch (error) {
    console.error(error);
    showCameraError();
  }
});
