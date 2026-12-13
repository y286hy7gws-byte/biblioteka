# Qadam Question Generation Pipeline

## Architecture

- `CurriculumSource` records publisher, version, license, reference URL, verification time and the source text an administrator is permitted to use.
- `CurriculumTopic` is a subject-linked tree with source-backed bilingual labels and competency statements. There is intentionally no prefilled curriculum: add official requirements only from a verified NCT specification or another permitted source.
- `AIProvider` separates model calls from orchestration. `OpenAICompatibleProvider` uses Chat Completions; alternate adapters can implement `lib/question-generation/types.ts`.
- `GenerationJob` persists status, requested/progress counts, retry count, model, token usage and USD budget. The admin manually advances each batch of at most five items, which makes progress resumable without in-memory workers.
- `BankQuestion` stores bilingual content, answer key, topic, difficulty, source attribution, translation origin, validation report and editorial status. New items remain `NEEDS_REVIEW`; structurally invalid items are `REJECTED`. Only explicit admin approval publishes a mirrored record into the existing `Question`/`Variant` playback flow.
- `GET /api/admin/question-bank` is admin-only and supports `subjectId`, `topicId`, `difficulty`, `language`, `status`, `source`, `page`, and `pageSize` filters.

## Safety and quality limits

The validator checks shape, option id consistency, answer references and answer count. Every item also receives `human_review_required`; model output is not proof of mathematical correctness, topicality, language quality, source fidelity, lack of ambiguity, or explanation accuracy. Those checks require independent review before approval. There is no automatic publish path.

The generator requires a verified topic, verified source, recorded license, source excerpt, configured model and explicit USD ceiling. Each run action triggers one provider request for at most five questions. Token prices are configured locally so an estimated request cost can be checked before calling the provider; this estimate depends on the configured model's actual price and tokenizer and should be set conservatively. Provider token usage and estimated actual cost are persisted after each successful batch. No generation call has been made by implementation or tests.

The first pass supports single/multiple choice and content tags for calculation, text, table and diagram analysis. An independent mathematical solver, automated language identification, semantic duplicate detection, robust ambiguity detection, and independent explanation grader are not implemented yet; reports keep such items in editorial review. Semantic visual/table generation must be added only when licensed source material and a structured representation are available.

## Local configuration

Set these values in `.env` (never commit credentials):

```dotenv
OPENAI_API_KEY=
OPENAI_MODEL=
OPENAI_BASE_URL=https://api.openai.com/v1
QADAM_INPUT_COST_PER_1M_USD=
QADAM_OUTPUT_COST_PER_1M_USD=
```

The two price values are the selected model's current USD price per million input/output tokens. Confirm current pricing independently before enabling a real run. No API is called just by saving configuration, adding curriculum, or queueing a job.

## Apply schema and run

```bash
npx prisma db push
npx prisma generate
npm run dev
```

Use an admin account listed in `ADMIN_USER_IDS`. Open `/admin/curriculum`, add an NCT spec or licensed education source with exact version and terms, include only material permitted for this use, mark it verified after checking it, then add the topic and competencies as written in that source. The generation page will not offer unverified curriculum.

Open `/admin/generation`, choose the verified topic, requested count, level, language, and USD budget. “Поставить в очередь” creates a job only. Press “Запустить следующую партию (до 5)” to call the AI provider. For 100 questions, the admin must explicitly start 20 batches. Review each bilingual item, answer, source and validation report, and approve or reject it. Approval publishes it to Qadam's existing training question model. The application labels generated provenance and never identifies these as official NCT questions.

## Tests

Run `npm test` for deterministic validation tests. These do not use credentials, network, database, or AI credits.

## Operational follow-ups

For multi-instance production, replace manual batch actions with a durable worker/queue and leases; add request idempotency and cancellation. Add proper token pricing/version history, review audit events, NCT curriculum import with document hashes, independent math and language services, semantic similarity search, chart/table evidence, per-source license/retention enforcement, and reviewer role separation before large-scale use.
