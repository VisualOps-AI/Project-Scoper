# AI Project Scoper

**Transform messy client notes into structured, professional project proposals in seconds.**

---

## The Problem vs. The Solution

| The Old Way (Manual) | The Solution (AI Project Scoper) |
|----------------------|----------------------------------|
| Spend 30+ minutes parsing vague client emails | Paste notes, get structured scope in seconds |
| Miss critical details buried in rambling text | AI extracts deliverables, timeline, and budget automatically |
| Manually format proposals in Word/Google Docs | One-click PDF generation with professional formatting |
| Risk scope creep from undefined requirements | AI identifies potential risks and assumptions upfront |
| Inconsistent proposal quality across projects | Standardized, Zod-validated output every time |

---

## Architecture

```mermaid
flowchart LR
    A[User] -->|Pastes client notes| B[Next.js UI]
    B -->|Server Action| C[Zod Schema Validation]
    C -->|generateObject| D[Ollama / Llama 3.2]
    D -->|Structured JSON| C
    C -->|Type-safe response| B
    B -->|jsPDF| E[PDF Download]

    style A fill:#e0f2fe
    style B fill:#dbeafe
    style C fill:#fef3c7
    style D fill:#d1fae5
    style E fill:#f3e8ff
```

**Data Flow:**
1. User inputs messy client notes in the textarea
2. Next.js Server Action receives the input
3. Zod schema defines the exact structure we need
4. `generateObject()` from Vercel AI SDK calls Ollama with structured output
5. Response is validated against the schema (guaranteed type safety)
6. UI renders the structured data with download option

---

## Quick Start

### Option 1: Docker (Recommended)

```bash
# Clone and run the entire stack
git clone <your-repo-url>
cd ai-project-scoper

# Start both Next.js app and Ollama
docker compose up -d

# Pull the required model (first time only)
docker exec -it ai-project-scoper-ollama-1 ollama pull llama3.2

# Open http://localhost:3000
```

### Option 2: Local Development

```bash
# Prerequisites: Node.js 20+, Ollama running locally

# Install dependencies
npm install

# Ensure Ollama is running with llama3.2
ollama pull llama3.2
ollama serve

# Start the dev server
npm run dev
```

---

## Tech Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| Frontend | Next.js 14 (App Router) | React Server Components, Server Actions |
| Styling | Tailwind CSS | Utility-first responsive design |
| AI Integration | Vercel AI SDK | `generateObject()` for structured LLM output |
| Validation | Zod | Runtime type safety and schema definition |
| LLM | Ollama + Llama 3.2 | Local, private AI inference |
| PDF | jsPDF | Client-side PDF generation |
| Containerization | Docker | Reproducible deployment |

---

## Reliability Strategy

### Why `generateObject()` + Zod Instead of Raw Prompting?

Traditional LLM integration is fragile:

```javascript
// Bad: Raw prompting
const response = await llm.chat("Extract the project details...");
const data = JSON.parse(response); // Might fail!
// data.deliverables might be undefined, wrong type, or missing
```

Our approach guarantees structure:

```javascript
// Good: Structured generation with Zod
const { object } = await generateObject({
  model: ollama('llama3.2'),
  schema: z.object({
    projectName: z.string(),
    deliverables: z.array(z.string()),
    // ... schema ensures these fields ALWAYS exist
  }),
  prompt: clientNotes,
});
// TypeScript knows exactly what `object` contains
```

**Benefits:**
- **Type Safety**: TypeScript knows the exact shape at compile time
- **Runtime Validation**: Zod validates the LLM output before it reaches your app
- **Retry Logic**: AI SDK handles malformed responses and retries automatically
- **Consistent Structure**: No more "sometimes it returns an array, sometimes an object"

---

## Project Structure

```
ai-project-scoper/
├── app/
│   ├── actions.ts      # Server Action with generateObject + Zod
│   ├── page.tsx        # Main UI component
│   ├── layout.tsx      # Root layout with metadata
│   └── globals.css     # Tailwind imports
├── Dockerfile          # Multi-stage production build
├── docker-compose.yml  # Full stack orchestration
└── README.md
```

---

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `OLLAMA_BASE_URL` | `http://127.0.0.1:11434/v1` | Ollama API endpoint |

---

## License

MIT
