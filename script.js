// Все действия выполняем после полной загрузки страницы (DOM)
window.onload = function () {

    // ==========================================
    // 1. ИНТЕРАКТИВНАЯ КАРТА (OpenLayers)
    // ==========================================
    // Проверяем, загрузилась ли библиотека OpenLayers
    if (typeof ol !== 'undefined') {
        const map = new ol.Map({
            target: 'map-container', // ID элемента-контейнера
            layers: [
                new ol.layer.Tile({
                    source: new ol.source.OSM() // Слой OpenStreetMap
                })
            ],
            view: new ol.View({
                // Координаты ВШЭ на Покровском бульваре (Москва)
                center: ol.proj.fromLonLat([37.409846, 55.803474]),
                zoom: 15
            })
        });
    }

    // ==========================================
    // 2. ВИРТУАЛЬНЫЙ ЧАТ (ТЕКСТ)
    // ==========================================
    const chatWindow = document.getElementById('chat-window');
    const chatInput = document.getElementById('chat-input');
    const sendBtn = document.getElementById('send-btn');

    // Функция добавления сообщения в DOM
    function addMessage(text, sender, isAudio = false, audioUrl = null) {
        const msgDiv = document.createElement('div');
        // Добавляем класс в зависимости от отправителя
        msgDiv.className = sender === 'user' ? 'message user-message' : 'message bot-message';

        if (isAudio && audioUrl) {
            // Если это голосовое сообщение — создаем аудио-плеер
            const audio = document.createElement('audio');
            audio.controls = true;
            audio.src = audioUrl;
            msgDiv.appendChild(audio);
        } else {
            msgDiv.textContent = text;
        }

        chatWindow.appendChild(msgDiv);
        // Автоматическая прокрутка вниз
        chatWindow.scrollTop = chatWindow.scrollHeight;
    }

    // Функция генерации ответа бота
    function getBotReply(message) {
        const lowerMsg = message.toLowerCase();

        // База правил: ключевые слова -> массив ответов
        const rules = [
            { keywords: ['привет', 'здравствуй', 'хай'], replies: ['Привет! Рад тебя видеть.', 'Здравствуй, студент!'] },
            { keywords: ['вшэ', 'вышка', 'университет'], replies: ['ВШЭ — это отличное место!', 'Да, я учусь в Вышке.'] },
            { keywords: ['карта', 'где', 'находится'], replies: ['Я на карте! Посмотри на карту выше.', 'ВШЭ на Покровском бульваре.'] },
            { keywords: ['голос', 'аудио', 'запись'], replies: ['Ты можешь отправить мне голосовое сообщение!', 'Запиши голосовое, я послушаю.'] },
            { keywords: ['пока', 'до свидания', 'бай'], replies: ['Пока! Удачи в учёбе.', 'До встречи!'] }
        ];

        // Ищем совпадения
        for (const rule of rules) {
            for (const keyword of rule.keywords) {
                if (lowerMsg.includes(keyword)) {
                    // Возвращаем случайный ответ из подходящей группы
                    return rule.replies[Math.floor(Math.random() * rule.replies.length)];
                }
            }
        }

        // Если ключевых слов нет — случайный ответ из заготовок
        const fallback = [
            'Интересно! Расскажи подробнее.',
            'Я пока не понял, но учусь.',
            'Может, спросишь что-то про ВШЭ?',
            'Хм, давай поговорим о чём-нибудь другом.'
        ];
        return fallback[Math.floor(Math.random() * fallback.length)];
    }

    // Отправка текстового сообщения
    function sendMessage() {
        const text = chatInput.value.trim();
        if (!text) return; // Не отправляем пустые сообщения

        addMessage(text, 'user');
        chatInput.value = '';

        // Имитация "обдумывания" бота
        setTimeout(() => {
            const reply = getBotReply(text);
            addMessage(reply, 'bot');
        }, 600);
    }

    // Обработчик кнопки отправки
    sendBtn.addEventListener('click', sendMessage);

    // Обработчик нажатия Enter
    chatInput.addEventListener('keypress', function (e) {
        if (e.key === 'Enter') {
            sendMessage();
        }
    });

    // ==========================================
    // 3. ЗАПИСЬ ГОЛОСОВЫХ СООБЩЕНИЙ (MediaRecorder)
    // ==========================================
    const recordBtn = document.getElementById('record-btn');
    const recordStatus = document.getElementById('record-status');
    let mediaRecorder;
    let audioChunks = [];
    let isRecording = false;

    // Проверяем поддержку API
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        // Запрашиваем доступ к микрофону
        navigator.mediaDevices.getUserMedia({ audio: true })
            .then(stream => {
                mediaRecorder = new MediaRecorder(stream);

                // Сбор данных
                mediaRecorder.ondataavailable = event => {
                    audioChunks.push(event.data);
                };

                // Остановка записи
                mediaRecorder.onstop = () => {
                    // Создаем Blob и ссылку на объект
                    const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
                    const audioUrl = URL.createObjectURL(audioBlob);

                    // Отправляем в чат
                    addMessage('', 'user', true, audioUrl);

                    // Ответ бота
                    setTimeout(() => {
                        addMessage('Я получил твоё голосовое сообщение! 🎤 (но я его не слышу, я же бот)', 'bot');
                    }, 800);

                    audioChunks = [];
                    recordStatus.textContent = '';
                    recordBtn.textContent = '🎤 Записать голосовое';
                    isRecording = false;
                };
            })
            .catch(err => {
                console.error('Ошибка доступа к микрофону:', err);
                recordStatus.textContent = 'Нет доступа к микрофону. Разрешите доступ в браузере.';
            });
    } else {
        recordStatus.textContent = 'Ваш браузер не поддерживает запись аудио';
    }

    // Обработчик кнопки записи
    recordBtn.addEventListener('click', function () {
        if (!mediaRecorder) return;

        if (!isRecording) {
            // Старт
            audioChunks = [];
            mediaRecorder.start();
            recordStatus.textContent = '🔴 Идёт запись... Нажмите ещё раз, чтобы остановить';
            recordBtn.textContent = '⏹ Остановить запись';
            isRecording = true;
        } else {
            // Стоп
            mediaRecorder.stop();
            recordStatus.textContent = 'Обработка...';
            isRecording = false;
        }
    });

};