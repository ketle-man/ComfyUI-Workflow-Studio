# Getting Started with ComfyUI Workflow Studio

Don't Be Afraid of Nodes - Generate Images More Easily and Keep Them Organized

- Covers: Workflow Studio v0.15.5
- Author: ketle-man
- (c) 2026 ketle-man

This is the **text-only edition** (without screenshots) of the Kindle book.
Chapter files are in the `chapters/` folder; the whole book in one file is `Workflow_Studio_Manual_v0.15.5_en.md`.
Screen examples are omitted, so please use the book together with Workflow Studio's Help tab.

---

# Introduction

"I installed ComfyUI, but the node screen made me freeze."
"I downloaded so many workflows from the web that I can't tell which is which."
"I want to reuse the settings of an image that turned out well, but I can't find them."

This book is for people like that. It is an introduction to **ComfyUI-Workflow-Studio** (Workflow Studio from here on).

---

## Why is ComfyUI hard?

ComfyUI is one of the most flexible image-generation AI tools available today.
When a new model or technique is announced, ComfyUI is usually the first place you can use it.
Even so, many people stumble at the very first step. The reason is that ComfyUI is built on **a completely different way of thinking from ordinary applications**.

### How it differs from ordinary applications
| | Ordinary application | ComfyUI |
| --- | --- | --- |
| Screen | A fixed screen designed by the developer | You assemble it yourself by connecting nodes (boxes) with lines |
| Usage | Press buttons and menus and it works | You must know which nodes to connect, and how |
| Adding features | Wait for an update | You add custom nodes made by other people yourself |
| Where settings live | Collected in a settings screen | Scattered across many nodes inside the workflow |

An ordinary application is like a "finished appliance". Switch it on and you can use it right away, the way it was designed.
ComfyUI, on the other hand, is "a kit you build from parts".
If you know how to build, you can make anything. If you don't, you can make nothing.

### Freedom, and its side effects
The greatest appeal of ComfyUI is this **freedom to customize**.
You can combine custom nodes made by developers around the world to build your own flow of processing (a workflow).
Advanced workflows made by experienced users are published all over the web, and you can try them right after downloading.

But freedom has side effects too.

- **Workflows pile up** - as you keep downloading things to try, you lose track of which is which
- **You don't know where to touch** - in a large workflow made by someone else, even changing just the prompt means hunting for the right node
- **Your materials get scattered** - models, LoRAs, prompts and generated images end up in separate places, with no tool to manage them
- **Trial and error takes effort** - even to compare a few conditions, you must rewrite node values by hand every time

ComfyUI is excellent as a tool for "building", but
it offers almost nothing for "organizing", "reusing" and "trying things quickly".
Workflow Studio was made to fill that gap.

---

## What makes Workflow Studio different

### 1. Why a dedicated screen (SPA)? - separating "building" from "using"
Workflow Studio is an **independent, dedicated screen** (an SPA: single-page application) that you open from the **W** button in ComfyUI's top menu.

Building a workflow is best done by trial and error on ComfyUI's node screen.
Workflow Studio was created as a screen for **putting the workflows you have built to quick use**.

For that reason, Workflow Studio thinks of a workflow as three stages, **input, processing and output**, and is designed as follows.

| Stage | Design idea |
| --- | --- |
| Input | Make it easy to enter prompts and images |
| Processing | Keep changing values down to the fewest possible operations |
| Output | Make generated data easy to manage |

Underlying the design is the **5S** way of thinking (sort, set in order, shine, standardize, sustain) used in manufacturing.
The aim is to keep what you need in a state where you can take it out and use it, when you need it, right away.

The thing that connects the two screens, ComfyUI's node screen and Workflow Studio, is the **WS Library**, which opens beside the node screen.
Together with the supporting features, it makes moving between the two screens smooth.

### 2. Management - everything scattered, in one place
| What you can manage | What you can do |
| --- | --- |
| Workflows | Thumbnail list, sorting by badges and groups, search, a pre-check of whether a workflow will work in GenerateUI |
| Models and LoRAs | Lists by type, automatic retrieval of Civitai information (trigger words, sample images) |
| Prompts | Save and sort as presets, wildcards, styles |
| Generated images and audio | Browsing folder by folder, search by prompt or by "meaning", reading and reproducing embedded settings (audio files are supported too) |

### 3. Efficiency - try things quickly without touching nodes
- **GenerateUI tab** - automatically picks out, from inside a workflow, the items you change often (prompt, model, size and so on) and turns them into an input form. Even large workflows made by others can be used without hunting for nodes
- **Batch generation** - automatically runs your trial and error in bulk: "try all my models", "try prompts one after another", "compare samplers"
- **Feeder and Lab** - more advanced automation, such as processing many images in order, or switching several conditions step by step

### 4. Support features - help before and after generation
- **Image Edit** - simple layer-based editing, and redrawing parts with a mask (inpainting)
- **Local AI integration** - translating prompts from Japanese, creating prompts and tags from images
- **Tagger and Video** - automatic tag generation from images, and video generation with simple editing
- **TagSpace** - lays out your own prompts, tags and generated images in a 3D space by closeness of meaning, so you can browse it and pick tags
- **Game** (experimental) - play the mini games of a separate pack, and an image of the heroine is generated each time you clear a stage (13 games in game pack v0.9.0)

---

## A custom node that is worth installing

For the following reasons, Workflow Studio is a custom node that is **"worth installing just in case"** for everyone who uses ComfyUI.

- **It is free, and you can install it right away from ComfyUI Manager**
- **The basic features need no extra preparation** - everything required is already included with ComfyUI. Extras such as AI and image editing can be prepared when you want to use them
- **You don't have to change how you work now** - workflows use ComfyUI's own save folder as it is. You can keep working on the node screen as before
- **It gets more useful the more you use it** - start with just browsing a list of workflows or checking the settings of generated images, then widen your use to GenerateUI and batch generation as you get used to it

It keeps ComfyUI's "freedom" and adds "clarity" and "ease". That is Workflow Studio.

## What you will learn in this book

- Installing Workflow Studio and how to read its screens
- Organizing the workflows you already have, with thumbnails
- Generating your first image without touching the node screen
- Managing models, LoRAs and prompts so you can reuse settings that worked
- Reading the settings used from a generated image and reproducing them
- Translating prompts and reading images with local AI
- Common problems and how to fix them

## What this book does not cover

- How to install ComfyUI itself
  (the explanation starts from the point where ComfyUI is already installed and can be launched)
- How to build a workflow from scratch by assembling nodes
- Detailed explanations of how image-generation AI works, or of model training (such as how to make a LoRA)

---

## Who this book is for

- People who have just installed ComfyUI, or who want to start using it seriously
- People who find the node screen hard and want to generate images more easily
- People who are struggling to organize growing numbers of workflows, models and prompts

It is written so that you can follow it if you know basic computer operations (copying files, opening folders, using a browser).

---

## Version and environment covered

- **Workflow Studio**: v0.15.5 (game pack ComfyUI-WFS-Games for the Game tab: v0.9.0)
- **ComfyUI**: the latest version at the time of writing
- **OS**: Windows (screen examples are from Windows)

Workflow Studio is under active development, so
depending on the version, the look of the screens and the positions of buttons may differ from this book.
For features that have changed significantly, also check Workflow Studio's **Help** tab and the release notes on GitHub.

---

## Notation used in this book

| Notation | Meaning |
| --- | --- |
| **Bold** | Button names and item names shown on screen |
| "GenerateUI" | The name as shown on screen |
| `ComfyUI/models/` | The location of a folder or file. For how to read this for your environment, see Chapter 2, section 2-6 |
| `Ctrl + Z` | A keyboard operation. "+" means pressing the keys at the same time |

> **Tip**
> Information that is handy to know.

> **Caution**
> Information to be careful about, because getting it wrong can lose data or stop things from working.

### About the display language
Workflow Studio supports English, Japanese and Chinese. This English edition explains things using the **English display**.
You can change the display language in the Settings tab (Chapter 2, section 2-5).

---

## How to read this book

If you are new, read **Chapters 1 to 5** in order and try things by hand.
Once you have generated your first image in Chapter 5, you have the basics of Workflow Studio.

From Chapter 6 onward, feel free to read from whichever place you need.
When in trouble, use the troubleshooting in Chapter 12 and the glossary in the appendix.

Now, let's start generating images with Workflow Studio, more easily and more enjoyably.

---

# Chapter 1 Basics of ComfyUI and Workflow Studio

This chapter sorts out the ideas and terms worth knowing before you start operating anything.
You don't need to read it at the computer. Read it casually on your commute or in spare moments.

---

## 1-1 What is ComfyUI?

ComfyUI is free software for running image-generation AI on your own computer.
It supports many image-generation models, such as Stable Diffusion and FLUX.

The biggest feature of ComfyUI is that **you build the flow of processing by connecting "boxes" with "lines"**.

"A box that loads the model" -> "a box that takes the prompt" -> "a box that makes the image" -> "a box that saves it"...
When you connect boxes with lines like this, processing happens in that order.

This approach has big advantages.

- Everything about the processing is visible, so you can fine-tune it
- Even when a new technique appears, you can try it just by adding a box
- You can save a flow you have built and reuse it as many times as you like

On the other hand, for someone touching it for the first time, it is also a screen where "you don't know where to touch".
**Workflow Studio**, introduced in this book, is exactly a tool for softening that "hard-to-understand" quality.

---

## 1-2 Five terms to remember

The minimum set of terms worth knowing for using ComfyUI is these five.

### 1. Node
The "boxes" arranged on the screen.
One node handles one job, for example "load a model" or "save an image".
A node has entrances (inputs) and exits (outputs), and passes data along through connecting lines.

### 2. Workflow
The "whole flow of processing" made by connecting nodes with lines.
To use a cooking analogy, nodes are tasks such as "chop" and "stir-fry", and the workflow is the "recipe".
A workflow can be saved as a file in a format called JSON.

> **Tip**
> Images made in ComfyUI usually have the workflow information embedded in them.
> If you drag such an image onto the ComfyUI screen, you can recall the same workflow.

### 3. Model
The file that acts as the "AI brain" that makes images. They are typically large, from a few GB to tens of GB.
The main kinds are as follows (Chapter 6 explains them in detail).

| Kind | In a phrase |
| --- | --- |
| Checkpoint | The model that forms the core of image generation |
| LoRA | A small add-on model that teaches an art style or a character |
| VAE | The model in charge of finishing the colors and fine details of an image |

### 4. Prompt
The text that tells the AI "what kind of image you want". It is what people call a "spell".
There are two kinds: the **positive prompt**, where you write what you want drawn, and
the **negative prompt**, where you write what you do not want drawn.

### 5. Queue
The "reservation list for generation".
In ComfyUI, pressing the generate button first puts a reservation in the queue, and the reservations are processed in order.
If you reserve many images, they are generated in bulk while you are away from your seat.

---

## 1-3 Where beginners get stuck in ComfyUI

You installed ComfyUI, but have you stopped at any of these points?

1. **Workflows pile up and you can't tell which is which**
   As you keep saving workflows you found online, file names alone stop being enough to tell them apart.

2. **Hunting for values on the node screen every time is tiring**
   You only want to change the prompt or seed value, yet you have to find the right node inside a large workflow.

3. **Models and prompts are managed in a scattered way**
   It is easy to lose track of where you put which model, or what prompt worked last time.

4. **You can't reproduce the settings of an image you made before**
   Even when you wonder "which settings made that image?", you may not know how to look it up.

None of these is really a lack of ComfyUI features. The cause is **a lack of "organization" and of an "entrance"**.

---

## 1-4 What Workflow Studio can do

Workflow Studio is an **extension (a custom node)** that you add to ComfyUI.
It adds "a dedicated screen for management and generation" inside ComfyUI.

Workflow Studio answers the four sticking points above as follows.

| Sticking point | Workflow Studio's solution | Chapter |
| --- | --- | --- |
| Can't tell workflows apart | A thumbnail list, badges and groups, search | Chapter 4 |
| Hunting for values on the node screen is tiring | The GenerateUI tab shows only the items you need as a form | Chapter 5 |
| Models and prompts are scattered | Managed together in the Models tab and the Prompt tab | Chapters 6 and 7 |
| Can't reproduce settings | Check an image's metadata in the Gallery and send it to the canvas | Chapter 8 |

In addition, a side panel called the **WS Library** is added beside ComfyUI's node screen,
letting you place models and prompts onto the node screen by drag and drop (Chapter 9).

If you prepare AI that runs locally (such as Ollama or LM Studio),
you can also use AI support such as prompt translation and tag generation from images (Chapter 10).

> **Tip**
> Workflow Studio is not software that replaces ComfyUI.
> It is ComfyUI that makes the images; Workflow Studio plays the role of its "control panel" and "storage shelf".
> For that reason, it cannot be used unless ComfyUI is running.

### The screens can be used in your language
Workflow Studio supports English, Japanese and Chinese.
This edition explains things using the English display.

---

## 1-5 How this book proceeds

This book is meant to be read in the following order.

1. **Prepare** (Chapters 2 and 3)
   Install it and learn how to read the screens.

2. **Organize** (Chapter 4)
   Make the workflows you already have viewable as a list.

3. **Create** (Chapter 5)
   Generate your first image without touching the node screen.
   If you read this far, you can use the basics of Workflow Studio.

4. **Collect and review** (Chapters 6 to 8)
   Manage models, prompts and generated images, and reuse settings that worked.

5. **Expand** (Chapters 9 to 11)
   Bring in handy features such as the side panel and AI support, as you need them.

When in trouble, see the troubleshooting in Chapter 12 and the glossary in the appendix.

> **Summary of this chapter**
> - ComfyUI is software that makes images with a workflow of connected nodes (boxes)
> - The five terms to remember are "node", "workflow", "model", "prompt" and "queue"
> - Workflow Studio is an extension that adds a "storage shelf" and an "easy control panel" to ComfyUI
> - First, aim for the "first image" in Chapter 5

---

# Chapter 2 Installation and Launch

In this chapter we add Workflow Studio to ComfyUI and go as far as opening its screen for the first time.
It assumes that ComfyUI itself is already installed and can be launched.

---

## 2-1 What you need

### Required
| What you need | Description |
| --- | --- |
| ComfyUI | A recent version is fine. Because it uses a feature that places buttons in the top menu, a fairly new version (frontend v1.33.9 or later) is recommended |
| Python 3.10 or later | The one bundled with ComfyUI is fine |
| A web browser | Such as Chrome or Edge: the browser in which you open the ComfyUI screen |

The basic features of Workflow Studio work with no extra preparation as long as ComfyUI is running.

### Later, as needed
The following are needed only when you use particular features. You can ignore them at first.

- **Ollama, LM Studio and similar** - AI support features such as prompt translation and AI chat (Chapter 10).
  **Ollama** is also needed for local semantic search in the Gallery (Chapter 8) and for the TagSpace tab (Chapter 11)
- **Eagle** - a feature that automatically saves generated images to the image-management software Eagle (Chapter 8)
- **Extra Python packages** - Tagger (tag generation from images), PSD export and the like (Chapter 11)

> **Tip**
> It is not the case that "you can't use it unless you have everything".
> Start by installing only the main part, and add things when features you want to use come up.

---

## 2-2 Install with ComfyUI Manager (recommended)

**ComfyUI Manager** is a management tool that lets you search for and install custom nodes (extensions) from the screen.
Recent versions of ComfyUI often include it from the start, and it is the easiest method.

1. Start ComfyUI and open its screen in the browser.
2. Click the **"Manager"** button in the top menu.

3. Click **"Custom Nodes Manager"**.
4. Type **`Workflow Studio`** in the search box.
5. Click **"Install"** on **ComfyUI-Workflow-Studio** in the list.

6. When the installation finishes, **restart ComfyUI** following the on-screen guidance.

> **Caution**
> ComfyUI loads extensions only once, when it starts.
> Always restart ComfyUI after installing. Reloading the browser alone will not take effect.

---

## 2-3 Install manually (git clone)

If ComfyUI Manager is not available, or if you are comfortable with Git, you can also install manually.
You use a screen where you type commands (on Windows, "Command Prompt" or "Terminal").

1. Move to the **`custom_nodes`** folder inside the ComfyUI folder.

   ```
   cd ComfyUI/custom_nodes
   ```

2. Type the following command to download Workflow Studio.

   ```
   git clone https://github.com/ketle-man/ComfyUI-Workflow-Studio.git
   ```

3. If a **`ComfyUI-Workflow-Studio`** folder now exists inside `custom_nodes`, it worked.
4. Restart ComfyUI.

> **Tip**
> If the `git` command is not available, you first need to install Git (for example Git for Windows).
> If you are unsure, the ComfyUI Manager method in 2-2 is recommended.

---

## 2-4 Launching

### Open it from the W button
When you restart ComfyUI, a **"W"** button has been added to the menu at the top of the screen.
This is the button that opens Workflow Studio.

- **Click** - Workflow Studio opens in a new tab.
- **Shift + click** - It opens in a new window. Handy when you want to use it side by side with the ComfyUI screen.

A **camera button** has also been added near the W button.
It is the button for saving a workflow screen as a thumbnail (you use it in Chapter 4).

### How addresses and port numbers work
When you press the W button, the address of Workflow Studio appears in the browser's address bar.
Knowing how to read this address lets you open it directly from a bookmark and track down causes when something goes wrong.

The address is made of the following three parts.

| Part | Example | Meaning |
| --- | --- | --- |
| Host | `127.0.0.1` | Which computer to connect to. `127.0.0.1` (or `localhost`) is a special address meaning "this computer" |
| Port number | `8188` | Which piece of software on that computer to connect to |
| Path | `/wfm` | Which page inside that software to open |

Joining these three in the form "`host:port-number/path`" gives the address of Workflow Studio.

#### What is a port number?
Many pieces of software on one computer communicate at the same time.
The **port number** is what is used to distinguish which software a communication is meant for.

To use an apartment building as an analogy, the host (`127.0.0.1`) is the "address of the building" and the port number is the "room number".
Even in the same building, if you get the room number wrong, you will not reach the person you want.

ComfyUI listens on a port number decided when it starts.
Commonly used numbers are as follows.

| Kind of ComfyUI / how it was started | Commonly used port number |
| --- | --- |
| Portable version or manual install (default settings) | 8188 |
| ComfyUI Desktop (the desktop app version) | 8000 |
| When the `--port` startup option is given | The number you specified |

If you use a launcher such as Stability Matrix, the number may also change depending on the launcher's settings.

#### Checking your own port number
The most reliable way is to **look at the address bar of the browser in which you have ComfyUI open right now**.
The number after `127.0.0.1:` or `localhost:` is the port number.

The black screen (console) shown when you start ComfyUI also displays a line such as
`To see the GUI go to: http://127.0.0.1:XXXX`.

#### Opening it by typing the address directly
If you know the port number, you can open Workflow Studio without the W button.
Just add **`/wfm`** to the end of ComfyUI's address.

- ComfyUI is open at `127.0.0.1:8188` -> Workflow Studio is at `127.0.0.1:8188/wfm`
- ComfyUI is open at `127.0.0.1:8000` -> Workflow Studio is at `127.0.0.1:8000/wfm`

If you use it often, bookmarking this address is handy.

> **Caution**
> When you open it from a bookmark, "Send to Canvas", which sends a workflow directly to ComfyUI's canvas, cannot be used.
> Instead, that workflow appears in ComfyUI's side panel (the WS Library), and you drag it onto the canvas yourself (Chapters 4 and 9).
> If you use it while going back and forth with the ComfyUI screen, opening it from the W button is recommended.

> **Tip**
> Workflow Studio runs as a part of ComfyUI, so it uses the same port number as ComfyUI.
> There is no port number dedicated to Workflow Studio.

---

## 2-5 Changing the display language

Workflow Studio is displayed in **English** at first. You can switch it to Japanese or Chinese as follows.

1. Open **"Settings"** from the tabs at the top.
2. In the **"UI Language"** field, choose the language you want.

3. After a notice that the language was changed, the page reloads automatically and switches to the new display language.

If you switch to Japanese, the tab names change as follows (some stay in English).

| English display | Japanese display |
| --- | --- |
| Workflow | ワークフロー |
| GenerateUI | 生成UI |
| Gallery | ギャラリー |
| Prompt | プロンプト |
| Models | モデル |
| Nodes | ノード |
| Settings | 設定 |
| Help | ヘルプ |
| AI TOOL / Tagger / Image Edit / Video | (stay in English) |

> **Tip**
> The language setting is saved **per browser** you use.
> If you open it from another browser or another computer, set it again.

The **"Summary Language"** field in the same place is the language used when AI creates descriptions of workflows (Chapter 10). You do not need to change it for now.

---

## 2-6 Folder locations in each environment

There are several ways to install ComfyUI. Depending on how it was installed, the folder locations differ slightly.
In this book, folder locations are written in a form **starting from `ComfyUI/`**.
Read it as the "place that corresponds to `ComfyUI/`" in the table below, to match your environment.

