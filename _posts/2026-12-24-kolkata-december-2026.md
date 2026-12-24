---
layout: post
title: Kolkata, December 2026
seo_title: "Kolkata, December 2026"
seo_description: "Photos from Kolkata, including a deepfake detection panel at ICVGIP 2026."
date: 2026-12-24
description: Photographs from Kolkata, including a deepfake detection panel at ICVGIP 2026.
categories: photos
related_posts: false
# Slideshow photos, in order. Each is shown for 5 seconds (2 to 12 photos).
slides:
  - image: /assets/img/blog/kolkata-2026/kolkata-night-aerial-view.jpg
    caption: "Kolkata from the air at night"
  - image: /assets/img/blog/kolkata-2026/icvgip-2026-deepfake-detection-panel-isi-kolkata.jpg
    caption: "Panel on “Deepfake Detection: From Academic Prototypes to Court-Ready Forensics”, FDDM workshop, [ICVGIP 2026](https://icvgip.in/2026/), [ISI Kolkata](https://www.isical.ac.in/), Moderator: Dr. Rajesh Kumar. Panelists (from left): Dr. Sandipan Dhar, Dr. Kartik Thakral, Prof. (Dr.) Aditya Nigam and Dr. Ankit Srivastava."
  - image: /assets/img/blog/kolkata-2026/with-dr-sandipan-dhar-kolkata.jpg
    caption: "With Dr. Sandipan Dhar"
  - image: /assets/img/blog/kolkata-2026/salt-lake-stadium-morning-after-concert.jpg
    caption: "Salt Lake Stadium on the morning after a Diljit Dosanjh concert"
  - image: /assets/img/blog/kolkata-2026/night-flight-city-lights.jpg
    caption: "City lights seen from a night flight"
---

<div class="slideshow slides-{{ page.slides.size }}">
  {%- for slide in page.slides %}
  <figure class="slide" style="--i: {{ forloop.index0 }}">
    <div class="frame">
      <img class="backdrop" src="{{ slide.image | relative_url }}" alt="" aria-hidden="true">
      <img class="photo" src="{{ slide.image | relative_url }}" alt="{{ slide.caption | markdownify | strip_html | strip | escape_once }}">
    </div>
    <figcaption>
      {{ slide.caption | markdownify | remove: '<p>' | remove: '</p>' | strip }}
      {%- if slide.people %}<br>{{ slide.people }}{% endif %}
    </figcaption>
  </figure>
  {%- endfor %}
</div>
