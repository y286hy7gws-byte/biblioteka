This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
## Авторизация, импорт и ИИ-разбор

Укажите переменные в локальном `.env`:

```dotenv
DATABASE_URL=postgresql://user:password@localhost:5432/qadam
AUTH_SECRET=
AUTH_URL=http://localhost:3000
ADMIN_USER_IDS=
OPENAI_API_KEY=
OPENAI_MODEL=
# OPENAI_BASE_URL=https://api.openai.com/v1
```

Сгенерируйте случайный `AUTH_SECRET` командой `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`. Укажите фактический адрес приложения в `AUTH_URL`. Для ИИ-разбора укажите ключ и модель с поддержкой OpenAI Chat Completions. Альтернативный совместимый сервер задаётся через `OPENAI_BASE_URL`, включая префикс API, например `/v1`.

```bash
npm ci --legacy-peer-deps
npx prisma db push
npx prisma generate
npx prisma db seed
npm run dev
```

- Зарегистрируйтесь в `/account`. Чтобы дать аккаунту права импорта, найдите его `User.id` в Prisma Studio и добавьте ID в `ADMIN_USER_IDS`. Несколько ID разделяются запятыми. После изменения переменных перезапустите Next.js.
- Для ручной активации подписки задайте будущую дату в `User.subscriptionUntil` через Prisma Studio. После входа этот доступ действует на любом устройстве.
- В `/admin/import` укажите два названия и тип доступа, затем вставьте JSON-массив. Формат записи и коды предметов показаны в интерфейсе. Загруженные варианты появляются в `/variants`.
- Для вызова `POST /api/ai/explain` после входа передайте `attemptId` и `questionId` из своей попытки. Сервер определяет язык по попытке и сохраняет разбор отдельно для каждого языка.
- `POST /api/payment/create` принимает код провайдера `freedom_pay`, `tiptop_pay` или `kaspi` после входа. Он и `POST /api/payment/webhook` возвращают 501 до подключения эквайринга. Продление подписки следует применять после проверки подписи и подтверждённой суммы, с защитой от повторной обработки платежа.

## Question generation pipeline

See [docs/question-generation.md](docs/question-generation.md) for curriculum sources, provider setup, review rules, batch generation, tests, and operational limits. The current system never starts generation automatically; each provider batch is triggered by an administrator.