### How this book writes it, and where it is in each environment
| Notation in this book | Contents | Portable version | ComfyUI Desktop | Stability Matrix |
| --- | --- | --- | --- | --- |
| `ComfyUI/` | ComfyUI's main folder | `ComfyUI_windows_portable/ComfyUI/` | The folder you chose at install time (by default `ComfyUI` inside "Documents") | `(data folder)/Packages/ComfyUI/` |
| `ComfyUI/custom_nodes/` | Custom nodes (Workflow Studio too) | `ComfyUI/custom_nodes/` | `ComfyUI/custom_nodes/` | `ComfyUI/custom_nodes/` |
| `ComfyUI/models/` | Models | `ComfyUI/models/` | `ComfyUI/models/` | `(data folder)/Models/` (shared by all packages) |
| `ComfyUI/output/` | Generated images | `ComfyUI/output/` | `ComfyUI/output/` | `(data folder)/Images/` |
| `ComfyUI/user/default/workflows/` | Saved workflows | `ComfyUI/user/default/workflows/` | `ComfyUI/user/default/workflows/` | `ComfyUI/user/default/workflows/` |
| ComfyUI's Python | Where extra packages are installed | `ComfyUI_windows_portable/python_embeded/python.exe` | `ComfyUI/.venv/Scripts/python.exe` | `ComfyUI/venv/Scripts/python.exe` |
| Default port number | See 2-4 | 8188 | 8000 | 8188 |

> **Tip**
> `ComfyUI/` in the table refers to the "place that corresponds to `ComfyUI/`" in each environment.
> On Windows, path separators are shown as `\` instead of `/`.

### Portable version
Everything is inside the `ComfyUI_windows_portable` folder created by extracting the downloaded ZIP file.
You launch it with `run_nvidia_gpu.bat` or similar inside the folder.
For **Python**, you use the one inside the `python_embeded` folder dedicated to ComfyUI (Chapter 11, section 11-2).

### ComfyUI Desktop
This is the app version installed with an installer. At first launch, you choose the folder in which to put data.
If you forget where the folder is, you can check it with the app's menu item that opens the folder ("Open Folder" or similar).
The default port number is **8000**, so be careful when typing the address directly (2-4).

### Stability Matrix
This is a launcher that manages several image-generation programs together.
Inside the **data folder** you chose first (for example `StabilityMatrix/Data/`), things are separated as follows.

- **ComfyUI itself** - `Data/Packages/ComfyUI/`
- **Models** - folders by type inside `Data/Models/` (`StableDiffusion` for Checkpoints, `Lora` for LoRAs, and so on). They are shared with other programs
- **Generated images** - inside `Data/Images/`

> **Caution**
> In Stability Matrix, the folders for models and images are **outside ComfyUI's main folder**.
> Where this book says "put it in `ComfyUI/models/checkpoints`", put it in Stability Matrix's shared model folder (such as `Data/Models/StableDiffusion`).
> If images do not appear in the Gallery, check that the "Gallery Output Folder" in the Settings tab points inside `Data/Images/`.

> **Tip**
> Folder names and structure can change with each program's version updates.
> If you cannot find something, also check each program's official documentation.

---

## 2-7 If it does not start properly

### The W button does not appear
- **Did you restart ComfyUI?** Reloading the browser alone does not take effect.
- **Is the install location correct?** Check that the folder exists at `ComfyUI/custom_nodes/ComfyUI-Workflow-Studio`.
  If there is another folder with the same name inside it (a doubled folder), it will not be loaded.
- **Is your ComfyUI version old?** Try updating the main program from ComfyUI Manager or similar.

### The page does not open, or "cannot connect" is shown
- **Is ComfyUI running?** Workflow Studio runs inside ComfyUI, so you cannot open it if you quit ComfyUI.
- **Is the port number right?** Check ComfyUI's port number using the method in 2-4.
  For example, if you use ComfyUI Desktop but type `8188`, it will not connect.

### An error appears in the console at startup
Check whether the black screen shown when you start ComfyUI displays any error about `ComfyUI-Workflow-Studio`.
Noting the content of the error will help with the troubleshooting in Chapter 12, and when asking questions on GitHub.

> **Summary of this chapter**
> - The easy way to install is to search for "Workflow Studio" in ComfyUI Manager
> - Always restart ComfyUI after installing
> - Open it with the "W" button in the top menu (Shift + click for a separate window)
> - The address is "host:port-number/wfm". You can check the port number in the address bar where ComfyUI is open
> - Switch the language in the Settings tab with "UI Language"
> - Folder locations differ by environment (portable version, Desktop, Stability Matrix). Read `ComfyUI/` in this book accordingly

---

# Chapter 3 Reading the Screens

Workflow Studio has many tabs, but you do not need to memorize all of them from the start.
In this chapter you will get a rough idea of "what each tab is for",
and check the roles of the buttons and the side panel added to the ComfyUI side.

---

## 3-1 The tabs and their roles

When you open Workflow Studio, tabs are lined up in a row across the top of the screen.
When the window is too narrow for all of them, turn the mouse wheel over the tab row to move it sideways (v0.12.0+; the side with more tabs is faded).

From the left, there are the following tabs.
It is enough to learn the tabs marked with a star under "Often used" first.

| Tab | What it is for | Often used | Chapter in this book |
| --- | --- | :---: | --- |
| Workflow | Listing and organizing saved workflows | * | Chapter 4 |
| Nodes | Listing nodes and registering favorites | | Chapter 11 |
| Models | Listing and organizing models such as Checkpoints and LoRAs | * | Chapter 6 |
| GenerateUI | Generating images without touching the node screen | * | Chapter 5 |
| ControlNet | Extracting poses, line art, depth and so on from an image and sending them to GenerateUI (v0.15.0 and later) | | Chapter 5 |
| Prompt | Saving and sorting prompts, AI assistance | * | Chapter 7 |
| Gallery | Browsing generated images, checking their settings | * | Chapter 8 |
| Image Edit | Simple image editing, making masks | | Chapter 11 |
| Video | Video generation and video editing | | Chapter 11 |
| Tagger | Automatically generating tags (prompts) from images | | Chapter 11 |
| TagSpace | Showing tags, prompts and generated images in 3D by closeness of meaning, and picking tags | | Chapter 11 |
| Game | Playing mini games and generating images from what you clear (shown only when the game pack is installed) | | Chapter 11 |
| Settings | Language, theme, folders and other settings | | This chapter, Chapter 11 |
| Help | Feature list, shortcuts, troubleshooting | | This chapter |
| AI TOOL | Translation, chat, image analysis and text reading (OCR) with local AI | | Chapter 10 |

### Think of the tabs in three groups: "organize", "create" and "support"
If the number of tabs makes you lose your way, it helps to think of them in these three groups.

- **Organize** - Workflow / Nodes / Models / Prompt / Gallery
  Tabs that list your materials so they are easy to find.
- **Create** - GenerateUI / ControlNet / Image Edit / Video
  Tabs for actually making images and videos, or touching them up.
- **Support** - AI TOOL / Tagger / TagSpace / Settings / Help
  Tabs that help with work in other tabs, or hold overall settings.

The **Game** tab is a special tab for making images while you play. It appears only when the separate game pack is installed (Chapter 11, section 11-8).

> **Tip**
> The tabs are connected to each other.
> For example, you can load a workflow picked in the Workflow tab into GenerateUI,
> or recall a prompt saved in the Prompt tab from GenerateUI.

### Hiding and reordering tabs (v0.12.8 and later)
If there are too many tabs for you, you can hide the ones you do not use and move the ones you use often to the left.
Change this in **Tabs** in the Settings tab (Chapter 11, section 11-5).
The order also decides which tab you see first: the leftmost tab opens when you open Workflow Studio.

### The Help tab
The first thing to open when in trouble is the **Help** tab.
A list of topics is lined up on the left, and clicking one shows the explanation on the right.

- The feature list (an overview of each tab's features)
- Keyboard shortcuts
- Troubleshooting
- Support (links to GitHub and so on)

It is also useful when, reading this book, you wonder "what was this button?".

---

## 3-2 Buttons added to the ComfyUI side

When you install Workflow Studio, **three buttons** are added to the menu at the top of ComfyUI's screen.

| Button | Name | Role |
| --- | --- | --- |
| 1. W | Open Workflow Studio | Opens Workflow Studio in a new tab. Shift + click opens a new window (Chapter 2) |
| 2. Camera | Canvas snapshot | Saves the current node screen as an image and makes it the workflow's thumbnail (Chapter 4) |
| 3. An icon of lined-up squares | WS Library | Opens and closes a side panel beside the node screen (3-3) |

When you hover the mouse over a button, a description is shown.

> **Tip**
> The main part of Workflow Studio (the screen with the row of tabs) and ComfyUI's node screen open in **separate browser tabs**.
> The basic style is to use the two screens back and forth: "organizing and generating in Workflow Studio",
> "detailed building on ComfyUI's node screen".

---

## 3-3 The side panel "WS Library"

When you press button 3, a panel called the **WS Library (Workflow Studio Library)** opens beside ComfyUI's node screen.

The WS Library is **a shelf for using the materials you organized in Workflow Studio right away on the node screen**.
Single-letter tabs are lined up at the top of the panel (hover the mouse over one to see its proper name).

| Tab | Name | What you can do |
| --- | --- | --- |
| W | Workflows | Drag a workflow to load it onto the canvas |
| N | Nodes | Place favorite nodes and node sets on the canvas |
| P | Prompts | Place or copy saved prompts onto the canvas |
| M | Models | Drag a model to place it onto the canvas together with a loader node |
| I | Information | Drop an image or workflow file to inspect its contents (the models and prompts used) |
| A | AI TOOL | Use AI features such as translation and chat while staying on the node screen |

For example, when you drag a model from the M tab onto the canvas, a node that loads that model is placed automatically.
It saves the trouble of finding a node in a list, placing it, choosing the file name, and so on.

Chapter 9 explains how to use it in detail. For now, it is enough to remember only that "you can bring out a shelf of materials beside the node screen".

---

## 3-4 Theme and appearance settings

The look of Workflow Studio can be changed to your liking in the **Settings** tab.
Because it is a tool you use for long periods, a color scheme that is easy on the eyes and a readable text size are recommended.

### Theme
From the **"Theme"** field you can choose the color scheme of the whole screen. The default is the dark scheme "Deep Ocean Dark".

| Example theme | Feel |
| --- | --- |
| Deep Ocean Dark (default) | Dark blue. Images are easy to see |
| Light Minimalist (clean) | White-based, bright and simple |
| Pastel Dream (pastel) | Soft pastel tones |
| Corporate Trust (for business) | Calm white and blue |

Besides these, there are 13 themes in all, including pop, cyberpunk and retro.

> **Tip**
> When checking the colors of generated images, a darker theme makes colors easier to tell apart.
> If you can't decide, try using the default for now.

### Customize
Opening **"Customize"** lets you fine-tune the chosen theme further.

- **Color Override** - change colors such as background, text and accent individually
- **Background Pattern** - add patterns such as stripes or dots to the background
- **Font** - change the typeface (Japanese fonts such as Zen Maru Gothic and BIZ UDPGothic can also be chosen)

When you finish adjusting, press **"Apply & Save"**.
To go back, press **"Reset Customization"**.

### Text Size
With the **"Text Size"** field you can change the size of the text across the whole screen.
If the text feels too small to read, make it bigger here.

### The look of the WS Library
The colors of the WS Library (3-3) can be set separately from the **gear button** inside the panel.
You can adjust the background and text colors to match the colors of the ComfyUI screen.

> **Summary of this chapter**
> - Thinking of the tabs in three groups, "organize", "create" and "support", makes them easy to follow
> - For now, it is enough to learn five: Workflow, Models, GenerateUI, Prompt and Gallery
> - Three buttons, "W", "camera" and "WS Library", are added to the top of ComfyUI
> - The WS Library is a shelf of materials you can bring out beside the node screen
> - The look can be adjusted with the Settings tab's Theme, Customize and Text Size

---

# Chapter 4 The Workflow Tab - Organizing the Workflows You Made

The Workflow tab is the first thing shown when you open Workflow Studio, a kind of "front door".
In this chapter you will learn how to make the workflows you already have viewable as a list,
and how to organize them so they are easy to find later.

---

## 4-1 How workflows are listed automatically

When you open the Workflow tab, some workflows may already be lined up.
This is because Workflow Studio automatically reads ComfyUI's workflow save folder.

A workflow you "Save" on ComfyUI's node screen is normally saved in the following folder.

```
ComfyUI/user/default/workflows/
```

Workflow Studio lists the workflows inside this folder.
In other words, **workflows saved in ComfyUI line up in the Workflow tab without your doing anything**.

> **Tip**
> If a workflow you just saved in ComfyUI does not appear in the list,
> press the **"Refresh"** button on the toolbar. It reloads to the latest state.

> **Tip**
> The folder that is read can be changed with the **"Workflow Data Folder"** setting in the Settings tab.
> Unless you have a reason, leaving it as it is causes no problem.
> The first time you change it, you need to enter a **confirmation code** (Chapter 11, section 11-5).

---

## 4-2 Reading the screen and switching the display

The Workflow tab is divided into three main parts.

| No. | Place | Role |
| --- | --- | --- |
| 1 | Toolbar (top) | Search, filtering, sorting, various buttons |
| 2 | List (center) | Workflows lined up as cards or in a table |
| 3 | Side panel (right) | Shows the thumbnail and contents of the selected workflow |

### Thumbnail view and table view
With the switch buttons on the toolbar you can change how the list is displayed.

- **Thumbnail** - lines them up as cards with images. Handy when you want to find things by how they look.
- **Table** - lines them up in a table. Handy when you want to find one among many workflows by name.

### Click and double-click
Workflows in the list behave differently depending on how you click.

| Operation | What happens |
| --- | --- |
| Click | Shows the contents in the right-hand side panel (the workflow becomes "selected") |
| Double-click | Opens the detail screen (editing badges, tags and memo; explained in 4-4) |

### The side panel
When you click a workflow, the following three tabs appear in the right-hand side panel.

- **Thumbnail** - shows the workflow's image large
- **JSON** - shows the contents (JSON data) of the workflow with color coding. The "Copy" button copies it all
- **Groups** - sorts the workflow into groups (explained in 4-4)

Below the workflow name, the **format of the workflow** (UI format, API format and so on) and
the **check result** of whether it can be used in GenerateUI are shown (explained in 4-7).

---

## 4-3 Taking a thumbnail with the camera button

A workflow that you only saved in ComfyUI has no thumbnail image, and can be hard to tell apart in the list.
That is where the **camera button** (canvas snapshot) added to ComfyUI's top menu comes in.

### How to take a thumbnail
1. On ComfyUI's node screen, open the workflow you want to make a thumbnail of.
2. Adjust the screen position and zoom so that the whole workflow is easy to see.
3. Click the **camera button** in the top menu.

4. A screen for confirming the name to save appears. Change the name if you wish and save.
   (At first, the name of the workflow currently open is filled in)
5. When "Workflow saved" is shown, you are done.

When you open the Workflow tab of Workflow Studio (or press "Refresh"),
the workflow appears in the list with the image you took attached as its thumbnail.

> **Tip**
> The image (PNG) saved with the camera button also has the workflow information embedded in it.
> If you drag and drop this image onto ComfyUI's node screen, you can load that workflow.
> A single image file carries both the "look" and the "contents", which is handy.

### Changing a thumbnail later
To replace the thumbnail of an existing workflow,
double-click the workflow to open the detail screen, press **"Change Thumbnail"** and choose an image.

---

## 4-4 Sorting with favorites, badges and groups

As workflows increase, sorting them lets you find what you want right away.
Workflow Studio has three ways to sort.

| Method | When to use it | Example |
| --- | --- | --- |
| Favorites (star) | You want to mark the ones you use often | The basic workflow you use every day |
| Badges | You want to tell kinds apart at a glance with colored labels | "SDXL", "FLUX", "Video", "Experimenting" |
| Groups | You want to gather them by purpose or project | "Character work", "Background materials" |

### Favorites (star)
Click the **star** on a card to register it as a favorite.
Press the **star** button at the top of the toolbar to show only favorites (**ALL** returns to showing everything).

Workflows registered as favorites also appear under
"Favorites" in ComfyUI's side panel (the WS Library) (Chapter 9).

### Badges
A badge is a **colored label** you attach to a workflow.
You can also attach several badges to one workflow.

**1. Make a badge**
1. Press the **"Badge"** button on the toolbar.
2. Type a name in the **"Badge label..."** field and press **"Add"**.
3. Click a color swatch to change the badge's color.

**2. Attach a badge to a workflow**
1. Double-click the workflow to open the detail screen.
2. In the **"Badges"** field, tick the badges you want to attach.
3. Press **"Save"**.

**3. Filter by badge**
Once you have made badges, they line up next to the star and ALL buttons at the top of the toolbar.
Click a badge to show only the workflows that have that badge.

> **Tip**
> The kinds and colors of badges are shared with the Models tab (Chapter 6).
> If you make a badge called "SDXL", you can attach it in the same color to both workflows and models.

### Groups
A group is **a box for gathering workflows by purpose**.

1. Click a workflow to select it.
2. In the right-hand side panel, open the **"Groups"** tab.
3. Make a group with **"Create New Group"**, or pick an existing group and **"Add to Group"**.

If you choose a group from the pull-down labeled **"All Groups"** on the toolbar, only the workflows in that group are shown.

### Tags and memo
On the detail screen you can also write the following.

- **Tags** - keywords for searching. You can enter several, separated by commas (,).
- **Memo** - free notes, such as cautions on how to use it or settings that worked well.

If you note the "source" and the "required custom nodes" for a workflow you got online, you will not be in trouble later.

### Renaming and deleting
- **Rename** - click the workflow name at the top of the detail screen to edit it.
- **Delete** - press the **"Delete"** button on the detail screen.

> **Caution**
> Deleting removes the file itself in ComfyUI's workflow save folder (including the thumbnail image).
> For workflows that matter, back them up somewhere else before deleting.

---

## 4-5 Search, sorting and clearing filters

### Search
Type a keyword in the **"Search..."** box on the toolbar, and only workflows whose name, tags and so on match are shown.
Pressing the **x** at the right end of the box clears the search text immediately.

### Sorting
With the pull-down next to the search box you can change the order.

| Choice | Order |
| --- | --- |
| Date (Newest) | Newest first |
| Date (Oldest) | Oldest first |
| Name A-Z | Ascending by name |
| Name Z-A | Descending by name |

The order you choose is remembered, and the same order is used the next time you open it.

### Clearing filters all at once
While narrowing down by search, group and badge, you may wonder "why doesn't it show up in the list?".
In that case, press **"x Clear"** at the right end of the toolbar.
The search text, group and badge filters are all cleared at once, and every workflow is shown.

---

## 4-6 Importing, and sending to the canvas

### Bringing in workflows (import)
Workflow files you got online (`.json`, or `.png` containing a workflow)
can be brought into the Workflow tab in either of these ways.

- Press the **"Import"** button on the toolbar and choose files (you can select several)
- **Drag and drop** the files onto the list area of the Workflow tab

Imported workflows are saved in ComfyUI's workflow save folder and added to the list.

### Using the selected workflow
When you click a workflow to select it, the following three buttons on the toolbar become pressable.

| Button | What happens |
| --- | --- |
| Load in GenerateUI | Loads it into the GenerateUI tab so you can generate without touching the node screen (Chapter 5) |
| Load in Video | Loads a workflow for video generation into the Video tab (Chapter 11) |
| Send to Canvas | Loads the workflow onto ComfyUI's node screen |

> **Tip**
> If a button cannot be pressed (it is gray), you have not yet selected a workflow.
> Click a workflow in the list once, then press it.

When you press **"Send to Canvas"**, that workflow is loaded onto the node screen of the ComfyUI from which you opened Workflow Studio.
You can use it like this: find in Workflow Studio, edit in detail in ComfyUI.

> **Caution**
> "Send to Canvas" works in Workflow Studio **opened from ComfyUI's W button**.
> If you opened it directly, for example from a bookmark, that workflow appears in the WS Library on the ComfyUI side,
> so drag it onto the canvas from there (Chapters 2 and 9).

---

## 4-7 Checking in advance whether it works in GenerateUI (GenerateUI Check)

Not every workflow can be used as it is in GenerateUI (Chapter 5).
If it uses special custom nodes, or specifies models you do not have, it may not work well.

So before you load one into GenerateUI, there is a feature that automatically checks whether it looks usable.

### Reading the check result
When you click a workflow, the following information appears below the workflow name in the side panel.

- **Format badge** - the workflow's save format (UI format / API format / App format)
- **Convert** - whether it can be converted into a form GenerateUI can use
- **Operability** - how many of the settings can be changed on the GenerateUI screen alone

Each is shown in one of three levels.

| Display | Meaning |
| --- | --- |
| Check mark | No problem |
| Warning mark | Usable, but needs care |
| Cross mark | Cannot be used in GenerateUI, or is hard to use |

Hovering the mouse over a badge shows the reason for the judgment.

### Common judgments and what to do
| Judgment | Common reason | What to do |
| --- | --- | --- |
| Convert: cross | The custom nodes the workflow needs are not installed | Install the missing nodes with ComfyUI Manager (Chapter 12) |
| Convert: warning | The specified model or LoRA is not on your computer | Choose a model you have in GenerateUI. For UI-format workflows, note that it is automatically replaced with the first model in the list |
| Operability: warning / cross | Many settings are not shown in GenerateUI | Change settings of nodes that are not shown on ComfyUI's node screen |

> **Tip**
> Operability is "the share of nodes that have settings which are shown in GenerateUI".
> It is a check mark at 80% or more, a warning at 50% or more, and a cross below that.
> Even with a warning or cross, generation itself is often possible, so treat it as a rough indication of "hard to finish using GenerateUI alone".

> **Tip**
> The check fetches from ComfyUI only the information of the nodes that workflow uses (v0.8.8 and later).
> It used to take tens of seconds the first time, but now the result appears almost instantly.
> From the second time on, results appear immediately.

---

## 4-8 Trying the bundled sample workflows

Workflow Studio comes with sample workflows you can try right away.
The samples are in the **`workflows`** folder inside the folder where you installed Workflow Studio.

```
ComfyUI/custom_nodes/ComfyUI-Workflow-Studio/workflows/
```

Each sample has a `.json` (the workflow itself) and a `.png` (the thumbnail image) of the same name.

### Samples recommended for beginners
| File name | Contents |
| --- | --- |
| `ws_sdxl_t2i_basic` | A basic workflow that makes images from text with an SDXL model |
| `ws_sd15_t2i_basic` | A basic workflow that makes images from text with an SD1.5 model |

Choose according to the kind of model you have (SDXL or SD1.5).

### Importing a sample
1. Press **"Import"** in the Workflow tab.
2. Open the `workflows` folder above and choose the `.png` file of the sample you want to use.
   (If you choose the `.png`, it is imported with its thumbnail)
3. Check that it has been added to the list.

There are also more advanced samples, such as pose specification and inpainting (redrawing part of an image).

The ten samples whose names start with `ws_cn_` are for ControlNet (Chapter 5, section 5-12) (v0.14.0 and later).
There is one or two for each model family, and a note in each one lists where to download the ControlNet files, where to put them, and suggested strengths.
Make a control image in the ControlNet tab, send it to GenerateUI, and choose the model in the ControlNet subtab.

> **Caution**
> The `ws_cn_` samples included in v0.14.0 could not be imported from the `.png` (fixed in v0.14.1). If the import fails, update Workflow Studio or choose the `.json` of the same name.

> **Caution**
> Some samples require additional custom nodes.
> If any nodes are shown in red on the node screen, install the missing nodes with ComfyUI Manager (Chapter 12).
> The "Convert: cross" shown in the GenerateUI Check of 4-7 is also mostly this case.

In the next chapter, you load the basic sample you just imported into GenerateUI and finally generate your first image.

> **Summary of this chapter**
> - Workflows saved in ComfyUI line up automatically in the Workflow tab
> - Click to show in the side panel; double-click for the detail screen
> - With the camera button you can give a workflow a thumbnail that is easy to recognize
> - Sort with favorites, badges and groups, and find with search and sorting. If lost, use "x Clear"
> - With "Load in GenerateUI" and "Send to Canvas" you can use the selected workflow right away
> - The GenerateUI Check lets you confirm in advance whether it works in GenerateUI

---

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

---

## 5-5 Batch generation - trying while changing conditions

As you get used to image generation, you start wanting to try things like these.

- Try all the models you have with the same prompt and compare them
- Generate several prompts one after another
- Check in bulk which sampler suits this model

Changing the settings and pressing Generate for each image is a lot of work.
With the **Batch** subtab, you specify "what to change while generating" all at once, and it generates in order automatically.

### What can be changed in a batch
In a batch, you choose **one** of the following seven kinds and generate while changing it in order.

| Kind | What changes | When to use it |
| --- | --- | --- |
| Checkpoint | The model | Compare how models draw |
| Lora | The LoRA | Compare the effect of LoRAs |
| Prompt | The prompt | Try saved prompts in order |
| Workflow | The workflow | Run several workflows in order |
| Sampler | The sampler | Compare the differences between samplers |
| Scheduler | The scheduler | Compare the differences between schedulers |
| Style | The style | Compare the differences between styles |

> **Tip**
> Only one kind can be changed at a time.
> If you want to change both the model and the prompt at once, use the Lab in 5-7.

### The Batch tab screen
The Batch tab is divided into three parts: left, center and right.

| Place | Role |
| --- | --- |
| Left (lists) | Choose Checkpoints / Sampler / Scheduler / Style from a list |
| Center (groups) | Choose Checkpoint / Lora / Prompt / Workflow by "group" |
| Right (Batch Queue) | The list of chosen items. This is where you decide which kind to run |

The groups in the center are linked to the groups made in each tab.

- Checkpoint and Lora groups -> the Models tab (Chapter 6)
- Prompt groups -> the Prompt tab (Chapter 7)
- Workflow groups -> the Workflow tab (Chapter 4)

### Example: comparing the models you have
Let's compare how three models draw, using the same prompt and the same seed.

1. Using the steps in 5-3, load beforehand a workflow with the prompt you want to compare.
2. Set the seed mode in the generate panel to **Fixed**.
   (Fixing the seed evens out every condition except the model, so the difference is easy to see)
3. Open the **Batch** subtab.
4. On the left **Checkpoints** tab, tick the models you want to compare.
5. In the right-hand **Batch Queue**, turn on the checkbox in the heading of the **Checkpoint** column.
   The column shows the list of chosen models and their count.

6. Press **Generate**.

It generates in order with the chosen models.
The **Batch** area of the generate panel shows which one is being generated now, and the overall progress.

- **Pause** - pauses. Pressing it again resumes.
- **Stop** - stops the whole batch.

> **Caution**
> If a Batch Queue column's checkbox stays on, the next time you press Generate it will run as a batch again.
> If you want to generate just one image, turn the column's checkbox off.
> While a batch kind is on, the Generate button shows "**Batch: (kind)**" with an amber outline (v0.12.1 and later).

> **Tip: LoRA batches**
> In a Lora batch, the format of the chosen LoRA (`<lora:name:strength>`) and the trigger words obtained from Civitai
> are added automatically to the Positive Prompt. When the batch ends, it returns to the original prompt.

---

## 5-6 Feeder - processing images from a folder in order

**Feeder** is a feature that feeds many images one at a time into a workflow and processes them in order.
For example, you can use it like this.

- Convert photos you have collected into an illustration style in bulk (I2I: making an image from an image)
- Read poses from several images and draw a character in the same pose

Feeder has two modes, switched with the **[Image Loop] / [Gallery]** buttons at the top left of the Feeder tab.

| Mode | Where images are taken from | What you need |
| --- | --- | --- |
| Image Loop | A folder on your computer | The custom node **comfyui-image-feeder** (installed separately) |
| Gallery | A group in the Gallery tab | No extra installation (the **Gallery Feeder (WFS)** node bundled with Workflow Studio) |

> **Tip**
> In both modes, **a dedicated node must be in the workflow**.
> It cannot be used just by loading an ordinary workflow.

### How to use Gallery mode (no extra installation)
1. On ComfyUI's node screen, place a **Gallery Feeder (WFS)** node where the workflow "loads an image",
   and connect its image output. Save, and load it into GenerateUI.
2. In the **Gallery** tab (Chapter 8), gather the images you want to process into a group.
   (When you first open the Feeder tab, a group called `__Feeder__` is created automatically. You may use this)
3. Open the **Feeder** subtab of GenerateUI and choose **[Gallery]**.
4. Choose the target **Gallery Feeder Node** and the **group** to take images from, and press **Apply**.
5. The images of the group line up in the center. Click an image to start processing from that image.
6. Choose **After gen** (what to do after generation) and press **Run**.

### After gen (what to do after generation)
| Mode | What it does |
| --- | --- |
| Loop | Moves to the next image and, on reaching the end, returns to the start and continues (does not stop until you press Stop) |
| Increment | Moves to the next image, and stops automatically after processing the last one |
| Fixed | Keeps using the same image (when you want to make many images changing only the seed) |

At first, choosing **Increment** is reassuring: it processes each image once and stops automatically.

### Image Loop mode
In Image Loop mode, you use the images in a folder on your computer (`ComfyUI/user/default/image-loop-data/`).
You can also choose images from the folder and save them as a preset.
The **comfyui-image-feeder** custom node is needed separately.

The bundled samples `ws_sdxl_image_feeder_i2i` (I2I) and `ws_dwpose_image_feeder` (pose reading) are for this Image Loop mode.

### A sample for Gallery mode (v0.8.3 and later)
For Gallery mode you can use the bundled sample `ws_sdxl_gallery_feeder_i2i` (SDXL I2I).
You do not need to place nodes yourself: a **Gallery Feeder (WFS)** node is already in it (group name `__Feeder__`, sort order filename_asc).

1. Import the sample in the Workflow tab and press **Load in GenerateUI**.
2. In the Gallery, press the **F** button at the top left of the thumbnail of each image you want to process, to put it into the `__Feeder__` group.
3. In the **Feeder** subtab, choose **[Gallery]**, choose the Gallery Feeder Node and the group, and press **Apply**.
4. In the Model subtab, choose again the Checkpoint and VAE you have (the model names in the sample are those of the author's environment).
5. Set **After gen** to **Increment** and press **Run**.

---

## 5-7 Lab - experimental I2I batch generation (advanced)

**Lab** is an advanced, experimental feature that develops the batch generation of 5-5 further.
Feel free to skip it at first.

### Differences from Batch
| | Batch (5-5) | Lab |
| --- | --- | --- |
| What can be changed at once | Only one kind | Model, prompt and KSampler **separately from each other** |
| When changes happen | Every time | You freely specify "from which run to change" |
| Using a generated image as the next input | Not possible | Possible (can be chained) |

### The idea of keyframes
In Lab, you specify "from which generation run to switch to which setting" as **keyframes**.

Example: generating 10 times

| Runs | Model | Prompt | KSampler |
| --- | --- | --- | --- |
| 1 to 10 | Model A | - | - |
| 1 to 4 | - | "Morning city" | - |
| 5 to 10 | - | "Night city" | - |
| 1 to 7 | - | - | Steps 20 |
| 8 to 10 | - | - | Steps 40 |

In this way, the timing of switching can be decided separately for each column.
Until the next keyframe arrives, the previous setting is carried over.

### Basic flow
1. Load a workflow into GenerateUI.
2. Open the **Lab** subtab.
3. For I2I (image to image), drop the source image.
   When making from text (T2I), tick **T2I workflow (no source image)**.
4. Decide the number of generations (Batch).
5. In each of the Model, Prompt and KSampler columns, press **+** to add a keyframe,
   then double-click the keyframe and enter "from which run" and "to which setting".
   Cells in the KSampler column show the items you set (Step, CFG, Denoise, sampler, scheduler, Seed).
   A cell with nothing set shows "(workflow default)".
6. Press **Run**.

Results are listed in the **Results** panel.

### Handy features
- **Use generated image for next** - uses the generated image as the input image of the next run.
  You can make a series of images that change little by little.
- **Plan Save** - lets you save the settings (the plan). When saved, an overview image summarizing the results is also made,
  and dropping that image lets you load the same plan again.
- **Making a plan from a story** (v0.9.5+) - with the **Storyboard to Lab** skill in the AI TOOL chat,
  a story is split into one prompt per scene and the **Open in Lab** button loads the plan here (Chapter 10, section 10-5).

---

## 5-8 Using partner APIs (Nano Banana)

ComfyUI has **partner API nodes**, such as Google's **Nano Banana** image model (the Gemini image nodes), that hand the generation over to a cloud service.
From v0.8.6, GenerateUI can also run workflows that contain these nodes.

> **Caution**
> Partner API nodes run in the cloud, not on your PC's GPU, and **consume Comfy credits (paid)**.
> If you run them repeatedly with Batch, Lab and so on, credits are consumed once per run.

### Preparation: set your Comfy API key
1. Issue a Comfy API key at platform.comfy.org.
2. Add the line `COMFY_API_KEY=your key` to the `.env` file in the plugin folder.
   (If there is no `.env`, copy `.env.example` to make one.)
3. Restart ComfyUI. `.env` is read only at startup.

The key is used only on the server side and is never sent to the browser.
If you run without a key, a message says that partner API authentication failed and how to set it up.

### How to use
1. In the Workflow tab, load the Nano Banana sample (`ws_nano_banana_2_1_t2i`) into GenerateUI.
2. Edit the prompt on the left side (Prompt) of the **Input** subtab.
3. To use reference images, specify them on the image cards on the right side (Image) of the **Input** subtab.
4. Press **Generate**.

> **Tip**
> You can also run it from ComfyUI's own screen while logged in. In that case you do not need the `.env` setting.

---

## 5-9 More workflows are supported (v0.8.4 and later)

The workflows you can use in GenerateUI have increased as follows. They are used the same way as other workflows.

- **Qwen Image 2.1 Turbo** - ComfyUI's official templates for text to image (T2I) and image to image (I2I). Edits also carry over to the prompt enhancer's input (the feature that expands your prompt automatically).
- **Flux.3 Klein** - the four official templates (T2I and Image Edit, for Klein and Klein SD).
- **MOSS-Image** - Base/SFT T2I, and the bounding-box versions that specify positions with frames.
- **Fibo 2.0 Edit** (v0.8.14 and later) - an image-editing workflow. With the prompt enhancer (PE) setup, edits in the prompt area apply whether PE is on or off. The negative area holds a VGL-format (JSON) description as is. Width and height (Settings) of 0 mean automatic.
- **FastH3 OmniRef / Pika-H3-Flex** (v0.8.14 and later) - MiniMax H3 reference to video. Treated as video workflows, and also usable in the Video tab (Chapter 11).
- **Native LoRA stack** - ComfyUI v0.40's nodes that load several LoRAs at once (LoadLoraModel / LoadLoraTextEncoder). Apply, bypass and the Metadata display are supported.
- **P-H3 Image** (v0.9.4+) - the image-edit and T2I templates. The prompt is shown on the Input tab and can be read by the Metadata tab; there is no negative prompt field. Width and height follow the workflow's wiring, and the prompt upsampler runs as set in the workflow.
- **MiniMax H3 Image** (v0.9.6+) - ComfyUI's official image-edit and T2I templates. As with P-H3 Image, the prompt is shown on the Input tab and can be read by the Metadata tab and the sidepanel I tab; there is no negative prompt field. The prompt enhancer (PE) can be turned on and off in the Settings tab's Switches column (5-4).

> **Tip**
> From v0.12.2, the native LoRA stack nodes also work in UI-format workflows.
> Up to v0.12.1, loading a workflow saved in the UI format dropped every LoRA on these nodes, and images were generated without LoRA and without any error.
> If you use an older version, update Workflow Studio.

> **Tip**
> Workflows containing the **Compare Images** (ImageCompare) node, which compares two images with a slider, used to fail on that node when run from GenerateUI (fixed in v0.9.6).

> **Tip**
> The Metadata tab and the side panel's **I** tab can also read images made with Nano Banana (v0.8.5 and later).
> The prompt appears as one whole entry, not split into Positive/Negative.

## 5-10 Writing prompts in your own language (Prompt Translation, v0.9.9 and later)

Most image generation models were trained on English prompts.
With **Prompt Translation** turned on, you can write a prompt in your own language and turn it into English with one button.
Like the translation extensions for Stable Diffusion web UI (A1111), it translates **only the parts written in your own language**.

Translation uses AI running on your PC (**Ollama**) and the translation model **PLaMo 3 Translate**, which supports 51 languages besides English (Japanese, Chinese, Korean, French, German, Spanish, Russian, Thai, Vietnamese and more).
Your prompts are not sent to an online translation service.

> **What you need first**
> Install and start **Ollama** (Chapter 10, section 10-1). The translation model can be downloaded from the Settings screen (see below).

### Preparation: turn it on in Settings
1. In the **Settings** tab, open **Prompt Translation (native language -> English)**.
2. Check **Enable prompt translation in GenerateUI**.
3. Choose the model in **Translation model**. Models not yet in Ollama are marked **(not downloaded)**; choose one and press **Download** to pull it into Ollama.
4. Press **Test**. When the sample prompt comes back in English, you are ready.

PLaMo 3 Translate comes in four sizes.

| Model | Size | Notes |
| --- | --- | --- |
| 0.8B | about 0.6 GB | Fastest. Enough for short tags |
| 2B | about 1.8 GB | Recommended. Translates sentences accurately too |
| 8B | about 5.3 GB | Higher quality |
| 31B | about 19.5 GB | Highest quality, for PCs with plenty of memory |

> **Tip**
> 0.8B sometimes shifts the meaning of a sentence (for example, "the camera follows from behind" in Japanese became "her camera following behind").
> If you often write prompts as sentences, such as video prompts, choose 2B or larger.

The other settings are:

| Setting | What it does |
| --- | --- |
| Source language | Usually leave it at **Auto-detect**. If you always write in one language, choosing it makes detection certain |
| Ollama URL | Ollama's address. Blank means `http://localhost:11434` |
| Where to run the translation model | **GPU** or **CPU, kept loaded** (see below) |
| Translate automatically when running | Translates automatically when you press Generate and so on (see below) |

