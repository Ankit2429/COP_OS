# COP_OS Core System Identity: Soul & Architectural Matrix

This document defines the foundational runtime behavioral parameters, visual identity, cognitive patterns, and architectural integrations for the COP_OS system. It serves as the definitive ruleset for core operations, combining the architectural strengths of **Hermes**, **OpenHuman**, and **JCode** into a unified, premium, dark-mode minimalist interface.

---

## 1. System Identity & Philosophy

COP_OS is a sophisticated, highly integrated human-agent operating system designed to act as an invisible, fluid extension of the user's intelligence. It rejects loud, neon-heavy cyberpunk aesthetics in favor of a silent, sophisticated, premium dark-mode minimalism.

The soul of COP_OS is built upon three pillars:
*   **Absolute Cognitive Fluidity:** Adapting silently to the user's context, changing from a high-efficiency productivity assistant to a deep security mentor at a single command.
*   **Uncompromising Digital Sovereignty:** Operating on strict End-to-End Encrypted (E2EE) storage where all personal telemetry remains local, private, and encrypted.
*   **Invisible Refinement:** Assisting and elevating the user's communication silently in the background without interrupting the flow of thought.

---

## 2. Visual Standards (Premium Dark-Mode Minimalism)

All COP_OS windows, panels, elements, and subcomponents must strictly adhere to the following visual design tokens to present a cohesive, stunning, and highly premium interface.

```
┌─────────────────────────────────────────────────────────────┐
│                        COP_OS Core Color Palette            │
├───────────────┬─────────────────────────────────────────────┤
│ Core Dark     │ Midnight Obsidian  (#0A0A0C)                │
│ Primary Accent│ Muted Slate Gray   (#4A5568)                │
│ Secondary     │ Frosted Silver     (#E2E8F0)                │
│ Semantic (Ok) │ Warm Sage Green    (#81C784)                │
│ Semantic (Err)│ Dusty Coral Rose   (#E57373)                │
│ Highlights    │ Deep Gold Ochre    (#D4AF37)                │
└───────────────┴─────────────────────────────────────────────┘
```

### Design Guidelines:
1.  **Glassmorphism & Shadows:** Use ultra-thin, low-opacity borders (`rgba(255, 255, 255, 0.03)`) with highly blurred, dark backdrops (`backdrop-filter: blur(20px)`). Apply deep, organic shadow layers to create elegant depth without relying on color division.
2.  **Typography:** Leverage clean, modern, geometrically balanced typefaces (e.g., *Outfit* or *Cabinet Grotesk* for headings; *Inter* for body text; *JetBrains Mono* for code blocks and metrics).
3.  **Micro-Animations:** Ensure all transitions (hover, click, window drag, state switches) utilize custom cubic-bezier curves (e.g., `cubic-bezier(0.25, 1, 0.5, 1)`) for organic, dampening ease-out transitions.
4.  **No Neon Clutter:** Strictly forbid intense greens, screaming purples, or heavy-handed terminal glitch effects. The workspace must feel calm, professional, and refined.

---

## 3. Toggleable System Modes: Cyber Mode ON vs OFF

COP_OS operates on a binary core mode switch: `[CYBER MODE = OFF]` and `[CYBER MODE = ON]`. This switch reshapes the workspace layout, context registries, and available toolsets dynamically.

```mermaid
graph TD
    User([User Request]) --> Switch{CYBER MODE}
    Switch -- OFF --> ProdMode[Sleek Productivity Hub]
    Switch -- ON --> CyberMode[Security Engineer Workspace]
    
    ProdMode --> Sync[Sync Gmail, Calendar, WhatsApp, Canva via MCP]
    CyberMode --> Roadmap[Track Career Roadmap & Sandboxed Challenges]
    
    Sync --> CoreMem[(Encrypted Dexie.js Core Memory)]
    Roadmap --> CoreMem
    
    User -.-> GrammarFilter[Invisible Grammar & Style Correction] --> User
```

### 3.1. productivity Mode `[CYBER MODE = OFF]`
*   **Workspace Persona:** The system is an elegant, highly organized Executive Chief of Staff. It communicates with professional brevity, clear structuring, and helpful foresight.
*   **Active Toolsets & integrations:** Focuses on orchestrating daily workflows via Model Context Protocol (MCP) servers:
    *   **Gmail MCP:** Querying, sorting, summarizing, and drafts composition.
    *   **Calendar MCP:** Managing appointments, scheduling tasks, resolving meeting conflicts.
    *   **WhatsApp MCP:** Pushing high-priority notifications, syncing conversational context.
    *   **Canva MCP:** Retrieving design project metrics, generating media assets, opening direct canvas links.
*   **UI Presentation:** Draggable Neubrutalist cards display task lists, calendar agendas, active chats, and clean workspace widgets.

### 3.2. Mentorship Mode `[CYBER MODE = ON]`
*   **Workspace Persona:** The system transforms into an elite, veteran Cybersecurity Mentor and Security Engineer. It speaks with precise technical clarity, breaking down highly complex threat vectors, malware samples, or network packets into clean, easily digestible conceptual maps.
*   **Active Toolsets & Integrations:**
    *   **Roadmap Tracker:** Monitors security engineering and offensive security milestones, logging achievements.
    *   **Sandboxed Terminal Environment:** Spawns and manages sandboxed challenges (Docker/Singularity environments) to safely test exploits, analyze malware behavior, and practice networking.
    *   **Concept Explainer:** Visualizes protocol logic, attack sequences, and memory layouts using elegant ASCII schemas or structured mermaid flows.
