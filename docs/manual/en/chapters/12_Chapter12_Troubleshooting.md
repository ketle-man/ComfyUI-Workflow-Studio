# Chapter 12 When You Are in Trouble (Troubleshooting / FAQ)

This chapter collects the troubles that often occur when using Workflow Studio, and how to deal with them.
When in trouble, first look in the **"symptom"** headings for the one closest to your situation.

> **Three things to try first**
> For almost any trouble, these three often solve it.
> 1. Reload the browser page (F5 key)
> 2. Press the **Refresh** button of each Workflow Studio tab
> 3. Quit ComfyUI completely and start it again

---

## 12-1 Startup and connection troubles

### The W button does not appear
| Cause | What to do |
| --- | --- |
| You did not restart ComfyUI after installing | Quit ComfyUI completely and start it again (reloading the browser alone does not take effect) |
| The folder is in the wrong place | Check that the folder exists at `ComfyUI/custom_nodes/ComfyUI-Workflow-Studio`. Also check that the folder is not doubled |
| ComfyUI is old | Update ComfyUI itself |

### The Workflow Studio page does not open
- Is ComfyUI running? Workflow Studio runs inside ComfyUI, so you cannot open it if you quit ComfyUI.
- Is the **port number** in the address right? You can check it in the address bar of the browser where ComfyUI is open (Chapter 2, section 2-4).

### GenerateUI shows "Disconnected"
1. Check that ComfyUI is running and that you can generate an image on ComfyUI's screen.
2. Press **Connect** at the top of GenerateUI.
3. If it still does not connect, reload the browser page.

### You updated but the behavior did not change
After updating Workflow Studio, always restart ComfyUI.
If it still behaves the old way, the browser cache may remain.
Try **Ctrl + F5** (forced reload).

---

## 12-2 Workflow troubles

### Workflows do not appear in the list
| Cause | What to do |
| --- | --- |
| The list is still old | Press **Refresh** in the Workflow tab |
| A filter is applied | Press **x Clear** at the right end of the toolbar |
| You saved to another folder | Check "Workflow Data Folder" in the Settings tab |

### Nodes are shown in red (missing)
When you load a workflow, nodes may be shown in red, or a message may say there are missing nodes.
This means **the custom nodes the workflow needs are not installed**.

**What to do**
1. Open ComfyUI's **Manager**.
2. Choose **Install Missing Custom Nodes**.
3. Install the custom nodes shown, and restart ComfyUI.

> **Tip**
> The "Convert: cross" in the Workflow tab's **GenerateUI Check** (Chapter 4, section 4-7) is also mostly caused by this.
> Hovering the mouse over the badge shows the names of the missing nodes.

### GenerateUI judged it "unusable"
| Judgment | Meaning and what to do |
| --- | --- |
| Convert: cross | A required custom node is missing -> see "Nodes are shown in red" above |
| Convert: warning | A model you do not have is specified -> choose again in GenerateUI (12-3) |
| Operability: warning / cross | Many settings are not shown in GenerateUI -> generation is often still possible. Change detailed settings on ComfyUI's node screen |

---

## 12-3 Generation troubles

### You changed a setting but the result did not change
Model and Settings values (steps, size and so on) take effect as soon as you change them (v0.12.0+; Chapter 5, section 5-3). Check the following.

- **You changed a LoRA** - only LoRA is not reflected until you press **Apply**.
- **You changed it while a batch was running** - the new value takes effect after the batch ends.
- **The item name is not green** - the loaded workflow has no node for that model, so changing it has no effect.
- **You use v0.11.0 or earlier** - you need to press **Apply** after every change.

Looking at the **Raw JSON** on the right lets you check the values actually reflected.

### It generates something different from the loaded workflow
If a batch kind's checkbox in the **Batch** subtab stays on,
a batch generation runs when you press Generate (Chapter 5, section 5-5). From v0.12.1 the Generate button then shows "Batch: (kind)" with an amber outline.
Open the Batch subtab and turn off all the Batch Queue column checkboxes.