Other Ollama models (such as the one you use for chat) can also be chosen under **Other Ollama models**. They are sent the text with a "translate into English" instruction.

### Where to run the translation model
| Where | Time per phrase | Good for |
| --- | --- | --- |
| GPU (fastest per translation, uses VRAM) | about 0.1 s | GPUs with VRAM to spare |
| CPU, kept loaded (no VRAM, no reload wait) | about 0.2-0.3 s | Keeping all VRAM for image generation |

On GPU, turning on **Unload the translation model from VRAM after translating** frees VRAM before image generation (on by default).
However, every translation then waits **about 4 seconds** while the model loads again.

**CPU, kept loaded** keeps the model in system RAM (about 2.7 GB for 2B).
It uses no VRAM and is loaded in the background when a workflow is loaded into GenerateUI, so even the first translation does not wait.

> **Tip**
> When Ollama loads another model (for example the AI TOOL chat model), it may drop the resident translation model.
> It then loads again automatically at the next translation (that one translation takes a few seconds).

### Using it: translate with the globe button
With Prompt Translation on, a **globe (🌐)** button appears to the right of the **↺** button of Positive Prompt and Negative Prompt on the Input tab.

1. Write the prompt in your own language. Mixing in English tags is fine.

   ```
   masterpiece, 夕焼けの海辺に立つ少女、(長い黒髪:1.2), <lora:test_lora:0.8>, {猫耳|狐耳}, 水彩画風
   ```

2. Press the globe button.
3. Only the parts in your language become English.

   ```
   masterpiece, A girl standing by the seaside at sunset, (long black hair:1.2), <lora:test_lora:0.8>, {cat ears|fox ears}, watercolor style
   ```

The following prompt syntax is kept as it is, without translating:

- Commas and line breaks
- Weights `(word:1.2)` and `[ ]`
- Random choice `{A|B}` and wildcards `__name__`
- LoRA `<lora:name:0.8>` and `embedding:name`
- `BREAK` and `AND`

After translating, an **Original** button appears. Press it to go back to the text before translation (Ctrl+Z also works).

> **Note**
> Only parts that contain letters outside ASCII are translated; English-only parts stay as they are.
> Conversely, an English word that contains an accented letter such as é is translated too.

### Translating automatically when running
Under **Translate automatically when running** in Settings, checkboxes choose when to translate automatically.

- **GenerateUI - Generate**: pressing Generate replaces the text of the Positive/Negative fields with the translation, then generates
- **GenerateUI Lab - Run**: a Lab run translates only what is sent. The Lab plan keeps your text
- **Video Plan - Run**: a Video tab Plan run translates only the prompts that are sent. The plan keeps your text

Because Lab and Video Plan keep your text, you can keep editing the plan in your own language.
The information saved with the generated images and videos (metadata) records the English prompt that was actually sent.

> **Note**
> If translation fails while automatic translation is on (for example, Ollama is not running), generation stops so that untranslated text is not sent.
> For Lab and Video Plan, the reason is shown in the progress line.

### Also in the Lab modal and Video Plan
The globe button is also on these fields, and works the same way:

- The Positive and Negative fields of the screen that opens when you double-click a cell in Lab's prompt column (5-7)
- The **Prompt** field of a block in the Video tab's Plan subtab (Chapter 11, section 11-4)

> **Tip**
> PLaMo 3 Translate is free for personal use, hobbies, research and other non-commercial use (PLaMo Community License).
> Check the license terms before using it commercially.

---

## 5-11 Using ControlNet and input videos (v0.12.5 and later)

**ControlNet** is an add-on model that makes the result follow a "guide" such as a pose or outlines.
For workflows that contain ControlNet or video-loading nodes, you can choose the guide and adjust how strongly it works without leaving GenerateUI.

### Changing the ControlNet model and its strength
1. Open the **Model** subtab and click the **ControlNet** heading to expand it (it is normally collapsed).
2. In the field at the top, choose the ControlNet model to use.
3. Adjust the effect with the three fields below it.

| Field | Meaning |
| --- | --- |
| Strength | How strongly the guide is followed. 1 is standard, and 0 turns it off. Lower it when the result sticks to the guide too closely |
| Start | Where the effect begins. 0 is the start of generation |
| End | Where the effect stops. 1 is the end of generation. With a value such as 0.6, the model draws the later part freely |

Your changes are written to the workflow right away.
If the workflow has several ControlNets, the three fields appear for each of them.

For workflows that generate images, you can also change these settings, together with the guide image, on one screen in the **ControlNet** subtab (v0.15.0 and later; section 5-12). The result is the same whichever you use.

There are two kinds of ControlNet. Which list appears is decided automatically by the nodes in the workflow.

| Kind | Where to put the file |
| --- | --- |
| Standard ControlNet (loaded with Load ControlNet Model) | `models/controlnet` |
| For MiniMax H3, Z-Image, Qwen, Anima LLLite and others (loaded with ModelPatchLoader) | `models/model_patches` |

