# PAYENDA GP — GENESIS 2027

## Exclusive ownership

- Agent 01 owns everything outside the three directories below, including src/main.ts, src/contracts.ts, HTML, dependencies, build configuration, shared tests and integration.
- Agent 02 owns src/simulation/** including controls, race rules, AI and physics.
- Agent 03 owns src/graphics/** including Three.js, models, textures and cameras.
- Agent 04 owns src/presentation/** including DOM, CSS, audio and settings.

Keep module assets and tests inside your directory. Use original or licensed assets and document provenance. Stage only owned files. Coordinate contract or dependency changes through Agent 01 before relying on them. Keep each branch compatible with the other two foundation modules.

## Integration

Read src/contracts.ts first. Preserve factory exports and call signatures. Import shared types directly. Never import a sibling module. The shell alone drives animation and calls step(0) for initialization followed by 60 Hz updates. Simulation owns state. Views read immutable frames. Presentation sends commands and simulation reads driving input. Keep Node imports safe for simulation tests. Release listeners, GPU resources and audio in dispose(). Support resize and hot reload.

Use Node 24 and npm ci in a fresh checkout. In shared sessions use the installed dependencies and existing server. Run npm test, owned tests and npm run build before handoff. Report exact checks, limitations and any contract requests. Avoid unrelated formatting and generated files.

## نسخهٔ ۱
ابتدا MASTER_PROMPT.md و دستور اختصاصی خود را بخوانید. مشخصات محصول در سند اصلی بر دستورهای قبلی مقدم است. فقط در مسیر خود کار کنید و با git commit --only ثبت کنید. تغییرات و آزمون‌ها را مستند کنید. گزارش‌ها به فارسی و شناسه‌های برنامه به انگلیسی باشند.

## روز دوم و تحویل RC2
ادامهٔ روز دوم در انتهای MASTER_PROMPT.md ملاک تحویل است. شاخهٔ مستقل release/1.0-rc2 از a2dea56 آغاز می‌شود. شاخه‌های v0.5 و release/1.0-rc را دست‌نخورده نگه دارید. از Force Push استفاده نکنید. انتشار شاخه و ایجاد درخواست ادغام فقط توسط اجنت ۰۱ انجام می‌شود. ادغام به تأیید جداگانهٔ مالک نیاز دارد. نتیجهٔ آزمون دستگاه واقعی را از آزمون مرورگر شبیه‌سازی‌شده تفکیک کنید.