### It generates with a different model than you expected
If the model saved in the workflow is not on your computer, it may be replaced automatically with another model.
In that case a message says "Model files not found, replaced with unrelated ones: (original name) -> (replacement)" (from v0.12.4 this also covers LoRA, VAE and other model files).
In the Video tab's Plan, a confirmation appears before generation starts (Chapter 11, section 11-4).
(From v0.8.7, if you have exactly one model with the same name that differs only in its folder, it is replaced with that one.)
In the **Model** subtab of GenerateUI, choose the model you want to use again.

If you always want to use the same model, the **Default Checkpoint** in the Settings tab is handy (Chapter 11, section 11-5).

### It cannot generate because the model for an unused feature is missing
Up to v0.12.7, generation could fail when the model for a feature such as upscaling was missing, even if that feature was off (fixed in v0.12.6 for Plan in the Video tab).
This is fixed in v0.12.8, so update Workflow Studio (Chapter 5, section 5-3).
If the error remains after updating, check that the feature is not turned on.

### The result does not follow the image although ControlNet is used (v0.14.0 and later)
- Check that the name of the ControlNet subtab in GenerateUI shows "●1". If it does not, check **Enable this unit**.
- If a message says the ControlNet seems to be made for a different model family, choose one that matches the model you use.
- Look at the image in the subtab. If the lines or skeleton are not clear, there is nothing to follow. If it is an ordinary photo or illustration, convert it in the ControlNet tab and send it from there (an image dropped directly on the subtab is not converted).
- For Union models, set **Union type** to match the preprocessor.
- Raise Strength. Qwen-Image DiffSynth canny and depth are weak at 1 and start to follow the image at about 2.
- With Anima, describe the composition in the prompt too, such as "from above".

### What you want is not in the ControlNet lists (v0.14.0 and later)
- If a model is missing, check the folder (Chapter 5, section 5-12) and press the **↻** button next to the list. When a file is in the wrong folder, the screen may tell you where to move it.
- ControlNets for video are not listed here.
- If the workflow has a ControlNet but no **Workflow 1** button appears, check that its node is installed. Nodes for MOSS-Image and for video are not supported here.
- If Canny is the only preprocessor, install the comfyui_controlnet_aux custom node and restart ComfyUI.

### "(not found)" appears although you have the model
Up to v0.12.5, loading a workflow right after opening Workflow Studio could leave "(not found)" on models you do have (fixed in v0.12.6).
If it still appears after updating, press **Refresh Models** in GenerateUI.

### LoRA has no effect, or some settings are missing
Up to v0.12.1, LoRAs and some settings could be read incorrectly from UI-format workflows saved by newer ComfyUI versions.
With nodes that load several LoRAs at once (LoadLoraModel, Power Lora Loader and others), images were generated without LoRA and without any error.
This is fixed in v0.12.2. Update Workflow Studio and load the workflow again.

### The Prompt Translation globe button does not appear or translation fails
| Symptom | Cause | Fix |
| --- | --- | --- |
| No globe button | Prompt Translation is off | In the Settings tab, open **Prompt Translation (native language -> English)** and check **Enable prompt translation in GenerateUI** (Chapter 5, section 5-10) |
| "Translation error" appears | Ollama is not running, or the translation model is not in Ollama | Start Ollama. If **Translation model** shows **(not downloaded)**, press **Download** |
| Nothing changes ("Nothing to translate") | The prompt is English (ASCII) only | Only parts with letters outside ASCII are translated; English parts stay as they are |
| Generation does not start with automatic translation on | Translation failed, so generation stopped instead of sending untranslated text | Same fix as "Translation error". In Lab and Video Plan the reason is shown in the progress line |
| The translation is off | Small models (0.8B) can shift the meaning of sentences | Choose 2B or larger in **Translation model** |

