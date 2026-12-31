# Chapter 10 AI TOOL - Making Local AI Your Assistant

Workflow Studio can work together with **local AI (large language models)** running inside your computer.
If you prepare local AI, you can do things like the following.

- Translate what you thought up in your own language into an English prompt
- Chat with the AI and have it come up with prompt ideas
- Show it an image and have it make a description, prompt or tags for that image
- Have it make candidate lists for wildcards
- Pick a **skill** to switch what it is good at: writing prompts, storyboards, troubleshooting and more (v0.9.5+)
- Have it check whether a generated image matches your request and fix only what is missing (v0.9.5+)
- Read the text shown in an image (OCR, v0.9.5+)
- Ask in the chat to find your workflows and images, or to open a workflow and generate with it (Studio tools, v0.11.0+)

Because it runs inside your own computer rather than as a service on the internet,
a big feature is that **what you type and the images you use are not sent outside**.

> **Tip**
> AI features are "nice to have" features. Even if you do not use them, all of Workflow Studio's basic features are available.
> If your computer has room to spare (especially GPU memory), please give them a try.

---

## 10-1 Preparing local AI software

### Supported software
Workflow Studio supports the following four pieces of local AI software.

| Software | Characteristics | Default address |
| --- | --- | --- |
| **Ollama** | The standard. Easy from downloading models to running them | `http://localhost:11434` |
| **LM Studio** | Operated from a screen. You can also look for models inside the app | `http://localhost:1234` |
| Lemonade Server | Easy to run on AMD GPUs and NPUs | `http://localhost:13305` |
| Unsloth | Requires extra setup such as an API key (for advanced users) | `http://localhost:8888` |

For beginners, **Ollama** is recommended. This chapter explains using Ollama as the example.

> **Tip**
> `localhost` in the address means "this computer", and the number after it is the **port number** (Chapter 2, section 2-4).
> Just like ComfyUI, AI software also listens on its own fixed port number.