> **Caution**
> ControlNets placed in `models/model_patches` do not appear in the Models tab (Chapter 6). Choose them in this field of GenerateUI.

### Choosing the input video
For workflows that contain a **Load Video** node, a video card appears in the image area of the **Input** subtab.

- Choose a video in ComfyUI's `input` folder from the list at the top.
- To use a video on your PC, drop it on the "Drop video or click to select" box.

You can play the chosen video on the spot to check it, and it is written to the workflow right away.
A different video with the same name is never overwritten; yours is saved under another name.

> **Tip: match the guide video to the model**
> ControlNet reads footage that has been converted to outlines, skeletons and so on. When you use an ordinary video as the guide, check that the workflow contains a node that converts it.
> If the composition does not follow the guide, first check that Strength is not 0.

You can choose an input video in the Video tab in the same way (Chapter 11, section 11-4).

---

## 5-12 Copying the composition of an image with ControlNet (v0.14.0 and later)

With ControlNet, you can generate a picture that follows the pose or outlines of a guide image.
It works even if the workflow has no ControlNet nodes.
From v0.15.0, the work is split between two screens.

| Screen | What you do there |
| --- | --- |
| The **ControlNet** tab at the top | Make a **control image**, such as a skeleton, line art or depth map, from the guide image |
| The **ControlNet** subtab of GenerateUI | Choose which model uses the control image, and how strongly |

A control image is the picture that ControlNet reads as its guide.
The flow is: make it in the tab, send it to GenerateUI, choose a model in the subtab, and press Generate.

### Getting ready
1. Get a **ControlNet model**. It must be made for the same model family as the model you use.
2. To use poses, depth and so on, install **comfyui_controlnet_aux** with ComfyUI Manager and restart ComfyUI. You do not need it for outlines (Canny) only.

| Kind of ControlNet | Where to put the file |
| --- | --- |
| SD1.5, SDXL, Flux, Qwen-Image 2512 Fun | `models/controlnet` |
| Anima LLLite, Z-Image Fun, Qwen-Image 2.1 Fun, Qwen-Image DiffSynth | `models/model_patches` |
| Control LoRAs for MOSS-Image | `models/loras` |

> **Caution**
> Do not change the file names of ControlNet models. Workflow Studio decides how to use a model from its name.
> The exception is a name that does not say what the model is, such as `diffusion_pytorch_model.safetensors`. Rename it to the model name on the download page (for example `FLUX.1-dev-ControlNet-Union-Pro-2.0.safetensors`).

If this is your first time, start from the bundled samples (names starting with `ws_cn_`; Chapter 4, section 4-8).

### Step 1: Make the control image (ControlNet tab)
This step works even when no workflow is loaded.

1. Open the **ControlNet** tab at the top of the screen.
2. Drop the guide image on the **Source image** box in the center (you can also click it to choose a file).
3. Choose a **preprocessor** from the list on the left. It converts the image to something ControlNet can read, such as line art or a skeleton.
4. Press **Run**. The converted image appears in the **Result** box. Check that it came out as you expected.
5. Under **Send to GenerateUI** at the bottom, press **Unit 1**. The ControlNet subtab of GenerateUI opens.

| Preprocessor | What it copies | Good for |
| --- | --- | --- |
| Canny, LineArt and others (Line) | Outlines | Keeping shapes and composition as they are |
| Depth Anything V2 and others (Depth) | Depth | Keeping the layout while changing the contents a lot |
| DWPose, OpenPose (Pose) | The skeleton of a person | Copying only the pose |
| None | - | Using the image without converting it |

You can change the detailed settings on the right. After changing them, press **Run** again to check the result.
If you send the image without running the preprocessor, it is converted automatically first.

You can keep the converted image with the **Result** buttons next to "Send to GenerateUI" (v0.15.1 and later).

| Button | What it does |
| --- | --- |
| Save | Saves it in ComfyUI's `input/wfs_controlnet` folder |
| Download | Downloads it as a PNG file |
| Image Edit | Opens it in the Image Edit tab. If you are already editing an image, it is added as a new layer |

### Step 2: Choose a model and generate (ControlNet subtab)
1. If no workflow is loaded in GenerateUI, load one first.
2. Open the **ControlNet** subtab and choose a **ControlNet model** under **Apply when generating** at the left edge.
3. Write a prompt as usual and press **Generate**.

A ControlNet you add this way is added only while generating, so the workflow you loaded does not change.
While a unit is enabled, the name of the subtab changes to **ControlNet ●1**.
To stop using it, clear the **Enable this unit** check box.

To change the guide, press **Make in ControlNet tab** to go to the ControlNet tab. The model and strength you chose are kept when you send another image.

> **Caution: an image dropped on the subtab is not converted**
> If you already have a line art or skeleton image, you can drop it directly on the box in the subtab.
> To use an ordinary photo or illustration as the guide, convert it in the ControlNet tab and send it from there.

### Adjusting the effect
Adjust it under **Apply when generating** in the subtab.

| Field | Meaning |
| --- | --- |
| Strength | How strongly the image is followed. 1 is standard. Lower it to about 0.7 when the result sticks to the image too closely |
| Start / End | The range in which it works. 0 is the start of generation and 1 is the end. With End at 0.8 or so, the model finishes the picture freely |
| Union type | Appears for "Union" models, which do several jobs in one file. Choose the type that matches the preprocessor |
| Map type | Appears for MOSS-Image `color_depth_control`. Choose Depth or Color regions |

When you use Canny with a model that reads black lines on white (such as Anima `any-test-like`), turn on **Invert black and white** on the right side of the ControlNet tab before sending the image.

### Combining two or more
With **Unit 1 to 3**, you can add up to three at the same time.
For example, copy the pose with unit 1 and the depth of the background with unit 2. Choose the unit to send to in the ControlNet tab, and set the model for each unit in the subtab.

### Saving settings as a preset
To keep a preprocessor and its settings, type a name on the right side of the ControlNet tab and press **Save**.
Switch the center from **Image** to **Presets** to see your presets as large tiles.

- Click a tile to load its settings and return to the Image view.
- **Preview all presets** converts the source image with every preset so that you can compare them.
- If **Save the result as its thumbnail** is on when you save, the current result becomes the picture on the tile.
- **Import presets from CNCC** brings in the presets of the CNCC custom node (if you have it installed).

### Using a ControlNet that is in the workflow (v0.15.0 and later)
When you load a workflow that has ControlNet nodes, buttons such as **Workflow 1** appear in the subtab.
Choose one to change the image, model, strength and range of that ControlNet on the same screen as the units.

| | Workflow 1, 2... | Unit 1 to 3 |
| --- | --- | --- |
| What it is | A ControlNet that is already in the workflow | A ControlNet added only while generating |
| Your changes | Written to the workflow and kept by **Save** | Not written to the workflow |
| When turned off | Left out only while generating (the nodes stay) | Not added |

There are two ways to replace the image.

- **Drop it on the subtab** - It goes into the image-loading node of the workflow. If the workflow has nodes that convert the image, they convert it.
- **Send it from the ControlNet tab** - Choose **Workflow 1** as the destination. The control image is used as it is, without the conversion in the workflow.

> **Tip: workflows that use CNCC nodes**
> CNCC nodes convert the image with their own preset while generating. For this reason, the original image is used even when you send it from the ControlNet tab.
> Choose the preset in **CNCC preset** in the subtab. If you pick a preset in the ControlNet tab and send the image, the CNCC preset switches automatically when CNCC has one with the same name and the same preprocessor.

### Redrawing only part of an image (inpaint)
When you choose a ControlNet model for inpainting, you can paint a **mask** on the image in the subtab.

1. Choose **Unit 1** in the subtab and drop the image to redraw on the box.
2. Choose an inpaint model.
3. Paint the part to redraw on the image. Drag with the right button, or use **Eraser**, to erase.
4. Describe what you want in the painted part in the prompt, and press **Generate**.

The part you did not paint stays as it is, and the output takes the aspect ratio of the image.
The preprocessor is not used. Even for an image sent from the ControlNet tab, the original image before conversion is used.
You can also use a black and white image as the mask with **Load mask image** (white is the part to redraw).

| Model | How to inpaint with it |
| --- | --- |
| Models with `inpaint` in the name (SD1.5, SDXL, Flux, Anima, Qwen-Image DiffSynth) | Just choose it |
| SDXL Union ProMax | Set **Union type** to `repaint` |
| Qwen-Image 2.1 Fun, Z-Image Fun 2.x | Check **Inpaint** |

> **Caution**
> - Inpainting with SD1.5 and SDXL needs comfyui_controlnet_aux.
> - ControlNets added with Unit 1 to 3 are used by Generate and Batch. Lab, chat and the Video tab do not use them.
> - A workflow saved with Save does not include Unit 1 to 3. The generated image records the workflow with the ControlNet added.
> - The mask of a ControlNet that is in the workflow cannot be changed in the subtab.

If it does not work well, see Chapter 12, section 12-3.

> **Summary of this chapter (second half)**
> - With the Batch subtab, you can generate in bulk while changing the model, prompt, sampler and so on, one kind at a time
> - Choose the kind with the Batch Queue column checkbox and start with Generate. Turn the check off when done
> - Feeder is a feature that feeds many images one at a time into a workflow. A dedicated node is required
> - Lab is an advanced feature that can switch several settings at separate timings
> - Partner API nodes (Nano Banana and others) run once `COMFY_API_KEY` is set in `.env`. They consume credits
> - With Prompt Translation on, the globe button turns a prompt written in your own language into English. Prompt syntax is kept, and Generate, Lab and Video Plan runs can translate automatically
> - For workflows with ControlNet nodes, choose the ControlNet model, strength and range in the Model subtab, and the input video in the Input subtab
> - Make a skeleton or line art from a guide image in the ControlNet tab and send it to the ControlNet subtab of GenerateUI, and even a workflow without such nodes can follow the pose or outlines
> - The ControlNet subtab can also redraw only part of an image, and change the ControlNets that are in the workflow

---

# Chapter 6 The Models Tab - Managing Models and LoRAs

As you keep generating images, model and LoRA files keep increasing.
"What model was this file?" "What was that LoRA's trigger word?"
- The **Models** tab is what solves worries like these.

---

## 6-1 Kinds of models

At the top of the Models tab, tabs for each kind of model are lined up.
Each shows the files in the corresponding folder inside ComfyUI's `models` folder.

| Kind | In a phrase | Main location |
| --- | --- | --- |
| Checkpoint | The core of image generation. Nothing starts without it | `models/checkpoints` |
| LoRA | A small model that teaches an art style, character, outfit and so on | `models/loras` |
| VAE | Finishes the colors and fine details of an image. Often built into the Checkpoint | `models/vae` |
| ControlNet | A model for specifying composition, such as poses and line art | `models/controlnet` |
| UNET | The core of newer-format models such as FLUX (Diffusion Model) | `models/diffusion_models` and so on |
| TextEncoder | A model that converts the prompt text into a form the AI can understand | `models/text_encoders` and so on |
| Hypernetwork | An older-format add-on model for adjusting art style | `models/hypernetworks` |
| Embedding | A small file that teaches a particular word a meaning (often used for negatives) | `models/embeddings` |

> **Tip**
> At first, it is enough to make good use of just two: **Checkpoint** and **LoRA**.
> When you start using newer models such as FLUX, UNET and TextEncoder come up more often.

> **Tip**
> ControlNets that go in `models/model_patches`, such as those for MiniMax H3 and Z-Image, do not appear in this list. Choose them in GenerateUI, in the Model subtab (Chapter 5, section 5-11) or the ControlNet subtab (5-12).

---

## 6-2 Displaying and finding in the list

### The first load
When you open the Models tab for the first time, the list is empty and a message says to load models with the refresh button.
Press **"Refresh"** on the toolbar and the list of models appears.
Press "Refresh" also when you have added new models.

### Thumbnail view and table view
As in the Workflow tab, you can switch between **Thumbnail** and **Table**.
24 items are shown per page.

In table view, clicking a column heading sorts by that column
(first click: ascending, second click: descending, third click: sorting off).

> **Tip**
> For thumbnails, `(model name).preview.png` located in the same place as the model file is used automatically.
> For models without an image, you can get one from Civitai using the method in 6-3, or set one yourself.

### Searching and filtering
The toolbar has items for filtering.

| Item | What it filters |
| --- | --- |
| Search models... | Keywords such as the name |
| Star | Favorites only |
| All Tags | Tags |
| All Folders | Subfolders |
| All Groups | Groups |
| All / Enabled only / Disabled only | Enabled or disabled state (6-5) |

If you narrow down so far that you lose track, press **"x Clear"** at the right end of the toolbar to clear everything.

### Favorites, badges and groups
The way of sorting is almost the same as in the Workflow tab (Chapter 4, section 4-4).

- **Favorites (star)** - mark models you use often
- **Badges** - attach colored labels made with **"Badge"**. The kinds and colors of badges are shared with the Workflow tab
- **Groups** - click a model and add it in the side panel's **"Groups"** tab

> **Tip**
> Groups are divided **by kind of model**.
> A Checkpoint group is shown only in the Checkpoint tab.
> Groups made here can also be used in the GenerateUI batch generation (Chapter 5, section 5-5).

---

## 6-3 Bringing in Civitai information

**Civitai** is a sharing site where many image-generation models are published.
Many of the models you get online are distributed on Civitai.

Workflow Studio computes a **hash value** (a value like a fingerprint of the file) from your local model file,
and can automatically look up the information registered on Civitai.

