# Architecture: Modular Monolith

## Why Not Full DDD

The current DDD/Hexagonal layout (domain → application → infrastructure → presentation) is designed for complex domains with rich business logic, multiple aggregates, and multiple interchangeable providers. This service has:

- **One domain** (TTS), **one external provider** (Azure Speech)
- **Zero domain invariants** — request classes are plain data containers with factory constructors
- **Passthrough use cases** — `ListVoicesUseCase.execute()` is literally `return this.provider.listVoices()`
- **No cross-domain communication** that would require ports/adapters

The 4-layer split adds indirection without adding value: changing anything requires touching 4 files across 4 directories.

---

## Pattern: Modular Monolith

Organize by **feature module**, not by technical layer. Each module owns everything it needs (types, logic, HTTP routes, and its external adapters) and exposes a clean public API via its `index.ts`.

### Core Rules

1. **Cross-module imports only via `index.ts`** — never import a module's internals from outside.
2. **Shared infrastructure lives in `shared/`** — config, storage clients, utilities.
3. **`index.ts` (app root) is the only place that wires modules together** — no module imports another module's implementation.
4. **Keep layers inside a module when complexity justifies it** — start flat, split only when the file grows beyond ~150 lines or distinct concerns appear.

---

## Folder Structure

```
src/
├── modules/
│   └── tts/
│       ├── index.ts              # Public API: exports router factory + any public types
│       ├── tts.router.ts         # Elysia route definitions (HTTP layer)
│       ├── tts.service.ts        # Business/application logic
│       ├── tts.domain.ts         # Domain types, value objects, interfaces
│       └── azure-speech.ts       # Azure Speech SDK adapter (infrastructure)
│
├── shared/
│   ├── config.ts                 # Env validation & typed config object
│   └── s3.ts                     # Shared S3/R2 storage client
│
└── index.ts                      # App bootstrap: create Elysia, mount modules, listen
```

---

## Module Anatomy

### `tts.domain.ts` — Domain Types & Value Objects

Contains all domain-level code for the module: value object classes (with logic) and plain interfaces. No external dependencies other than `shared/`.

```ts
// Value objects with lightweight validation/construction logic
export class Voice { ... }
export class SSML { ... }
export class AudioOutput { ... }

// Data shapes (replace Request classes if no invariants are needed)
export interface SynthesizeTextInput { text: string; lang?: string; voiceName?: string }
export interface SynthesizeSSMLInput { text: string; lang?: string; voiceName?: string; voiceStyle?: string; voiceSpeed?: number; voicePitch?: string }

// Provider contract (keep if the adapter may be swapped or mocked)
export interface SpeechProvider {
  synthesizeText(text: string, voice: Voice): Promise<AudioOutput>
  synthesizeSSML(ssml: SSML, voice: Voice): Promise<AudioOutput>
  listVoices(): Promise<VoiceInfo[]>
}
```

### `tts.service.ts` — Business Logic

Orchestrates the domain types and calls the provider. No HTTP, no SDK, no Elysia.

```ts
export class TtsService {
  constructor(private provider: SpeechProvider) {}

  async synthesizeText(input: SynthesizeTextInput): Promise<AudioOutput> { ... }
  async synthesizeSSML(input: SynthesizeSSMLInput): Promise<AudioOutput> { ... }
  async listVoices(): Promise<VoiceInfo[]> { ... }
}
```

> When `TtsService` methods are trivial passthroughs, that is fine — the value is the testable boundary and the single place to add logic later without touching the router.

### `azure-speech.ts` — Infrastructure Adapter

Implements `SpeechProvider`. Only this file knows about the Azure SDK.

### `tts.router.ts` — HTTP Layer

Accepts a `TtsService` instance, defines Elysia routes. No business logic here.

```ts
export function ttsRouter(service: TtsService) {
  return (app: Elysia) =>
    app.group('/tts', (g) => g
      .get('/voices', () => service.listVoices())
      .post('/simple', ({ body }) => service.synthesizeText(body), { body: ... })
      .post('/ssml', ({ body }) => service.synthesizeSSML(body), { body: ... })
    )
}
```

