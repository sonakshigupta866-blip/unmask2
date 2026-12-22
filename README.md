# Unmask · A browser-based scam detection lab

Can simple rules spot a suspicious message without uploading private content? This one-day college project tests the idea with examples in English, Hindi and Hinglish. It runs as static HTML, CSS and JavaScript. No build, login, key or paid service is required.

## Publish with GitHub Pages

1. Create a new public GitHub repository named **unmask-college**. Use only the fictional examples supplied here. Avoid committing private screenshots, IDs, messages or recordings.
2. Extract the source ZIP. Upload the **contents** together to the main branch. Check that index.html is visible at the repository root beside app.js, engine.js and the sample files. Commit.
3. Go to **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**, **main**, **/(root)** and **Save**.
4. Wait for the Pages deployment to succeed. Select **Visit site** on the Pages settings screen. The usual address is https://YOUR-USERNAME.github.io/unmask-college/ . Replace YOUR-USERNAME with your GitHub username.
5. Click **Test the rules** and run both sets. Confirm the two sample images and both clip examples load. Try the published URL on your phone.

If the site is blank, check that all extracted files were committed together, paths retain their case and no extra folder sits above index.html. If publishing takes time, check the repository's Actions tab.

For the alternative single-file edition, upload only the separately supplied standalone index.html. It embeds all assets and can also be opened directly in a browser. The source edition in this ZIP uses a different index.html with relative paths, so choose one edition per repository.

Official guide [Configuring a GitHub Pages publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## Run the source edition locally

From the extracted folder, serve the files with any local static server. For example, if Python 3 is already installed, run this command and open http://127.0.0.1:8000/ .

    python -m http.server 8000 --bind 127.0.0.1

Opening the source edition directly from disk can block sample media loading. The standalone edition avoids that issue.

## What the code does

| File | Purpose |
|---|---|
| index.html and styles.css | Six sections, layout and mobile styling |
| app.js | Input handling, results, media previews and the classroom experiment |
| engine.js | Message patterns, link checks, Unicode handling and sender profile rules |
| forensics.js | Image metadata and JPEG recompression heatmap using Canvas |
| i18n.js | English and Hindi interface, explanations and project overview |
| samples.js and cases.js | Demonstration set and challenge set |
| engine.test.js, evaluate.js and evaluation.example.jsonl | Optional local tests and labelled message evaluation |
| DEMO.md | Presentation script, experiment and viva questions |

The image input accepts JPEG, PNG or WebP up to 12 MiB and 32 megapixels. The audio and video tab accepts browser-playable files up to 20 MiB and three minutes. Its metadata check searches only the first and last 128 KiB for a few strings. An editable file marker is weak evidence. For your own clips enter the words manually. The app cannot verify identities, infer AI authorship, recognise a cloned voice, detect a face swap or establish whether a claim is true.

Inputs are processed in the browser. The app does not upload them or write them to persistent storage. Results and the clip preview may remain visible until cleared. Use fictional examples in class.

## Optional development checks

With Node.js 20 or later, run the following from the project folder. No npm packages are required.

    node --test engine.test.js
    node evaluate.js evaluation.example.jsonl

The lab treats a message or profile score of 40 or more as an alert. The curated examples are regression checks. The deliberately harder fictional messages demonstrate false alarms and missed scams. Neither set is a representative accuracy benchmark.

## Credits

Adapted from [Unmask](https://github.com/sonakshigupta866-blip/unmask) by Sonakshi Gupta and contributors. See LICENSE for the original MIT terms. The images and branding come from that project. The matching example MP3 and WebM use a locally synthesised Flite voice. The WebM is a classroom title card with narration. This adaptation was prepared with AI assistance. Credit the original work and describe your own modifications in line with your college's submission rules.