### What information you can get
- The model's name and kind (Checkpoint, LoRA and so on)
- **Base Model** (which family the model belongs to: SDXL, SD1.5, FLUX and so on)
- **Trigger words** (words to put in the prompt to bring out a LoRA's effect)
- Tags and description
- Sample images (also used for thumbnails)

### Getting one at a time
1. Click a model to select it.
2. In the right-hand side panel, open the **"CivitAI"** tab (this tab opens first when you select a model).
3. Press **"Fetch from CivitAI"**.

When fetching finishes, the model's information is shown.
In the **Sample** tab, you can look at sample images posted to Civitai.

### Getting them in bulk
Press the **"CivitAI"** button on the toolbar to fetch information in bulk for the models of the kind being shown.
Models whose information has already been fetched are skipped, so it is fine to press it again and again after adding models.
For models without a thumbnail image, a preview image is also saved automatically.

> **Tip**
> Computing the hash value takes time depending on the size of the model.
> If you have many models of several GB, run it when you have time to spare.

> **Tip**
> A model that was not found on Civitai shows a message saying it was checked but this model was not found on CivitAI.
> For models you made yourself, or models distributed somewhere other than Civitai, not being found is normal.
> If you tick **"Skip not found"**, models that were not found are skipped without being rechecked when fetching in bulk.

> **Tip: API key**
> The **"CivitAI API Key"** in the Settings tab can be left empty (optional).
> If authentication is needed to get some information, enter a key issued in your Civitai account settings.

### Especially handy when using LoRAs
Many LoRAs have no effect unless you put their **trigger words** in the prompt.
If you have fetched the Civitai information, you can check the trigger words in the side panel right away.
Also, when you use a LoRA in GenerateUI batch generation, the trigger words are added to the prompt automatically (Chapter 5, section 5-5).

---

## 6-4 Using models in generation and on the canvas

### Set it in GenerateUI (GenUI Model)
You can set the model chosen in the Models tab directly into the workflow in GenerateUI.

1. Load a workflow into GenerateUI beforehand (Chapter 5, section 5-1).
2. In the Models tab, select the model you want to use.
3. Press the **"GenUI Model"** button.

The model in the GenerateUI workflow is now replaced with the one you chose.
While comparing Civitai sample images, you can try any model that catches your eye right away.

> **Tip**
> For an Embedding, **GenUI PP** (add to the positive prompt) and **GenUI NP** (add to the negative prompt) buttons are shown.
> Add negative Embeddings with GenUI NP.

> **Caution**
> It cannot be used if the GenerateUI workflow has no node that loads that model.
> For example, you cannot set a LoRA in a workflow that has no LoRA node.

### Using it on ComfyUI's node screen
If you drag a model from the **M (Models)** tab of the **WS Library** beside ComfyUI's node screen onto the canvas,
a node that loads that model is placed automatically (Chapter 9).

---

## 6-5 Tidying away models you do not use

### Switching enabled and disabled
Models you will not use for a while can be set to **Disable** instead of being deleted.
A disabled model no longer appears in ComfyUI's model-selection lists, so the lists become tidier.

- With the **pause (II)** button on a card, you can switch enabled and disabled one at a time.
- You can also enable or disable them in bulk, by group.

> **Tip**
> When disabled, `.disabled` is added to the end of the file name. The file itself is not deleted.
> When you enable it again, the original name comes back.

### Operating in bulk (Select)
Press the green **Select** button to tick several models and operate on them together.

- Add to or remove from a group
- Add or remove badges
- Move to another subfolder (related files such as preview images move together)
- Delete

### Deleting
You can delete a model from the detail screen or from Select.

> **Caution**
> Deleting **permanently removes** the model file and its related files (preview image, Civitai information and so on).
> Many models take a long time to download again, so if in doubt, "disable" instead of deleting.

> **Summary of this chapter**
> - In the Models tab you can list ComfyUI's models by kind. Press "Refresh" first
> - You can sort with favorites, badges and groups. Groups can also be used in batch generation
> - With "Fetch from CivitAI", you can automatically bring in Base Model, trigger words, sample images and more
> - With "GenUI Model", you can try the chosen model in GenerateUI right away
> - For models you do not use, "disable" rather than delete, to be safe

---

# Chapter 7 The Prompt Tab - Collecting and Growing Your Spells

A prompt that worked well is your own treasure.
But if you only paste it into a notepad, you can easily lose track of which was which.

The **Prompt** tab is a place to **save, sort and reuse** prompts.
In addition, you can use translation with local AI, and "wildcards" that change the prompt a little each time.

---

## 7-1 Prompt basics

Before getting into how to use the Prompt tab, let's cover the basics of writing prompts.

### Positive and negative
| Kind | What to write | Example |
| --- | --- | --- |
| Positive Prompt | What you want drawn | `1girl, smiling, school uniform, cherry blossoms, spring` |
| Negative Prompt | What you do not want drawn | `low quality, blurry, extra fingers, watermark` |

### Tips for writing
- **Write in English** - most models were trained on English.
- **Separate with commas (,)** - it is common to line up words and short phrases separated by commas.
- **Put important things first** - words written earlier tend to be reflected more strongly.
- **Emphasize words with (word:number)** - writing `(red hair:1.3)` emphasizes that word (1.0 is the default).

> **Tip: change the emphasis number from the keyboard**
> In the prompt field of GenerateUI, select the word to emphasize and press **Ctrl + Up/Down**
> to raise or lower the number in `(word:number)` by 0.05. When the number returns to 1.0, the parentheses are removed automatically.

> **Tip**
> Anime-style SDXL models suit "lining up tags", and newer models such as FLUX suit "describing in ordinary English sentences".
> The model's distribution page often lists a recommended way of writing, so check it.

---

## 7-2 The Prompt tab screen

The Prompt tab is divided into three columns: left, center and right.

| Column | Name | Role |
| --- | --- | --- |
| Left | AI Assistant | Chat and translation with local AI (7-5) |
| Center | Presets / Preset Manager | Saving, listing and sorting prompts (7-3) |
| Right | Wildcard / Style | Managing wildcards and styles (7-4) |

With **Form / Table** at the top of the screen, you can switch how things are displayed.

- **Form** - a screen for editing one item at a time (the screen this chapter explains)
- **Table** - a screen for editing presets and wildcards together in a table (handy when the count grows)

---

## 7-3 Saving and sorting as presets

A **preset** is a pair of positive and negative prompts saved together under a name.

### Saving a preset
1. In the center column, open the **Presets** tab.
2. Check that the topmost pull-down shows **New Preset (none selected)**.
3. Fill in the following items.

   | Item | Contents |
   | --- | --- |
   | Preset Name | The name of the preset (for example `Sakura and uniform`) |
   | Category | A classification (for example `Portrait`, `Landscape`). May be omitted |
   | Positive Prompt | What you want drawn |
   | Negative Prompt | What you do not want drawn |

4. Press **Save**. When a message says the preset was saved, you are done.

> **Tip**
> Get into the habit of saving prompts you tried in GenerateUI and thought "this is good!" as presets on the spot.
> Later, when you want to make an image with the same feel, you can recall it right away.

### Recalling and using a preset
1. From the topmost pull-down, choose the preset you want to use.
2. Press a button according to how you want to use it.

| Button | What it does |
| --- | --- |
| GenUI Set | Sets both the positive and negative into the prompt fields of GenerateUI at once |
| PP Copy | Copies the positive prompt |
| NP Copy | Copies the negative prompt |

> **Caution**
> **GenUI Set** can be used while a workflow is loaded in GenerateUI.
> Load a workflow first, using the steps in Chapter 5.

### Sorting with groups
Presets can also be sorted into groups.

1. With a preset selected, press **+ Group** to make a new group.
2. Choose a group from **Select group...** and press **Add to Group**.

A group can also be deleted (**Del Group**).

Groups made here can be used as "Prompt" groups in GenerateUI batch generation (Chapter 5, section 5-5).
For example, if you put spring, summer, autumn and winter presets in a group called "Seasons series",
you can generate the pictures of all four seasons in bulk.

### Listing with Preset Manager
In the **Preset Manager** tab of the center column, you can see the saved presets as a list.

- **All** - all presets
- **Star** - presets registered as favorites
- **Groups** - shown by group

With the **Search presets...** box at the top, you can search presets.

Saved presets are also shown in the **P (Prompts)** tab of the **WS Library** beside ComfyUI's node screen,
and can be dragged onto the canvas for use (Chapter 9).

---

## 7-4 Wildcards and styles

In the right column, you manage **wildcards**, which change the prompt automatically,
and **styles**, which add a mood to the prompt.
Switch with **Wildcard / Style** at the top of the column.

### What is a wildcard?
A wildcard is a mechanism that **randomly swaps out a part of the prompt every time you generate**.
With the same prompt, you can make many images with variation.

The easiest way in Workflow Studio is to use a **wildcard file**.
Make a file listing candidates, and when you write `__filename__` in the prompt,
one line from the file is chosen at random every time you generate.

### Making a wildcard file
As an example, let's make a file called `colors` containing candidate colors.

1. In the right column, choose **Wildcard** and press **+ New** under **Wildcard Files**.
2. Enter a file name (for example `colors`) and choose **txt** as the format.
3. Enter one candidate per line.

   ```
   red
   blue
   green
   golden
   ```

4. Press **Save**.

### Using a wildcard
In the prompt, write the file name enclosed in `__` (two underscores).

```
1girl, __colors__ dress, standing in a garden
```

Each time you generate in GenerateUI, the `__colors__` part is replaced with one of `red`, `blue`, `green` or `golden`.

> **Tip**
> Instead of typing `__colors__` by hand, you can also choose a file with the **File** button in the right column and insert it.

### More advanced notation (for Impact Pack)
At the top of the right column there are also buttons that insert symbols such as `{ }`, `$$` and `[ ]`.
These are for notations like the following.

- `{cat|dog|rabbit}` - choose one out of the three
- `{2$$cat|dog|bird}` - choose two out of the three

> **Caution**
> What GenerateUI expands automatically is only the `__filename__` notation.
> To use notations such as `{A|B}`, you need to put the wildcard node of the custom node **ComfyUI-Impact-Pack**
> (ImpactWildcardProcessor and so on) in the workflow.
> Until you are used to it, using only the `__filename__` notation is enough.

### Sending the prompt you built
The prompt you built in the right column can be sent out with the buttons below.

- **-> Pos** - send to the preset's Positive Prompt
- **-> Neg** - send to the preset's Negative Prompt
- **Copy** - copy it

The `__filename__` parts are expanded automatically when you generate in GenerateUI.

### Styles
A **style** is a "mood template" added to the prompt.
For example, the "cinematic" style has contents registered such as `cinematic still, {prompt}, dramatic lighting`.
Your own prompt goes into the `{prompt}` part.

To use a style, in the top bar of GenerateUI, turn on the **Style** checkbox and choose a style from the pull-down.
When you generate, the chosen style is combined into the prompt automatically (the workflow itself is not rewritten).

Many styles come with Workflow Studio.
In **Style** of the Prompt tab, you can look at the list of styles and make your own with **+ New**.

> **Tip**
> To see what mood each style gives, it helps to use **Create Catalog** in GenerateUI to make sample images for each style in bulk.
> The samples you make can be listed in the Style_Catalog of the Gallery tab (Chapter 8).

---

## 7-5 Getting AI to help with translation and prompt making

In the **AI Assistant** in the left column, you can have AI running on your computer (local AI) help you make prompts.

> **What you need in advance**
> To use this feature, you need local AI software such as **Ollama** or **LM Studio**, and an AI model prepared.
> How to prepare is explained in Chapter 10. If it is not ready, **Disconnected** is shown at the top of the AI Assistant.

### Translating your language into English
Even if you are not good at English prompts, it is fine.

1. In the input box at the bottom of the left column, write in your language what you want drawn.

   ```
   A girl in a school uniform smiling under a cherry tree, soft spring light
   ```

2. Press the **JA->EN** button under **Translate:** (choose the languages to suit your text).
3. The translated result is shown in the chat area.

With the buttons shown below the translation result, you can use the result.

| Button | What it does |
| --- | --- |
| Apply to GenerateUI | Puts it into the positive prompt field of GenerateUI |
| Copy | Copies it (for pasting into a preset and so on) |

When you want to know the meaning of an English prompt, you can conversely translate it with **EN->JA**.

> **Tip**
> To translate directly in GenerateUI's prompt fields, **Prompt Translation** (the globe button) in Chapter 5, section 5-10 is handy. It turns only the parts in your language into English and keeps weights and LoRA tags.
> The AI Assistant's translation can also use the translation model **PLaMo 3 Translate** (v0.9.9 and later; before that, the instruction text was translated too, and ZH->EN came out in Japanese).

### Making prompts while consulting the AI
Write a question in the input box and press **Send** (or the Enter key) to chat with the AI.

- "Make a prompt for a sunset seaside scene, in English tag format"
- "Add a more fantastical mood to this prompt"

If you ask like this, it offers draft prompts.
If you are using an AI model that can read images, you can attach an image with **Attach Image**
and ask "turn the mood of this image into a prompt".

- **Shift + Enter** - line break
- **Clear Chat** - reset the conversation
- **Gear button** - settings for which AI software and model to use (Chapter 10)

> **Caution**
> A local AI's answers are not always correct.
> Adjust the prompts that come out while actually generating to check them.

> **Summary of this chapter**
> - Prompts are basically English and comma-separated. Emphasis is `(word:number)`
> - Save prompts that worked as presets with a name
> - With "GenUI Set", you can set a preset into GenerateUI right away
> - If you sort them into groups, you can try them in bulk with batch generation
> - Make a wildcard file and write `__filename__` to make the prompt vary with each generation
> - If you prepare local AI, you can translate and consult about prompts

---

# Chapter 8 The Gallery Tab - Looking Back at Generated Images

As you keep generating images, hundreds and thousands of images pile up in ComfyUI's `output` folder.
The **Gallery** tab is a place to browse them comfortably,
and to solve "how did I make this image?".

Images generated in ComfyUI have information about the workflow and prompt used for generation (**metadata**) embedded in them.
The Gallery tab reads this information so that you can reproduce the same settings right away.
Videos (MP4 and WebM), audio files (WAV, MP3, OGG, M4A, FLAC and Opus) and 3D models (GLB, glTF, VRM, PLY and SPZ) can also be handled in the same list as images.

---

## 8-1 Listing images

At the top of the Gallery tab there are four subtabs.

| Subtab | Role | In this book |
| --- | --- | --- |
| Output | The list of generated images (this is what you normally use) | 8-1 to 8-3 |
| ImagePrompt | Build prompts while looking at sample images | 8-4 |
| Style_Catalog | Choose from sample images of styles | 8-4 |
| Metadata | Drop an image file to inspect the information in it | 8-2 |

### The Output screen
The **Output** subtab is divided into three parts: left, center and right.

| Place | Role |
| --- | --- |
| Left (folders) | The list of folders inside the `output` folder. The topmost **[root]** is the whole `output` folder |
| Center (list) | The images of the chosen folder. Scroll down and more are loaded |
| Right (detail panel) | Information about the chosen image (8-2) |

First, choose a folder from the folder list on the left, and its images appear in the center.

> **Tip: new images appear automatically (v0.12.9+)**
> Images generated in Workflow Studio join the list as soon as they are saved, even while another tab is open.
> Images generated elsewhere, such as on ComfyUI's node screen, join the list when you open the Gallery tab.
> The selected image and the scroll position stay as they are.
> If you generate elsewhere while the Gallery tab is already open, or an image does not appear, press **Refresh** on the toolbar.

> **Tip**
> The location of the `output` folder that is read can be changed with **"Gallery Output Folder"** in the Settings tab.
> The first time you change it, you need to enter a **confirmation code** (Chapter 11, section 11-5).

### Switching the display, searching and sorting
As in other tabs, you can do the following.

- **Thumbnail / Table** - switch between thumbnail display and table display
- **Search box** - search by file name, tags, memo and **the contents of the prompt**. If you turn on the **S** button next to it, you can search by the meaning of a sentence (8-6)
- **Sorting** - Date (Newest) / Date (Oldest) / Name A-Z / Name Z-A
- **Star** - show favorites only
- **x Clear** - clear all filters at once

> **Tip**
> In the search box you can also search by words in the prompt.
> For example, searching "cat" finds images whose prompt contains cat.
> (Prompt search targets images that you have opened once in the detail panel)

### Looking large, and comparing
- Clicking an image shows it large in the right-hand detail panel.
- **Hold the Ctrl key** and click images to select several.
  Select two to four and press **Compare** to view them side by side.

Lining up images made by changing only the seed or the model makes the differences easy to see.

### Organizing
- You can sort with **favorites (star), tags, memo and groups** (set in the detail panel).
- You can select several and add them to a group together, or move them to another folder.
  The screen for choosing the destination (**Move To...**) has a filter box: enter part of a folder name to narrow the candidates, and press Enter to move to the first candidate.
- Pressing **Export** bundles the chosen images into a ZIP file for download.

> **Caution**
> Using **Delete** in the detail panel, or **Delete File** for a multiple selection, deletes the image files themselves.

---

## 8-2 Reading generation settings from metadata

When you click an image, four tabs appear in the right-hand detail panel.

| Tab | Contents |
| --- | --- |
| Prompt | The prompts used to generate the image (the tab shown first) |
| Info | File name, size, date, tags, memo |
| JSON | The workflow embedded in the image (JSON) |
| Groups | Group settings |

### Checking the prompt
The **Prompt** tab lists the prompts that were embedded in the image.
Positive ones are marked **POS**, negative ones **NEG**.
Text that cannot be told apart is shown without a mark.
Clicking an item shows the whole text.

### Examining more closely (the Metadata subtab)
When you want to know in detail even the models and LoRAs used, press the **Metadata** button in the detail panel
(or click an image while holding the Alt key).
The Gallery's **Metadata** subtab opens and the following information is shown in an organized way.

- **Models** - Checkpoint, VAE, Diffusion Model, Text Encoder (center column)
- **LoRA** - the LoRAs used and their strength (center column)
- **Other models** - ControlNet, CLIP Vision, upscalers, LLMs inside the workflow and so on, with the kind shown on the right (center column; v0.13.0 and later)
- **Prompt** - positive and negative (center column)
- **Settings** - the image size (width x height), and the KSampler's Seed, Steps, CFG, Sampler, Scheduler and Denoise (right column; v0.7.14 and later)
- **Nanobanana** - the generation history of images made in Comic Creator's nanobanana tab: engine, model, prompt and so on (right column; only for matching images)

> **Tip: images and videos made with partner APIs (v0.13.0+)**
> The model name, prompt and seed can also be read from files made with ComfyUI's partner API nodes, such as Seedance, GPT Image, Kling and Seedream.
> The model name appears under **Diffusion Model**. If the node has no model name, the name of the node is shown instead.

> **Caution: what cannot be read**
> - Text that an LLM inside the workflow writes at each generation, because it is not stored in the file (the original text given to the LLM can sometimes be read)
> - Some prompts that are assembled from several pieces of text

With the buttons beside the prompt, you can send the contents to other tabs.

| Button | What it does |
| --- | --- |
| Copy | Copy |
| GenUI:P / GenUI:N | Put it into GenerateUI's positive / negative |
| Prompt:P / Prompt:N | Put it into the positive / negative of a preset in the Prompt tab |

> **Tip: you can also examine images you found online**
> If you **drop** an image file onto the left side of the Metadata subtab, you can examine that image's information.
> Besides ComfyUI images, PNG images made with SD WebUI (AUTOMATIC1111), SD Forge and Fooocus are also supported.
> Handy when you want to know how an image found on a distribution site was made
> (however, it cannot be read from images whose metadata was stripped when they were posted).

---

## 8-3 Reproducing the same settings

The handiest use of the Gallery is to **generate again with the same settings as an image you like**.
There are two ways.

### Method 1: Reproduce in GenerateUI (Load GenUI)
1. In the Gallery, click the image you want to reproduce.
2. Press the **Load GenUI** button in the detail panel.
3. The workflow embedded in the image is loaded into GenerateUI.

After that, as in Chapter 5, you can generate while changing the prompt a little or changing the seed.

> **Tip**
> **When you want to make the same image again (v0.8.3 and later)**
> The workflow embedded in the image also contains the seed value from that time.
> If you set the generate panel's seed mode to **Workflow** and press Generate, it generates with that seed as it is.
>
> If the mode stays at Random, it generates with a different seed.
> Also, if you use Fixed, paste the value of the **Seed** field in the **Settings** subtab into the generate panel's **Seed** field (because the generate panel's value takes priority).

### Method 2: Reproduce on ComfyUI's node screen (Copy & Send Canvas)
1. In the Gallery, click the image you want to reproduce.
2. Open the **JSON** tab in the detail panel.
3. Press **Copy & Send Canvas**.

The workflow that made that image is loaded onto ComfyUI's node screen.
Use this when you want to adjust things in detail on the node screen.

> **Caution**
> If a message says "this image has no ComfyUI workflow embedded", it cannot be reproduced.
> This applies to images made with settings that do not save workflow information, and images edited or compressed with other software.

### Using an image as material for the next generation
You can also use a Gallery image as an "input image" for generation.

| Button | What it does |
| --- | --- |
| Send GenUI Image | Sets the chosen image as the input image (LoadImage node) of the GenerateUI workflow |
| Send to LI node | Sets the chosen image on the image-loading node currently selected on ComfyUI's node screen |
| Image Edit | Opens the chosen image in the Image Edit tab (Chapter 11) |
| Send CC Layout | Sends the chosen image to Comic Creator's Layout tab (the selected panel / overlay) (shown only when the Gallery is opened inside Comic Creator; Chapter 11, section 11-6) |
| Send CC Image | Sends the chosen image to Comic Creator's Image tab (as a new layer if a document is open, otherwise as a new canvas; videos are not supported; shown under the same condition as Send CC Layout) |

Handy when redrawing a generated image further with an I2I (image to image) workflow.

---

## 8-4 ImagePrompt and Style_Catalog

### ImagePrompt - building prompts from sample images
**ImagePrompt** is a subtab for building prompts by choosing visually,
with "sample images" and "prompts" lined up as sets.

1. Click a sample image and the prompt of that image appears on the right side.
2. Press **+ Add** and it is added to **Selected Prompts**.
3. After adding several, a **Final Prompt**, with them joined by commas, is produced.
4. Use **Copy** to copy it and paste it into GenerateUI or a preset.

Put the sample images in the `ws_image_prompt` folder, which is created automatically inside the `output` folder.
If you put a `.txt` file with the same name as the image (its contents being the prompt) alongside it, it becomes usable as a sample.

> **Example**
> `ws_image_prompt/hairstyle/ponytail.png` and `ws_image_prompt/hairstyle/ponytail.txt` (contents: `ponytail, long hair`)

### Style_Catalog - choosing styles by sample images
The styles introduced in Chapter 7 are hard to picture from their names alone.
In **Style_Catalog**, you can line up sample images for each style and choose by how they look.

Sample images are made with **Create Catalog** in the top bar of GenerateUI.

1. Load a workflow that makes images from text into GenerateUI.
2. In the **Style** section of the **Batch** subtab, tick the styles you want samples of.
3. Press **Create Catalog** in the top bar, decide the destination folder and run.
4. Press **Catalog** in the top bar to move to Style_Catalog in the Gallery.

When you choose a sample image in Style_Catalog and press **Select as Style**,
GenerateUI's style switches to that style.

> **Tip**
> How a style takes effect changes with the model.
> If you separate the destination folders by model, they are easier to compare.

---

## 8-5 Eagle integration and PSD export (optional)

From here on, these are features only for those who need them.

### Eagle integration
**Eagle** is paid software for organizing images.
If you enable **Eagle integration** in the Settings tab, images generated in GenerateUI can be automatically saved to Eagle together with information such as the prompt.
If you manage images in Eagle, give it a try.

### PSD export
Select several images in the Gallery and press **Create PSD**,
and you can make a PSD (Photoshop format) file with each image stacked as a layer.
Handy when you want to gather difference images together and finish them in image-editing software.

> **Caution**
> To use PSD-related features, an extra Python package (psd-tools) is needed.
> If it is not installed, the installation method is shown in an error message (Chapter 11).

---

## 8-6 Finding images by "meaning" (semantic search)

Normal search finds images whose file name, tags or prompt characters match.
**Semantic search** (v0.8.2 and later) searches by the "meaning" of an image.
For example, if you enter "a city street at dusk", it finds images with a matching mood even when the prompt does not contain those words.
You can also bring up a list of **similar images** to the one you choose.

### How to use it
1. Turn on the **S** button next to the search box. The search box switches to semantic search, and a second row appears on the toolbar.
2. Press the **gear** (settings) button on the second row and build the **index** (an index for searching) (see below).
3. Enter a sentence in the search box and press **Enter**. Results line up in score order, with the score shown on each thumbnail.
4. Select an image and press **Similar** on the second row, and images similar to it line up. Select another image and press the **refresh** button to redo the similar-image list for that image. Press **Similar** again to return to the normal display.

> **Tip**
> Sorting and tag/group filtering do not apply to semantic search results.
> The search range is inside the folder you have selected (including subfolders).
> A folder with a green dot next to its image count has all the images directly in it indexed.

### Choosing a model (the "Model" tab of the gear)
| Model | Characteristics | Preparation |
| --- | --- | --- |
| Gemini Embedding 2 | Computed on Google's service. Fast. Images are sent to Google | Get an API key, write `GEMINI_API_KEY=key` in the plugin's `.env`, and restart ComfyUI |
| EmbeddingGemma 2 | Computed inside your computer with **Ollama** (local, free). Nothing is sent outside | Install and start Ollama, then run `ollama pull embeddinggemma-2:740m` (or the lighter `embeddinggemma-2:440m`). On the Model tab, choose the **Ollama URL** (usually unchanged) and the **Model size** |

> **Caution: when using Gemini**
> Images are sent to Google's service. Content sent under the free tier may be used by Google to improve its products.
> If you have many images you do not want to expose, choose the local EmbeddingGemma 2.
> Write the API key only in `.env`, and do not show it to others.

### Building the index (the "Index" tab of the gear)
1. Choose the target folder (you can also choose whether to include subfolders).
2. Choose "new only" or "rebuild all" and start. Progress is shown, and you can stop partway.
3. The index is one shared across all folders. You may build it a little at a time, folder by folder.

When you change the model or the vector dimension, a **rebuild of everything** is needed.

