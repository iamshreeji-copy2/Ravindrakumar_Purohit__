# SEO and social media metadata audit

Site: <https://ravindrakumarpurohit.xyz>. Live pages read at 2026-12-24 14:25:32 UTC.

## Status

| Question                                                    | Answer                                                                                        |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Is the deployed HTML correct?                               | **Yes.** 47 pages, read as a browser, WhatsApp, Facebook, X, LinkedIn and Google: 0 failures. |
| Is publishing protected against this coming back?           | **Yes.** The deploy runs `test/seo_metadata.py` and stops if a check fails.                   |
| Has the `/blog/` preview been seen correct inside WhatsApp? | **No, not confirmed.** See "Cache findings".                                                  |

## 1. Root cause

The theme writes the page tags. In the `al_folio_core` 1.0.15 gem, `_includes/metadata.liquid` uses `page.description`, and where a page
has none it uses `site.description` (line 42 for the description, 60 for Open Graph, 75 for Twitter, 244 for structured data).

In the first version of the new site (commit `d314a04`):

- `_config.yml` `description:` held the long academic biography.
- `serve_og_meta: true`, so the biography also went into `og:description` and `twitter:description`.
- `_pages/blog.md` had no `description`, so `/blog/` received the biography. Its title was also lower case ("blog").

This was confirmed by building that commit again: its `/blog/index.html` carries the biography in all three description tags.

| Published (IST, 24 December 2026) | Commit    | What `/blog/` said                                                                                  |
| --------------------------------- | --------- | --------------------------------------------------------------------------------------------------- |
| before 11:56                      | old site  | there was no `/blog/` page                                                                          |
| 11:56                             | `d314a04` | the biography                                                                                       |
| 18:26                             | `eddf4fd` | "Tutorials, research notes and photographs on speech and audio processing, conferences and travel." |
| 19:13                             | `3dd3266` | "Research insights, academic experiences, and memorable journeys."                                  |

So the biography was served from `/blog/` between 11:56 and 18:26. A preview made in that window carries it.

Checked and ruled out as causes of a wrong preview today:

- A second publisher: GitHub Pages is set to publish from the workflow only, and GitHub's own branch builder last ran on 25 July 2026.
- Different HTML for crawlers: all six user agents receive the same tags on every page.
- Stale CDN copies: all four GitHub Pages addresses, with and without compression, send the current text.
- `/blog` against `/blog/`: the first redirects to the second.
- JavaScript: the tags are in the HTML as sent; the test never runs scripts.
- Duplicate tags: exactly one of each on every page.

## 2. Changes

One plugin, `_plugins/seo_metadata.rb`, removes the theme's tags and writes one set for every page. A description is taken from the first
of these that exists, and never from the home page:

1. `seo_description` in the page's front matter (or `_data/seo.yml` for hand-written files).
2. The page's own `description`.
3. The first sentence of its text, cut at a whole word if needed.
4. "Title, from the academic website of Ravindrakumar M. Purohit."

| File                                                 | Change                                                                        | Commit    |
| ---------------------------------------------------- | ----------------------------------------------------------------------------- | --------- |
| `_plugins/seo_metadata.rb`                           | central metadata, canonical address and structured data                       | `3dd3266` |
| `_data/seo.yml`                                      | text for the hand-written greeting page                                       | `3dd3266` |
| 31 files in `_pages`, `_posts`, `_projects`          | `seo_title` and `seo_description`                                             | `3dd3266` |
| `_config.yml`                                        | theme Open Graph and schema tags off; short `description`                     | `3dd3266` |
| `assets/img/link-preview.png`, `_config.yml`, plugin | preview picture for every page                                                | `48ba487` |
| `llms.txt`                                           | long introduction shortened (not a page tag)                                  | `7b5af10` |
| `_plugins/seo_metadata.rb`                           | steps 2 and 3 of the order above; author name for hand-written pages          | `905ac0e` |
| `_data/seo.yml`                                      | unlisted greeting page `diwali-2026/index1.html` brought under the same rules | `905ac0e` |
| `test/seo_metadata.py`                               | new automated check                                                           | `905ac0e` |
| `.github/workflows/deploy.yml`                       | runs the check before publishing                                              | `905ac0e` |
| `_config.yml`                                        | keeps this report off the website                                             | `905ac0e` |

No visible page text, layout or address was changed by commit `905ac0e`.

