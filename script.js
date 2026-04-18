// DOM Elements
const videoElement = document.getElementById('video');
const canvasElement = document.getElementById('output-canvas');
const canvasCtx = canvasElement.getContext('2d');
const gestureOutput = document.getElementById('gesture-output');
const speakBtn = document.getElementById('speak-btn');
const startCameraBtn = document.getElementById('start-camera');
const stopCameraBtn = document.getElementById('stop-camera');

// Variables for MediaPipe
let hands = null;
let camera = null;
let currentGesture = '';
let currentConfidence = 0;

// ========== FILIPINO TRANSLATIONS ==========
const gestureToFilipino = {
    'Fist': 'Kamao',
    'Open Hand': 'Bukas na Kamay',
    'Pointing': 'Turo',
    'Call Me': 'Tawagan Mo Ako',
    'Peace Sign': 'Peace Sign',
    'Thumbs Up': 'Pulso',
    'Four Fingers': 'Apat na Daliri',
    'I Love You': 'Mahal Kita',
    'Point': 'Turo',
    'Peace': 'Peace',
    'Index': 'Hintuturo',
    'Four': 'Apat',
    'Five': 'Lima',
    'Three': 'Tatlo',
    'Unknown': 'Hindi Kilala',
    'No hand detected': 'Walang kamay na nakita'
};

// FSL lessons in Filipino
const fslLessonsFilipino = {
    'Kamusta': 'Bukas ang palad, iwagayway nang bahagya',
    'Salamat': 'Patag na kamay mula sa baba paharap',
    'Mahal Kita': 'Nakaturo ang hinlalaki, hintuturo, at kalingkingan',
    'Oo': 'Kamao na tumatango',
    'Hindi': 'Nakaturo ang hintuturo, iling-iling'
};

// FSL gesture examples (Filipino)
const fslGestureExamplesFilipino = {
    'Kamusta': 'Bukas ang palad sa harap ng kamera, iwagayway pakaliwa-pakanan',
    'Salamat': 'Patag na kamay mula sa baba pasulong at pababa',
    'Mahal Kita': 'Itaas ang hinlalaki, hintuturo, at kalingkingan',
    'Oo': 'Gumawa ng kamao at tumango',
    'Hindi': 'Itaas ang hintuturo at iling-iling'
};

// Quiz questions (Filipino)
let quizQuestionsFilipino = [
    { sign: 'Kamusta', options: ['Kamusta', 'Paalam', 'Salamat', 'Pakiusap'] },
    { sign: 'Salamat', options: ['Paumanhin', 'Salamat', 'Maligayang Pagdating', 'Kamusta'] },
    { sign: 'Mahal Kita', options: ['Mahal Kita', 'Ayaw', 'Gusto', 'Miss Kita'] },
    { sign: 'Oo', options: ['Hindi', 'Siguro', 'Oo', 'Sige'] },
    { sign: 'Hindi', options: ['Oo', 'Hindi', 'Siguro', 'Hindi Kailanman'] }
];

let currentQuiz = 0;
let quizActive = false;

// ========== MEDIAPIPE INITIALIZATION ==========
function initMediaPipe() {
    hands = new Hands({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
    });
    
    hands.setOptions({
        maxNumHands: 2,
        modelComplexity: 1,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5
    });
    
    hands.onResults(onHandResults);
}

function onHandResults(results) {
    canvasCtx.save();
    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
    canvasCtx.drawImage(results.image, 0, 0, canvasElement.width, canvasElement.height);
    
    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        for (const landmarks of results.multiHandLandmarks) {
            drawLandmarks(landmarks);
            const gesture = recognizeFSLGesture(landmarks);
            if (gesture) {
                currentGesture = gestureToFilipino[gesture] || gesture;
                gestureOutput.textContent = currentGesture;
            }
        }
    } else {
        gestureOutput.textContent = gestureToFilipino['No hand detected'];
        currentGesture = '';
    }
    canvasCtx.restore();
}

