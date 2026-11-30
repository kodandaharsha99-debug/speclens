# SpecLens India — Architecture, Evals & Product Decisions

## 1. The Problem
Everyday smartphone buyers in India face 100-row spec sheets, marketing inflation (200MP cameras, 6500-nit claims), and regional SKU traps (Chinese vs. Indian battery sizes and box chargers).

## 2. The Product
- **Multi-Facet Phone Finder (`/`):** Instant INR budget, brand, 120Hz+, OIS, telephoto, and 5500mAh+ filtering.
- **Canonical Spec & Store Pages (`/phones/[slug]`):** Normalized hardware tables, deterministic SpecScores, lab telemetry, and multi-store Indian prices.
- **Comparison Matrix + AI Trade-Off Advisor (`/compare`):** Row-level winner highlights, Differences Only toggle, and buyer Q&A grounded in verified specs.
- **AI Spec Ingestion & Human Staging Queue (`/admin/ingest`):** Extracts raw OEM press releases into `DRAFT` records held for human approval before publishing.

## 3. The Architecture
Raw Launch Text -> Gemini / Fallback Extractor -> Canonical Entity Resolver (`SocMaster`, `CameraSensorMaster`) -> Guardrail Linter (Regional SKU + Outlier Checks) -> SQLite/Prisma `DRAFT` Queue -> Human Sign-Off -> Deterministic Scoring (`scoring.ts`) -> `PUBLISHED` UI & Grounded Advisor.

## 4. The Evidence (Evals & Failure Cases)
Run `npm run evals` to execute the automated golden-dataset test suite:
- **100%** canonical SoC and camera sensor resolution on known entities.
- **0%** unreviewed auto-publishing (all AI extractions stage as `DRAFT`).
- **0%** hallucinated specs on out-of-scope buyer queries (e.g., satellite calling or missing DxOMark scores).
- **Mitigated Failure Cases:** (1) Regional battery mismatches (6500mAh China vs 5800mAh India), (2) SoC naming fragmentation (`SD 8 Elite` vs `Qualcomm Snapdragon 8 Elite`), and (3) LLM arithmetic drift in Value-for-Money scoring.

## 5. Key Decisions & Trade-Offs
- **Human-in-the-Loop Staging over Auto-Publish:** Traded zero-click publishing speed for 100% database integrity.
- **Deterministic Math & Filtering over LLM-Only Retrieval:** Hard constraints and SpecScores execute deterministically in TypeScript/SQL; the LLM is restricted to unstructured ingestion and grounded trade-off synthesis.
- **Relational Master Tables over Flat Strings:** Enforced foreign-key normalization across processors and sensors so filters and comparisons never break.