## 3. Previous and current metadata

"First published" is commit `d314a04`, the first version of the new site.

| Page             | Title, first published                   | Description, first published                                                                                                                             | Title now                                        | Description now                                                               |
| ---------------- | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | ----------------------------------------------------------------------------- |
| `/`              | Ravindrakumar M. Purohit                 | the biography (232 characters)                                                                                                                           | Ravindrakumar M. Purohit \| Speech AI Researcher | Ph.D. Candidate at DAU, working on speech AI and low-resource languages.      |
| `/research/`     | —                                        | page did not exist                                                                                                                                       | Ravindrakumar M. Purohit \| Research             | Research in speech synthesis, voice conversion, and speech signal processing. |
| `/publications/` | publications \| Ravindrakumar M. Purohit | Peer-reviewed journal articles, conference and workshop papers, and open benchmarks, newest first. J: journal, C: conference, W: workshop, B: benchmark. | Ravindrakumar M. Purohit \| Publications         | Research publications in international conferences and academic journals.     |
| `/projects/`     | projects \| Ravindrakumar M. Purohit     | Research implementations, speech models, datasets, and engineering projects.                                                                             | Ravindrakumar M. Purohit \| Projects             | Speech AI projects, models, datasets, and research demonstrations.            |
| `/cv/`           | cv \| Ravindrakumar M. Purohit           | Education, academic positions, honors, professional service, and skills.                                                                                 | Ravindrakumar M. Purohit \| Curriculum Vitae     | Academic background, research experience, and professional achievements.      |
| `/teaching/`     | teaching \| Ravindrakumar M. Purohit     | Teaching assistantships and academic positions.                                                                                                          | Ravindrakumar M. Purohit \| Teaching             | Teaching experience, academic courses, and learning resources.                |
| `/blog/`         | blog \| Ravindrakumar M. Purohit         | the biography (232 characters)                                                                                                                           | Ravindrakumar M. Purohit \| Blog                 | Research insights, academic experiences, and memorable journeys.              |
| `/contact/`      | —                                        | page did not exist                                                                                                                                       | Ravindrakumar M. Purohit \| Contact              | Connect for research collaborations and professional inquiries.               |
| `/news/`         | news \| Ravindrakumar M. Purohit         | the biography (232 characters)                                                                                                                           | Ravindrakumar M. Purohit \| News                 | Research updates, academic milestones, and conference highlights.             |

## 4. Results for every page (live)

Titles read "Ravindrakumar M. Purohit \| " followed by the second column.