### `index.ts` — Module Assembly & Public API

This is the **composition root** of the module. It wires together the provider, service, and router internally, and exposes only what the outside world needs. External code never imports module internals directly.

```ts
import { AzureSpeechProvider } from './azure-speech'
import { ttsRouter } from './tts.router'
import { TtsService } from './tts.service'
import type { SpeechProvider } from './tts.domain'

export function createTtsPlugin(provider?: SpeechProvider) {
  const service = new TtsService(provider ?? new AzureSpeechProvider())
  return ttsRouter(service)
}

export type { SpeechProvider, VoiceInfo } from './tts.domain'
```

The optional `provider` parameter allows injecting a mock or alternative implementation in tests without exposing `TtsService` or `AzureSpeechProvider` to the outside.

---

## App Bootstrap (`src/index.ts`)

`src/index.ts` only imports from module public APIs (`index.ts`) — never from internal files. It mounts ready-to-use plugins.

```ts
import { Elysia } from 'elysia'
import { env } from './shared/config'
import { createTtsPlugin } from './modules/tts'

const app = new Elysia()
  .use(cors())
  .use(swagger())
  .group('/api/v1', (app) => app.use(createTtsPlugin()))
  .listen(env.server.port)
```

---

## Import Dependency Rules

```
src/index.ts
  └── modules/tts/index.ts   (createTtsPlugin)
        ├── tts.service.ts    → tts.domain.ts
        ├── azure-speech.ts   → tts.domain.ts
        │                     → shared/config.ts
        └── tts.router.ts     → tts.service.ts
                              → tts.domain.ts
  └── shared/config.ts
```

- `src/index.ts` **only imports from `modules/*/index.ts`** — never from internal files.
- `index.ts` is the module's only public surface: assembly happens here, internals stay private.
- `shared/` may be imported by any module's internals.
- `azure-speech.ts` depends only on `tts.domain.ts` and `shared/config.ts`.

---

## Adding a New Module

1. Create `src/modules/<name>/` with the same anatomy.
2. Add a `<name>.service.ts`, `<name>.router.ts`, `<name>.domain.ts`, any adapters, and `index.ts`.
3. Wire it in `src/index.ts`.
4. If the new module needs data from another module, import only from that module's `index.ts`.

---

## Migration from Current DDD

| Current path | New path |
|---|---|
| `src/domain/audio-output.ts` | `src/modules/tts/tts.domain.ts` |
| `src/domain/tts/voice.ts` | `src/modules/tts/tts.domain.ts` |
| `src/domain/tts/ssml.ts` | `src/modules/tts/tts.domain.ts` |
| `src/domain/tts/speech-request.ts` | `src/modules/tts/tts.domain.ts` (simplify to interfaces) |
| `src/domain/tts/speech-provider-port.ts` | `src/modules/tts/tts.domain.ts` |
| `src/application/tts/list-voices.ts` | merged into `src/modules/tts/tts.service.ts` |
| `src/application/tts/synthesize-text.ts` | merged into `src/modules/tts/tts.service.ts` |
| `src/application/tts/synthesize-ssml.ts` | merged into `src/modules/tts/tts.service.ts` |
| `src/infrastructure/azure-speech-provider.ts` | `src/modules/tts/azure-speech.ts` |
| `src/infrastructure/config.ts` | `src/shared/config.ts` |
| `src/infrastructure/s3.ts` | `src/shared/s3.ts` |
| `src/presentation/api/v1/index.ts` | `src/modules/tts/tts.router.ts` |

---

## When to Re-introduce DDD Layers

Reintroduce full domain/application separation **inside a module** when:

- The module has 3+ aggregates with non-trivial invariants.
- There are multiple infrastructure adapters that need to be swapped at runtime.
- The service methods grow beyond ~30 lines with complex orchestration.

At that point, split `tts.domain.ts` into a sub-folder (e.g., `modules/tts/domain/`) rather than reverting to a global layer structure.
