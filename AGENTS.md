# TD Control Trainer Web development

The existing Windows TD Control Trainer project (isneeze-at-me/TDControlTrainer) is the source of truth for the web trainer's lesson order, instructional examples, independently developed simulator layouts, controls, artwork and interaction behavior.

- Before implementing or revising a chapter, inspect its corresponding Windows trainer lesson source (for example, MainWindow.KeyboardLesson.cs) and the relevant shared rendering functions. Use the trainer's existing assets and established design; do not invent a replacement layout from the chapter title or README.
- Reuse the original resource artwork already stored in the authorized desktop trainer repository. Verify resource names and versions, and preserve their native proportions. Do not substitute generic artwork when the existing asset is available.
- Keep web-specific accessibility, responsive scaling, local-only practice, speech and progress controls intact. Document any necessary web adaptation or unverified visual detail.
- Add regression tests for actual lesson order, required actions and layout structure. When a browser is available, visually check the result at Surface Pro-friendly landscape dimensions.