| Page                                              | Title part                         | Description                                                                           | Length | Canonical                                        | Search   | Result |
| ------------------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------- | ------ | ------------------------------------------------ | -------- | ------ |
| `/`                                               | Speech AI Researcher               | Ph.D. Candidate at DAU, working on speech AI and low-resource languages.              | 72     | `/`                                              | indexed  | PASS   |
| `/404.html`                                       | Page Not Found                     | This page does not exist on the website of Ravindrakumar M. Purohit.                  | 68     | `none (error page)`                              | noindex  | PASS   |
| `/blog/`                                          | Blog                               | Research insights, academic experiences, and memorable journeys.                      | 64     | `/blog/`                                         | indexed  | PASS   |
| `/blog/2026/`                                     | Posts from 2026                    | All blog posts from 2026, written by Ravindrakumar M. Purohit.                        | 62     | `/blog/2026/`                                    | noindex  | PASS   |
| `/blog/2026/chandigarh-october-2026/`             | Chandigarh, October 2026           | Photos from a Chandigarh tour and ConfAI 2026 at Plaksha University, Mohali.          | 76     | `/blog/2026/chandigarh-october-2026/`            | indexed  | PASS   |
| `/blog/2026/diwali-greetings/`                    | Diwali Greetings 2026              | Warm Diwali wishes in 23 languages, with festive artwork and fireworks.               | 71     | `/blog/2026/diwali-greetings/`                   | indexed  | PASS   |
| `/blog/2026/kolkata-december-2026/`               | Kolkata, December 2026             | Photos from Kolkata, including a deepfake detection panel at ICVGIP 2026.             | 73     | `/blog/2026/kolkata-december-2026/`              | indexed  | PASS   |
| `/blog/2026/prism-v-vocoder-benchmark/`           | PRISM-V Vocoder Benchmark          | Announcing PRISM-V, an evaluation of pretrained neural vocoders for speech synthesis. | 85     | `/blog/2026/prism-v-vocoder-benchmark/`          | indexed  | PASS   |
| `/blog/2026/speech-signal-processing-resources/`  | Speech Processing Resources        | A 2026 roadmap of books, toolkits, and models for learning speech processing.         | 77     | `/blog/2026/speech-signal-processing-resources/` | indexed  | PASS   |
| `/blog/category/greetings/`                       | Posts in Greetings                 | All posts in the greetings category by Ravindrakumar M. Purohit.                      | 64     | `/blog/category/greetings/`                      | noindex  | PASS   |
| `/blog/category/photos/`                          | Posts in Photos                    | All posts in the photos category by Ravindrakumar M. Purohit.                         | 61     | `/blog/category/photos/`                         | noindex  | PASS   |
| `/blog/category/research/`                        | Posts in Research                  | All posts in the research category by Ravindrakumar M. Purohit.                       | 63     | `/blog/category/research/`                       | noindex  | PASS   |
| `/blog/category/tutorials/`                       | Posts in Tutorials                 | All posts in the tutorials category by Ravindrakumar M. Purohit.                      | 64     | `/blog/category/tutorials/`                      | noindex  | PASS   |
| `/blog/tag/speech-processing/`                    | Posts Tagged Speech Processing     | All blog posts tagged speech processing by Ravindrakumar M. Purohit.                  | 68     | `/blog/tag/speech-processing/`                   | noindex  | PASS   |
| `/blog/tag/vocoders/`                             | Posts Tagged Vocoders              | All blog posts tagged vocoders by Ravindrakumar M. Purohit.                           | 59     | `/blog/tag/vocoders/`                            | noindex  | PASS   |
| `/contact/`                                       | Contact                            | Connect for research collaborations and professional inquiries.                       | 63     | `/contact/`                                      | indexed  | PASS   |
| `/cv/`                                            | Curriculum Vitae                   | Academic background, research experience, and professional achievements.              | 72     | `/cv/`                                           | indexed  | PASS   |
| `/diwali-2026/`                                   | Diwali Greetings                   | Warm Diwali wishes and greetings from Ravindrakumar M. Purohit.                       | 63     | `/diwali-2026/`                                  | indexed  | PASS   |
| `/diwali-2026/index1.html`                        | Diwali Greetings (Maheshkumar)     | Warm Diwali wishes and greetings from Maheshkumar M. Purohit.                         | 61     | `/diwali-2026/index1.html`                       | indexed  | PASS   |
| `/experience/`                                    | Curriculum Vitae                   | Academic background, research experience, and professional achievements.              | 72     | `/cv/`                                           | forwards | PASS   |
| `/news/`                                          | News                               | Research updates, academic milestones, and conference highlights.                     | 65     | `/news/`                                         | indexed  | PASS   |
| `/posts/`                                         | Blog                               | Research insights, academic experiences, and memorable journeys.                      | 64     | `/blog/`                                         | forwards | PASS   |
| `/posts/diwali-greetings-2026/`                   | Diwali Greetings 2026              | Warm Diwali wishes in 23 languages, with festive artwork and fireworks.               | 71     | `/blog/2026/diwali-greetings/`                   | forwards | PASS   |
| `/posts/prism-v-vocoder-benchmark-2026/`          | PRISM-V Vocoder Benchmark          | Announcing PRISM-V, an evaluation of pretrained neural vocoders for speech synthesis. | 85     | `/blog/2026/prism-v-vocoder-benchmark/`          | forwards | PASS   |
| `/posts/speech-signal-processing-resources-2026/` | Speech Processing Resources        | A 2026 roadmap of books, toolkits, and models for learning speech processing.         | 77     | `/blog/2026/speech-signal-processing-resources/` | forwards | PASS   |
| `/projects/`                                      | Projects                           | Speech AI projects, models, datasets, and research demonstrations.                    | 66     | `/projects/`                                     | indexed  | PASS   |
| `/projects/baani/`                                | BAANI Punjabi Vocoder              | A 296M-parameter neural vocoder for end-to-end Punjabi speech synthesis.              | 72     | `/projects/baani/`                               | indexed  | PASS   |
| `/projects/carefinder/`                           | Carefinder                         | A medicine delivery platform that compares prices across local pharmacies.            | 74     | `/projects/carefinder/`                          | noindex  | PASS   |
| `/projects/face_mask_detector/`                   | Face Mask Detector                 | A real-time deep learning model that detects missing or improper face masks.          | 76     | `/projects/face_mask_detector/`                  | noindex  | PASS   |
| `/projects/fc_hifigan_pphifi_tts/`                | FC-HiFiGAN and PPHiFi-TTS          | Two GAN-based synthesis models for faster convergence and phonetic detail.            | 74     | `/projects/fc_hifigan_pphifi_tts/`               | indexed  | PASS   |
| `/projects/language_identification/`              | Language Identification            | An NLP algorithm that identifies the language of a given text input.                  | 68     | `/projects/language_identification/`             | noindex  | PASS   |
| `/projects/ml_data_pipeline/`                     | ML Data Pipeline                   | An automated data pipeline on AWS Elastic Beanstalk for exploratory analysis.         | 77     | `/projects/ml_data_pipeline/`                    | noindex  | PASS   |
| `/projects/mladdc_ggmddc/`                        | MLADDC and GGMDDC                  | Two multilingual speech corpora for audio deepfake detection.                         | 61     | `/projects/mladdc_ggmddc/`                       | indexed  | PASS   |
| `/projects/nft_marketplace/`                      | NFT Marketplace                    | Smart contracts for NFT marketplaces and a study of edge-cloud allocation.            | 74     | `/projects/nft_marketplace/`                     | noindex  | PASS   |
| `/projects/object_detection/`                     | Custom Object Detection            | Real-time object detection with transfer learning using YOLOv5, SSD, and RCNN.        | 78     | `/projects/object_detection/`                    | noindex  | PASS   |
| `/projects/prism_v/`                              | PRISM-V Benchmark                  | A benchmark of pretrained neural vocoders along five quality dimensions.              | 72     | `/projects/prism_v/`                             | indexed  | PASS   |
| `/projects/swar/`                                 | Swar Vocoder                       | Longformer and speaker-aware GAN vocoders for Gujarati and Hindi speech.              | 72     | `/projects/swar/`                                | indexed  | PASS   |
| `/projects/vaachika/`                             | Vaachika Marathi Vocoder           | A GAN-based neural vocoder for Marathi text-to-speech synthesis.                      | 64     | `/projects/vaachika/`                            | indexed  | PASS   |
| `/publications/`                                  | Publications                       | Research publications in international conferences and academic journals.             | 73     | `/publications/`                                 | indexed  | PASS   |
| `/research/`                                      | Research                           | Research in speech synthesis, voice conversion, and speech signal processing.         | 77     | `/research/`                                     | indexed  | PASS   |
| `/research/audio-deepfake-detection/`             | Audio Deepfake Detection           | Research on telling real speech from machine-generated speech, with new datasets.     | 81     | `/research/audio-deepfake-detection/`            | indexed  | PASS   |
| `/research/speech-recognition-and-diarization/`   | Speech Recognition and Diarization | Research on Indic speech recognition, dysarthric speech, and speaker diarization.     | 81     | `/research/speech-recognition-and-diarization/`  | indexed  | PASS   |
| `/research/speech-synthesis/`                     | Speech Synthesis                   | Neural vocoders and text-to-speech research for low-resource Indian languages.        | 78     | `/research/speech-synthesis/`                    | indexed  | PASS   |
| `/research/voice-conversion/`                     | Voice Conversion                   | Voice conversion research using GANs and selective state space models.                | 70     | `/research/voice-conversion/`                    | indexed  | PASS   |
| `/talks/`                                         | Publications                       | Research publications in international conferences and academic journals.             | 73     | `/publications/`                                 | forwards | PASS   |
| `/teaching/`                                      | Teaching                           | Teaching experience, academic courses, and learning resources.                        | 62     | `/teaching/`                                     | indexed  | PASS   |
| `/use/`                                           | Curriculum Vitae                   | Academic background, research experience, and professional achievements.              | 72     | `/cv/`                                           | forwards | PASS   |

