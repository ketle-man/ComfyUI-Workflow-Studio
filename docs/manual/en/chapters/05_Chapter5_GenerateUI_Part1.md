# Chapter 5 The GenerateUI Tab - Making Images Without Touching Nodes

At last, you generate an image with Workflow Studio.
The **GenerateUI** tab is a screen that picks out, from inside a workflow, the items you change often, such as "prompt", "model" and "size",
and shows them as an input form.
You no longer need to find nodes and follow lines.

In the first half of this chapter (5-1 to 5-4), you use the basic sample imported in Chapter 4 to generate your first image.

> **Before you start**
> - ComfyUI is running
> - At least one Checkpoint model is in ComfyUI's `models/checkpoints` folder
> - You have imported a sample workflow (such as `ws_sdxl_t2i_basic`) in Chapter 4

---

## 5-1 Loading a workflow into GenerateUI

1. Open the **Workflow** tab.
2. **Click** the workflow you want to use (for example `ws_sdxl_t2i_basic`) to select it.
3. In the side panel's **GenerateUI Check** (Chapter 4, section 4-7), confirm that "Convert" shows a check mark.
4. Press **"Load in GenerateUI"** on the toolbar.

The screen switches automatically to the **GenerateUI** tab, and the contents of the workflow are loaded.
If the name of the loaded workflow is shown at the top of the screen, it worked.

> **Tip**
> On the GenerateUI screen, button and item names are shown in English.
> This book uses the displayed English names as they are.

---

## 5-2 Reading the GenerateUI screen

The GenerateUI tab is divided into the following main parts.

| No. | Place | Role |
| --- | --- | --- |
| 1 | Top bar | Connection state with ComfyUI, workflow name, various buttons |
| 2 | Subtabs | Switch between Input / Model / Settings / ControlNet / Feeder / Batch / Lab |
| 3 | Editing area (center) | The settings of the chosen subtab |
| 4 | Raw JSON (right side) | Shows the contents of the workflow as JSON (for advanced users) |
| 5 | Generate panel | The Generate button, progress, seed settings, generated results |

### 1. The top bar
| Display / button | Meaning |
| --- | --- |
| Connected / Disconnected | Whether it is connected to ComfyUI. If it is a green **Connected**, you can generate |
| Connect | Reconnects to ComfyUI |
| Refresh Models | Reloads the list of models (press it after adding models to ComfyUI) |
| Reset Workflow | Discards edits and returns to the state right after loading the workflow |
| Workflow name | The workflow currently loaded |

> **Tip**
> When you open the GenerateUI tab, it connects to ComfyUI automatically.
> If it shows **Disconnected**, check that ComfyUI is running and press **Connect**.

### 2. The subtabs
| Subtab | What you set | In this book |
| --- | --- | --- |
| Input | Prompts, input images | 5-3 |
| Model | Models such as Checkpoint, VAE and LoRA | 5-3 |
| Settings | Seed, step count, sampler, image size and so on | 5-4 |
| ControlNet | Generate following the pose or outlines of an image (v0.14.0 and later) | 5-12 |
| Feeder | Process images in a folder in order | 5-6 |
| Batch | Generate in bulk while changing conditions | 5-5 |
| Lab | Experimental I2I batch generation (advanced) | 5-7 |

At first, it is enough to learn just the three: **Input, Model and Settings**.

### 4. Raw JSON
To the right of Input, Model and Settings, the contents of the workflow are shown in JSON format.
When you change values in the form, they are reflected here too.
Until you are used to it, treat this as "view only".

The Raw JSON starts folded into a thin strip at the right edge, which gives the fields on the left more room (v0.12.1 and later on the Input subtab, v0.15.0 and later on Model and Settings).
The **<<** button on the strip opens it, and the **>>** button at the top of the Raw JSON folds it again. The three subtabs share the same open or folded state, and it is remembered.

---

## 5-3 Generating your first image

Now, to generate. At minimum, you check and set these three things.

1. Which model to draw with (Model)
2. What to draw (Input)
3. Generate (Generate)

### Step 1: Choose a model (Model)
1. Open the **Model** subtab.
2. In the **Checkpoint** field, choose a model you have.
   If the list is long, typing characters in the box above the field narrows it down. Press Enter to pick the first match.

The model you choose is written to the workflow right away (v0.12.0+).

