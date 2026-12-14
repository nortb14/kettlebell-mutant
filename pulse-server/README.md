# MUTANT PULSE — настройка личного планировщика

Не размещайте REST API key, OneSignal User ID или личные данные в GitHub. Только публичный App ID можно поместить в pulse-config.js.

1. Создать бесплатное приложение Web Push в OneSignal, Custom Code, origin https://nortb14.github.io, URL запуска https://nortb14.github.io/kettlebell-mutant/. Worker: /kettlebell-mutant/push/onesignal/OneSignalSDKWorker.js, scope /kettlebell-mutant/push/onesignal/. Отключить автоматические запросы разрешения.
2. Заполнить публичный App ID в pulse-config.js и дождаться публикации. На iPhone открыть установленную PWA, Оформление → MUTANT PULSE, включить уведомления, сохранить настройки. Скопировать ID пользователя OneSignal. SDK сохраняет один тег km_pulse с расписанием и настройками (не содержит историю тренировок).
3. Создать приватный проект на https://script.google.com/ под Google-аккаунтом с основным календарём. Скопировать Code.gs. В Project settings → Script properties установить ONESIGNAL_APP_ID, ONESIGNAL_REST_API_KEY, ONESIGNAL_USER_ID. REST key только в приватном проекте, не в чате и не в GitHub.
4. Запустить testPush и разрешить необходимые доступы. Проверить доставку на закрытой PWA. Затем запустить installTrigger. Триггер проверяет календарь раз в 5 минут, но выполнение и доставка могут задерживаться. Если сегодняшняя тренировка уже записана, уведомление пропускается; незаписанные тренировки распознать невозможно. Не более одного успешного планового сообщения в день. Время МСК. Если выключены все дни, отправок нет. Для удаления автоматизации удалить триггер tick.
5. Если меняется OneSignal User ID (например, после переустановки), обновить его в Script properties. Проект одно-пользовательский, не предназначен для массового распространения. Никаких Google OAuth токенов в OneSignal.

До настройки аккаунта push выключен. Проверка iOS и Apps Script в реальной среде обязательна.