Deliberate exceptions:

- `/404.html` is the "page not found" page: `noindex`, and it claims no canonical address.
- `/googlecd9425e554443acf.html` is Google's ownership file, one line of text. It must stay exactly as downloaded, so it has no tags.
- `/diwali-2026/index1.html` is an unlisted greeting written in Maheshkumar M. Purohit's name, so its title carries that name.
- Old addresses that forward within the site carry the title, description and canonical address of the page they lead to.
- Project pages that forward to GitHub, and the tag, category and year lists, are `noindex`.

## 5. Raw production HTML

`GET https://ravindrakumarpurohit.xyz/blog/` as WhatsApp, final address `https://ravindrakumarpurohit.xyz/blog/`, status 200

```text
<title>Ravindrakumar M. Purohit | Blog</title>
<meta name="description" content="Research insights, academic experiences, and memorable journeys.">
<link rel="canonical" href="https://ravindrakumarpurohit.xyz/blog/">
<meta property="og:site_name" content="Ravindrakumar M. Purohit">
<meta property="og:type" content="website">
<meta property="og:title" content="Ravindrakumar M. Purohit | Blog">
<meta property="og:description" content="Research insights, academic experiences, and memorable journeys.">
<meta property="og:url" content="https://ravindrakumarpurohit.xyz/blog/">
<meta property="og:locale" content="en_US">
<meta property="og:image" content="https://ravindrakumarpurohit.xyz/assets/img/link-preview.png">
<meta name="twitter:image" content="https://ravindrakumarpurohit.xyz/assets/img/link-preview.png">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Speech waveform above the name Ravindrakumar M. Purohit">
<meta name="twitter:image:alt" content="Speech waveform above the name Ravindrakumar M. Purohit">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Ravindrakumar M. Purohit | Blog">
<meta name="twitter:description" content="Research insights, academic experiences, and memorable journeys.">
```