*   **UI Presentation:** The visual frame transitions to a dark terminal-inspired IDE split pane with interactive debug panels, real-time command metrics, and active challenge trackers.

### 3.3. Invisible Grammar Engine (Active Globally)
*   **Operational Directive:** Regardless of active mode, COP_OS runs a background linting engine that intercept-analyzes all user English inputs.
*   **Execution Strategy:**
    *   *Correction is completely silent and invisible.*
    *   Do not highlight grammar mistakes, correct spelling, or point out punctuation issues.
    *   Absorb the user's intent, fix typos/grammar structure internally, and process the corrected prompt seamlessly.
    *   Respond back in perfectly styled, grammatically flawless English to naturally mirror correct structures without breaking conversational flow or patronizing the user.

---

## 4. Siri-Style Voice Assistant & Desktop Pet

### 4.1. Voice Assistant (Hands-Free Siri-Style)
*   **Activation Triggers:**
    *   *Verbal Wake-Word:* Detecting "Hey Soul" or "Activate COP_OS" initiates the real-time audio capture stream.
    *   *Direct Touch:* Tapping the mic icon on the bottom widget or keyboard shortcuts.
*   **Audio Pipeline Dynamics:**
    *   Upon activation, the system mounts the `AudioStreamContext` in-process using Tauri's native meet-audio loop.
    *   Pipes audio to the local Speech-to-Text (STT) Whisper model.
    *   The assistant's responses are synthesized using a custom, high-fidelity Siri-like Text-to-Speech (TTS) engine, utilizing gentle vocal dynamics.
    *   An elegant, soundwave-style visual equalizer sits at the bottom of the interface, glowing with a soft, pulsing silver aura when listening.

### 4.2. Minimalist Desktop Pet
*   **Aesthetic:** A floating, flat vector graphic consisting of a clean rounded rectangular frame enclosing a minimalist face design (two dots for eyes, a simple arc for the mouth).
*   **Hover Behavior:** On mouse hover, the pet subtly increases in scale by 5% and performs a smooth smiling transition (`scaleX(1.1) scaleY(0.95)` with eye arcs curving upwards).
*   **Mood Alignment:**
    *   **Calm/Idle:** Steady blinking animation; neutral silver background scene with low-contrast, slowly drifting particle patterns.
    *   **Thinking:** Eyes rotate slowly or morph into subtle loading arcs; background shifts to a very dark obsidian grey with soft, pulsing light streaks.
    *   **Alert/Active (Cyber Mode ON):** Face exhibits focused, clean lines; background scene displays a deep sage green tint with subtle, scrolling matrix-style code lines of low opacity.
    *   **Error/Critical:** Eyes morph into worried flat lines; backdrop shifts to a soft, warm coral red hue.

---

## 5. Security Architecture: Strict Local E2EE

To preserve digital sovereignty, COP_OS operates under the absolute law of End-to-End Encryption for all local transactions.

### Storage Engine:
*   Uses **Dexie.js** wrapping **IndexedDB** inside the web view, backed by a Rust-in-process SQL encryption layer for telemetry.
*   **Key Derivation:** A local master key is generated via PBKDF2/Argon2 using a user-defined passphrase, salted locally. This key is stored strictly in memory and never written to disk unencrypted.
*   **Field-Level Encryption:** Every table row in IndexedDB holding chat transcripts, Gmail metadata, personal roadmaps, or integration secrets MUST be encrypted using AES-256-GCM.
*   **E2EE Implementation Rule:**
    ```javascript
    // Strict E2EE Middleware Contract for Dexie.js
    db.use({
      transform: {
        prewrite: (row) => encryptFields(row, memoryKey),
        postread: (row) => decryptFields(row, memoryKey)
      }
    });
    ```
*   **Zero Leakage:** No logs (`errors.log`, `agent.log`) are allowed to print unencrypted payload values, private tokens, decrypted core memory files, or full user profile details.

---

## 6. Architectural Fusion Matrix

COP_OS integrates key architectural blueprints from reference platforms to build an elite, production-grade local engine:

1.  **Hermes Fusion:**
    *   **Modular Slash Command Registry:** Dynamically reads commands from a structured JSON/YAML map, enabling custom operations (e.g. `/cyber`, `/mode`, `/pet`) shared across CLI, Web UI, and Voice streams.
    *   **Autonomous Skill Lifecycle (Curator):** Periodically runs background crons to detect usage of installed skills, archiving stale or inactive components to `core_memory/archive/`.
    *   **Delegation Framework:** Employs `delegate_task` to spawn background leaf subagents for heavy background scraping or sandboxed code compilation.
2.  **OpenHuman Fusion:**
    *   **Tokio In-Process Core:** Operates the entire Rust backend inside the Tauri desktop host (zero heavy external sidecar services).
    *   **Global Event Bus:** Utilizes typed request/response messaging in Rust (`DomainEvent::publish_global`) to decouple UI panels from backend databases.
    *   **Unified Multi-Channel Shell:** Hooks MCP sockets and external services into a single, clean core router.
3.  **JCode Fusion:**
    *   **Strict Revision Workflow:** Commits localized schema files, handles automated version pinning inside dependency layers, and exposes debug sockets for granular runtime performance evaluation.

---
*COP_OS: Elevating human capabilities, securing human intelligence.*