function drawLandmarks(landmarks) {
    const connections = [
        [0,1], [1,2], [2,3], [3,4],  // Thumb
        [0,5], [5,6], [6,7], [7,8],  // Index
        [0,9], [9,10], [10,11], [11,12], // Middle
        [0,13], [13,14], [14,15], [15,16], // Ring
        [0,17], [17,18], [18,19], [19,20]  // Pinky
    ];
    
    canvasCtx.fillStyle = '#00ff00';
    canvasCtx.strokeStyle = '#00ff00';
    canvasCtx.lineWidth = 2;
    
    for (const conn of connections) {
        const start = landmarks[conn[0]];
        const end = landmarks[conn[1]];
        if (start && end) {
            canvasCtx.beginPath();
            canvasCtx.moveTo(start.x * canvasElement.width, start.y * canvasElement.height);
            canvasCtx.lineTo(end.x * canvasElement.width, end.y * canvasElement.height);
            canvasCtx.stroke();
        }
    }
    
    for (const lm of landmarks) {
        canvasCtx.fillStyle = '#ff0000';
        canvasCtx.beginPath();
        canvasCtx.arc(lm.x * canvasElement.width, lm.y * canvasElement.height, 5, 0, 2 * Math.PI);
        canvasCtx.fill();
    }
}

// ========== FSL GESTURE RECOGNITION (RULE-BASED) ==========
function recognizeFSLGesture(landmarks) {
    const thumbTip = landmarks[4];
    const indexTip = landmarks[8];
    const middleTip = landmarks[12];
    const ringTip = landmarks[16];
    const pinkyTip = landmarks[20];
    
    const fingers = [];
    if (thumbTip.x < landmarks[3].x) fingers.push('thumb');
    if (indexTip.y < landmarks[5].y) fingers.push('index');
    if (middleTip.y < landmarks[9].y) fingers.push('middle');
    if (ringTip.y < landmarks[13].y) fingers.push('ring');
    if (pinkyTip.y < landmarks[17].y) fingers.push('pinky');
    
    const count = fingers.length;
    
    if (count === 0) return 'Fist';
    if (count === 5) return 'Open Hand';
    if (fingers.includes('thumb') && fingers.includes('pinky') && !fingers.includes('index') && !fingers.includes('middle') && !fingers.includes('ring'))
        return 'Call Me';
    if (fingers.includes('thumb') && fingers.includes('index') && fingers.includes('pinky') && !fingers.includes('middle') && !fingers.includes('ring'))
        return 'I Love You';
    if (fingers.includes('index') && !fingers.includes('middle') && !fingers.includes('ring') && !fingers.includes('pinky'))
        return 'Point';
    if (fingers.includes('index') && fingers.includes('middle') && count === 2)
        return 'Peace';
    if (fingers.includes('thumb') && count === 1)
        return 'Thumbs Up';
    if (fingers.includes('index') && !fingers.includes('thumb') && count === 1)
        return 'Index';
    if (count === 4 && !fingers.includes('thumb'))
        return 'Four';
    if (count === 3 && fingers.includes('thumb') && fingers.includes('index') && fingers.includes('middle'))
        return 'Three';
    
    return 'Unknown';
}

// ========== FILIPINO TEXT-TO-SPEECH ==========
function speakFilipino(text) {
    if (!text || text === gestureToFilipino['No hand detected'] || text === gestureToFilipino['Unknown'] || text === 'Walang kamay na nakita') {
        gestureOutput.textContent = 'Magsagawa muna ng wastong galaw!';
        return;
    }
    
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    // Use Filipino (Tagalog) locale if available, fallback to English
    utterance.lang = 'fil-PH';  // or 'tl-PH'
    utterance.rate = 0.9;
    utterance.pitch = 1;
    utterance.volume = 1;
    
    // Try to find a Filipino voice
    const voices = window.speechSynthesis.getVoices();
    const filipinoVoice = voices.find(voice => voice.lang === 'fil-PH' || voice.lang === 'tl-PH');
    if (filipinoVoice) utterance.voice = filipinoVoice;
    
    window.speechSynthesis.speak(utterance);
}

// ========== CAMERA CONTROLS ==========
async function startCamera() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        videoElement.srcObject = stream;
        await new Promise((resolve) => {
            videoElement.onloadedmetadata = () => {
                canvasElement.width = videoElement.videoWidth;
                canvasElement.height = videoElement.videoHeight;
                resolve();
            };
        });
        camera = new Camera(videoElement, {
            onFrame: async () => await hands.send({ image: videoElement }),
            width: 640,
            height: 480
        });
        camera.start();
        startCameraBtn.disabled = true;
        stopCameraBtn.disabled = false;
    } catch (error) {
        console.error(error);
        gestureOutput.textContent = 'Hindi ma-access ang camera. Pahintulutan ang camera.';
    }
}