> **Tip: when a model cannot be found**
> The model saved in a workflow may not be on your computer.
> You will almost always run into this when using distributed workflows. It is signaled in one of two ways.
> - The field shows "(model name) (not found)" with a warning mark
> - When loading, a message says "Model files not found, replaced with unrelated ones: (original name) -> (replacement)"
>   (in this case it has been replaced automatically, for example with the first model in the list you have)
>
> From v0.12.4, the message covers not only Checkpoints but also LoRA, VAE, text encoder, ControlNet and other model files.
>
> From v0.8.7, if you have exactly one model with the same file name that differs only in its folder, it is replaced with that model instead of the first one.
> (Official templates often save model names without a folder, and the old behavior could swap in an unrelated model.)
>
> In either case, choose the model you want to use from the list.
> If choosing again each time is a nuisance, the **Default Checkpoint** in the Settings tab (Chapter 11) is handy.

> **Tip: models for features that are off (v0.12.8 and later)**
> Some official ComfyUI templates have switches for features such as speed-up or upscaling.
> Before, generation could fail when the model for a feature was missing, even if that feature was off.
> From v0.12.8, you can generate without the models of features that are off. If "(not found)" still shows for such a model, you can leave it as it is.
> To turn the feature on, get the model first.

> **Tip: changes are applied automatically (v0.12.0+)**
> Models and Settings values (5-4) are written to the workflow as soon as you change them. You don't need to press **Apply**.
> Up to v0.11.0, the image was generated with the old values unless you pressed Apply. If you use an older version, press Apply or update Workflow Studio.

> **Caution: LoRA still needs Apply**
> Only the LoRA fields still take effect when you press **Apply**.
> This is because Apply for LoRA may also rewrite the prompt text, not just the workflow.

> **Caution: when you edit the Raw JSON yourself**
> If you edit the Raw JSON on the right by hand, press the Raw JSON's **Apply** first.
> If you change another field without pressing it, your edits are lost.

> **Tip**
> Item names shown in bright green are items for which the loaded workflow contains a node for that model.
> Items that are not green have no effect on this workflow even if you change them.

### Step 2: Write a prompt (Input)
1. Open the **Input** subtab.
   The prompt area (Prompt) is on the left and the input image area (Image) is on the right (v0.8.12 and later; before that you switched between Prompt and Image).
   When the screen is narrow, the Image area moves below the prompts.
2. In the **Positive Prompt** field, enter in English what you want drawn.

   ```
   a cute cat sitting on a windowsill, sunlight, soft colors, high quality
   ```

3. If needed, enter in the **Negative Prompt** field what you do not want drawn.

   ```
   low quality, blurry, bad anatomy
   ```

> **Tip**
> The prompt is reflected automatically when you press Generate.
> To check it in the Raw JSON (right side) first, press **Apply** and it is reflected on the spot.

> **Tip**
> Pressing the **reset arrow** button next to Apply returns the contents of the field to the value currently reflected in the workflow.
> Handy when an edit went wrong.

> **Tip**
> If you are not good at English, the AI translation features introduced in Chapters 7 and 10 let you turn a prompt you thought up in your own language into English.

### Step 3: Generate (Generate)
1. Press the **Generate** button in the generate panel on the screen.
2. A bar showing progress extends, and a percentage is displayed.
3. When "Done" is shown, the generated image appears in the generate panel.

Congratulations. You have completed your first image with Workflow Studio.

A generated image is saved in ComfyUI's `output` folder, just as when generated in ComfyUI.
To look at it again later, you can browse it in the **Gallery** tab (Chapter 8).

> **Tip: when you want to stop partway**
> During generation, a **Stop** button appears next to the Generate button. Pressing it interrupts generation.

> **Tip: Apply and Generate at once**
> **Click Apply while holding the Alt key** to reflect the values and generate in one go.
> Once you are used to it, you can try things quickly: rewrite the prompt, then Alt + Apply.

### Saving the workflow you generated with
If you want to use settings changed in GenerateUI again later, press the **Save** button at the right end of the subtabs.
If you save it with a name, it is added as a new workflow in the Workflow tab.

---

## 5-4 What seed, sampler and step count mean

Once the first image is out, next look at the **Settings** subtab, where settings that decide how the result turns out are found.

The Settings tab is divided into three columns.

- **KSampler (left)** - settings for how the image is drawn
- **Latent Image (middle)** - settings for the size and number of images
- **Switches (right, v0.9.6+)** - the on/off settings inside the workflow

In every column, a change is written to the workflow right away (KSampler and Latent Image: v0.12.0+).