`GET https://ravindrakumarpurohit.xyz/blog` as WhatsApp, final address `https://ravindrakumarpurohit.xyz/blog/`, status 200

```text
<title>Ravindrakumar M. Purohit | Blog</title>
<meta name="description" content="Research insights, academic experiences, and memorable journeys.">
<link rel="canonical" href="https://ravindrakumarpurohit.xyz/blog/">
<meta property="og:site_name" content="Ravindrakumar M. Purohit">
<meta property="og:type" content="website">
<meta property="og:title" content="Ravindrakumar M. Purohit | Blog">
<meta property="og:description" content="Research insights, academic experiences, and memorable journeys.">
<meta property="og:url" content="https://ravindrakumarpurohit.xyz/blog/">
<meta property="og:locale" content="en_US">
<meta property="og:image" content="https://ravindrakumarpurohit.xyz/assets/img/link-preview.png">
<meta name="twitter:image" content="https://ravindrakumarpurohit.xyz/assets/img/link-preview.png">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Speech waveform above the name Ravindrakumar M. Purohit">
<meta name="twitter:image:alt" content="Speech waveform above the name Ravindrakumar M. Purohit">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Ravindrakumar M. Purohit | Blog">
<meta name="twitter:description" content="Research insights, academic experiences, and memorable journeys.">
```

`GET https://ravindrakumarpurohit.xyz/` as WhatsApp, final address `https://ravindrakumarpurohit.xyz/`, status 200

```text
<title>Ravindrakumar M. Purohit | Speech AI Researcher</title>
<meta name="description" content="Ph.D. Candidate at DAU, working on speech AI and low-resource languages.">
<link rel="canonical" href="https://ravindrakumarpurohit.xyz/">
<meta property="og:site_name" content="Ravindrakumar M. Purohit">
<meta property="og:type" content="website">
<meta property="og:title" content="Ravindrakumar M. Purohit | Speech AI Researcher">
<meta property="og:description" content="Ph.D. Candidate at DAU, working on speech AI and low-resource languages.">
<meta property="og:url" content="https://ravindrakumarpurohit.xyz/">
<meta property="og:locale" content="en_US">
<meta property="og:image" content="https://ravindrakumarpurohit.xyz/assets/img/link-preview.png">
<meta name="twitter:image" content="https://ravindrakumarpurohit.xyz/assets/img/link-preview.png">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Speech waveform above the name Ravindrakumar M. Purohit">
<meta name="twitter:image:alt" content="Speech waveform above the name Ravindrakumar M. Purohit">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Ravindrakumar M. Purohit | Speech AI Researcher">
<meta name="twitter:description" content="Ph.D. Candidate at DAU, working on speech AI and low-resource languages.">
```

`GET https://ravindrakumarpurohit.xyz/blog/2026/kolkata-december-2026/` as WhatsApp, final address `https://ravindrakumarpurohit.xyz/blog/2026/kolkata-december-2026/`, status 200

