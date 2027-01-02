# README Index — ComfyUI-Workflow-Studio

Condensed index of README.md: intro summary, feature names per tab (full descriptions live in the excluded README.md), and the installation/usage/requirements/project-structure sections verbatim. Exists so graphify can extract this without feeding the full README (with its screenshot table) to the local Ollama model. Regenerate with `python tools/generate_doc_index.py readme` whenever README.md changes.

# ComfyUI-Workflow-Studio

A comprehensive workflow, asset management, and generation UI plugin for [ComfyUI](https://github.com/comfyanonymous/ComfyUI).

**📁 Management** — organize all your assets in one studio

- Workflow, model, image, and prompt management
- AI-powered prompt writing assistance, translation, and tag generation
- File drop & Gallery-linked metadata viewing — inspect and reuse generation settings instantly. Works with local models, partner API nodes (model name, prompt, seed) and helper models such as ControlNet, CLIP Vision and upscalers
- Semantic image search in the Gallery — find images by describing them, or list images similar to a selected one

**⚡ GenerateUI** — a productivity-focused generation tab connected to every other tab

- Batch generation across models, samplers, prompts, and workflows
- Image Feeder for continuous folder-based generation
- Lab: experimental I2I batch generation with independent per-iteration keyframes for Model (Checkpoint/LoRA Single/VAE)/Prompt/KSampler

**📚 Workflow Studio Library** — a multi-function side panel for smooth ComfyUI integration

- Drag & drop models, nodes, prompts, and workflows straight onto the canvas
- **Send to Canvas**: click "Send to Canvas" (Workflow tab) or "Copy & Send Canvas" (Gallery tab) to send the workflow directly to the ComfyUI canvas — UI and API formats both supported
- View metadata from images / JSON, then drop the detected models and prompts onto the canvas
- Built-in AI tools (translation and more)

![Workflow Studio](https://img.shields.io/badge/ComfyUI-Custom_Node-blue)
![Version](https://img.shields.io/badge/version-0.16.0-green)

## Features (tab -> feature names)

### Workflow Tab
Thumbnail / Table views, Thumbnail side panel, Badge filtering, Search, Side panel tabs, Badge management, AI summary, Import / Export, Side panel toolbar buttons, Default view setting, Search clear (✕), Clear all filters (✕ Clear), Sort, GenerateUI Check

### Canvas Snapshot (v0.1.2)
One-click capture, Auto-save as thumbnail, Embedded workflow metadata, Auto-import

### GenerateUI Tab (v0.3.5)
ControlNet subtab, 7-tab layout, Save button, Input tab, Multi-image I2I for Comic Creator, Automatic apply, Model tab, Settings tab, Raw JSON, UI-format conversion by input name, Bypass/Mute node handling, One-click generation, Seed control, Style selector, Create Catalog / Catalog buttons, Batch type selector, Batch tab, UI-to-API conversion, Video workflow support, Eagle integration, Qwen Image 2.1 support, Ming Image support, P-H3 Image support, MiniMax-H3-Image support, Image Prompt Creator support

### Feeder subtab (v0.3.5 / v0.3.42)
ImageFeeder node control, Image library, Selection management, Presets, Continuous Run loop, Index sync, Seed, WFS_GalleryFeeder node, Node & group selector, Image grid, After Gen modes, Run / Stop controls

### Lab subtab (v0.3.87 – v0.9.5)
Setting / Results / Plan JSON sub-panels, Per-column keyframes, Model column — Checkpoint / LoRA Single / VAE, Empty state when no matching node exists, Wildcards, Prompt cell extras, Keyframe #1 live-reflect, Bypass checkbox, LoRA node bypass & prompt injection, T2I workflow support, Use generated image for next, Workflow recall, Plan files, Plan Load, Plan JSON tab, Save index image to Output on Run, Index images are self-contained plan files, Eagle integration, Select vs. edit, and keyframe reordering, PG — apply a Prompt tab preset group, Video workflow support, Use generated image for next, now video-aware, Plans from a story

### Prompt Tab
3-column layout, AI chat assistant, Image attachment, Translation, Prompt presets, Preset Manager, Group management, Clipboard copy, GenUI Set, Wildcard/Style tab bar, Wildcard input toolbar, Wildcard file manager, Style manager, Form / Table toggle, Table view — Presets / Presets Group / Wildcards / Style

### Settings Tab
2-column layout, Collapsible sections, Theme selection, Theme customization, Workflows directory, Gallery output directory, Eagle connection, CivitAI Host, CivitAI API Key, Default workflow, Default Checkpoint, VRAM Management (Ollama), Video Playback Volume, Data Management, Tabs, Text Size, RAW JSON Colors, GenerateUI Model Tab Highlight, Wildcard Integration, G'MIC-Qt Integration, Prompt Translation (native language → English), MCP Server (AI agent access), Language

### Gallery Tab (v0.3.44)
Automatic refresh, Output / ImagePrompt / Style_Catalog / Metadata sub-tabs, Image browser, Folder tree root label, Thumbnail / Table views, Folder management, File operations, Download, MP4 video support, MP4 embedded metadata, WebM support, Embedded metadata reading fixes, Audio support, File conversion, Move To folder filter, Semantic Search, Audio waveform colors, Info tab: dimensions & duration, Multi-select, Image Compare, Prompt search, Server-side filtering, Group management, Thumbnail F button, Favorites, Detail panel, Prompt tab, Nanobanana tab, Gemini / Nano Banana nodes, MOSS-Image in GenerateUI, Faster GenerateUI Check / conversion, Partner API nodes in GenerateUI, Workflow viewer, GenUI button, Image Edit button, Send GenUI Image button, Send to LI node button, Send to LV node button, Send CC Layout / Send CC Image buttons, Search clear (✕), Clear all filters (✕ Clear), Workflow auto-save, Output folder configurable, SVG file support, PSD file support, 3D model support, Performance

### ImagePrompt Gallery subtab (v0.3.94, renamed from Style/Prompt in v0.3.95)
Visual prompt library, 3-column layout, Prompt builder (right pane), Plain-text prompt storage, ponyxlWildcardsVault format support, Seed data importer

### Style_Catalog Gallery subtab (v0.3.95)
Visual Style picker, 3-column layout, Positive/Negative panel, Select as Style button, Load in GenerateUI / Open in Metadata Tab buttons, Double-click to enlarge

### Metadata Gallery subtab (v0.3.8, moved from a top-level tab in v0.4.6)
Now inside Gallery, 3-column layout, File drop, MP4 embedded metadata, Settings section, Nanobanana section, Model extraction, LoRA extraction, Prompt extraction, Prompt actions, Format support, Format note

### Nodes Tab (v0.1.7)
Node Browser, Search & Filter, Package badges, Node detail panel, Node Sets, Right-click context menu, Multi-select, Search clear (✕), Clear all filters (✕ Clear)

### Models Tab (v0.2.3)
Model Browser, Thumbnail / Table views, Table column sort, Search & Filter, User-defined badges, Side panel tabs, CivitAI integration, CivitAI panel — Info / Sample sub-tabs, CivitAI panel states, Batch CivitAI fetch, Detail modal, GenUI Model button, Group management, Table view memo, Preview images, Enable / Disable models, Multi-select & bulk operations, Search clear (✕), Clear all filters (✕ Clear)

### Tagger Tab (v0.3.38)
3 sub-tabs, Model support, Threshold sliders, VLM tagging, Single tab, Single output options, Batch tab, DB tab, Dependencies

### TagSpace Tab (v0.9.0)
Choose tags visually in a 3D latent space, Build / Update, Choosing tags, Explore, Search with a card's or Gallery image's tags, Make a prompt, Tagger fill, Glow / Twinkle, Hover preview, Requirements

### Game Tab (v0.10.0 – v0.10.7, experimental)
Game list and How to play, Play, then generate, Star Formation, Turbo Heart, Prompt Typer, Sky Heart, Smash Heart, Shutter Heart, Dungeon Heart, Variant Heart, Tarot Heart, Lucky Heart, Flick Heart, Knight Heart, An image at every stage clear, Prompts from the game, Settings, For game authors

### Image Edit Tab (v0.3.65)
Layer-based image editor, Loading images, Open PSD button, Close button, New button, Tools, Layer panel, Duplicate layer (⧉), Layer lock, Text quality, Export, Canvas navigation, Undo / Redo

### Video Tab (v0.5.0 – v0.7.4)
Dedicated video generation UI, independent of GenerateUI, Plan subtab, Base settings row, Edit subtab, Edit: Multi-track, Edit: Audio / BGM, Edit: Text overlays, Edit: Crop, Edit: Convert audio, Edit: Undo / Redo, Edit project persistence, Asset subtab, Project subtab, Two center previews, Register as Asset, First Frame / Last Frame are both optional, Semantic node lookup, not hardcoded IDs, Field highlight color, Load in Video, Frame tab, GIF tab, Playback volume

### AI TOOL Tab (v0.3.14 – v0.12.1)
4-pane layout, Translation pane, Chat pane, Chat pane — saved chats, Chat pane — image generation via Tool Calling, Chat pane — generate_image extra parameters, Chat pane — Studio tools, TOOLS pane (VLM), TOOLS pane — shared Chat attachment, TOOLS pane (Wildcards), Chat pane — image-to-image (I2I), Chat pane — SVG generation, no ComfyUI workflow involved, Chat pane — Skills, Chat pane — Skills v2, Built-in skills, Chat pane — Image check & refine loop, Chat pane — Workflow Doctor, Chat pane — Storyboard to Lab, Chat pane — Agent Skills folders, TOOLS pane — OCR, Collapsible Translation / Settings panes, Settings pane, Unsloth backend, Decision API client, Settings pane — Chat Image Generation, Settings pane — Chat I2I Generation, Settings pane — Generation, Model unload, Settings saved automatically, Settings shared, Backend support, URL security, Lemonade's other endpoints (not integrated)

### Workflow Studio Library (ComfyUI Side Panel) (v0.3.9)
Tab layout (W / N / P / M / I / A), W — Workflows tab, N — Nodes tab, M — Models tab, P — Prompts tab, I — Information tab, A — AI TOOL tab, Drag & drop workflows, Drag & drop nodes, Drag & drop prompts, Send to Canvas, Copy prompts, Double-click, Search, ⚙ Theme settings

### Help &amp; Support Tab (v0.1.3)
Sidebar navigation, Support, Feature list, Keyboard Shortcuts

## Installation

### Via ComfyUI Manager (Recommended)

Search for **Workflow Studio** in ComfyUI Manager and install.

### Manual Installation

```bash
cd ComfyUI/custom_nodes
git clone https://github.com/ketle-man/ComfyUI-Workflow-Studio.git
```

Restart ComfyUI after installation.

### If Comfy Registry shows "Flagged"

Comfy Registry may show a version of this plugin as "Flagged" or "Pending" (waiting for review). The Registry does not publish which finding decides the status, but one of the things its automated scan reports is code that starts external programs. There are two such places:

| Program | When it is used | Limits |
|---|---|---|
| G'MIC-Qt (`gmic_qt.exe`, `py/routes/gmic_routes.py`) | When you use the **Filter (G'MIC)** tool in Image Edit | Not set by default, so it never starts until you set it. Only a G'MIC-Qt executable is accepted. Changing the path needs a confirmation code from a file in the plugin folder |
| `nvidia-smi` (`py/routes/vram_routes.py`) | When VRAM Management (Ollama) checks free VRAM | Runs with fixed arguments and only reads the free memory |

- The scan also reports reading environment variables, network access (such as ComfyUI and Ollama) and database access.
- v0.15.1 and earlier have security weaknesses that are fixed in v0.15.2 (file operations outside the model folders, requests from other websites, and unescaped names on the page). Please use **v0.15.2 or later**.
- If you cannot install from the Registry or ComfyUI Manager, use "Manual Installation" above. All source code is available in this repository.

---

## Sample Workflows

Sample workflows are included in the `workflows/` folder. You can open them directly in ComfyUI via drag & drop, or load them from the Workflow tab.

Samples for the Feeder tab: `ws_sdxl_image_feeder_i2i` / `ws_dwpose_image_feeder` (Image Loop mode, require the `comfyui-image-feeder` custom node) and `ws_sdxl_gallery_feeder_i2i` (v0.8.3, SDXL I2I with the bundled **WFS_GalleryFeeder** node — no extra custom node needed; put images in the `__Feeder__` Gallery group and use the Feeder tab's Gallery mode).

Sample for the Game tab: `ws_game_sdxl_t2i` (v0.10.0, SDXL text-to-image, 1216x832, saves to `output/WFS_Game`) — the Game tab's default workflow. Import it from the Workflow tab (or copy it into ComfyUI's `user/default/workflows`) and change the checkpoint to an SDXL model you have (the sample uses an Illustrious model, which suits the game's 1980s anime prompts).

Samples for the ControlNet subtab (text-to-image, core nodes only). They contain no ControlNet nodes: load one, make a control image in the **ControlNet** tab and send it to GenerateUI, then select a ControlNet model in **GenerateUI > ControlNet** and generate. The note in each workflow has the ControlNet download links, their folders and suggested strengths.

| Model | Workflow |
|---|---|
| SD1.5 | `ws_cn_sd15_t2i` |
| SDXL / Illustrious | `ws_cn_sdxl_t2i` |
| FLUX.1 dev | `ws_cn_flux1_dev_t2i` |
| Anima | `ws_cn_anima_t2i` |
| MOSS-Image | `ws_cn_moss_image_t2i` |
| Z-Image | `ws_cn_z_image_t2i` / `ws_cn_z_image_turbo_t2i` |
| Qwen-Image 2512 | `ws_cn_qwen_image_2512_t2i` |
| Qwen-Image 2.1 | `ws_cn_qwen_image_2_1_t2i` / `ws_cn_qwen_image_2_1_turbo_t2i` |

> **Note:** Some sample workflows require additional custom nodes.
> If a node is shown as missing (red/unknown) after loading, install the required custom nodes via **ComfyUI Manager** or by cloning the repository from GitHub into your `ComfyUI/custom_nodes/` directory.
>
> ```bash
> cd ComfyUI/custom_nodes
> git clone <repository-url>
> ```
>
> After installation, restart ComfyUI to activate the new nodes.

---

## Manual

A beginner-oriented manual (covers v0.15.5, text-only edition without screenshots) is available in [`docs/manual/`](docs/manual/):

- English: [`docs/manual/en/`](docs/manual/en/) — ZIP: `Workflow_Studio_Manual_v0.15.5_en.zip`
- 日本語: [`docs/manual/`](docs/manual/) — ZIP: `Workflow_Studio_Manual_v0.15.5.zip`

An EPUB edition with screenshots (v0.15.5) is also available, in two volumes:

- English: [Basics](https://github.com/ketle-man/ComfyUI-Workflow-Studio/releases/download/v0.15.5/Workflow_Studio_manual_v0.15.5_en_1_basic.epub) / [Advanced](https://github.com/ketle-man/ComfyUI-Workflow-Studio/releases/download/v0.15.5/Workflow_Studio_manual_v0.15.5_en_2_advanced.epub)
- 日本語: [基本編](https://github.com/ketle-man/ComfyUI-Workflow-Studio/releases/download/v0.15.5/Workflow_Studio_manual_v0.15.5_ja_1_basic.epub) / [活用編](https://github.com/ketle-man/ComfyUI-Workflow-Studio/releases/download/v0.15.5/Workflow_Studio_manual_v0.15.5_ja_2_advanced.epub)

> **Distribution through Google Drive has ended.** Starting with v0.15.0, the EPUB manual is distributed as an attachment to the [GitHub Releases](https://github.com/ketle-man/ComfyUI-Workflow-Studio/releases).
>
> **Googleドライブでの配布は終了しました。** v0.15.0以降のEPUB版マニュアルは、[GitHubのリリース](https://github.com/ketle-man/ComfyUI-Workflow-Studio/releases)に添付して配布します。

---

## Usage

### Launch

Click the **W** button in the ComfyUI top menu bar, or navigate to:

```
http://127.0.0.1:8188/wfm
```

> **Tip:** Shift+Click the W button to open in a new window.

### Canvas Snapshot

Click the **camera icon** (next to the W button) in ComfyUI's top bar to capture the current workflow canvas as a thumbnail. The image is automatically saved to the workflow data folder and appears in Workflow Studio's workflow list.

### Quick Start

1. **Workflow Tab** — Your workflows from `ComfyUI/user/default/workflows/` are automatically listed
2. **Click a workflow** — View thumbnail, JSON details, and metadata in the side panel
3. **Load in GenerateUI** — Click the button to load a workflow into the generation interface
4. **Adjust parameters** — Modify prompts, models, seeds, and settings via the auto-generated UI
5. **Generate** — Hit the Generate button to queue the prompt

---

## MCP Server (AI agents)

Since v0.10.7 Workflow Studio has a built-in [MCP](https://modelcontextprotocol.io/) server, so AI agents such as Claude Code, Claude Desktop or Cursor can use it: browse workflows, models, prompt presets, styles, wildcards and the Gallery (including semantic search and image metadata), translate prompts, free VRAM and queue ComfyUI graphs. It runs inside ComfyUI — nothing else to install (the old separate Node.js server is discontinued).

1. Settings tab → **MCP Server (AI agent access)** → **Enable the MCP server** (off by default). An access token is created. The first time in each browser, enter the [confirmation code](#access-from-other-pcs-and-websites-v0152).
2. Copy a setup example with **Copy (with token)** and register it in your client:

```
claude mcp add --transport http workflow-studio http://127.0.0.1:8188/wfm/mcp --header "Authorization: Bearer <token>"
```

For clients that can only launch a command (stdio), use the bundled bridge `tools/wfs_mcp_stdio.py` (Python standard library only):

```json
{"mcpServers": {"workflow-studio": {"command": "python",
  "args": ["<path>/tools/wfs_mcp_stdio.py", "--url", "http://127.0.0.1:8188/wfm/mcp"],
  "env": {"WFS_MCP_TOKEN": "<token>"}}}}
```

- **Endpoint**: `POST /wfm/mcp` on ComfyUI's own port — Streamable HTTP with JSON responses, no sessions; protocol versions 2025-11-25 / 2025-06-18 / 2025-03-26. `GET` / `DELETE` return 405.
- **38 tools** (25 read, 2 run: `queue_prompt`, `prepare_vram`; 11 write), 5 resources (`wfs://workflows`, `prompts`, `styles`, `skills`, `settings`) and 3 prompts (`compose_prompt`, `diagnose_workflow`, `batch_plan`). List tools take `search` / `limit`, and one result is capped at 100,000 characters.
- **Write tools** (save / rename / delete workflows, model metadata, Civitai fetch, enable/disable model files, create prompts and styles, save wildcards, Gallery favorites) are hidden and refused unless **Allow write tools** is on.
- **Security**: a Bearer token is required on every request, even from localhost. The token (`mcp_token.txt`) and the on/off switches (`mcp_config.json`, since v0.10.8) live in the data folder, never in `settings.json`, exports or the full backup; restoring a ZIP never writes them (also for look-alike names such as `mcp_token.txt.` and Windows 8.3 short names such as `MCP_TO~1.TXT`, checked against the real file since v0.10.9), and the generic settings API cannot change them. Showing or regenerating the token and changing the switches need the confirmation code (since v0.15.5). Requests whose `Origin` is not localhost get 403. The management API `/api/wfm/mcp/*` also checks the `Host` header (since v0.10.8): only loopback names, IP literals and names listed in `WFS_ALLOWED_HOSTS` or `WFS_MCP_ALLOWED_HOSTS` (comma-separated) are accepted, which blocks DNS rebinding and matters when ComfyUI runs with `--enable-cors-header`. Tools call Workflow Studio's own HTTP API over loopback, so file-name, Gallery-root and SSRF checks are the same as in the UI. Setting values whose names contain `api_key`, `token`, `secret` or `password` are masked. If ComfyUI listens on your LAN (`--listen`), anyone with the token can use the tools.
- Each call is logged to the ComfyUI console as `[WFS MCP] <tool> ok (<ms>)`.

## Prompt Translation API

Other front-ends on the same ComfyUI server (e.g. Comic Creator) can use the prompt translator through these endpoints. Other `/api/wfm/translate*` routes are for the Workflow Studio UI only and may change.

| Endpoint | Purpose |
| --- | --- |
| `GET /api/wfm/translate/config` | `{api, config, presets, languages}`. `api` is the API version (currently `1`); a 404 or a missing `api` means Workflow Studio is absent or older than this API. `config` holds the `prompt_translate_*` settings; `languages` maps the accepted language codes to names |
| `POST /api/wfm/translate/prompt` | Prompt-aware translation. Body: `{"text": "..."}` (or `{"texts": [...]}`, up to 200), optional `target_lang` (default `en`; any PLaMo 3 Translate code such as `ja`, `zh-hans`, `zh-hant`, `ko`; `zh` = `zh-hans`), `source_lang` (default: the Settings value; `auto` = detect), `protect_quotes` (default `false`; keeps the text inside 「」『』“”"" untranslated, for text drawn in the image). Returns `{"status": "success", "translated": "..."}` (or `translations`). Prompt syntax is kept as in the 🌐 button |
| `POST /api/wfm/translate/warmup` | Preloads the model when CPU-resident mode is selected. Send `{"ignore_enabled": true}` if your front-end has its own on/off switch |

- Settings (model, Ollama URL, GPU / CPU-resident, unload after translating) are shared with Workflow Studio. The server does **not** check `prompt_translate_enabled`: that switch only shows or hides the translation buttons in Workflow Studio, so a client decides on its own whether to offer translation.
- Errors: HTTP 400 for bad input (unsupported language, more than 30,000 characters in one request, a single sentence over 1,000 characters), HTTP 502 for Ollama errors, including a translation that would be cut at the output token limit. Long text is split at line breaks and sentence ends and translated chunk by chunk; nothing is cut silently.
- VRAM management (Settings → VRAM Management and the Ollama "Unload Model" buttons) never unloads a model that uses no VRAM (`size_vram == 0`, such as the CPU-resident translator); the response lists it in `kept_cpu`.

## Requirements

- **ComfyUI** — any recent version (v1.33.9+ recommended for action bar integration)
- **Python 3.10+**
- **Jinja2** — `pip install jinja2` (usually included with ComfyUI)

### Optional

- **[Ollama](https://ollama.com/)** — for AI chat assistant, translation, and VLM features; also runs PLaMo 3 Translate for Settings → Prompt Translation (`ollama pull hf.co/pfnet/plamo-3-translate-2b-GGUF:Q4_K_M`, or the Download button there)
- **[LM Studio](https://lmstudio.ai/)** — alternative backend for translation and VLM (OpenAI-compatible API)
- **[Lemonade Server](https://lemonade-server.ai/)** — alternative backend for translation, chat, and VLM (OpenAI-compatible API)
- **[Unsloth](https://unsloth.ai/)** — alternative backend for translation, chat, and VLM (OpenAI-compatible API); needs an API key set via `UNSLOTH_API_KEY` in a `.env` file, or Unsloth's Keyless API access → "Chat and inference" turned on — `pip install -r requirements.txt` for `python-dotenv`
- **Gemini API key / EmbeddingGemma 2** (v0.8.2) — only for the Gallery's Semantic Search: either set `GEMINI_API_KEY` in the plugin's `.env` (key from [Google AI Studio](https://aistudio.google.com); free tier available, paid beyond it), or use the local **EmbeddingGemma 2** in [Ollama](https://ollama.com) (no key; `ollama pull embeddinggemma-2:740m` or `embeddinggemma-2:440m`)
- **[Eagle](https://eagle.cool/)** — for auto-saving generated images with metadata
- **[comfyui-mask-editor-one](https://github.com/ketle-man/comfyui-mask-editor-one) (v0.1.9+)** — enables BiRefNet background removal, SAM3 text-prompt segmentation, and ABR stamp-brush library in the Image Edit Mask tool; `birefnet.safetensors` must be placed in `ComfyUI/models/background_removal/` for BiRefNet
- **[psd-tools](https://pypi.org/project/psd-tools/)** (v0.6.0) — enables all PSD (Photoshop) features: Gallery bulk "Create PSD" export, Gallery browsing/thumbnails for `.psd` files, and Image Edit's Save PSD / Open PSD buttons; `pip install -r requirements.txt` (ships prebuilt wheels, no C compiler required); without it, PSD-related actions show an error toast with the install command instead of failing silently

#### Backend connection security (v0.7.12)

Server-side proxies for Ollama, LM Studio, Lemonade, Unsloth, the Tagger VLM and Eagle only connect to **localhost / 127.0.0.1 / ::1 on the default port of each service** (Ollama 11434, LM Studio 1234, Lemonade 13305, Unsloth 8888, Eagle 41595); `http(s)` only, no credentials or path in the URL, and redirects are never followed. To use another port or another machine (e.g. an Ollama server on your LAN), list it in the `WFS_ALLOWED_BACKEND_HOSTS` environment variable (comma-separated `host` or `host:port`, e.g. `localhost:9000,192.168.1.20:11434`) and restart ComfyUI. If you start ComfyUI with `--listen`, anyone who can reach it can use these routes, so only do that on a trusted network.

`UNSLOTH_API_KEY` is sent only to the Unsloth server itself, `http://localhost:8888` by default (since v0.15.2). If your Unsloth uses another port or machine, set `UNSLOTH_BASE_URL` (e.g. `http://localhost:8890`) in `.env` and restart ComfyUI.

#### Access from other PCs and websites (v0.15.2)

| What | Behavior | To change it |
| --- | --- | --- |
| Address you open Workflow Studio with | Only `localhost`, IP addresses and listed names are accepted. A name such as `http://my-pc:8188/wfm` gets "Host name not allowed" | `WFS_ALLOWED_HOSTS=my-pc` (comma-separated) |
| Requests started by other websites | Refused, also when ComfyUI runs with `--enable-cors-header`. As a result, the ComfyUI URL in Settings cannot point to Workflow Studio on a different PC | - |
| Workflow, model, Gallery and Tagger folders, G'MIC-Qt path | Changing them asks for a **confirmation code**, once per browser: Workflow Studio writes it to `owner_code.txt` in its folder (`custom_nodes/comfyui-workflow-studio`), so only someone who can open that folder can enter it. Folders that are already set keep working, and "reset to default" needs no code. A backup restored without the code keeps the current folders. To forget all browsers, delete `owner_sessions.json` | `WFS_ALLOW_REMOTE_FOLDER_SETTINGS=1` (folders only, not the G'MIC-Qt path) |
| Batch tagging and writing tags into images | The Gallery folders and ComfyUI's `input` folder; any other folder asks for the confirmation code. Network folders only below a Gallery folder on the network | - |
| MCP server switches and access token | Changing the switches and showing or regenerating the token ask for the confirmation code. Clients that are already registered keep working | - |
| ComfyUI's `/userdata` API | Cannot open the Workflow Studio data folder (settings, API keys, MCP token) | - |
| CivitAI API key | Never sent back to the browser; Settings only shows that a key is saved | - |

Put these variables in the `.env` file in the Workflow Studio folder (see `.env.example`) and restart ComfyUI. There is no login: with `--listen`, everyone on the network can still use the other features.

---

## Supported Languages

| Language | Status |
| -------- | ------ |
| English  | Full   |
| Japanese | Full   |
| Chinese  | Full   |

---

## Project Structure

```
ComfyUI-Workflow-Studio/
├── __init__.py                  # ComfyUI entry point
├── py/
│   ├── wfm.py                   # Main class & route registration
│   ├── config.py                # Path configuration
│   ├── nodes/
│   │   ├── prompt_text.py       # WFS_PromptText custom node (positive/negative prompt)
│   │   └── gallery_feeder_node.py  # WFS_GalleryFeeder custom node (gallery group → IMAGE)
│   ├── routes/
│   │   ├── workflow_routes.py   # Workflow CRUD & analysis API
│   │   ├── nodes_routes.py      # Nodes metadata & node sets API
│   │   ├── models_routes.py     # Model metadata, preview, CivitAI API
│   │   ├── prompts_routes.py    # Prompt presets CRUD API
│   │   ├── settings_routes.py   # Settings API
│   │   ├── ollama_routes.py     # Ollama proxy API
│   │   ├── eagle_routes.py      # Eagle integration API
│   │   ├── gallery_routes.py    # Gallery tab API (Output + ImagePrompt + Style_Catalog sub-tabs)
│   │   └── tagspace_routes.py   # TagSpace tab API (build / space / search / neighbors)
│   └── services/
│       ├── workflow_service.py  # Workflow file operations
│       ├── nodes_service.py     # Node metadata & node sets
│       ├── models_service.py    # Model metadata & preview images
│       ├── civitai_service.py   # CivitAI API integration & cache
│       ├── prompts_service.py   # Prompt presets persistence
│       ├── workflow_analyzer.py # Model/node detection
│       ├── settings_service.py  # Settings persistence
│       ├── png_extractor.py     # PNG metadata extraction
│       ├── gallery_service.py   # Gallery image scanning, .txt sidecar & ponyxlWildcardsVault prompt resolution
│       └── gallery_metadata.py  # Gallery per-image metadata store (favorites/tags/memo/groups)
├── templates/
│   └── index.html               # SPA template (Workflow/GenerateUI/Prompt/Metadata/Gallery/Nodes/Models/Settings/Help/AI)
├── static/
│   ├── favicon.svg              # Browser tab icon (W+S Wave)
│   ├── css/main.css             # Styles
│   └── js/
│       ├── app.js               # App initialization & routing
│       ├── workflow-tab.js      # Workflow browser
│       ├── generate-tab.js      # Generation UI
│       ├── feeder-tab.js        # Feeder subtab (Image Loop + Gallery modes)
│       ├── gallery-tab.js       # Gallery tab: Output sub-tab (image browser, groups, metadata) + sub-tab switching
│       ├── image-prompt-tab.js  # Gallery tab: ImagePrompt sub-tab (visual prompt builder)
│       ├── style-catalog-tab.js # Gallery tab: Style_Catalog sub-tab (visual Style picker)
│       ├── tagger-tab.js        # Tagger tab (WD Tagger, DeepDanbooru, Ollama VLM)
│       ├── prompt-tab.js        # AI assistant & presets
│       ├── metadata-tab.js      # Metadata extraction & display (PNG/WebP/JSON)
│       ├── settings-tab.js      # Settings panel
│       ├── comfyui-client.js    # ComfyUI WebSocket/API client
│       ├── nodes-tab.js          # Node browser & node sets
│       ├── models-tab.js         # Model browser & CivitAI integration
│       ├── ai-tab.js             # AI TOOL tab (Translation | Chat | TOOLS/VLM | Settings)
│       ├── comfyui-workflow.js  # UI-to-API format conversion
│       ├── comfyui-editor.js    # Dynamic parameter editor
│       ├── json-highlight.js    # JSON syntax highlighting
│       ├── eagle-annotation.js  # Builds the note (prompts + settings) sent to Eagle
│       ├── util.js              # Shared utilities (escapeHtml, readJsonStorage, getSettings)
│       └── i18n.js              # Internationalization
├── web/comfyui/
│   ├── top_menu_extension.js    # ComfyUI menu bar integration
│   ├── node_sets_menu.js        # Workflow Studio Library side panel
│   └── gallery_feeder_extension.js  # WFS_GalleryFeeder canvas widgets (After Gen / Run / Stop)
├── tools/
│   └── import_style_prompt_seed.py  # Dev tool: pre-process a wildcards-vault source into ws_image_prompt (not run by the plugin itself)
└── data/                        # Fallback data dir (used when ComfyUI user/default/ is not found)
```

---

## License

MIT License

---

## Acknowledgements

- [ComfyUI](https://github.com/comfyanonymous/ComfyUI) by comfyanonymous
- [ComfyUI-Custom-Scripts](https://github.com/pythongosssss/ComfyUI-Custom-Scripts) by pythongosssss — Canvas snapshot and PNG workflow embedding implementation reference
- [ComfyUI-Lora-Manager](https://github.com/willmiao/ComfyUI-Lora-Manager) — Plugin architecture and UI pattern reference
- [Ollama](https://ollama.com/) for local LLM inference
- [Eagle](https://eagle.cool/) for image management
- [Pillow (PIL Fork)](https://python-pillow.org/) — server-side thumbnail generation (`data/thumb_cache/`)
- [ComfyUI-Gallery](https://github.com/PanicTitan/ComfyUI-Gallery) by PanicTitan — thumbnail grid UX reference
- [infinite-image-browsing](https://github.com/zanllp/sd-webui-infinite-image-browsing) by zanllp — thumbnail caching and index strategy reference
- [Fooocus](https://github.com/lllyasviel/Fooocus) by lllyasviel — style preset JSON format reference

