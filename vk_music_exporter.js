(async function() {
    // --- Конфигурация ---
    const SCROLL_PAUSE_TIME = 2000; // 2 секунды паузы между прокрутками
    const SELECTORS = {
        row: '.audio_row',
        artist: '.audio_row__performers a',
        title: '.audio_row__title_inner',
        duration: '.audio_row__duration'
    };

    // --- Вспомогательные функции ---

    // Функция для создания паузы
    const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

    // Функция для прокрутки вниз
    const scrollToBottom = () => {
        window.scrollTo(0, document.body.scrollHeight);
    };

    // Функция для скачивания файла
    const downloadFile = (filename, content) => {
        const element = document.createElement('a');
        // Используем Blob для корректной работы с кодировкой UTF-8
        const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
        element.href = URL.createObjectURL(blob);
        element.download = filename;
        document.body.appendChild(element);
        element.click();
        document.body.removeChild(element);
    };

    // Функция для обработки полей CSV
    const escapeCsvField = (field) => {
        // Просто удаляем запятые, чтобы не ломать структуру CSV
        return field.replace(/,/g, '');
    };

    // --- Основная логика ---

    console.log('Запускаю скрипт для извлечения музыки из VK...');
    console.log('Начинаю прокрутку страницы для загрузки всех треков. Это может занять некоторое время...');

    let lastTrackCount = -1;
    let stableCount = 0; // Счетчик, чтобы убедиться, что количество треков стабилизировалось

    while (stableCount < 3) { // Ждем 3 проверки подряд без новых треков
        scrollToBottom();
        await sleep(SCROLL_PAUSE_TIME);

        let currentTrackCount = document.querySelectorAll(SELECTORS.row).length;
        console.log(`Найдено ${currentTrackCount} треков...`);

        if (currentTrackCount === lastTrackCount) {
            stableCount++;
        } else {
            stableCount = 0; // Сбрасываем счетчик, если найдены новые треки
        }
        lastTrackCount = currentTrackCount;
    }

    console.log('Прокрутка завершена. Извлекаю данные...');

    // Извлекаем данные о треках
    const audioRows = document.querySelectorAll(SELECTORS.row);
    const tracks = [];
    audioRows.forEach(row => {
        const artistEl = row.querySelector(SELECTORS.artist);
        const titleEl = row.querySelector(SELECTORS.title);
        const durationEl = row.querySelector(SELECTORS.duration);

        if (artistEl && titleEl && durationEl) {
            tracks.push({
                artist: artistEl.innerText.trim(),
                title: titleEl.innerText.trim(),
                duration: durationEl.innerText.trim()
            });
        }
    });

    console.log(`Успешно извлечено ${tracks.length} треков.`);

    if (tracks.length === 0) {
        console.error("Не удалось найти ни одного трека. Возможно, VK изменил структуру сайта. Проверьте селекторы в коде.");
        return;
    }

    // --- Создание файлов ---

    // 1. Создаем CSV-файл
    const csvHeader = 'artist,title,duration\n';
    const csvRows = tracks.map(t =>
        `${escapeCsvField(t.artist)},${escapeCsvField(t.title)},${t.duration}`
    ).join('\n');
    const csvContent = csvHeader + csvRows;
    downloadFile('my_vk_tracks.csv', csvContent);
    console.log('Файл my_vk_tracks.csv был успешно скачан.');

    // 2. Создаем TXT-файл
    const txtContent = tracks.map(t => `${t.artist} – ${t.title}`).join('\n');
    downloadFile('my_vk_tracks.txt', txtContent);
    console.log('Файл my_vk_tracks.txt был успешно скачан.');

    console.log('Готово! Наслаждайся своими списками музыки.');

})();