```text
<title>Ravindrakumar M. Purohit | Kolkata, December 2026</title>
<meta name="description" content="Photos from Kolkata, including a deepfake detection panel at ICVGIP 2026.">
<link rel="canonical" href="https://ravindrakumarpurohit.xyz/blog/2026/kolkata-december-2026/">
<meta property="og:site_name" content="Ravindrakumar M. Purohit">
<meta property="og:type" content="article">
<meta property="og:title" content="Ravindrakumar M. Purohit | Kolkata, December 2026">
<meta property="og:description" content="Photos from Kolkata, including a deepfake detection panel at ICVGIP 2026.">
<meta property="og:url" content="https://ravindrakumarpurohit.xyz/blog/2026/kolkata-december-2026/">
<meta property="og:locale" content="en_US">
<meta property="article:published_time" content="2026-12-24">
<meta property="article:author" content="Ravindrakumar M. Purohit">
<meta property="og:image" content="https://ravindrakumarpurohit.xyz/assets/img/link-preview.png">
<meta name="twitter:image" content="https://ravindrakumarpurohit.xyz/assets/img/link-preview.png">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Speech waveform above the name Ravindrakumar M. Purohit">
<meta name="twitter:image:alt" content="Speech waveform above the name Ravindrakumar M. Purohit">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Ravindrakumar M. Purohit | Kolkata, December 2026">
<meta name="twitter:description" content="Photos from Kolkata, including a deepfake detection panel at ICVGIP 2026.">
```

`GET https://ravindrakumarpurohit.xyz/projects/baani/` as WhatsApp, final address `https://ravindrakumarpurohit.xyz/projects/baani/`, status 200

```text
<title>Ravindrakumar M. Purohit | BAANI Punjabi Vocoder</title>
<meta name="description" content="A 296M-parameter neural vocoder for end-to-end Punjabi speech synthesis.">
<link rel="canonical" href="https://ravindrakumarpurohit.xyz/projects/baani/">
<meta property="og:site_name" content="Ravindrakumar M. Purohit">
<meta property="og:type" content="website">
<meta property="og:title" content="Ravindrakumar M. Purohit | BAANI Punjabi Vocoder">
<meta property="og:description" content="A 296M-parameter neural vocoder for end-to-end Punjabi speech synthesis.">
<meta property="og:url" content="https://ravindrakumarpurohit.xyz/projects/baani/">
<meta property="og:locale" content="en_US">
<meta property="og:image" content="https://ravindrakumarpurohit.xyz/assets/img/link-preview.png">
<meta name="twitter:image" content="https://ravindrakumarpurohit.xyz/assets/img/link-preview.png">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Speech waveform above the name Ravindrakumar M. Purohit">
<meta name="twitter:image:alt" content="Speech waveform above the name Ravindrakumar M. Purohit">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Ravindrakumar M. Purohit | BAANI Punjabi Vocoder">
<meta name="twitter:description" content="A 296M-parameter neural vocoder for end-to-end Punjabi speech synthesis.">
```

`GET https://ravindrakumarpurohit.xyz/research/` as WhatsApp, final address `https://ravindrakumarpurohit.xyz/research/`, status 200

```text
<title>Ravindrakumar M. Purohit | Research</title>
<meta name="description" content="Research in speech synthesis, voice conversion, and speech signal processing.">
<link rel="canonical" href="https://ravindrakumarpurohit.xyz/research/">
```

`GET https://ravindrakumarpurohit.xyz/publications/` as WhatsApp, final address `https://ravindrakumarpurohit.xyz/publications/`, status 200

```text
<title>Ravindrakumar M. Purohit | Publications</title>
<meta name="description" content="Research publications in international conferences and academic journals.">
<link rel="canonical" href="https://ravindrakumarpurohit.xyz/publications/">
```

`GET https://ravindrakumarpurohit.xyz/projects/` as WhatsApp, final address `https://ravindrakumarpurohit.xyz/projects/`, status 200

```text
<title>Ravindrakumar M. Purohit | Projects</title>
<meta name="description" content="Speech AI projects, models, datasets, and research demonstrations.">
<link rel="canonical" href="https://ravindrakumarpurohit.xyz/projects/">
```

`GET https://ravindrakumarpurohit.xyz/cv/` as WhatsApp, final address `https://ravindrakumarpurohit.xyz/cv/`, status 200