### Preparing Ollama
1. From Ollama's official site, download the installer for your OS and install it.
2. Start Ollama (on Windows it starts automatically after installation and stays resident in the taskbar's notification area).
3. Download the AI model you will use. In Command Prompt or similar, type the following.

   ```
   ollama pull (model name)
   ```

   Model names can be checked in the model list on Ollama's official site.

> **Guide to choosing a model**
> - **You also want the image-reading feature (VLM)** -> choose a model that supports image input (vision)
>   (in the author's testing, image generation and image reading work well with Gemma 4 `e4b` and similar)
> - **GPU memory is small** -> choose a model with a small parameter count (a few B, that is a few billion)
> - If translation accuracy matters, choose a model that is good at your language
>
> The world of AI models changes quickly, so please try newer models too.

> **Caution: competing for GPU memory**
> Local AI also uses **GPU memory (VRAM)**, just like image generation.
> If you run both at the same time, memory runs short and image generation slows down or errors out.
> Countermeasures are explained in 10-3.

---

## 10-2 Using the AI TOOL tab

Open the **AI TOOL** tab of the main Workflow Studio.
The screen is divided into four parts, all shown at the same time.

| Part | What you can do |
| --- | --- |
| Translate | Translation between languages such as Japanese, English and Chinese |
| Chat | Conversation with the AI. Skills switch what it is good at. If the conditions are met, generating images from the conversation too |
| TOOLS | Reading images (VLM), reading text (OCR), making wildcards |
| Settings | Settings for which AI software and model to use |

> **Tip: Translate, TOOLS and Settings can be collapsed (v0.9.5+; TOOLS: v0.12.0+)**
> Press the arrow (◀ / ▶) at the right end of the Translate, TOOLS or Settings header to collapse that part into a thin strip, giving Chat and the others more room.
> Click anywhere on the strip to open it again. The collapsed state is kept the next time you open the tab.

### First: connect to the AI software in the settings
1. In **Backend** under the settings, choose the software to use (for example Ollama).
2. Check the address under **Connection**. If you use Ollama with its defaults, no change is needed.
3. Press **Test Connection**. If it shows success, it is OK.
4. Choose the model to use from the list under **Model**.
   The list is loaded when you open the tab. If you add a model later, press **Refresh**.

Every change in the settings is saved automatically (v0.12.0+; before that you had to press **Save Settings**).

> **Tip**
> The settings here are shared with the **A (AI TOOL)** tab of the WS Library on the ComfyUI side.
> On the other hand, the Prompt tab (Chapter 7) and the Tagger tab each have their own **gear button** settings.
> If "it works in the AI TOOL tab but the Prompt tab says Disconnected", set the same thing with the gear button in the Prompt tab as well.

> **If it does not connect well**
> - Check that software such as Ollama is running.
> - For LM Studio, you need to **start the server** inside the app.
> - Check that the port number in the address matches the software's settings.
> - If the model list is empty, check that the model has been downloaded.

### Translate
1. Choose the source and target languages (swap them with the **swap** button).
2. Write the text in the input box and press **Translate**.
3. **Copy** the result and paste it into GenerateUI or a preset.

> **Tip**
> Text read in TOOLS (such as OCR in 10-8) can be put straight into this input box with **To Translation** in TOOLS.

> **Tip**
> Small models sometimes return the original text as it is without translating.
> In that case a message says the model returned the original text, so try another model.

> **Tip**
> You can also choose the translation model **PLaMo 3 Translate** (Chapter 5, section 5-10) as the model in Settings (v0.9.9 and later).
> Besides Japanese, English and Chinese, **Free** accepts language names such as French, フランス語 or français for any language PLaMo supports. A target language PLaMo does not support (such as Portuguese) gives an error.
> The same applies to the translation in WS Library's A tab.

### Chat
Talk in the input box and send with **Enter** (**Shift + Enter** for a line break).
It remembers the flow of the conversation, so follow-up requests such as "make it a brighter mood" also work.

Conversations are saved automatically, so you can continue after reopening the page (v0.12.0+).

| Operation | What happens |
| --- | --- |
| The list at the top of Chat | Opens a saved conversation (the latest 100) |
| + New chat | Starts another conversation. The current one stays in the list |
| The trash button | Deletes the open conversation. Generated image files are kept |
| **Copy** under a reply | Copies the text of that reply |
| Clicking an image | Shows it larger |

> **Caution**
> Conversations are saved in ComfyUI's `user/default/Workflow-Studio/ai_chats/` folder.
> Beyond 100, the oldest ones are removed, so use **Copy** to keep anything important somewhere else.

> **Tip: generating images from chat (advanced)**
> If you use a model that supports "Tool Calling",
> just asking in chat "draw a cat" generates an image with the workflow loaded in GenerateUI, and it is shown inside the chat.
> This feature can be turned on or off with the **Allow image generation** check next to the input box.
> To have the AI pick the workflow too, use **Studio tools** (10-10).

> **Tip**
> Choose a **skill** in the dropdown above the chat to switch what the AI is good at (10-5).
> The AI's replies are shown with headings, lists and code boxes formatted (v0.9.5+).

### TOOLS - reading images (VLM)
With a model that supports image input (a VLM), you can have the AI read the contents of an image.

1. Drop an image (PNG / JPG / WebP) into the **TOOLS** frame.
2. Choose a task.

   | Task | Contents |
   | --- | --- |
   | Describe | Explains in text what is in the image |
   | Create prompt | Makes a prompt for reproducing the image |
   | Create tags | Writes out the elements of the image in tag format |
   | Create wildcards | Makes candidate wildcard lists by specifying a category name and count (no image needed) |
   | OCR (extract text) | Reads the text shown in the image (10-8) |

3. Press **Run**.
4. Use the result with the buttons under it (v0.9.5+).

   | Button | What it does |
   | --- | --- |
   | To Translation | Puts it into the Translate input box (opens Translate if it is collapsed) |
   | To Chat | Adds it to the chat input box |
   | Copy | Copies it to the clipboard |

> **Example**
> When you want to imitate the mood of an illustration you like, run "Create prompt" on that image
> and try the resulting prompt in GenerateUI - you can use it like that.

### It can be used inside the ComfyUI screen too
The same AI features can also be used in the **A** tab of the WS Library on the ComfyUI side.
Handy when you want to translate something briefly while working on the node screen.

---

## 10-3 Freeing VRAM and managing memory

As touched on in 10-1, local AI and image generation compete for GPU memory (VRAM).
Ollama keeps a model that has been used in memory for a while,
so if you generate images after using the AI, memory may run short.

### Freeing manually
Pressing **Unload Model** in the AI TOOL settings takes the AI model out of memory and frees VRAM.
(With Ollama, all loaded models are unloaded)

### Freeing automatically before generation
In **VRAM Management (Ollama)** in the Settings tab, you can set Ollama's models to be unloaded automatically just before image generation.

| Behavior before generation | What it does |
| --- | --- |
| Do nothing | Does not unload automatically |
| Unload what is needed only when free memory is below the target | Unloads only when free VRAM is less than the **Target free VRAM (GB)** |
| Unload everything every time | Always unloads everything at every generation |

> **Tip**
> If you can't decide which to choose, "Unload what is needed only when free memory is below the target" is recommended.
> For the target free VRAM, enter a rough value of the amount of memory image generation needs (it differs by the model you use).
> The **Unload all now** button can also free it immediately, on the spot.

> **Caution**
> This automatic unloading applies to Ollama only. If you use LM Studio or similar, free memory manually.

---

## 10-4 Security notes

### By default it connects only to AI on "your own computer"
For safety, the AI software Workflow Studio connects to (Ollama, LM Studio and so on) is by default limited to
**software running inside the same computer (localhost / 127.0.0.1)**.
Since v0.15.4, only the **default port numbers in the table in 10-1** can be used.

### When you want to use AI on another computer or another port
If you want to run Ollama on another computer on your home LAN (such as a computer with a strong GPU),
or if you changed the port number of your AI software, register the address you want to connect to.

1. Open `.env` in the plugin folder (`custom_nodes/comfyui-workflow-studio`) with a text editor. If there is no `.env`, copy `.env.example` to make one.
2. Write the address and port number on the **`WFS_ALLOWED_BACKEND_HOSTS`** line. If the line starts with `#`, remove it.
3. Restart ComfyUI.

```
WFS_ALLOWED_BACKEND_HOSTS=192.168.1.20:11434
```

If there are several, list them separated by commas (,), as in `localhost:9000,192.168.1.20:11434`.

If you changed the port of Unsloth, write `UNSLOTH_BASE_URL=http://localhost:8890` (your port) instead.
The API key is sent only to the address written there.

### If you start ComfyUI with `--listen`
If you start ComfyUI with the `--listen` option, other computers and smartphones on the same network
can also access ComfyUI (and Workflow Studio).
In that case, anyone who can access it can use your AI software and images.

The most sensitive operations, such as changing folders or showing the MCP token, still need a **confirmation code** (v0.15.4 and later; Chapter 11, section 11-5).

From another computer, open Workflow Studio by its **IP address**, for example `http://192.168.1.5:8188/wfm`.
To open it by a computer name such as `http://my-pc:8188/wfm`, write `WFS_ALLOWED_HOSTS=my-pc` in `.env` and restart ComfyUI (v0.15.2 and later).

> **Caution**
> Use `--listen` **only on a trusted network**, such as a home LAN.
> Do not use it in cafes or on public Wi-Fi.

---

## 10-5 Skills - switching what the chat is good at (v0.9.5+)

A **skill** is a set of instructions that tells the chat what role to play and how to answer.
When you pick one in the dropdown above the chat (it starts as "-- No skill --"), its instructions are sent along with every message
(the instructions themselves are not shown in the chat).

### Built-in skills
Workflow Studio comes with the following seven skills. Hover over a skill in the dropdown or the skill list to see its description.

| Skill | What it does | How you use the result |
| --- | --- | --- |
| T2I Prompt Enhancer | Turns a short idea into a prompt written the way the model in your GenerateUI workflow understands best | Buttons under the prompt |
| Image to Prompt | Writes a prompt that recreates the image you put in TOOLS (needs a model that can read images) | Buttons under the prompt |
| Storyboard to Lab | Splits a story into one prompt per scene, ready for continuous generation in Lab | **Open in Lab** |
| Workflow Doctor | Explains the workflow and helps you find the cause of errors (10-7) | Answers in text |
| SVG Icon Generator | Draws icons, logos and pictograms as SVG (vector images) | Preview and **Save to Gallery** |
| SVG Illustrator (v0.13.0+) | Draws simple pictures of animals, objects, vehicles and so on as SVG | Preview and **Save to Gallery** |
| Skill Creator | Asks you questions and builds a new skill (10-9) | **Save as new skill** |

### Making a prompt and generating with it (T2I Prompt Enhancer)
1. Load the workflow you want to use into GenerateUI. The way the prompt is written is matched to that workflow's model.
2. In the AI TOOL chat, choose **T2I Prompt Enhancer** in the dropdown.
3. Describe the picture in your own words, for example "a cat holding an umbrella in rainy Tokyo at night, neon", and send it.
4. The reply shows which writing style was chosen (the `Style:` line) and the English prompt in a box. Use the buttons under it.

| Button | What it does |
| --- | --- |
| Apply to GenerateUI | Writes the positive / negative prompt into GenerateUI |
| Generate with this prompt | Generates right away and shows the image in the chat |
| Copy | Copies the positive prompt |

The writing style depends on the model:

| Model in GenerateUI | How the prompt is written |
| --- | --- |
| Qwen-Image, FLUX, Z-Image, MiniMax-H3-Image, Krea 2, etc. | English sentences (the negative is left empty when CFG is about 1) |
| Illustrious, NoobAI, Pony, etc. (SDXL anime models) | Danbooru tags (starting with quality tags) |
| Anima | Tags and English sentences mixed (starting with Anima's recommended quality tags, v0.12.1+) |
| Realistic SDXL, SD1.5 | Short phrases separated by commas |

> **Tip: when the style does not suit the model (v0.13.0+)**
> Workflow Studio works out the style from the model's file name, its folder and its badge in the Models tab, and tells the AI (up to v0.12.9, the AI guessed from the file name).
> It can be wrong for models whose name does not show their kind. Give the model the right badge in the Models tab, or ask, for example, "write it with tags".

> **Tip**
> Follow-up requests such as "make it more night-like" or "two cats" give you the whole updated prompt again.

> **Tip: the prompt currently in GenerateUI is not sent**
> Normally the prompt already typed into GenerateUI is not passed to the AI, because small models tend to mix it (for example an old negative prompt) into the new prompt.
> It is passed only when your message refers to it, such as "**improve the current prompt**".

### Generating a storyboard in a row (Storyboard to Lab)
1. Load a text-to-image (T2I) workflow into GenerateUI.
2. In the chat, choose **Storyboard to Lab** and ask, for example, "A tabby kitten wakes up in the morning, chases a butterfly in the garden, and naps on the veranda in the evening. 3 scenes."
3. The reply shows the scene list and an **Open in Lab (3 scenes)** button. Press it.
4. GenerateUI's **Lab** (Chapter 5, section 5-7) opens with the plan loaded as an unsaved plan.
   T2I mode is on, Batch is the number of scenes, and the Prompt column has one keyframe per scene. The KSampler column holds a seed shared by all scenes (`Seed ...`).
5. Check it and press **Run**. To keep it, use **Plan Save**.

> **Tip**
> The characters' looks (hair, clothing colors and so on) are written with the same words in every scene, and the seed is fixed,
> so the same character is easier to keep across scenes.

### Drawing pictures as SVG (SVG Illustrator, v0.13.0+)
1. In the AI TOOL chat, choose **SVG Illustrator**.
2. Ask, for example, "draw a rabbit".
3. The reply shows a list of features (`Features:`) and parts (`Parts:`), the SVG code and a preview of the picture.
4. To change something, ask again, for example "make the ears longer".
5. Press **Save to Gallery** to save it as an SVG file.

Choose between the two SVG skills by what you want to draw.

| What you want to draw | Skill |
| --- | --- |
| Icons, logos and pictograms in one color or 2-4 colors | SVG Icon Generator |
| Pictures of animals, objects, vehicles and so on | SVG Illustrator |

> **Tip**
> - The result depends heavily on the model you choose. Subjects with many connected parts, such as a bicycle, easily fall apart with small models.
> - Scripts and anything that loads external files are removed from the saved SVG.

### Automatic check of replies
For skills that output a prompt or an SVG, Workflow Studio checks the shape of the reply automatically.
If, for example, the prompt box is broken or the SVG is not closed, a dashed notice "**Auto-check: ...**" appears and the AI is asked once to fix it.
Small mistakes in an SVG (such as a missing required attribute) are repaired by Workflow Studio without asking the AI again (v0.13.0+).
Replies that do not try to output a prompt or SVG (for example when you only asked for an explanation) are left alone.

### Managing skills (pencil button)
The pencil button to the right of the dropdown opens the skill list.

- **+ New** writes a new skill, the pencil on each row edits or deletes it, and **Import** adds other skills (10-9)
- Skills that ship with Workflow Studio are marked **built-in**.
  Built-in skills you have not edited are updated automatically when Workflow Studio is updated.
  An edited one is not replaced automatically; when a newer version exists, a **↻ (update)** button appears.
- Skill files are saved in `ComfyUI/user/default/Workflow-Studio/ai_skills/`.

> **Caution**
> Replacing a skill with the newer version via ↻ (update) discards your edits to that skill.

---

## 10-6 Checking generated images and fixing them (v0.9.5+)

This feature has the AI check whether an image generated from the chat matches what you asked for.
If something is missing, you can redraw with a prompt that fixes just that.

### Preparation: a judging model
The check does not use a normal chat model but an Ollama **decision model** (a model that answers yes/no questions with a probability).
Get one that can read images with `ollama pull` (the author confirmed `d3:4b`, `clef-flash` and `clef`).

> **Tip: why a separate model**
> In the author's tests, a chat model shown an image sometimes answered "yes" to "is the person holding a sword?" when there was no sword.
> A decision model returns the probability of "yes" as a number, so uncertain answers can be told apart.

1. In AI TOOL's **Settings**, under **Chat Image Check**, choose the **Judge model (Ollama decision model)** (press **Refresh** if the list is empty).
2. Choose **Automatic fix rounds**. **0 (fix by button)** is recommended at first. The settings are saved automatically.

### How to use it
1. Tick **Check images** below the chat input.
2. Generate an image from the chat (the AI's image generation, or **Generate with this prompt**).
3. A result card appears under the image. The AI splits your request into 3 to 8 check items and checks them one by one.

| Mark | Meaning |
| --- | --- |
| ✔ (met) | Probability of "yes" is 85% or more |
| ? (unclear) | 30-85% |
| ✘ (not met) | Less than 30% |

4. If there is a ✘ or ?, press **Fix missing items and regenerate**. Only the unmet items are sent to the AI, which rewrites the prompt and draws again.

If you set Automatic fix rounds to 1-3, this repeats automatically up to that number of times.

> **Tip: SVGs can be checked too**
> SVGs drawn with SVG Icon Generator or SVG Illustrator are turned into an image and checked for "does it look like what you asked for" and "are its parts (beak, wings and so on) drawn".
> **Ask to redraw unclear parts** asks the AI to fix them.

> **Caution**
> - The check is not perfect. It is especially weak at "who is wearing what",
>   so when there are several people it automatically adds reverse check items such as "the hat is not on the girl" to compensate.
> - How well the redraw works depends on the chat model. If it does not improve, change your request or the model.
> - The judging model also uses GPU memory (about 6 GB for `d3:4b`). Once loaded, a check takes a few seconds.

---

## 10-7 Asking about workflow problems (Workflow Doctor, v0.9.5+)

**Workflow Doctor** is a skill that explains the workflow loaded in GenerateUI and helps you find the cause of errors.
Instead of relying only on the AI's knowledge, every time you send a message Workflow Studio passes it the following facts it has actually checked.

| What is checked | Example |
| --- | --- |
| Nodes that are not installed | Names of nodes ComfyUI does not know |
| Files and values not in ComfyUI's lists | Models or LoRAs that cannot be found (with similar names) |
| Connections | Inputs that are not connected, links to nodes that do not exist |
| The last execution error | The error recorded in ComfyUI's history |
| ComfyUI's log | The latest error part of the log |

### How to use it
1. Load the workflow you want to ask about into GenerateUI (for an error, run it once so the error is recorded).
2. In the chat, choose **Workflow Doctor**.
3. Ask, for example, "check this workflow for problems before I run it" or "what caused the last error?".

> **Example**
> For a workflow whose LoRA file had been moved to another folder, it answered
> "the file specified in the `temp\` folder cannot be found; a file with the same name exists in `Illustrious\`", including how to fix it.

> **Tip**
> The checked facts are rebuilt every time you send a message. After fixing something, just ask again.
> Missing models used only by a feature that is off are passed to the AI separately from the causes of the error (v0.13.0+).

> **Tip: using it with Studio tools (v0.12.1+)**
> With **Studio tools** (10-10) on, it looks up the model files you really have before suggesting a replacement.
> For out-of-memory errors it also checks the free VRAM, and when a generation does not start it checks the queue.

---

## 10-8 Reading text in images (OCR, v0.9.5+)

In TOOLS you can read the text shown in an image. The text you read can be sent straight to translation or the chat.

### Preparation: an OCR model
OCR uses a model that is good at reading text, separate from the chat model. Prepare one in Ollama.
These are the author's results on an image mixing horizontal and vertical Japanese and English text.

| Model | Time | Result |
| --- | --- | --- |
| LightOnOCR-3 (`maternion/LightOnOCR-3:4b`) | About 1 s (6-8 s with positions) | Read everything |
| PaddleOCR-VL (manga version) | About 4 s | Read everything |
| DeepSeek-OCR family | About 14 s | Read everything (always with positions) |
| PaddleOCR-VL 1.6, GLM-OCR | About 11-15 s | Missed the vertical text |

### How to use it
1. Drop an image into TOOLS.
2. Choose **OCR (extract text)** as the task.
3. Choose the **OCR model**. Ollama models whose name contains "ocr" are listed, best first (press ↻ if the list is empty).
4. Press **Run**. The text is shown in the result box, one line each.

> **Tip: Show text positions**
> Tick **Show text positions** to draw numbered boxes over the image so you can see where each text is.
> Clicking a box selects the same line in the result box.
> Only LightOnOCR and the DeepSeek-OCR family can return positions; for other models this check cannot be selected.

> **Tip**
> If the result is empty or the same line repeats, it is automatically read once more in grayscale.

---

## 10-9 Making and importing skills (advanced, v0.9.5+)

### Making one with Skill Creator
In the chat, choose **Skill Creator** and say something like "I want a skill that is good at ...".
The AI asks questions one at a time; answer them and you get a draft skill.
Press **Save as new skill** under the reply; the skill list opens with the draft filled in, so check it and save.
You can also ask it to improve an existing skill, for example "this part of this skill does not work well".

### What a skill file contains
A skill is a text file (`.md`). Write the name and description in the part enclosed by `---` at the top, and the instructions for the AI below it.
Under `metadata:` in the top part you can also write these settings (all optional).

| Setting | Meaning |
| --- | --- |
| `output` | `prompt`, `svg` or `labplan`. Checks the shape of the reply automatically and adds the buttons |
| `tools` | `[]` stops the AI from using image generation or Studio tools (10-10) on its own. `[generate_image]` allows only image generation, `[studio]` only Studio tools (both only while the check on the screen is on). A list of tool names such as `[list_model_files, get_system_stats]` allows only those. **If you leave it out, the AI can use every tool that is switched on** |
| `temperature` | How varied the answers are (0.3 stable, 0.9 free) |
| `think` | Turns Thinking mode on or off just for this skill |
| `context` | Information passed to the AI: `workflow` (workflow summary), `current-prompt` (the current prompt), `workflow-detail` / `logs` (the same checks as Workflow Doctor) |
| `description-ja`, `description-zh` | The description shown on hover when the screen is in Japanese or Chinese (v0.13.0+) |

### Importing other skills
**Import** in the skill list adds:

- a single `.md` skill
- a ZIP of a folder containing `SKILL.md` (the **Agent Skills** format shared by many AI tools)

Text files in the folder (reference material and so on) are imported too, and the AI reads them only when it needs them
(this needs a model that supports tool calling).

> **Caution**
> - Only text files are imported. Programs such as scripts are not imported and never run.
> - A skill's instructions are passed to the AI as they are. Read a skill made by someone else before using it.

---

## 10-10 Studio tools - using Workflow Studio from the chat (v0.11.0+)

Turn on **Studio tools** and the AI can look things up inside Workflow Studio, and open a workflow and generate with it.
Instead of searching the lists for "which workflow was that?", you can ask in the chat.

### Preparation
- Choose a model that supports **Tool Calling** (the author confirmed Ollama's `gemma4:e4b`, LM Studio's `gemma-4-12b`, and `Qwen3.5-4B` on Lemonade and Unsloth).
- Tick **Studio tools** below the chat input (off at first).
- To have it make images as well, also turn on **Allow image generation**.

You do not need to enable the MCP server in the Settings tab (Chapter 11, 11-9).

### What to ask
| Request | What the AI does |
| --- | --- |
| Find an SDXL workflow | Searches the workflows and lists candidates |
| Do I have any anime LoRAs? | Searches the model files |
| Open `portrait.json` and generate a cat on the beach at sunset, portrait | After a confirmation, loads it into GenerateUI, makes the image and shows it in the chat |
| What was the prompt of the image I just made? | Reads the prompt from the newest image in the Gallery |
| Find images with a dog | Uses the Gallery's semantic search (the index must be built first; Chapter 8) |

It can also search prompt presets, styles and wildcards, and check the generation queue, the history and the free VRAM.

Each time the AI uses a tool, a line such as "🔧 Search workflows - 20 item(s)" appears in the conversation.
Click it to see what the AI asked for and what it got back.

### When it asks you first
In these cases buttons appear in the conversation, and nothing happens until you choose.

| Question | Buttons | If you decline |
| --- | --- | --- |
| Replacing the workflow that is open now with another one | **Open** / **Don't** | Nothing changes, and it does not generate with some other workflow instead |
| Running a workflow that contains ComfyUI's paid API nodes (such as Nano Banana in Chapter 5, 5-8), or one that could not be checked | **Run** / **Don't** | Nothing is generated |

> **Caution**
> - If you press **Open**, unsaved changes to the workflow that is open now are lost.
> - Only ComfyUI's API nodes can be recognized as paid. Custom nodes that call an outside service by themselves cannot be detected.

### Good to know
- **What it cannot do**: it cannot edit, rename or delete workflows or files.
- **Stopping**: **Stop** ends the reply and the tools. An image that is already being generated is finished.
- **Dedicated workflow**: even if you set one under **Chat Image Generation** in the settings, a workflow opened from the chat is used first.
- **Portrait and landscape**: this also works for workflows without a Resolution Selector node; the image keeps about the same number of pixels.
- With **Check images (10-6)**, the check runs after the AI's reply.
- **Prompts are in English**: even when you ask in another language, the AI translates the image prompt into English (v0.12.1+), because SDXL and most other models cannot read other languages. With models that can, such as Qwen-Image or MOSS-Image, it may keep your language.

> **Tip**
> Small models sometimes misread a result, for example looking up one image and answering "there is 1 image".
> Give a number, as in "show my 10 latest images", or open the 🔧 line and check the result.

> **Tip**
> File names and prompts that were found are sent to the AI software chosen in the settings. With AI on your own computer, they do not leave it.

> **Summary of this chapter**
> - If you prepare local AI (Ollama and so on), you can translate, chat and read images. What you type is not sent outside
> - In the AI TOOL tab's settings, choose the backend, address and model, and test the connection (changes are saved automatically)
> - Chat conversations are saved automatically and can be reopened from the list at the top (the latest 100)
> - The Prompt tab and Tagger tab have separate gear-button settings
> - AI and image generation compete for VRAM. Free it with "Unload Model" or "VRAM Management (Ollama)"
> - By default it connects only to AI on your own computer, on the default port numbers. Use `--listen` only on a trusted network
> - **Skills** switch what the chat is good at. T2I Prompt Enhancer writes a prompt that buttons apply to GenerateUI or generate with, and SVG Illustrator draws simple pictures
> - With **Check images** on, a decision model checks the generated image and you can redraw fixing only what is missing
> - Workflow Doctor helps with workflow problems based on facts it has actually checked
> - **OCR (extract text)** in TOOLS reads the text in an image and sends it to translation or the chat
> - With **Studio tools** on, you can ask the chat to find workflows and images, open a workflow and generate. It asks before replacing a workflow or running paid nodes