### KSampler items
| Item | Meaning | Rule of thumb for beginners |
| --- | --- | --- |
| Seed | The "seed of the random numbers" the image grows from. With the same settings and the same seed, you get almost the same image | When generating, the seed settings in the generate panel (below) take priority, so think of this as "for checking the seed of the loaded workflow". To use the workflow's seed as it is, set the generate panel's mode to **Workflow** |
| Steps | How many times to repeat the drawing. More is more careful but takes longer | 20 to 30 |
| CFG | How faithfully to follow the prompt. Too high and colors and shapes tend to break down | About 5 to 8 for SDXL |
| Sampler | The drawing algorithm | `euler`, `dpmpp_2m` and so on |
| Scheduler | How the drawing amount is distributed across steps | `normal`, `karras` and so on |
| Denoise | How much to redraw the original image. 1.0 when making from text | 1.0 (0.4 to 0.7 and so on when making from an image) |

> **Tip**
> The suggested values differ by model. The model's distribution page (Civitai and so on) often lists recommended values, so check it.
> If unsure, using the values the sample workflow starts with is fine.

### Latent Image items
| Item | Meaning | Rule of thumb |
| --- | --- | --- |
| Width | Horizontal size of the image (pixels) | Around 1024 for SDXL, around 512 for SD1.5 |
| Height | Vertical size of the image (pixels) | Same as above |
| Batch Size | How many images to make in one generation | 1 to 4 (more uses more memory) |

> **Caution**
> If you stray far from the size the model learned, people tend to come out doubled or the composition falls apart.
> Even when you want portrait or landscape, adjust so the total pixel count stays about the same (for example 832x1216 for SDXL).

### Switches items (v0.9.6+)
The "on/off" settings inside the workflow are listed with their node name and item name.
Clicking a checkbox switches it right away. **You don't need to press Apply**. The new value also shows up in the Raw JSON on the right at once.

Two kinds of items are listed:

- Items whose value is true/false - for example the switch that turns the prompt enhancer (PE) on and off, "Boolean" nodes, and TextGenerate's thinking
- On/off items with only two choices - enable/disable, on/off, yes/no and so on. For example KSamplerAdvanced's add_noise and DWPreprocessor's detect_hand (whether to detect hands)

The right end of each row shows the current value (true/false, enable/disable and so on).
Hover over a row to see the node's number and type.

> **Tip**
> Items wired from another node are not listed. Instead, the source node they are wired from (for example a Boolean node named "Enable PE?") is listed, so switch that one.
> In workflows where nodes have no names, the node type name (such as ComfySwitchNode) is shown.
> If the workflow has no on/off items at all, "No true/false settings in this workflow" is shown.

### Managing the seed (generate panel)
The seed is managed with the **Seed** field in the generate panel and the pull-down below it.

| Mode | What it does | When to use it |
| --- | --- | --- |
| Random | Generates with a random seed every time | When you want to try various pictures |
| Fixed | Fixes it to the value in the Seed field | When you want to keep a picture you like and change only the prompt to compare |
| Increment | Increases the seed by 1 each time you generate | When you want to make slightly different pictures in sequence |
| Decrement | Decreases the seed by 1 each time you generate | The reverse of Increment |
| Workflow | Uses the seed in the workflow as it is, without overriding it | When you want to reproduce, with the original seed, an image loaded from the Gallery or a distributed workflow |

When generation finishes, the Seed field shows **the seed value actually used**.

> **Tip: Workflow mode (v0.8.3 and later)**
> If you set the mode to **Workflow**, it generates with the loaded workflow's own seed, not the Seed field's value or a random one.
> Even after trying several images with Random, it returns to the workflow's original seed (the value at the time of loading) when generating.
> If no seed input can be found in the workflow, the value in the Seed field is used (random if it is -1).
> If you press it twice in a row with the same seed and the same settings, ComfyUI reuses the already computed result, so no new image is added (this is not a malfunction).

### The flow of "growing" a picture you like
Using the seed, you can improve a picture you like a little at a time.

1. Generate several with **Random** and look for a composition you like
2. When a picture you like appears, switch the mode to **Fixed** (the Seed field already holds that picture's seed)
3. Add words to the prompt or change Steps, and compare the differences

Fixing the seed makes it easy to see "what you changed, and how it changed".
This is the shortest path to getting used to image generation.

> **Summary of this chapter (first half)**
> - Select in the Workflow tab and press "Load in GenerateUI" to edit in GenerateUI
> - The basics are the three subtabs Input (prompt), Model (model) and Settings (detailed settings)
> - Model and Settings values are applied as soon as you change them (v0.12.0+). **Apply** is needed only for LoRA and after editing the Raw JSON by hand
> - Generate to produce. Alt + Apply reflects and generates in one go
> - If you set the seed to Fixed, you can keep a picture you like and compare by changing conditions. To use the workflow's seed as it is, use Workflow
