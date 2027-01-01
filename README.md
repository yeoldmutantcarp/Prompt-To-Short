# Prompt to 3D Short

Turn a text idea into a narrated vertical 3D Short. The scene planner runs locally in the browser and does not require Claude, an API key, or credits.

## Use
1. Open `index.html` in a recent desktop version of Chrome or Edge.
2. Describe the video in the prompt box.
3. Select **Write new scene** to build a sequence of 3D shots.
4. Select **Render MP4** to generate the narrated video.
5. Select **Save MP4** when rendering finishes.

## Notes
- MP4 rendering uses browser WebCodecs and the included MP4 muxer; use a current Chrome/Edge browser.
- The included Python renderer is a separate, more demanding option. Its dependencies and command are shown in the app.
- The local planner uses prompt categories and scene templates. It is not a general-purpose language model, so unusual prompts may receive a generic but prompt-coloured demonstration.