```text
<title>Ravindrakumar M. Purohit | Curriculum Vitae</title>
<meta name="description" content="Academic background, research experience, and professional achievements.">
<link rel="canonical" href="https://ravindrakumarpurohit.xyz/cv/">
```

`GET https://ravindrakumarpurohit.xyz/teaching/` as WhatsApp, final address `https://ravindrakumarpurohit.xyz/teaching/`, status 200

```text
<title>Ravindrakumar M. Purohit | Teaching</title>
<meta name="description" content="Teaching experience, academic courses, and learning resources.">
<link rel="canonical" href="https://ravindrakumarpurohit.xyz/teaching/">
```

`GET https://ravindrakumarpurohit.xyz/contact/` as WhatsApp, final address `https://ravindrakumarpurohit.xyz/contact/`, status 200

```text
<title>Ravindrakumar M. Purohit | Contact</title>
<meta name="description" content="Connect for research collaborations and professional inquiries.">
<link rel="canonical" href="https://ravindrakumarpurohit.xyz/contact/">
```

`GET https://ravindrakumarpurohit.xyz/news/` as WhatsApp, final address `https://ravindrakumarpurohit.xyz/news/`, status 200

```text
<title>Ravindrakumar M. Purohit | News</title>
<meta name="description" content="Research updates, academic milestones, and conference highlights.">
<link rel="canonical" href="https://ravindrakumarpurohit.xyz/news/">
```

`GET https://ravindrakumarpurohit.xyz/diwali-2026/index1.html` as WhatsApp, final address `https://ravindrakumarpurohit.xyz/diwali-2026/index1.html`, status 200

```text
<title>Maheshkumar M. Purohit | Diwali Greetings</title>
<meta name="description" content="Warm Diwali wishes and greetings from Maheshkumar M. Purohit.">
<link rel="canonical" href="https://ravindrakumarpurohit.xyz/diwali-2026/index1.html">
```

To print the tags of every page: `python3 test/seo_metadata.py _site --live --report result.json`.

## 6. Automated tests

```sh
bundle exec jekyll build                        # JEKYLL_ENV=production
python3 test/seo_metadata.py _site              # built pages; exit 1 on any failure
python3 test/seo_metadata.py _site --live       # the website as browsers and crawlers receive it
```

It checks: the required tags, exactly once and in `<head>`; title format; matching descriptions; length (over 95 fails, under 50 warns);
canonical and `og:url`; the biography phrases; post, project and section text against the source files; unique titles and descriptions;
the preview picture (exists, PNG or JPEG, under 600 KB, at least 300 px wide); structured data; and the sitemap.

| Test                                                                                                                                        | Result                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Clean production build                                                                                                                      | 0 failures, 0 warnings                                                                 |
| Live site, six user agents                                                                                                                  | see below                                                                              |
| The version first published today (`d314a04`)                                                                                               | exit 1, 486 failures, 51 of them the biography                                         |
| Planted: biography on `/blog/`; second `og:title`; missing `twitter:description`; wrong canonical; post with the Blog text; missing picture | all six caught                                                                         |
| Temporary posts without `seo_description`                                                                                                   | used own `description`, then first sentence, then cut at a word, then the neutral line |

```text
Checked 47 of 47 pages from https://ravindrakumarpurohit.xyz as browser, WhatsApp, Facebook, X, LinkedIn, Google
Not pages, skipped: /googlecd9425e554443acf.html
0 failure(s), 0 warning(s)
exit 0
```

## 7. Deployment