function stopCamera() {
    if (camera) camera.stop();
    const stream = videoElement.srcObject;
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        videoElement.srcObject = null;
    }
    startCameraBtn.disabled = false;
    stopCameraBtn.disabled = true;
    gestureOutput.textContent = 'Nakahinto ang camera';
}

// ========== LEARNING SYSTEM (FILIPINO) ==========
const lessonBtns = document.querySelectorAll('.lesson-btn');
const startQuizBtn = document.getElementById('start-quiz');
const checkQuizBtn = document.getElementById('check-quiz');
const quizQuestion = document.getElementById('quiz-question');
const quizFeedback = document.getElementById('quiz-feedback');

// Update lesson buttons with Filipino labels
lessonBtns.forEach(btn => {
    const englishSign = btn.getAttribute('data-sign');
    let filipinoLabel = '';
    switch(englishSign) {
        case 'Hello': filipinoLabel = 'Kamusta'; break;
        case 'Thank You': filipinoLabel = 'Salamat'; break;
        case 'I Love You': filipinoLabel = 'Mahal Kita'; break;
        case 'Yes': filipinoLabel = 'Oo'; break;
        case 'No': filipinoLabel = 'Hindi'; break;
        default: filipinoLabel = englishSign;
    }
    btn.textContent = filipinoLabel;
    btn.setAttribute('data-sign-fil', filipinoLabel);
    
    btn.addEventListener('click', () => {
        const signFil = btn.getAttribute('data-sign-fil');
        gestureOutput.textContent = `Alamin: ${signFil} - ${fslLessonsFilipino[signFil]}`;
        if (fslGestureExamplesFilipino[signFil]) {
            gestureOutput.innerHTML = `${signFil}<br><small>${fslGestureExamplesFilipino[signFil]}</small>`;
        }
    });
});

function startQuiz() {
    quizActive = true;
    currentQuiz = 0;
    showQuizQuestion();
    startQuizBtn.disabled = true;
    checkQuizBtn.disabled = false;
}

function showQuizQuestion() {
    if (currentQuiz < quizQuestionsFilipino.length) {
        const q = quizQuestionsFilipino[currentQuiz];
        quizQuestion.innerHTML = `Anong senyas ito?<br><strong style="font-size:1.5em;">${q.sign}</strong>`;
        quizFeedback.innerHTML = '';
    } else {
        endQuiz();
    }
}

function checkQuizAnswer() {
    if (!quizActive) return;
    const answer = prompt(`Anong senyas para sa "${quizQuestionsFilipino[currentQuiz].sign}"?`);
    const correct = quizQuestionsFilipino[currentQuiz].sign;
    if (answer && answer.trim().toLowerCase() === correct.toLowerCase()) {
        quizFeedback.innerHTML = '✅ Tama! Magaling!';
        quizFeedback.style.color = 'green';
        currentQuiz++;
        setTimeout(showQuizQuestion, 1500);
    } else {
        quizFeedback.innerHTML = `❌ Mali! Ang tamang sagot ay "${correct}". Subukan ang susunod!`;
        quizFeedback.style.color = 'red';
        currentQuiz++;
        setTimeout(showQuizQuestion, 2000);
    }
}

function endQuiz() {
    quizActive = false;
    quizQuestion.innerHTML = '🎉 Tapos na ang pagsusulit! Magaling mag-aral ng FSL! 🎉';
    quizFeedback.innerHTML = '';
    startQuizBtn.disabled = false;
    checkQuizBtn.disabled = true;
}

startQuizBtn.addEventListener('click', startQuiz);
checkQuizBtn.addEventListener('click', checkQuizAnswer);

// ========== EVENT LISTENERS ==========
speakBtn.addEventListener('click', () => speakFilipino(currentGesture));
startCameraBtn.addEventListener('click', startCamera);
stopCameraBtn.addEventListener('click', stopCamera);

// Initialize MediaPipe
initMediaPipe();

// Service Worker (PWA)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(reg => console.log('Service Worker registered', reg))
            .catch(err => console.log('Service Worker failed', err));
    });
}