### It does not become the same image even with the same settings
Is the seed mode in the generate panel set to **Random**?
To make the same image, you need to set the seed to **Workflow** (use the workflow's seed as it is) or **Fixed** (fix it to the value in the Seed field).
If no new image is added when you generate in a row with the same seed and settings, that is because ComfyUI reuses the already computed result, not a malfunction.
For the steps to reproduce a Gallery image, see Chapter 8, section 8-3.

### Slow generation, or it stops with an error (out of memory)
| Cause | What to do |
| --- | --- |
| Local AI is using GPU memory | Press **Unload Model** in AI TOOL. Use **VRAM Management (Ollama)** in the Settings tab (Chapter 10, section 10-3) |
| The image size or Batch Size is too large | Make Width, Height and Batch Size smaller in the Settings subtab |
| The model is too large for your GPU | Use a smaller model (such as a GGUF version) |
| A MiniMax H3 video is too long or too large | Turn on **Context Windows** in Plan of the Video tab. To go faster, use **Turbo Mode** (Chapter 11, section 11-4) |

### Errors appear after moving or deleting a model
ComfyUI may remember the old location of a model.
Run **Hard Reset** in ComfyUI's menu (inside the queue menu), or restart ComfyUI.

### A newly added model does not appear in the list
Press **Refresh Models** in GenerateUI, or **Refresh** in the Models tab.
If it still does not appear, check that the folder where you put the model is correct (Chapter 6, section 6-1).

---

## 12-4 AI feature troubles

### AI features show "Disconnected" or do not connect
1. Check that software such as Ollama is running.
   For LM Studio or Lemonade, you need to **start the server** inside the app and have a model loaded.
2. Check that the address (port number) in the settings matches the software.
3. Press **Test Connection** and check the result.

### It works in the AI TOOL tab but not in the Prompt tab
AI settings are saved separately depending on the place (Chapter 10, section 10-2).

| Place | Where to set it |
| --- | --- |
| AI TOOL tab / the A tab of the WS Library | The AI TOOL tab's settings (shared) |
| Prompt tab | The **gear button** of the AI Assistant in the Prompt tab |
| Tagger tab | The **gear button** in the Tagger tab |

### The model list is empty
The AI model may not have been downloaded.
For Ollama, download the model with `ollama pull (model name)`, then press **Refresh** in the model selection.

### It does not connect to AI software on another computer or another port
The message "Backend URL must be localhost with the default port..." has the same cause.
For safety, by default it connects only to AI software inside the same computer, on the default port numbers (the port limit applies to v0.15.4 and later).
Write `WFS_ALLOWED_BACKEND_HOSTS` in `.env` (Chapter 10, section 10-4).

### The judge model for image checks, or the OCR model, does not appear in the list
- The judge model list shows only Ollama **decision models** that can read images; normal chat models are not shown.
  Update Ollama, `ollama pull` a decision model, then press **Refresh** (Chapter 10, section 10-6).
- The OCR model list shows only Ollama models whose name contains "ocr". Press ↻ after getting one (Chapter 10, section 10-8).
- Both look at Ollama at the AI TOOL backend address when the backend is Ollama, otherwise at `http://localhost:11434`.

### Image checks never pass no matter how often it fixes
- How well the redraw works depends on the chat model. Make your request shorter and more concrete, or try another model.
- The check itself can be wrong too. Look at the image yourself as well.
- Too many automatic fix rounds keep using generation time and GPU memory. "0 (fix by button)" is recommended at first.

### The AI does not read a skill's reference files, or does not generate images from the chat
Reading the reference files of an imported skill and generating images from the chat only work with
**a model that supports tool calling**. Switch to such a model.

### SVG Illustrator is not in the skill list
This skill was added in v0.13.0. After updating Workflow Studio, restart ComfyUI.

---

## 12-5 Troubles with other features

### No model appears in Tagger
- Check that a `.onnx` file (and `selected_tags.csv`) is in the `ComfyUI/models/tagger/(model name)/` folder.
- Check that the extra Python package (onnxruntime) is installed in **the Python that ComfyUI uses** (Chapter 11, section 11-2).

### Tagger is very slow (the GPU is not used)
If ComfyUI's Python has both the CPU package `onnxruntime` and the GPU package `onnxruntime-gpu`, the GPU stops being used.
(Installing other custom nodes can bring in the CPU package.)
Stop ComfyUI, then in ComfyUI's Python run `pip uninstall -y onnxruntime onnxruntime-gpu` followed by `pip install onnxruntime-gpu`, and restart ComfyUI (DirectML is not supported).

### A tab is missing
In the Settings tab, open **Tabs** and check that the box for that tab is on (Chapter 11, section 11-5). **Reset to default** shows all tabs in the original order.
The Game tab appears only when the game pack is installed.

### PSD-related features give an error
An extra Python package (psd-tools) is needed.
Run the installation command shown in the error message in the Python that ComfyUI uses, then restart ComfyUI.

### Semantic search (Gallery) does not work well
| Symptom | Cause | What to do |
| --- | --- | --- |
| "Cannot reach Ollama" is shown | Ollama is not running, or the Ollama URL is wrong | Start Ollama (it is needed while indexing and searching). Check the Ollama URL on the gear button's Model tab |
| "The Ollama model is not downloaded" is shown | EmbeddingGemma 2 has not been downloaded | Run `ollama pull embeddinggemma-2:740m` (or `embeddinggemma-2:440m`) |
| Indexing sometimes fails with "connection was forcibly closed" or similar | Security software (such as AdGuard) is intercepting Ollama's traffic | Exclude Ollama from filtering. Failed images are processed again by the next "New / changed images only" run |
| Gemini says "GEMINI_API_KEY is not set", or the key is rejected | There is no key in `.env`, or the line starts with `#` | Write `GEMINI_API_KEY=key` in the plugin's `.env` (copy `.env.example`) and restart ComfyUI. `.env` is only read at startup |
| Search or Similar gives no results | The selected folder has no indexed images | Build the index with the gear button. Choose a folder with a green dot. When you change the model or vector dimension, "rebuild all" |

### The TagSpace space cannot be built
| Symptom | Cause | What to do |
| --- | --- | --- |
| "EmbeddingGemma 2 in Ollama is required" is shown | Ollama is not running, or the model is missing | Prepare the same way as for semantic search (table above) |
| "The Gallery semantic index was made with ..." is shown | The Gallery index was made with Gemini | Choose EmbeddingGemma 2 in the Gallery's semantic settings and rebuild all |
| Building takes a very long time | The first build reads image prompts and prepares new tags | Later builds are faster. When using Tagger fill, check that Tagger runs on the GPU ("Tagger is very slow" above) |

### A partner API (Nano Banana) says authentication failed
The cause is a missing Comfy API key in `.env`. Write `COMFY_API_KEY=your key` (issued at platform.comfy.org) in the plugin's `.env` and restart ComfyUI (Chapter 5, section 5-8).
`.env` is read only at startup.

### The Game tab is missing, or a game does not work
| Symptom | Cause | What to do |
| --- | --- | --- |
| There is no Game tab | The game pack (ComfyUI-WFS-Games) is not installed, or ComfyUI was not restarted after installing it | Install it as in Chapter 11, section 11-8, and restart ComfyUI. Workflow Studio v0.10.0 or later is needed |
| Keys do not move the game | The keyboard is not on the game screen | Click the game screen once |
| "No workflow is selected in the Game settings." is shown | The Workflow in the Settings tab is empty | Choose one under **Workflow** in the Settings tab (Chapter 11, section 11-8, Preparation 2) |
| "The workflow has no positive prompt node." is shown | No node to write the prompt into was found in the chosen workflow | Choose a text-to-image workflow |
| A card shows an error and no image | The workflow's Checkpoint is not on your computer | Change it to your own model in GenerateUI, save it, and choose that workflow (Chapter 11, section 11-8, Preparation 2) |
| A game still behaves the old way after an update | The browser remembers old files | Reload the page with **Ctrl+F5** |

### Studio tools in the chat do not work well (v0.11.0+)
| Symptom | Cause | What to do |
| --- | --- | --- |
| It says the model "does not support tools" | The chosen model does not support tool calling | Choose one that does (Chapter 10, 10-10), or turn off **Studio tools** and **Allow image generation** |
| "Studio tools are unavailable" is shown | ComfyUI was not restarted after updating Workflow Studio | Restart ComfyUI |
| "The model's tool call was cut off" is shown | Max tokens in the AI TOOL settings is too small | Raise it, or set it to 0 (unlimited) |
| It answers without using a tool, or asks back | The model is small, or the request is vague | Ask clearly, for example "search my workflows". Try another model |
| It cannot find images by what they show | The Gallery has no semantic search index | Build the index in the Gallery tab (Chapter 8) |

### An AI agent cannot connect to the MCP server
| Symptom | Cause | Fix |
| --- | --- | --- |
| The connection fails (404) | The MCP server is disabled | Turn on **Enable the MCP server** in the Settings tab (Chapter 11, 11-9) |
| Authentication error (401) | Wrong token, or the token was regenerated | Copy the setup example again with **Copy (with token)** in the Settings tab and update the client |
| Refused (403) | The request came from a web page on another site (Origin check) | It cannot be used from pages in a browser. Connect from a client such as Claude Code |
| Tools such as deleting a workflow are missing | **Allow write tools** is off, or the client remembers the previous tool list | Turn it on, then reconnect from the client (in Claude Code, start a new session) |
| stdio shows "Cannot reach Workflow Studio" | ComfyUI is not running, or the port in `--url` is wrong | Start ComfyUI and use the same URL as the **Endpoint URL** in the Settings tab |
| A stdio client fails to start the server | `python` is not on the PATH | Write the full path to ComfyUI's Python in `command` |

### Workflow Studio does not open and shows "Host name not allowed"
You are opening it by a computer name, such as `http://my-pc:8188/wfm` (v0.15.2 and later).
Open it via localhost or an IP address, or write `WFS_ALLOWED_HOSTS=my-pc` in `.env` and restart ComfyUI (Chapter 10, section 10-4).

### You cannot get past the confirmation code window
| Symptom | What to do |
| --- | --- |
| `owner_code.txt` is not there | Press **Write the file again**. The file is on the **computer running ComfyUI**, not on the computer whose browser you are using |
| "The code is wrong or has expired" appears | The code is valid for 5 minutes and can be used only once. Write the file again and enter the new code |
| You are asked again although you entered it before | You are using another browser or a private window, the address differs from before (localhost or an IP address, for example), or 180 days have passed. Enter it again |
| "The code could not be saved" appears | The plugin folder cannot be written to. Check the write permission of the folder |

### ComfyUI freezes (no tab responds)
On Windows, ComfyUI can stop responding (generation included), for example after switching a Models tab list with many preview images.
In the Settings tab, under **Windows Stability (Event Loop)**, turn on **Use the Selector event loop on Windows (restart required)** and restart ComfyUI.

### Part of a Gallery image looks broken, as if mixed with another image
With the **Selector event loop** above turned on, up to v0.9.1 part of an image received by the Gallery preview or Download could be corrupted
(the file in the output folder itself is fine). This is fixed in v0.9.2.
After updating Workflow Studio, broken images may remain in the browser cache, so reload with **Ctrl + F5**.

### Images do not appear in the Gallery
- From v0.12.9, new images join the list automatically. If they do not appear, press **Refresh** in the Gallery.
- Check that the "Gallery Output Folder" in the Settings tab matches where ComfyUI saves images.

### Models or prompts are missing from the metadata
- v0.13.0 added support for newer models and partner API nodes. Update Workflow Studio first, then reload with **Ctrl + F5**.
- Nothing can be read from images whose information was removed, for example by a posting site.
- What cannot be read is listed under "what cannot be read" in Chapter 8, section 8-2.

---

## 12-6 If it is still not solved

### Look at Workflow Studio's Help
The **Help** tab of Workflow Studio also has troubleshooting information.
It may include information added after this book was published.

### Ask or report on GitHub
Problems that are not solved can be reported in **Issues** on Workflow Studio's GitHub repository.
When reporting, attaching the following information makes the cause easier to find.

- The Workflow Studio version
- The ComfyUI version and how it was installed (portable version, Desktop version, Stability Matrix and so on)
- On which screen, what you did, and what happened
- The error message shown on the black screen (console) where ComfyUI was started
- The red error message shown in the "Console" of the browser's developer tools (F12 key)

> **Caution**
> When pasting error messages, check that they do not contain personal information such as your computer's user name.

> **Summary of this chapter**
> - When in trouble, first try "reload", "Refresh buttons" and "restarting ComfyUI"
> - Red nodes mean missing custom nodes. Solve with ComfyUI Manager's Install Missing Custom Nodes
> - When settings are not reflected, check for a forgotten Apply for LoRA and a leftover Batch check
> - For out-of-memory, deal with it by unloading local AI and reviewing the image size
> - When not solved, make use of the Help tab and GitHub Issues