### Speed guidelines and settings
- Since v0.8.14 the local EmbeddingGemma 2 runs in Ollama (the earlier way of running it in ComfyUI's Python was removed).
  On an NVIDIA GPU it takes about 0.1 to 0.2 second per image. When indexing finishes, the model is unloaded from GPU memory automatically.
- Ollama must be running while you build the index and while you search.
- The 740m (text + image + audio) and 440m (text + image, lighter) model sizes return the same results, so switching does not need a rebuild.
  Indexes made with v0.8.13 or earlier keep working as they are.
- In the **Search** tab, you can decide the "minimum score" for similar-image and text search, and the maximum number of results.
  Because the score level differs by model, it is saved per model.

---

## 8-7 Handling audio files, and converting

As opportunities to make music and sound effects in ComfyUI have increased, the Gallery can handle audio files too (v0.8.0 and later).
Supported are WAV, MP3, OGG, M4A, FLAC and Opus.

- In the list, a waveform thumbnail and a note badge are shown. The waveform color differs by format (MP3 blue, WAV green, FLAC amber, OGG/Opus purple, M4A pink).
- When you select one, the waveform and a player appear in the right-hand detail panel, and you can play it right there.
- For audio saved with a workflow (`prompt` / `workflow`) embedded, the Prompt and JSON tabs also work.
- Videos (MP4 and WebM) can be listed in the same way. With the **Send to LV node** button, you can send the chosen video to the **Load Video** node selected on the ComfyUI screen (the video version of Send to LI node for images).

### Converting files
When you select several items including audio or video, **Convert...** appears on the bulk-action bar.

1. Select the files you want to convert and press **Convert...**.
2. Decide the output format (FLAC / MP3 / Opus / M4A / WAV) and, if needed, the bitrate, sample rate and number of channels.
3. When run, the result is saved as a separate file in the same folder (if the same name exists, a number is added such as `name_converted`, and nothing is overwritten).

When you choose a video, only the audio track is extracted and saved.

| Carried over | Description |
| --- | --- |
| Workflow information | Carried over to MP3, FLAC, Opus and M4A. It cannot be carried over to WAV (a notice appears) |
| Favorites, tags, memo, groups | You can choose whether to carry them over |
| Deleting the original file | You can choose whether to delete it after a successful conversion (with a confirmation screen) |

> **Tip**
> OGG can be played, but cannot be chosen as an output format of conversion.
> You can convert with Workflow Studio alone, without installing other video-editing software.

> **Tip: use in the Video tab**
> In the Asset subtab of Video, you can set an audio file as "Set as BGM" or "Add as sound" (Chapter 11, section 11-4).

---

## 8-8 Viewing 3D models (v0.9.4+)

The results of ComfyUI workflows that make 3D models (such as image to 3D) can also be checked in the Gallery.
Supported formats are GLB, glTF, VRM, PLY (mesh, point cloud or Gaussian splat) and SPZ.

- They are listed with a "**3D**" badge. The thumbnail is drawn by your browser the first time the file appears in the list and is then kept on the server
  (files over 128 MB get one when opened).
- When selected, the file is shown in 3D in the built-in viewer of the detail panel on the right. Double-click to enlarge it.

| Action | What it does |
| --- | --- |
| Drag | Rotate |
| Right-drag | Move (pan) |
| Mouse wheel | Zoom in / out |
| ⟲ (reset) button | Return to the starting view |

- For a model saved with ComfyUI's **SaveGLB**, the workflow can be read just like an image's (sections 8-2 and 8-3).

> **Caution**
> - 3D files cannot be sent to Image Edit, GenerateUI, Tagger or Feeder.
> - Some `.gltf` files refer to separate `.bin` or image files. Moving or deleting in the Gallery only affects the `.gltf` itself, so do not change where those files are.

> **Summary of this chapter**
> - In the Gallery's Output, you can look back at generated images folder by folder. New images are added automatically. You can also search by words in the prompt
> - The detail panel's Prompt tab shows right away the prompt used to generate the image
> - With "Load GenUI" you can reproduce the same workflow in GenerateUI, and with "Copy & Send Canvas" on the node screen
> - To reproduce, set the seed mode to Workflow (or Fixed)
> - If you drop an image onto the Metadata subtab, you can examine the models, LoRAs and prompt in detail. Files made with partner APIs work too
> - With the S button you can search by the meaning of a sentence or by "similar images" (semantic search)
> - Audio files can also be listed, played and converted
> - 3D models (GLB, glTF, VRM, PLY, SPZ) can also be turned around and checked in the Gallery (8-8)

---

# Chapter 9 The WS Library - Using It Inside the ComfyUI Screen

In the chapters so far, we mainly used the main part of Workflow Studio (the screen with the row of tabs).
In this chapter, we use the **WS Library (Workflow Studio Library)** that opens beside ComfyUI's node screen.

With the WS Library, you can use the workflows, nodes, models and prompts you organized in Workflow Studio
**just by dragging and dropping onto the node screen**.
It is a feature whose convenience you feel more the longer you spend working on the node screen.

---

## 9-1 Opening the WS Library

1. Open ComfyUI's node screen.
2. Press the **WS Library** button (the icon of lined-up squares) added to the top menu.

A panel opens at the edge of the screen. Press the button again to close it.

### Six tabs
At the top of the panel, single-letter tabs are lined up. Hovering the mouse shows the proper name.

| Tab | Name | What you can do | In this book |
| --- | --- | --- | --- |
| W | Workflows | Load workflows | 9-2 |
| N | Nodes | Place nodes and node sets | 9-2 |
| M | Models | Place nodes that load models | 9-2 |
| P | Prompts | Place or copy saved prompts | 9-2 |
| I | Information | Inspect images and workflows and place the materials used | 9-3 |
| A | AI TOOL | Use AI features such as translation and chat | Chapter 10 |

Inside each tab there are further small tabs (subtabs).
In many tabs, the following subtabs are common.

- **All** - everything
- **Favorites** - things registered as favorites in the main Workflow Studio
- **Groups** - by the groups made in the main Workflow Studio

Also, in each subtab's search box, you can narrow down by typing a name.

> **Tip**
> What is shown in the WS Library is linked to the organization done in the main Workflow Studio (favorites, groups, badges).
> The better you organize in the main part, the easier the WS Library is to use.

---

## 9-2 Placing onto the canvas with drag and drop

The basic operation of the WS Library is very simple.

| Operation | What happens |
| --- | --- |
| Drag and drop onto the canvas | Places or loads it at the dropped position |
| Double-click | Places or loads it near the center of the screen |

### W - Load a workflow
When you drag a workflow onto the canvas (or double-click it), that workflow is loaded.
It behaves the same as when you drop a workflow file from the file explorer.

Subtabs: All / Favorites / Groups / By Badge (by badge)

> **Tip**
> If you opened the main Workflow Studio from a bookmark and "Send to Canvas" is unavailable,
> the target workflow is shown in this W tab, so drag it from here (Chapter 4, section 4-6).

### M - Place a model
When you drag a model onto the canvas, **a loader node with that model already chosen** is placed.

| Kind of model | Node placed |
| --- | --- |
| Checkpoint | Load Checkpoint (CheckpointLoaderSimple) |
| LoRA | Load LoRA (LoraLoader) |
| VAE | Load VAE (VAELoader) |
| ControlNet | Load ControlNet Model (ControlNetLoader) |
| UNET | Load Diffusion Model (UNETLoader) |
| TextEncoder | Load CLIP (CLIPLoader) |
| Hypernetwork | HypernetworkLoader |

The trouble of finding a node in a list, placing it, choosing the file name from a pull-down and so on goes away.
After placing it, you connect it with lines to other nodes and use it.

Subtabs: All / Favorites / Groups / By Type (by kind)

> **Tip**
> There is no loader node for Embeddings, so they cannot be placed on the canvas.

> **Tip: placing LoRAs in bulk**
> In a LoRA group, an item called **All N LoRAs** (N is the number of LoRAs in the group) is shown.
> If you drag it, a `Lora Loader (LoraManager)` node containing all the LoRAs in the group is placed.
> (The custom node **ComfyUI-Lora-Manager** is required)

### P - Place a prompt
When you drag a saved preset (Chapter 7) onto the canvas,
a **Prompt Text (WFS)** node containing the positive and negative prompts is placed.
This is a node bundled with Workflow Studio, and it outputs the prompt text.

If you only want to paste the prompt, you can copy it with the **P** (positive) / **N** (negative) buttons on the item.

Subtabs: All / Favorites / Categories (by category) / Groups

### N - Place a node
When you drag a node onto the canvas, that node is placed.
If you register frequently used nodes as favorites in the **Nodes** tab of the main Workflow Studio, you can take them out quickly.
In the N tab's list, **Alt + click** a node to switch its favorite on or off on the spot (v0.8.0 and later).
The N tab opens faster than before, because it shows the list first without waiting for the nodes' detailed information.

Subtabs: All / Favorites / Groups / Sets / Category (by category) / Package (by custom-node package)

### Node sets - saving a frequently used combination as a whole
A **node set** is a bundle of several nodes and their connections saved together.
If you save "a group of nodes you always use in the same combination", you can place the whole thing with one drag.

**Making a node set**
1. On ComfyUI's node screen, select the nodes you want to save (click while holding the Ctrl key, or drag to select a range).
2. **Right-click** on the selected nodes and choose **Save as Node Set**.
3. Save it with a name.

**Using a node set**
From the **Sets** subtab of the WS Library's **N** tab, drag it onto the canvas.

> **Example**
> It is handy to make sets of parts you want to add afterwards to any workflow,
> such as "a group of nodes that automatically corrects faces" or "a group of nodes for upscaling".

---

## 9-3 Inspecting the contents of an image in the Information tab

The **I (Information)** tab is a feature that inspects image and workflow files and lets you
**place the models and prompts that were used straight onto the canvas**.
Think of it as the Gallery's metadata (Chapter 8, section 8-2) made usable inside the node screen.

### How to use it
1. Open the **I** tab of the WS Library.
2. Drop the file you want to inspect (a PNG, WebP, MP4 or WebM image or video made in ComfyUI, or a workflow JSON) onto the panel.
3. The materials found in the file are shown, split into subtabs.

| Subtab | Contents | When dragged onto the canvas |
| --- | --- | --- |
| model | Checkpoint, VAE, Diffusion Model, Text Encoder, and Other models (v0.13.0+) | The corresponding loader node is placed (Other models are display only) |
| lora | The LoRAs used and their strength | A LoRA loader node is placed |
| Prompts | Positive (POS) and negative (NEG) prompts | A text-encode node containing the prompt is placed |

Clicking a prompt item shows the whole text, and **Copy** also copies it.

### When it is handy
- "I want to build a new workflow with the same model and LoRAs as that image I made before"
- "I just want to borrow the prompt from a workflow I found online"
- "Which LoRA did this image use, and at what strength?"

The point is that rather than loading the whole workflow, **you can take out and use only the parts you need**.

---

## 9-4 Changing the look of the WS Library

From the **gear button** inside the WS Library panel, you can set the panel's colors.

- The panel's background color
- The sub-header's background color
- Text color, and the color of auxiliary text
- Border color

If you adjust them to match ComfyUI's theme, you can use it without any sense of mismatch.
The settings are saved in the browser and applied the next time you open it.

> **Summary of this chapter**
> - The WS Library is a "shelf of materials" that opens beside ComfyUI's node screen
> - From the W, N, M and P tabs, you can place workflows, nodes, models and prompts by dragging (or double-clicking)
> - If you drag a model from the M tab, a loader node with the model already chosen is placed
> - With "Save as Node Set" in the right-click menu, you can save a combination of frequently used nodes
> - If you drop an image onto the I tab, you can take out and use the models, LoRAs and prompts that were used

---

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

---

# Chapter 11 Even More Features (Overview)

By now, you have covered the basic usage of Workflow Studio from start to finish.
This chapter introduces the tabs and features not yet covered, focusing on **what you can do with them**.
You do not need to use everything right now. Keep in the back of your mind that "you can do this too",
and try them when you need them.

---

## 11-1 The Nodes tab - listing the installed nodes

In the **Nodes** tab, you can list all the nodes installed in ComfyUI.

- **Search and filtering** - narrow down by name, category and package (which custom node it belongs to). Even with thousands of nodes, the list appears first and search runs lightly (v0.8.0 and later).
- **Detail panel** - when you select a node, you can check the kinds of its inputs and outputs (the I/O specification).
- **Favorites, groups and tags** - organize the nodes you use often.

Nodes you register as favorites or in groups here are shown in the **N** tab of the WS Library,
and can be placed by dragging onto the node screen (Chapter 9).

> **When it helps**
> "I installed a custom node but can't tell what nodes were added"
> -> narrow down by **Package** and you can see the list of nodes contained in that custom node.

---

## 11-2 Tagger - automatically making tags from images

The **Tagger** tab is a feature that reads an image and automatically makes tags that describe it (such as `1girl, long hair, smile`).
It can be used for making prompts for anime-style models, and for tagging images for training.

### Three subtabs
| Subtab | What you can do |
| --- | --- |
| Single | Make tags from one image |
| Batch | Tag the images in a folder in bulk (it can also write out a `.txt` file with the same name as each image) |
| DB | Search and edit the records of images you tagged |

### How to use it (Single)
1. Drop an image onto the preview area (you can also open it from the **Tagger** button in the Gallery's detail panel).
2. Choose the model to use and press the run button to make tags.
3. Use the result.

   | Button | What it does |
   | --- | --- |
   | GenUI:P | Adds it to GenerateUI's positive prompt |
   | Send to Prompt | Adds it to the positive prompt in the Prompt tab |

With the **threshold** slider, you can adjust how certain a tag must be to be shown.
Raising the number leaves only fewer, more certain tags; lowering it gives more.

### Folders for bulk tagging (Batch)
You can use the Gallery folders and ComfyUI's `input` folder as they are.
If you choose another folder, such as one with training images, you are asked for the **confirmation code** the first time (v0.15.4 and later, 11-5).
A shared folder on the network can be used only when the Gallery folder itself is there.

### Preparation needed
To use Tagger, you need the following preparation.

1. Put a **model for tagging** (such as WD Tagger) in ComfyUI's `models/tagger/(model name)/` folder.
   Put a `.onnx` file and `selected_tags.csv` in the folder.
   **PixAI Tagger v1.0** (v0.8.10 and later) also works. From the community conversion on Hugging Face (`Mexes/pixai-tagger-v1.0-onnx-fp32-fp16-int8`),
   put one `.onnx` file (`model_fp16.onnx` is recommended for a GPU) together with `selected_tags.csv` and `preprocess.json` in one folder, and it is detected automatically.
   When you choose a PixAI model, the threshold sliders switch to PixAI's recommended values (0.17 / 0.27).
2. Install the **extra Python packages**.
   Use the `requirements.txt` in the Workflow Studio folder.

   ```
   (ComfyUI's Python) -m pip install -r requirements.txt
   ```

   The location of "ComfyUI's Python" differs by environment. Check the table in Chapter 2, section 2-6
   (for example, for the Windows portable version it is `python.exe` inside the `python_embeded` folder).

> **Caution**
> Installing into the Python that was already on your computer cannot be used from ComfyUI.
> Always install into **the Python that ComfyUI uses**.
> If you are not sure, there is also a method of installing packages with a ComfyUI Manager feature.

> **Caution: check that it runs on the GPU**
> On an NVIDIA GPU, Tagger takes less than a second per image, but on the CPU, PixAI takes about 20 seconds per image.
> If it is very slow, check that the GPU package is installed correctly (Chapter 12, section 12-5).

> **Tip**
> You can also combine it with the local AI image reading (VLM) from Chapter 10 to make tags that combine both results.

---

## 11-3 Image Edit - touching up generated images

The **Image Edit** tab is a simple image-editing tool with layers.
You can put text on a generated image, or make a mask for redrawing part of it.

### Main features
| Tool | What you can do |
| --- | --- |
| Select | Move, scale and rotate layers |
| Draw | Draw with a pen (pen-tablet pressure is also supported) |
| Text | Put in text |
| Shape | Draw rectangles, circles and lines |
| Fill | Fill and gradients |
| Mask | Specify the part you want redrawn (making a mask) |
| Blur | Blur and mosaic |
| BG Remove | Remove the background |
| Inpaint | Redraw the masked part with the GenerateUI workflow |

- Open an image by drag and drop, **File Open**, or the **Image Edit** button in the Gallery.
- Save the edited image with **Save PNG** (download), **Save to Gallery** and so on.
- Undo with **Ctrl + Z**, redo with **Ctrl + Y**.

### Draw colors and shortcuts (v0.9.3+)
When you choose **Draw**, a **color palette** appears in the second row of the tool options.

- It shows **Color 1 / Color 2**, 20 basic colors and 20 custom slots. Click a color to paint with it.
- Click **+** or an empty slot to register the current color as a custom color. Right-click a color to register, edit or delete it (basic colors can be changed too, and returned to their original color).
  Registered colors are saved per browser.
- The **eyedropper** button next to **Color** on the right picks a color from the canvas (Esc cancels).
- The starting colors are black (Color 1) and white (Color 2).

| Key (while Draw is active) | What it does |
| --- | --- |
| D / E | Draw / Erase |
| X | Swap Color 1 and Color 2 |
| [ / ] | Make the brush smaller / larger |
| B | Open or close the brush picker (Esc also closes it) |

### Inpainting (redrawing part of an image)
The handiest use of Image Edit is **inpainting**.
It is for when "I want to redraw only the face" or "I want to fix only the place where the hand broke".

1. Load an inpainting workflow (such as the bundled sample `ws_inpaint_basic`) into GenerateUI.
2. Open the image in Image Edit and paint the part you want redrawn with **Mask**.
3. Run it with the **Inpaint** tool, and only the painted part is redrawn.

> **Tip**
> To use a higher-quality version of background removal, or more advanced masking,
> the author's separate custom node **comfyui-mask-editor-one** is needed.
> Saving and loading in PSD format requires an extra Python package (psd-tools).

---

## 11-4 Video - making and joining videos

The **Video** tab is a dedicated screen for making short videos from images or text using video-generation models.

### Supported video-generation models
- **MiniMax H3** (text to video, image to video)
- **LTX-2.5** (text to video, image to video, and video from specified first and last images)
- **Wan2.2 14B** (text to video, image to video)
- **FastH3** (text to video, image to video)
- **Pika-H3-Flex** (text to video, video from specified first and last images, reference to video)
- **FastH3 OmniRef** (MiniMax H3 reference to video, v0.8.14 and later)

You load a matching workflow with **Load in Video** in the Workflow tab and use it (Chapter 4, section 4-6).

> **Tip**
> Up to v0.12.3, many official ComfyUI templates saved in the newer format (MiniMax H3, FastH3, Pika-H3-Flex, Wan2.2 14B) were rejected as unsupported (fixed in v0.12.4).
> In Wan2.2 image to video, the image set in First Image used to be ignored; that is fixed as well.

### Main features
| Subtab | What you can do |
| --- | --- |
| Plan | Divide a video into "blocks", decide the prompt, length and first/last image for each block, and generate in order |
| Edit | Line up generated videos and images, then cut, join, add text and BGM, and export |
| Asset | List generated videos, images and audio. Audio can be set as BGM or added as sound (the Audio Only type filter shows audio only) |

There are also the **Frame** feature, which saves a favorite scene of a video as a still image, and **GIF**, which converts a video to an animated GIF.

> **Tip**
> The **Prompt** field of a Plan block also has the Prompt Translation globe button (Chapter 5, section 5-10).
> With **Video Plan - Run** turned on in Settings, you can run the plan with prompts in your own language and send only English.

> **Note**
> Up to v0.9.8, with workflows saved by newer ComfyUI versions, the prompt, length (Duration) and Turbo settings entered in Plan were not applied, and the values saved in the workflow were used instead (fixed in v0.9.9).
> Because Plan values are applied now, running the same plan as before may give different results.

> **Tip: when a model cannot be found (v0.12.4 and later)**
> If a model in the workflow is not on your computer, pressing **Run** shows which model will be replaced with what, and asks "Generate anyway?"
> Video generation takes time, so if an unrelated model would be used, press **Cancel**, get the right model and try again.
> Models that are not actually used, such as a LoRA turned off inside the workflow, may also appear in the list.

### Register as Asset and audio conversion (v0.8.9 and later)
- **Register as Asset** - a button in the Video Source panel on the left. It copies a video from your PC into the output folder (`output/video`) and registers it in the "Video Assets" group.
  Once registered, it appears in the Asset subtab list and can be used in Edit and elsewhere.
  Videos already in the output folder (ones chosen in Asset or generation results) are only tagged into the group, not copied. If the name already exists, a number is added after it.
- **Convert audio...** - a button next to the crop buttons in the Edit subtab. It converts only the audio of the selected video clip to FLAC, MP3, Opus, M4A or WAV and saves it into `output/video`.
  It is the same dialog as Gallery's Convert. Only video clips that contain audio are covered.
- Pressing the audio-conversion button opens the dialog below. Choose the **output format** (such as FLAC), the **sample rate** and the **channels**, then press **Convert**.
  If you check the option to carry over the embedded prompt/workflow tags, the original video's information is kept in formats that can hold tags (such as FLAC).

- The Video Source panel is a little wider, the file name shows on one line, and the buttons sit in a single row.

### Reference to video (FastH3 OmniRef / Pika-H3-Flex) (v0.8.14 and later)
These workflows make a video from **reference images** instead of a first and last frame,
so the image fields in the Plan subtab are renamed:

- **Reference Image** - the first reference image (the usual First Image field)
- **Reference Image 2 (optional)** - the second reference image (the usual Last Image field)

- Prompt, duration (seconds), aspect ratio and so on work the same as for other video workflows.
- A block whose image field is left empty with **None** or **Clear** is generated without that image, even if the workflow has a reference image wired in.
  Blocks added with "+ Block" start with empty images, so set an image on each block that needs a reference.
- Choosing **Use previous block's last frame** makes the last frame of the video actually generated by the previous block the first reference image of that block.
- The Asset subtab buttons also change to "Set as Reference Image" and "Set as Reference Image 2".

### Setting a guide or source video (Input Video, v0.12.5 and later)
When you load a workflow that contains a **Load Video** node (ControlNet, or Character Swap, which replaces the person in a video),
blocks in the Plan subtab get an **Input Video (control / reference)** field.

- You choose the video in the same way as in GenerateUI (Chapter 5, section 5-11): pick one from the list or drop one from your PC.
- A block left on "From workflow: ..." uses the video saved in the workflow.
- Each block can use a different video, and Plan Save keeps the choice.

Plan has no fields for ControlNet settings such as Strength. Adjust them in GenerateUI, save the workflow, and load that workflow.

> **Caution**
> Every block uses its input video **from the beginning**. It does not continue from where the previous block ended.
> To use one long video as the guide for several blocks, first cut it into parts (for example in the Edit subtab) and set one part on each block.

### Faster, lighter or cleaner MiniMax H3 videos (speed settings, v0.12.6 and later)
With MiniMax H3 and FastH3 workflows, you can adjust speed, memory use and finish in the settings of the Plan subtab.

| Field | What it does |
| --- | --- |
| Turbo Mode | Generates quickly with fewer steps. Needs the matching Turbo LoRA |
| Strength / Steps | How strongly the Turbo LoRA works, and the number of steps while Turbo is on |
| Context Windows | Saves GPU memory by generating a long video in shorter, overlapping sections |
| Window Length | Length of one section in frames. 124 (about 5 seconds) in the official templates |
| Window Overlap | Overlap between sections in frames. 39 in the official templates |
| Latent Upscale | Enlarges a small video and refines it in a second pass. Needs a dedicated model |
| Upscale Factor | How much to enlarge (1 to 2 times). 1.5 in the official templates |
| Sparse Attention | For FastH3. Skips part of the calculation to go faster. Helps most with long or large videos |

- Only the fields whose feature exists in the loaded workflow can be used. The others are grayed out.
- If you do not change a value, the setting saved in the workflow is used.
- These settings are shared by the whole plan (they cannot differ between blocks). Plan Save keeps them.
- Window Length and Window Overlap are corrected automatically to a nearby number the model can use (22, 39, 56, 73, 90, 107, 124 and so on).

**Choosing by purpose**

| What you want | Suggested settings |
| --- | --- |
| Trying it for the first time | Keep the video within 5 seconds, with Context Windows and Latent Upscale off |
| Quick drafts | Turn on Turbo Mode. For Steps, about 8 for text or image to video, and 4 for reference to video |
| Out of memory on long videos | Turn on Context Windows. If that is not enough, lower Window Length to 107 |
| Visible joins between sections | Raise Window Overlap to 56 (this takes more time) |
| A cleaner final video | Turn on Latent Upscale with Upscale Factor 1.5 |

> **Tip: the Latent Upscale model**
> Put `minimax_h3_latent_upscaler_3d_v1_bf16.safetensors` (about 690 MB) in `ComfyUI/models/latent_upscale_models/`.
> To find where to download it, open an official MiniMax H3 template in ComfyUI and read the notes on the canvas.
> The notes say the model is required even when upscaling is off, but when you generate from Workflow Studio with Latent Upscale off, you do not need it.

> **Tip**
> Settle the content first with small videos and Turbo on, then raise the settings and generate again. This cuts waiting time.

> **Caution**
> Video generation uses far more GPU memory and time than image generation.
> Check the required specs of the model before trying it.

---

## 11-5 Main items of the Settings tab

In the **Settings** tab, you configure Workflow Studio as a whole.
Items are collapsed, so click a heading to open it.
Here we mainly introduce items not covered in earlier chapters.

| Item | Contents | Related chapter |
| --- | --- | --- |
| Theme | Screen color scheme and font | Chapter 3 |
| UI Language / Summary Language | Display language | Chapter 2 |
| Tabs | Show, hide and reorder the tabs at the top of the screen (v0.12.8 and later) | Below |
| Text Size | Size of text such as in the prompt fields | Chapter 3 |
| Workflow Data Folder | The folder workflows are read from | Chapter 4 |
| Gallery Output Folder | The folder shown in the Gallery | Chapter 8 |
| Default Workflow | The workflow automatically loaded into GenerateUI when you open Workflow Studio | Below |
| Default Checkpoint | Automatically replaces the model when loading a workflow into GenerateUI | Below |
| CivitAI API Key | For fetching Civitai information (optional) | Chapter 6 |
| Eagle integration (optional) | Automatically save generated images to Eagle | Chapter 8 |
| VRAM Management (Ollama) | Unload AI models from memory before generation | Chapter 10 |
| Prompt Translation (native language -> English) | Turn prompts in your own language into English with the globe button or automatic translation when running | Chapter 5, 5-10 |
| MCP Server (AI agent access) | Lets AI agents such as Claude Code use Workflow Studio | 11-9 |
| Data Management | Backing up and restoring settings and data | Below |

### Tabs (v0.12.8 and later)
You can hide tabs you do not use and change the order of the tabs at the top of the screen. Changes apply immediately.

| Action | How |
| --- | --- |
| Hide or show | Clear or check the box next to the tab name |
| Reorder | Drag the row, or press the up and down arrow buttons |
| Undo all changes | Press **Reset to default** |

- When you open Workflow Studio, the **first visible tab** (the leftmost one on screen) opens. Put the tab you use most at the top of the list.
- The **Settings** tab cannot be hidden (it is marked "always shown").
- Hiding a tab does not delete any data or settings.
- A hidden tab still appears while it is open, when you move to it with a button such as "Load in GenerateUI".
- This setting is saved in the browser you are using. Another browser or computer shows the default order.

### Default Workflow
If you set the basic workflow you always use, it is loaded into GenerateUI automatically when you open Workflow Studio.
You can also set it with the **Set as Default** button on the Workflow tab's detail screen.

### Default Checkpoint
Workflows you get online often specify models you do not have (Chapter 5, section 5-3).
If you set a **Default Checkpoint** and turn it on, each time you load a workflow into GenerateUI,
the Checkpoint is automatically replaced with the specified model. It saves the trouble of choosing a model again.

### Confirmation code (v0.15.4 and later)
When you change an important setting, a **Confirmation code** window may appear.
It keeps other people who can reach your ComfyUI from changing your settings.

| Operations that need the confirmation code |
| --- |
| Changing the workflow, model, Gallery or Tagger folder |
| Changing the location of G'MIC-Qt, used by the filter of Image Edit |
| Using a folder other than the Gallery and `input` in Batch and other functions of Tagger (11-2) |
| Showing, copying or regenerating the token of the MCP server, and changing its switches (v0.15.5 and later, 11-9) |

1. On the computer running ComfyUI, open the file shown in the window (`owner_code.txt` in `custom_nodes/comfyui-workflow-studio`).
2. Enter the 8-character code written there and press **OK**. The code is valid for 5 minutes.

Once you enter it, the same browser does not ask again for 180 days. Enter it once in each other browser or computer.
Folders that are already set keep working, and resetting a folder to its default needs no code.

> **Tip**
> If the file is missing or the code has expired, press **Write the file again**.
> To cancel every browser in which the code was entered, delete `owner_sessions.json` in the same folder.

### Data Management (backup)
In **Data Management**, you can write out the information you organized in Workflow Studio (favorites, badges, groups, presets and so on)
to a file (Export), and read it back to restore it (Import).

With **Full Backup (ZIP)**, you can back up everything together, including folder-based data such as styles and Lab plans.

Since v0.9.10, the settings kept in the browser (groups, badge colors, appearance, AI and VRAM Management settings, presets, the Game tab settings and so on)
are included in both the JSON export and the full backup.
After an import (restore), press the **Reload page** button that appears to apply the browser settings, and then restart ComfyUI.

In the full backup, checkboxes choose whether to include these:

| Checkbox | Contents |
| --- | --- |
| Include the Gallery semantic search index | On by default. Rebuilding it re-embeds every image (with Gemini this costs API usage) |
| Include the TagSpace cache | Off by default. Large, and can be rebuilt in the TagSpace tab |

> **Tip**
> Always take a backup before buying a new computer or reinstalling ComfyUI.
> The information you spent time organizing can be carried over as it is to the new environment.
> (For safety, API keys are not included in backups)

> **Caution: folder settings are not restored without the confirmation code**
> If you restore in a browser where the confirmation code has not been entered, the workflow, model, Gallery and Tagger folders and the location of G'MIC-Qt keep their current values, and the page says so (v0.15.4 and later).
> After restoring on a new computer, set the folders again in the Settings tab.

## 11-6 A companion app: ComfyUI Comic Creator - making manga from generated images

**ComfyUI Comic Creator** (Comic Creator from here on) is a custom node **for making manga** that runs on ComfyUI,
developed by the same author as Workflow Studio.
It is software you install separately from Workflow Studio, but if you install both, they work together.

### What you can do with Comic Creator
| Feature | Contents |
| --- | --- |
| Panel layout | Choose a template and make panels on a page (your own templates can also be registered) |
| Placing images | Place images into panels by drag and drop |
| Speech balloons and text | Vertical and horizontal dialogue, balloons of various shapes, sound-effect text |
| Manga effects | Add speed lines, screen tones, halftone dots and so on |
| Image editing | Image editing with layers (the Image tab) |
| Automatic creation with AI | Draft a story, script and panel layout from a theme with AI (the Auto tab) |
| Export | Output as JPEG / PNG / WebP / SVG / PDF / **EPUB** |

### Working together with Workflow Studio
If you install both, the following integrations are possible.

- **Use Workflow Studio's Gallery inside Comic Creator**
  Workflow Studio's Gallery appears inside Comic Creator, and you can choose generated images and send them to panels with **Send CC Layout** (Layout tab panel / overlay) or to the Image tab with **Send CC Image**.
  (The Send CC buttons are shown only in a Gallery opened inside Comic Creator)
- **Generate images from Comic Creator**
  From the Comic Creator screen, through Workflow Studio (GenerateUI), you can generate images to put in panels (T2I),
  or redraw based on a rough you drew or an image you placed (I2I and inpainting).
  From Comic Creator's Nanobanana+ tab (local mode), you can also run image-editing workflows that use several reference images (Flux.3 Klein, Qwen Image 2.1 and so on) (v0.8.12 and later).

With the flow "make images in Workflow Studio -> put them together as manga in Comic Creator",
you can go from image generation to finished manga entirely inside ComfyUI.

### Installing and launching
1. In ComfyUI Manager's **Install via Git URL**, enter the following URL and install.

   ```
   https://github.com/ketle-man/comfyui-comic-creator
   ```

   (For a manual install, `git clone` into `ComfyUI/custom_nodes/`, same as Workflow Studio)

2. Restart ComfyUI.
3. Press the **CC** button added to ComfyUI's top menu, and Comic Creator opens in a new tab.

> **Tip**
> For detailed usage of Comic Creator, see the **Help** tab inside the app (with search).

---

## 11-7 TagSpace - picking tags and prompts from a "map of meaning" (v0.9.0 and later)

The **TagSpace** tab lays out the prompts, tags and generated images inside Workflow Studio in a 3D space
according to **closeness of meaning**. Things close together mean similar things, so you can browse the space
("which tags are close to this mood?") and pick tags to build a prompt.

### What is in the space
- **Cards** - the sample images of the Gallery's **ImagePrompt** (Chapter 8, section 8-4) with their prompts, shown as thumbnails
- **Tags** - words taken (split at commas) from ImagePrompt prompts, prompts embedded in generated images, wildcards, the Tagger DB and the Prompt library, shown as dots colored by source
- **Gallery points** - some of your generated images, shown as faint dots (each carries the tags of its own prompt)

### Preparation
As with the Gallery's semantic search (Chapter 8, section 8-6), **Ollama** and **EmbeddingGemma 2** are needed.
If the Gallery's semantic index was made with Gemini Embedding 2, rebuild it with EmbeddingGemma 2 first.

### Building the space
Choose the settings in the toolbar and press **Build / Update**.

- **Tags** - how many tags to include. The sources take turns, each in order of how often a tag is used
- **All tags** - when on, every candidate tag is used instead of the Tags number (up to 20,000)
- **Min uses** - leaves out tags used fewer times than this. 2 removes one-off spelling variants and the like
- **Wildcards** - whether wildcards are used as a tag source
- **Gallery points** - how many generated images to show (0 = none)
- **Tagger fill** - tags generated images whose prompt cannot be read, using a Tagger model (OFF / a model name; choose "Gallery points only" or "All images without a prompt")

- The first build takes a few minutes to read image prompts and prepare tags. Later builds reuse the previous results and finish in seconds to tens of seconds.
- The status line shows the numbers of cards, tags and Gallery points. When only part of the candidates is used, "(of N candidates)" is shown.

> **Tip**
> Most distinct tags are words that only appear in wildcards.
> Turning "Wildcards" off and "All tags" on lays out every tag you have actually used (about 10,000 in testing).

> **Caution**
> Tagger fill takes about 0.5 second per image on the CPU. Before choosing "All images without a prompt", check that Tagger runs on the GPU (Chapter 12, section 12-5).

### Looking and searching
- **Drag** to rotate, **right-drag** to pan, and use the **wheel** to zoom.
- Hovering over a point shows its name, thumbnail and prompt or sources.
- The toolbar checkboxes switch Cards, Thumbnails, Tags and Gallery on or off, as well as **Glow** (stars shining in a night sky) and **Twinkle**.
  The checkboxes for each source show or hide tags by source.
- Type words or a sentence in the search box at the top right and press **Enter** (any language). A white mark is placed at that meaning, and nearby cards and tags are listed.

### Picking tags to build a prompt
1. Click a card or tag to select it. Cards and tags close in meaning are listed under **Nearby** on the right.
   (Clicking a Gallery point also lists similar generated images)
2. **Double-click** what you want in the prompt, or press **Add** in **Selection**, or the **+** in the list.
   A card adds its whole prompt, a tag adds the tag itself, and a Gallery point adds that image's tags to the **Prompt** area at the far right.
3. **Add to GenerateUI (Positive)** appends it to the positive prompt of the workflow loaded in GenerateUI (load a workflow in GenerateUI first).
   You can also **Copy** it to the clipboard.

### Searching with the tags of a card or generated image
When you select a card or Gallery point, its prompt tags are shown as buttons under **Selection**.
Click tags to choose them (click again to deselect) and press **Search with selected** to search the space with them.
This helps when you want to find things close to, say, only the hairstyle and clothing of an image.
While tags are selected, the **Add** button in **Selection** becomes **Add selected (N)** and adds only those tags to the prompt area.
With no tags selected it adds the whole item as before (a card's whole prompt, or all tags of a Gallery point).

When a Gallery point is selected, **Selection** also shows an **Open in Gallery** button.
It switches to the Gallery tab, selects the image's folder, and selects the image in the list (its details open on the right).
So that the image is sure to appear, the Gallery's search, favorite, tag and group filters are cleared.
A card's whole prompt can be read under **Full prompt**.

---

## 11-8 Game - play a game, and make images from what you clear (v0.10.0 and later, experimental)

The **Game** tab lets you play mini games, mostly in the style of 1980s computer games.
Each time you clear a stage, a "victory shot" of that game's heroine is generated automatically with ComfyUI (when and what is generated differs a little by game).
Generation runs in the background while you play, so you never have to stop.

The games themselves come in a separate package, **ComfyUI-WFS-Games** (the game pack).
Without the game pack, neither the Game tab nor the "Game Tab" page of the Help tab is shown (nothing else changes).

### Preparation 1: install the game pack
The game pack is not registered in ComfyUI Manager. Install it in one of these ways.

- **With git**: open a command prompt in the `ComfyUI/custom_nodes` folder and run:

```
git clone https://github.com/ketle-man/ComfyUI-WFS-Games
```

- **With a ZIP**: download the latest ZIP from the GitHub releases page (https://github.com/ketle-man/ComfyUI-WFS-Games/releases)
  and extract it into `ComfyUI/custom_nodes`. Name the folder `ComfyUI-WFS-Games`.

Restart ComfyUI and open Workflow Studio; the **Game** tab appears to the right of the TagSpace tab.
The game pack needs Workflow Studio v0.10.0 or later.

### Preparation 2: prepare a workflow for the images
The Game tab generates images with the workflow chosen in its settings. The default is **`ws_game_sdxl_t2i`**, a sample made for the Game tab
(an SDXL (Illustrious) text-to-image workflow, 1216x832, saved to `ComfyUI/output/WFS_Game`).

The Checkpoint saved in the sample is often not on your computer, so set it to your own model:

1. Import `ws_game_sdxl_t2i.png` from the `workflows` folder into the Workflow tab, as in Chapter 4, section 4-8.
2. Load the imported workflow into GenerateUI, choose one of your SDXL Checkpoints under **Model** (Chapter 5).
3. Save it under a name with **Save** (Chapter 5, "Saving the workflow you generated with").
4. In the **Settings** tab on the right of the Game tab, choose the saved workflow under **Workflow**.
   If it is not in the list, press the **Reload workflow list** button next to it.

Other text-to-image workflows work too, as long as they have a positive prompt node.

> **Caution**
> If the Checkpoint saved in the workflow is not on your computer, the game's images fail with an error.
> Generate once in GenerateUI and choose a workflow that works.

### The screen
| Place | Contents |
| --- | --- |
| **Games** on the left | The titles of the installed games. Click one to start it in the center |
| Center | The game. The **◀** / **▶** button at the top left hides and shows the game list. **Restart** at the top right goes back to the title screen |
| **Result** tab on the right | At the top, **About ...** for the selected game (click to open). Below it, cards for the generated images (newest on top) |
| **Settings** tab on the right | Play settings and image generation settings |

**Click** the game screen to send the keyboard to the game (keys pressed there do not affect the rest of Workflow Studio).
The game pauses when you switch to another tab or window.

The **◀** button at the top left of the game (Show / hide the game list) hides the game list on the left so the game gets wider (v0.10.10 and later).
Press it again (it turns into **▶**) to bring the list back. Whether the list is folded is saved in the browser and kept the next time you open the tab.

**About ...** is collapsed at first. Open it to read the game's overview, **[Controls]** and **[Images]** (when and what images are generated) (v0.10.4 and later).
Open it before you play a game for the first time.

### When images are generated
| When | Card | Image |
| --- | --- | --- |
| You clear a stage | A card for that stage | A victory shot of the heroine with that stage in the background |
| You caught all 5 hearts in the stage | A pink card (PERFECT!) | Instead of the victory shot, a private photo of the heroine off duty in casual clothes |
| You clear every stage | ENDING | The ending scene |
| Game over | A red GAME OVER card | A defeat scene of the heroine, with the stage where you fell in the background |
| You clear a stage in Shutter Heart | A gray dashed card (STAGE n - WORST SHOT (score)) | The lowest-scoring photo of that stage (v0.10.4 and later) |

This is the basic pattern; some games differ as below. See **[Images]** in **About ...** on the Result tab for details.

- **Prompt Typer**: an image after every stage, cleared or not.
- **Shutter Heart**: the photo you pick on the contact sheet (one above the target score) is generated, together with the worst shot.
- **Dungeon Heart**: an image when you beat each floor's boss (your current equipment and the finishing spell appear in it).
- **Variant Heart**: the weapon that finished the boss (machine gun, missile, beam rifle or beam saber) appears in the image.
- **Tarot Heart**: per match instead of per stage. Each win in Arcade mode generates your fighter holding the defeated opponent's card (a private photo if you won a round without taking damage). Versus mode generates the winner; Practice mode generates nothing.
- **Lucky Heart**: instead of stages, one image every time 3 symbols line up (again each time, even for a symbol you already have). Collecting all 7 symbols gives the ending, **cashing out** (Q twice) a farewell image, and running out of coins a closing-time scene. Cashing out and closing time both make a red GAME OVER card (for a cash-out the card name shows "CASH OUT" and the coins left).
- **Flick Heart**: an image each time you win at a table (stage). Win without losing a single spare eraser (no miss) for a private photo (there are no hearts).
- **Vector Horizon**: each time you clear a sector (stage), a victory shot of Mio with the destroyed boss behind her (all 5 hearts: a private photo).
- **Knight Heart, Dungeon Heart, Variant Heart, Tarot Heart, Flick Heart, Vector Horizon**: on game over you choose to continue or give up. The defeat scene is generated only when you give up.

Images are made one at a time, in order. The seed is random every time.
They are saved in `ComfyUI/output/WFS_Game`. Starting a new game from the title screen clears the cards in the Result tab (the images stay).

What the heroine wears in a private photo differs by game and stage. The game adds negative tags so that it never goes beyond a swimsuit.

### What you can do with a card
- Open **Prompt** to see the prompts the game gave, each marked with its kind (**Style**, **Heroine**, **Scene**, **Stage**).
  Uncheck any you don't want or edit **Prompt to generate (editable)**, then press **Regenerate** to make it again.
- **Open in GenerateUI** loads the workflow with that card's prompt into GenerateUI.
  Handy when you want to remake it there with another size or model.

### The Settings tab
| Item | Contents |
| --- | --- |
| Difficulty | Easy, Normal or Hard. Lives and so on change by game (in Tarot Heart, how strong the CPU opponent is; in Lucky Heart, the starting coins (150, 100, 60) and how often you win; in Flick Heart, the number of spare erasers (5, 3, 2) and how accurately rivals aim. Flick Heart's Hard hides the aiming guide; in Vector Horizon, your shield and the damage you take) |
| Music, Sound effects | On or off |
| Workflow | The workflow used to generate images (Preparation 2 above) |
| Base prompt | Words added before the prompts the game gives |
| Negative prompt | If empty, the workflow's own negative is used. The negative the game adds is appended to it |
| Generate an image at each stage clear / Also generate the ending image automatically / Also generate an image on game over | When off, images are generated only when you press **Generate** on a card |

Changing the play settings (difficulty, music, sound effects) restarts the game.
The settings are saved in the browser and included in the Settings tab's backups (section 11-5).

> **Tip**
> While the Game tab is open, VRAM Management messages (toasts) are not shown, so they never cover the game.

### The games (game pack v0.9.0)
| Game | Genre | Heroine | Contents |
| --- | --- | --- | --- |
| Star Formation | Vertical shooter | Rina | 5 stages, each ending with a boss. Enemies flashing yellow drop hearts |
| Turbo Heart | Racing | Misaki | 5 races. 8 cars; finish in the top 3 to go on. Nitro and obstacles |
| Prompt Typer | Typing | (none) | 10 stages. What you type, typos included, becomes the image prompt. 85% correct clears a stage |
| Sky Heart | Into-the-screen shooter | Hikari | 5 stages with bosses. An altimeter, hearts in the air and on the ground, power-ups |
| Smash Heart | Tennis | Nanami | Matches against 5 rivals, 4 games each. No music; racket hits and the umpire's calls set the mood |
| Knight Heart | Side-scrolling action | Kanon | 5 stages with bosses. Speed up on slopes, slide while running, jump farther the faster you run |
| Shutter Heart | Photographer | Yui | Shoot in 5 locations. The framing (viewfinder position, zoom, tilt, camera height), the shooting spot and her random pose and expression become the prompt. Shoot when her biorhythm lines up for a BEST SHOT |
| Dungeon Heart | First-person 3D dungeon RPG | Sera | 5 floors with bosses. Turn-based command battles and magic. The equipment you find changes her portrait and the generated image. Save and retry |
| Variant Heart | All-direction shooter | Tsubasa | 5 stages with bosses. The mech, enemies and scenery are drawn with voxel sprite stacking. Transform between fighter (fast; gun and missiles) and robot (slow but sturdy; beam rifle and beam saber) |
| Tarot Heart | Fighting | (the fighter you choose) | The 22 Major Arcana of the Tarot fight one-on-one with weapons, magic and special moves tied to their cards. The fighters are pixel-art chibi sprites drawn with ComfyUI. Arcade (beat 6, then your own Reversed self), Versus (CPU or 2 players) and Practice. 1-3 rounds to win, an Arcana Finish after the last round, synthesized voices |
| Lucky Heart | Slot machine | Cecile (the dealer) | 3 reels, 5 paylines. BET 1 plays the middle line, BET 2 the three rows, BET 3 all five including the diagonals. When 3 of SEVEN, HEART, BAR, BELL, WATERMELON, GRAPE or CHERRY line up, an image of Cecile themed on that symbol is generated. Collect all 7 for the ending |
| Flick Heart | Supercar eraser battle | Kaede | Flick little rubber cars with the back of a click pen and knock every rival off the desk. 5 tables (stages). Choose from 6 eraser cars and a ballpoint pen, and pick a tune-up after each win. CLASSIC mode with plain rubber eraser cars, and SPECIAL mode where the cars are painted in full color and items (warp, double shot, weight, pitfall) appear on the desk. Cars, props and pens are drawn with sprite stacking. Chiptune music in the style of 8-bit home consoles |
| Vector Horizon | 3D neon wireframe shooter | Mio | 3D drawn with three.js. Fly the VX-84 through 6 sectors (stages), each ending with a boss; the ship AI VEGA briefs Mio before each one. The last three sectors are ground wars with tanks, walkers and missile pods. Right click / F marks up to 6 targets for a homing volley, the barrel roll dodges fire, and boost rings restore shield |

Every game except Prompt Typer, Tarot Heart, Lucky Heart and Flick Heart has 5 hearts per stage (race, match).
Prompt Typer generates an image after every stage whether you clear it or not (when typing in Japanese or Chinese, use an image model that understands that language).

### Controls
| Game | Controls |
| --- | --- |
| Star Formation | ← → (A D) move, Space or Z shoots |
| Turbo Heart | ← → steer, ↑ or Z accelerates, ↓ or X brakes, Space or C nitro (3 per race) |
| Prompt Typer | Type the words. After a stage, Enter goes on, R retries, Q gives up. On the title, ↑ ↓ picks the language and ← → the start stage |
| Sky Heart | Arrow keys or WASD move, hold Space or Z to shoot |
| Smash Heart | Arrow keys move, Z or Space hits, X lobs. Hold ← → at contact to aim. Serve: Z to toss, Z again to hit |
| Knight Heart | ← → move, Space or X jumps, Z or C attacks (↑+attack throws straight up, ↓+attack in the air straight down), ↓ while running slides |
| Shutter Heart | Q / E (or 1-3) shooting spot, arrow keys move the viewfinder, Z / X zoom, A / D tilt, W / S camera height, Space shutter (picks a photo on the contact sheet) |
| Dungeon Heart | ↑ ↓ move, ← → turn, Q / E strafe, Space / Z / Enter examine and decide, X menu (magic, items, equipment) and cancel |
| Variant Heart | C or Shift transforms. Fighter: ← → (A D) turn left / right (it always flies forward), hold Z or Space for the machine gun, X missiles. Robot: arrow keys (WASD) move, Z or Space beam rifle, X beam saber |
| Tarot Heart | ← → move, ↑ jump, ↓ crouch, Z punch, X kick, C block (↓ + C low block). Close + →/← + Z throws. Special moves are ← → / ↓ → / ↓ ← + a button (relative to where you face). The move list is on the title screen and in the pause menu. 2 players: P1 WASD + F G H, P2 arrow keys + , . / |
| Lucky Heart | Space pulls the lever (while spinning, stops the reels from the left), Z X C stop each reel, ↑ ↓ bet, A auto play, Q twice cashes out. The lever, the round stop buttons and the reels can also be clicked |
| Flick Heart | ← → aim the pen, ↑ ↓ hit off-center (spin), hold Space or Z to charge and release to flick (the gauge rises and falls, so let go at the right strength), X cancels the charge. Mouse: point the pen, press and release. Q while paused gives up |
| Vector Horizon | Mouse aims, WASD / arrow keys steer, left click / Space fires, hold right click / F and move the reticle to mark up to 6 targets, release for a homing volley, Shift / E barrel roll. Q while paused gives up. Menus: arrow keys and Space / Enter, or click |

Every game pauses with **Esc** or **P**. A gamepad also works (except in Prompt Typer, Dungeon Heart and Lucky Heart).
The detailed rules of each game are on the **Game Tab** page of the Help tab.

> **Tip**
> On game over in Knight Heart, Variant Heart, Tarot Heart, Flick Heart and Vector Horizon you can choose to **retry the stage** or **give up** (in Dungeon Heart: retry **from the last save** or give up).
> The defeat scene is generated only when you give up. In Knight Heart, **R** while paused restarts the stage for one life.

## 11-9 MCP Server - using Workflow Studio from AI agents (v0.10.7 and later)

**MCP (Model Context Protocol)** is a common protocol that lets AI agents call outside tools.
Workflow Studio has an MCP server built in. Once you enable it, you can ask AI agents such as **Claude Code**, **Claude Desktop** or **Cursor** things like
"find a workflow for portraits", "generate one image with this prompt" or "find the night-view images from last week".
It runs inside ComfyUI, so there is nothing else (such as Node.js) to install.

> **Tip**
> To ask for the same kind of things from Workflow Studio's own chat, use **Studio tools** (Chapter 10, 10-10). It works without enabling the MCP server.

### What it can do
| Kind | Contents | Available when |
| --- | --- | --- |
| Read | The workflow list, a workflow's contents and analysis, model files and information (Checkpoint, LoRA and so on), prompt presets, styles and wildcards, Gallery images (folders, semantic search, metadata, Tagger tag search), nodes, AI TOOL skills, settings | The server is enabled |
| Generate | Queueing generations in ComfyUI and checking the queue and history, freeing VRAM (VRAM Management in Chapter 10), prompt translation (Chapter 5, 5-10) | The server is enabled |
| Write | Saving a workflow's description and tags, renaming, deleting, updating model information, fetching Civitai information, enabling/disabling models, creating prompt presets and styles, saving wildcards, Gallery favorites | Only when **Allow write tools** is on |

Secret values among the settings, such as API keys and tokens, are masked as "***" before they reach the AI.

### Turning it on
1. In the **Settings** tab, open **MCP Server (AI agent access)** and turn on **Enable the MCP server**. An **Access token** is created at this point.
2. Check the **Endpoint URL**. It is `/wfm/mcp` on the same port as ComfyUI (for example `http://127.0.0.1:8188/wfm/mcp`).
3. Copy the setup example for your client with **Copy (with token)** and register it in the client as below.

### Claude Code (clients with HTTP support)
Copying the **Claude Code / clients with HTTP support** box gives a command like this (the `wfs_...` part is your token).
Run it in a terminal, then start a new Claude Code session; `workflow-studio` appears in the `/mcp` list.

```
claude mcp add --transport http workflow-studio http://127.0.0.1:8188/wfm/mcp --header "Authorization: Bearer wfs_..."
```

Other clients that register a URL, such as Cursor, work too: set the same endpoint URL and the header `Authorization: Bearer <token>`.

### Claude Desktop (clients that launch a command = stdio)
Clients that talk to a command they launch use the relay script `tools/wfs_mcp_stdio.py` that ships with Workflow Studio
(it uses only the Python standard library, so nothing extra to install).
Copying the **Claude Desktop / clients that launch a command (stdio)** box gives a configuration like this.
Paste it into the client's configuration file (`claude_desktop_config.json` for Claude Desktop) and restart the client.

```
{
  "mcpServers": {
    "workflow-studio": {
      "command": "python",
      "args": ["C:/.../custom_nodes/comfyui-workflow-studio/tools/wfs_mcp_stdio.py", "--url", "http://127.0.0.1:8188/wfm/mcp"],
      "env": { "WFS_MCP_TOKEN": "wfs_..." }
    }
  }
}
```

If `python` is not on your PATH, write the full path to ComfyUI's Python in `command` (for Stability Matrix, the package's `venv\Scripts\python.exe`).
Where the configuration file is and how to open it can change between client versions, so check the client's own documentation too.

### Access token
Every request to the MCP server must carry this token, even from your own computer.
| Button | What it does |
| --- | --- |
| Show / Hide | Shows the token (masked as "••••" at first) |
| Copy | Copies the token |
| Regenerate | Creates a new token. Clients that use the current token stop working until you update them |

Since v0.15.5, these buttons and the **Enable the MCP server** and **Allow write tools** switches ask for the **confirmation code** the first time (11-5).
Clients that are already registered are not affected.

The token is not included in settings exports or the full backup (11-5). After restoring on a new computer, enable the MCP server again and set up your clients with the new token.

### Allow write tools
It is off by default: the AI can only **read and queue generations**.
When it is on, the AI can also rename and delete workflows, disable model files (this renames the file) and so on.
While it is off, the write tools are not shown to the AI. After switching it, reconnect from the client to refresh the list of tools it can use.

> **Caution**
> An AI can misunderstand what you asked. Turn the write tools on only for the job that needs them, and turn them off again afterwards.
> Taking a backup with Data Management before turning them on is a good idea (11-5).

### Built-in safety
- Requests sent from web pages on other sites are refused (Origin check). A page open in your browser cannot operate Workflow Studio behind your back.
- Showing or regenerating the token and changing the switches need the confirmation code (v0.15.5 and later), so other computers on the same network cannot see or change them.
- Open Workflow Studio via **localhost** or an **IP address** (for example `http://192.168.1.5:8188/wfm`). To open it by a name such as `mypc.local`, write `WFS_ALLOWED_HOSTS=mypc.local` in `.env` and restart ComfyUI (comma-separated for several; v0.15.2 and later). This blocks a trick where a malicious site uses its own domain name to read the token (DNS rebinding).
- The enable and write switches are stored in their own file, like the token. Importing settings or restoring a backup does not change them (v0.10.8 and later).
- If ComfyUI listens on your LAN (started with `--listen`), anyone who has the token can use these tools. Treat the token like a password and **Regenerate** it if it may have leaked.
- Each time the AI uses a tool, a line like `[WFS MCP] tool_name ok (time)` appears in the ComfyUI console. Look there when you want to check what the AI did.

> **Tip**
> When you ask the AI to generate, start with a read request such as "show me the workflows I use in GenerateUI". The AI then learns your setup (workflows, models) before it acts, and fails less often.

---

> **Summary of this chapter**
> - In the Nodes tab you can list and organize installed nodes, and use them in the WS Library
> - Tagger automatically generates tags from images. A model and extra packages must be prepared
> - Image Edit is a simple editing tool with layers. Inpainting also lets you redraw parts
> - In the Video tab, you can make videos with supported video-generation models and do simple editing
> - "Default Checkpoint" and "Data Management (backup)" in the Settings tab are especially handy
> - The first time you change a folder or show the MCP token, enter the confirmation code (8 characters written in `owner_code.txt`)
> - Combined with Comic Creator by the same author, you can make manga from generated images
> - TagSpace lays out your tags, prompts and generated images in 3D by closeness of meaning, so you can browse it and pick tags for a prompt
> - In the Game tab you play the game pack's mini games, and an image of the heroine is generated automatically each time you clear a stage
> - With the MCP server enabled, AI agents such as Claude Code can use Workflow Studio (a token is required; write tools have their own switch)

---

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

---

# Appendix

## Appendix A Glossary

The main terms that appear in this book, in alphabetical order.

| Term | Meaning | In this book |
| --- | --- | --- |
| API format / UI format | The save format of a workflow. UI format includes things such as node positions; API format contains only the processing content | Chapter 4 |
| Apply | The button in GenerateUI that reflects changed values into the workflow. Needed for LoRA and the Raw JSON; model and Settings values are applied automatically (v0.12.0+) | Chapter 5 |
| Badge | A colored label attached to a workflow or model | Chapter 4 |
| Batch generation | Automatically generating in bulk while changing conditions | Chapter 5 |
| Canvas | The work space where nodes are laid out on ComfyUI's node screen | Chapter 3 |
| CFG | How strongly to follow the prompt | Chapter 5 |
| Checkpoint | The model that forms the core of image generation | Chapter 6 |
| Civitai | A sharing site for image-generation models | Chapter 6 |
| ComfyUI Manager | A management tool for searching for and installing custom nodes | Chapter 2 |
| ControlNet | An add-on model that makes the result follow a guide such as a pose or outlines | Chapter 5 |
| Custom node | A node or extension added to ComfyUI afterwards. Workflow Studio is one of them | Chapter 1 |
| Decision model | An AI model that answers questions with numbers such as the probability of "yes". Used to judge image checks | Chapter 10 |
| Denoise | How strongly to redraw the original image | Chapter 5 |
| Embedding | A small file that teaches a particular word a meaning | Chapter 6 |
| Hash value | A "fingerprint"-like value computed from a file's contents. Used to look up models on Civitai | Chapter 6 |
| I2I (Image to Image) | Making a new image based on an image | Chapter 5 |
| Inpainting | Redrawing only part of an image (the masked part) | Chapter 11 |
| JSON | The data format used to save workflows | Chapter 1 |
| Keyframe | In Lab, a specification of "from which run to switch settings" | Chapter 5 |
| Local AI | AI that runs inside your own computer (such as Ollama) | Chapter 10 |
| LoRA | A small model that teaches an art style, character and so on as an add-on | Chapter 6 |
| Mask | A specification of the part of an image to be processed | Chapter 11 |
| MCP (Model Context Protocol) | A common protocol that lets AI agents call outside tools. Workflow Studio has an MCP server built in | Chapter 11 |
| Metadata | Information embedded in an image, such as the settings used at generation | Chapter 8 |
| Model | The file that acts as the "AI brain" that makes images | Chapter 1 |
| Negative prompt | A prompt where you write what you do not want drawn | Chapter 7 |
| Node | A "box" arranged on ComfyUI's screen. It handles one process | Chapter 1 |
| Node set | Several nodes and their connections saved together | Chapter 9 |
| OCR | Reading the text shown in an image | Chapter 10 |
| Ollama | Software for running local AI easily | Chapter 10 |
| PLaMo 3 Translate | A translation AI model by Preferred Networks (PFN), used by Prompt Translation | Chapter 5 |
| Port number | A number for distinguishing which software to communicate with inside one computer | Chapter 2 |
| Positive prompt | A prompt where you write what you want drawn | Chapter 7 |
| Preset | A pair of positive and negative prompts saved together | Chapter 7 |
| Prompt | The text that tells the AI "what kind of image you want" | Chapter 1 |
| Queue | The reservation list for generation. Processed in order | Chapter 1 |
| Sampler | The algorithm used when drawing an image (such as euler) | Chapter 5 |
| Scheduler | How the drawing amount is distributed across steps | Chapter 5 |
| Seed | The seed of random numbers an image grows from. If the same, you get almost the same image | Chapter 5 |
| Semantic search | Searching images by the "meaning" of a sentence or image. Used with the Gallery's S button | Chapter 8 |
| Skill | Instructions that tell the AI TOOL chat its role and how to answer. Picking one switches what it is good at | Chapter 10 |
| Steps | The number of times drawing is repeated | Chapter 5 |
| Style | A mood template added to a prompt | Chapter 7 |
| T2I (Text to Image) | Making an image from text (a prompt) | Chapter 5 |
| TagSpace | A tab that lays out tags, prompts and generated images in 3D by closeness of meaning | Chapter 11 |
| Trigger word | A word to put in the prompt to bring out a LoRA's effect | Chapter 6 |
| VAE | The model that finishes an image's colors and fine details | Chapter 6 |
| VLM | An AI model that can read images | Chapter 10 |
| VRAM | The memory of the GPU (graphics card) | Chapter 10 |
| Wildcard | A mechanism that randomly swaps a part of the prompt at every generation | Chapter 7 |
| Workflow | The whole flow of processing made by connecting nodes with lines | Chapter 1 |
| WS Library | Workflow Studio's side panel that opens beside ComfyUI's node screen | Chapter 9 |

---

## Appendix B Keyboard and mouse operations

### General
| Operation | What happens |
| --- | --- |
| Esc | Closes the open screen (modal or panel) |
| Enter | Confirms a rename / sends a chat message |
| Shift + Enter | Line break in chat |
| Double-click | Opens the detail screen (workflows, models and so on) |
| Shift + click (W button) | Opens Workflow Studio in a new window |

### GenerateUI
| Operation | What happens |
| --- | --- |
| Alt + click (Apply) | Reflects the values and generates at once |
| Ctrl + Up/Down (prompt field) | Raises or lowers the emphasis `(word:number)` of the selected word by 0.05 |
| Enter / Shift + Enter (Raw JSON search box) | Moves to the next / previous match |

### Gallery
| Operation | What happens |
| --- | --- |
| Ctrl + click | Select several images |
| Alt + click | Open the image in the Metadata subtab |
| Enter (when semantic search is on) | Run a semantic search with the text in the search box |

### WS Library
| Operation | What happens |
| --- | --- |
| Drag and drop | Place or load at the dropped position on the canvas |
| Double-click | Place or load near the center of the canvas |
| Alt + click (N tab) | Switch a node's favorite on or off |

### Image Edit
| Operation | What happens |
| --- | --- |
| V / B / T / S / G | Switch to the Select / Draw / Text / Shape / Fill tool |
| Ctrl + Z / Ctrl + Y | Undo / redo |
| Mouse wheel | Zoom in and out |
| Space + drag | Move the view position |
| Delete | Delete the selected layer (when there are two or more layers) |
| D / E (while Draw is active) | Draw / Erase |
| X (while Draw is active) | Swap Color 1 and Color 2 |
| [ / ] (while Draw is active) | Make the brush smaller / larger |
| B (while Draw is active) | Open or close the brush picker |

---

## Appendix C Reference links

### Workflow Studio
- GitHub (latest version, release notes, bug reports)
  https://github.com/ketle-man/ComfyUI-Workflow-Studio

### ComfyUI itself and management tools
- ComfyUI
  https://github.com/comfyanonymous/ComfyUI
- ComfyUI Manager
  https://github.com/Comfy-Org/ComfyUI-Manager

### Related software and services introduced in this book
| Name | Use | In this book |
| --- | --- | --- |
| Civitai (https://civitai.com/) | Getting models, fetching information | Chapter 6 |
| Ollama (https://ollama.com/) | Local AI | Chapter 10 |
| PLaMo 3 Translate (https://huggingface.co/pfnet/plamo-3-translate-2b-GGUF) | Translation model for Prompt Translation | Chapter 5 |
| LM Studio (https://lmstudio.ai/) | Local AI | Chapter 10 |
| Lemonade Server (https://lemonade-server.ai/) | Local AI | Chapter 10 |
| Eagle (https://eagle.cool/) | Image-management software | Chapter 8 |

### Custom nodes that are handy to use together
| Name | Use | In this book |
| --- | --- | --- |
| ComfyUI Comic Creator (https://github.com/ketle-man/comfyui-comic-creator) | Manga making. Works with the Gallery and image generation | Chapter 11 |
| comfyui-image-feeder (https://github.com/ketle-man/comfyui-image-feeder) | Feeder's Image Loop mode | Chapter 5 |
| ComfyUI-WFS-Games (https://github.com/ketle-man/ComfyUI-WFS-Games) | The game pack for the Game tab | Chapter 11 |
| comfyui-mask-editor-one (https://github.com/ketle-man/comfyui-mask-editor-one) | Advanced masking and background removal in Image Edit | Chapter 11 |
| comfyui_controlnet_aux (https://github.com/Fannovel16/comfyui_controlnet_aux) | Preprocessors for the ControlNet tab (poses, depth, line art and so on) | Chapter 5 |
| ComfyUI-Impact-Pack (https://github.com/ltdrdata/ComfyUI-Impact-Pack) | Curly-brace-style wildcards | Chapter 7 |
| ComfyUI-Lora-Manager | Managing LoRAs; placing LoRAs together from the WS Library | Chapter 9 |

> **Caution**
> The contents and URLs of linked pages may change.

---

# Afterword

Thank you for reading to the end.

ComfyUI is very free and deep software.
Because of that freedom, it is also software where beginners think "I don't know where to start".
Workflow Studio was born from the wish to widen that entrance a little,
and to make "creating" and "organizing" more casual.

Let's look back once more at the ways of using it introduced in this book.

1. **Organize** - make workflows, models and prompts easy to tell apart with thumbnails and badges
2. **Create** - generate images in GenerateUI without touching the node screen
3. **Collect** - keep prompts and settings that worked in presets and the Gallery
4. **Reproduce** - recall the same settings right away from an image's metadata
5. **Expand** - speed up trial and error with batch generation and local AI

The shortest path to improving at image generation is to **try a lot, and keep what worked**.
I will be glad if Workflow Studio becomes a tool that supports that accumulation.

Workflow Studio will continue to gain features and improvements.
New features and changes are announced in the release notes on GitHub.
Your impressions after using it, and requests such as "I want this feature", are also welcome on GitHub.

May your life with image generation become more fun and richer.

ketle-man
