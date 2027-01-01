# Prompt to 3D Short

Turn a text idea into a narrated vertical 3D Short. The scene planner uses a Hugging Face model locally in your browser; it does not use Claude credits, an API key, or a paid inference endpoint.

## Use

1. Open the published site in a current desktop version of Chrome or Edge.
2. Enter a description of the video.
3. Select **Write new scene**. On first use, the browser downloads the model files from Hugging Face.
4. Review the planned shots, then select **Render MP4**.
5. Select **Save MP4** when rendering finishes.

## Notes

- The browser planner uses Transformers.js with the `onnx-community/Qwen2.5-0.5B-Instruct` model. It tries WebGPU when available and can fall back to WebAssembly CPU execution.
- The first model load requires an internet connection and may take time; model files are cached by the browser.
- MP4 rendering uses browser WebCodecs and the included MP4 muxer. Use a current Chrome or Edge browser.
- The included Python renderer is a separate, more demanding option. Its dependencies and command are shown in the app.
- Browser-side inference is local after model files have downloaded. Performance depends on the device and browser.

## Windows desktop EXE

A Windows desktop build is produced by the **Build Windows EXE** GitHub Actions workflow.

1. Open the repository's **Actions** tab.
2. Select **Build Windows EXE**.
3. Open the latest successful run.
4. Under **Artifacts**, download **Prompt-To-Short-Windows** and extract the ZIP.
5. Run the portable EXE, or use the installer EXE.

The build is made on GitHub Actions, so Node.js does not need to be installed on your PC. The desktop app still downloads the Hugging Face model on first use and needs an internet connection for that download. Packaging the app does not itself fix a missing AI inference backend; the build must be tested on the target PC.