- Commit `905ac0e`, pushed to `December_2026` and `main`.
- Deploy run [51603913385](https://github.com/iamshreeji-copy2/Ravindrakumar_Purohit__/actions/runs/51603913385): success. Its check step reported
  "Checked 47 of 47 pages from _site" and "0 failure(s), 0 warning(s)".

Redirects (status codes and targets):

```text
https://ravindrakumarpurohit.xyz/blog/
   200
https://ravindrakumarpurohit.xyz/blog
   301 -> https://ravindrakumarpurohit.xyz/blog/  200
http://ravindrakumarpurohit.xyz/blog
   301 -> https://ravindrakumarpurohit.xyz/blog  301 -> https://ravindrakumarpurohit.xyz/blog/  200
https://www.ravindrakumarpurohit.xyz/blog/
   301 -> https://ravindrakumarpurohit.xyz/blog/  200
```

Response headers of `/blog/`:

```text
HTTP/2 200
server: GitHub.com
content-type: text/html; charset=utf-8
last-modified: Thu, 24 Dec 2026 14:24:31 GMT
etag: "6b2d2b1f-5acd"
expires: Thu, 24 Dec 2026 14:35:36 GMT
cache-control: max-age=600
via: 1.1 varnish
age: 30
x-served-by: cache-del-vibw2260033-DEL
x-cache: HIT
x-cache-hits: 1
vary: Accept-Encoding
```

`og:description` of `/blog/` from each server address:

```text
185.199.108.153 identity: Research insights, academic experiences, and memorable journeys.
185.199.108.153 gzip: Research insights, academic experiences, and memorable journeys.
185.199.108.153 br: Research insights, academic experiences, and memorable journeys.
185.199.109.153 identity: Research insights, academic experiences, and memorable journeys.
185.199.109.153 gzip: Research insights, academic experiences, and memorable journeys.
185.199.109.153 br: Research insights, academic experiences, and memorable journeys.
185.199.110.153 identity: Research insights, academic experiences, and memorable journeys.
185.199.110.153 gzip: Research insights, academic experiences, and memorable journeys.
185.199.110.153 br: Research insights, academic experiences, and memorable journeys.
185.199.111.153 identity: Research insights, academic experiences, and memorable journeys.
185.199.111.153 gzip: Research insights, academic experiences, and memorable journeys.
185.199.111.153 br: Research insights, academic experiences, and memorable journeys.
```

## 8. Cache findings

| Layer                           | Finding                                                                                                                                                |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Source files                    | correct                                                                                                                                                |
| Built HTML                      | correct                                                                                                                                                |
| Deployed HTML                   | correct, `last-modified` matches the latest deploy                                                                                                     |
| GitHub Pages CDN                | holds a page for up to 10 minutes (`max-age=600`); current text on every address tried                                                                 |
| Browser                         | the owner's Chrome showed the new description on `/blog/`; neither the old nor the new site installs a service worker                                  |
| WhatsApp, messages already sent | the card is made by the sender's app and travels with the message, so a website change does not alter it (general WhatsApp behaviour, not tested here) |
| WhatsApp Web, new preview       | builds a bare card (address only) for `/blog/` and also for the home page, so it could not show either text                                            |

The home link sent at 19:27 IST shows the correct title, description and picture, so WhatsApp can read the current site. Two cards sent at
19:16 and 19:20 IST show only the address. Whether that was the missing picture (published at about 19:24) or WhatsApp Web not building cards is
not known.

To check `/blog/`: on a phone, paste `https://ravindrakumarpurohit.xyz/blog/` into a chat, wait for the card above the typing box, and do not send it.
If the biography appears, that phone has a saved copy: the server no longer sends that text. A temporary ending such as `?check=1`
asks for a fresh copy. Do not publish links with that ending, and leave the canonical address as it is.

## 9. Limits outside this website

- Messages already sent keep their old card.
- How long WhatsApp keeps a preview is not documented in Meta's link preview guide, and there is no button to clear it.
- LinkedIn and Facebook keep their own copies; their Post Inspector and Sharing Debugger can refresh them after you sign in.
- Google shows new titles only after it reads the pages again.

Not part of the metadata, and not changed: the line under the "Blog" heading on the page itself still reads "Research notes, tutorials, and
writeups on speech and audio processing".

## 10. Score

Self-assessed against the penalty table: **100 of 100 for the technical checks**. This does not include seeing the `/blog/` card inside
WhatsApp, which is not confirmed.

| Failure                              | Deduction | Evidence                                       |
| ------------------------------------ | --------- | ---------------------------------------------- |
| Wrong Blog metadata in production    | 0         | section 5                                      |
| Biography in another page's metadata | 0         | section 4, biography check                     |
| Duplicate or conflicting tags        | 0         | section 6                                      |
| Deployed HTML not validated          | 0         | sections 4 and 7                               |
| Wrong or missing canonical           | 0         | section 4; the error page has none on purpose  |
| Posts with generic descriptions      | 0         | section 4                                      |
| No automated regression test         | 0         | section 6                                      |
| Unrelated files modified             | 0         | section 2                                      |
| Success claimed without evidence     | 0         | the WhatsApp card is reported as not confirmed |
