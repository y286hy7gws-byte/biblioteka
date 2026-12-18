# Qadam — подготовка к ЕНТ

Qadam помогает готовиться к ЕНТ самостоятельно: тренировки по темам, варианты экзамена, разбор ошибок и личный план. Интерфейс продукта ведётся на русском языке.

## Локальный запуск

Нужен Node.js 20 или новее.

1. Запустите локальную базу Prisma Postgres в отдельном терминале (не закрывайте его во время работы):

   ```bash
   npm run db:dev
   ```

   Строка подключения из вывода (`postgres://postgres:postgres@localhost:51214/template1?sslmode=disable`) должна совпадать с `DATABASE_URL`. Создайте `.env` в корне проекта:

   ```dotenv
   DATABASE_URL="postgres://postgres:postgres@localhost:51214/template1?sslmode=disable"
   AUTH_SECRET="сгенерируйте-длинный-случайный-секрет"
   AUTH_URL="http://localhost:3000"
   PAYMENT_PROVIDER="mock"
   PAYMENT_WEBHOOK_SECRET="локальный-секрет-webhook"
   REFERRAL_COMMISSION_PERCENT="20"
   ADMIN_USER_IDS=""
   ```

2. Установите зависимости и создайте локальную схему с начальными данными:

   ```bash
   npm install
   npx prisma generate
   npx prisma db push
   npm run seed
   npm run import:parquet
   npm run dev
   ```

3. Откройте [http://localhost:3000](http://localhost:3000) и зарегистрируйтесь. Новому аккаунту автоматически назначается 7-дневный пробный тариф «Базовый».

`npm run db:push` синхронизирует Prisma-схему с базой из `DATABASE_URL`. `npm run seed` добавляет демонстрационные предметы, профильные пары и вопросы. Локальная база Prisma Postgres хранит состояние в `.localdata`. Для SQLite поменяйте `provider` в `prisma/schema.prisma` на `sqlite`, укажите `DATABASE_URL="file:./qadam.db"` и заново выполните `npx prisma generate`.

## Импорт вопросов из `data/*.parquet`

`npm run import:parquet` читает все parquet-файлы из `data/` и идемпотентно загружает их в существующие модели `Subject` / `Variant` / `Question`:

- строки очищаются от служебных значений `None` и `<missing>`, ключ ответа переводится в идентификатор варианта `a`–`h`;
- вопросы с невалидным ключом или неизвестным предметом пропускаются, а одинаковые задания с переставленными вариантами ответа объединяются по смысловому хешу;
- исходные тексты на казахском языке сохраняются в `textKk`, а из-за отсутствия RU-переводов дублируются в `textRu` с пометкой `translationOrigin: KK_SOURCE_ONLY`;
- предметы сопоставляются так: `biology`, `english`, `geography` и `world_history` — одноимённые коды, `history-of-Kazakhstan` → `history_kz`, `human-society-right` → `law`, `kazakh` → отдельный предмет `kazakh` («Казахский язык и литература»);
- все задания попадают в вариант `parquet-bank` с темой «Жалпы сұрақтар · Общие вопросы» и сразу доступны в тренировке `/app/training`;
- дополнительно создаётся бесплатный пробный вариант `parquet-ent` (пробный вариант ЕНТ: 20 вопросов по истории Казахстана, по 40 по доступным профильным предметам и демо-вопросы reading/math_lit из `ent-demo`), который появляется в каталоге `/variants` для активных профильных пар. Для него сначала выполните `npm run seed`.

Полезные флаги: `npm run import:parquet -- --dry-run` только считает строки и дубли без записи в БД; `npm run import:parquet -- --skip-exam` импортирует только банк для тренировки. Повторный запуск не создаёт дублей.

## PostgreSQL для production

1. Создайте базу PostgreSQL и сохраните резервную копию всех данных перед переносом.
2. В `prisma/schema.prisma` уже указан `provider = "postgresql"`.
3. В переменной `DATABASE_URL` укажите адрес PostgreSQL, например `postgresql://user:password@host:5432/qadam?sslmode=require`.
4. Сгенерируйте клиент и примените схему к новой базе:

   ```bash
   npx prisma generate
   npx prisma db push
   npm run seed
   ```

5. Установите `AUTH_SECRET`, `AUTH_URL`, список идентификаторов администраторов и ключи внешних сервисов в окружении хостинга.

Приложение выбирает Prisma-адаптер по адресу `DATABASE_URL`: `file:` использует SQLite, PostgreSQL URL — PostgreSQL. При смене провайдера обновите provider в Prisma-схеме и заново выполните `prisma generate`. Для переноса существующих данных потребуется отдельно выполнить экспорт и импорт; переключение URL само по себе данные не переносит. Существующий SQL-файл `prisma/migration_cabinet.sql` сохранён.

## Подключение оплаты

Оплата отделена интерфейсом `PaymentProvider` в `lib/payment-provider.ts` (`createCheckout`, `handleWebhook`, `cancelSubscription`, `refund`).

1. Сейчас рабочий адаптер — mock: задайте `PAYMENT_PROVIDER=mock`. После входа checkout создаёт платёж, локальная страница подтверждения активирует подписку, а webhook принимает подписанный заголовком секрет подтверждённый платёж.
2. Для интеграции Kaspi задайте `PAYMENT_PROVIDER=kaspi` и добавьте секреты провайдера в окружение. Реализация `KaspiPaymentProvider` намеренно оставлена явным шаблоном с TODO: подключите создание платежа, проверку подписи webhook, отмену и возврат согласно документации вашего эквайера.
3. Реализуйте TODO в `KaspiPaymentProvider`, проверьте подпись исходного webhook запроса и настройте URL `POST /api/payment/webhook`. Передавайте `x-payment-secret` со значением `PAYMENT_WEBHOOK_SECRET`.
4. Выполните тестовую оплату, повторную доставку webhook, отмену и возврат в тестовой среде провайдера до production.

Mock подтверждение не является боевой оплатой. Доступ к платным функциям определяется `User.plan`, `trialEndsAt` и сроком подписки; ответ провайдера хранится отдельно в `PaymentRecord`.

## Профильные пары, streak и рефералы

Пары предметов хранятся в `SubjectPair`. Добавьте запись в массив `subjectPairs` в `prisma/seed.ts`, затем запустите `npm run seed`; выбирать пары можно без изменения React-кода. Пара появляется у варианта, если в нём есть задания по обоим предметам.

Занятия сохраняются по календарному дню Алматы в `StudyDay`. Достижения `streak_3`, `streak_7` и `streak_30` записываются в `Achievement`. Условия гарантии и возвраты находятся в `StudyPlan` и `RefundRequest`; статус фактического платежа и возврата — в `PaymentRecord`.

Реферальный код создаётся при регистрации. Ссылка имеет вид `/account?ref=КОД`. Процент задаётся переменной `REFERRAL_COMMISSION_PERCENT`. Страница `/app/referrals` показывает приглашённых и подтверждённые оплаты.

## AI / OmniRoute

Qadam использует OpenAI-compatible API для AI-объяснений и (опционально) генерации вопросов. Рекомендуемый способ — локальный gateway [OmniRoute](https://github.com/cheaper-inference/OmniRoute), который даёт один endpoint для разных провайдеров/ключей.

1. Установите и запустите OmniRoute (нужен Node.js 22.22.2+ или 24+):
   ```bash
   npm install -g omniroute
   omniroute
   ```
2. Откройте `http://localhost:20128`, подключите нужный провайдер и скопируйте API key из Dashboard → Endpoints.
3. Добавьте в `.env`:
   ```dotenv
   OMNIROUTE_BASE_URL="http://localhost:20128/v1"
   OMNIROUTE_API_KEY="ваш-ключ-omniroute"
   OMNIROUTE_MODEL="auto"
   ```
4. Перезапустите `npm run dev`. Проверка gateway:
   ```bash
   curl http://localhost:20128/v1/models -H "Authorization: Bearer YOUR_KEY"
   ```

Можно подключить и прямой OpenAI-compatible провайдер: задайте `OPENAI_BASE_URL`, `OPENAI_API_KEY`, `OPENAI_MODEL` — они имеют приоритет над `OMNIROUTE_*` для обратной совместимости.

## Команды

- `npm run dev` — локальный сервер.
- `npm run build` — production-сборка.
- `npm run lint` — ESLint.
- `npm run format` — форматирование Prettier.
- `npm run format:check` — проверка форматирования.
- `npm run import:parquet` — импорт вопросов из `data/*.parquet` в банк и пробный вариант.
- `npm test` — тесты репозитория.

## Что требуется вручную перед запуском

- Создать production PostgreSQL, применить схему и перенести нужные существующие данные.
- Указать секреты аутентификации, публичный URL и список ID администраторов.
- Подключить эквайринг и заменить TODO-заглушку Kaspi, настроить проверку подписей и выполнить реальные тестовые сценарии.
- Согласовать юридический текст и процесс обработки возвратов для своей юрисдикции.
