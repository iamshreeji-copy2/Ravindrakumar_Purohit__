---
layout: post
title: Chandigarh, October 2026
seo_title: "Chandigarh, October 2026"
seo_description: "Photos from a Chandigarh tour and ConfAI 2026 at Plaksha University, Mohali."
date: 2026-10-30
description: Photographs from a tour of Chandigarh and ConfAI 2026 at Plaksha University, Mohali.
# The same sentence with links, shown on the blog list.
list_description: "Photographs from a tour of Chandigarh and [ConfAI 2026](https://www.conf-ai.in/) at [Plaksha University](https://plaksha.edu.in/), Mohali."
categories: photos
related_posts: false
# Slideshow photos, in order. Each is shown for 5 seconds (2 to 12 photos).
slides:
  - image: /assets/img/blog/chandigarh-2026/rock-garden-chandigarh-pond.jpg
    caption: "A pond and walkways in the Rock Garden, Chandigarh"
  - image: /assets/img/blog/chandigarh-2026/rock-garden-chandigarh-mosaic-courtyard.jpg
    caption: "Stone figures on a mosaic courtyard, Rock Garden"
  - image: /assets/img/blog/chandigarh-2026/rock-garden-chandigarh-monkey-sculptures.jpg
    caption: "Monkey sculptures at the Rock Garden"
  - image: /assets/img/blog/chandigarh-2026/rock-garden-chandigarh-gateway.jpg
    caption: "A gateway inside the Rock Garden"
  - image: /assets/img/blog/chandigarh-2026/chandigarh-traffic-police-checkpoint.jpg
    caption: "A Chandigarh Traffic Police checking barrier"
  - image: /assets/img/blog/chandigarh-2026/chandigarh-view-from-room.jpg
    caption: "The view from the room"
  - image: /assets/img/blog/chandigarh-2026/chandigarh-room.jpg
    caption: "The room"
  - image: /assets/img/blog/chandigarh-2026/confai-2026-welcome-kit-plaksha-university.jpg
    caption: "Welcome kit from [ConfAI 2026](https://www.conf-ai.in/). Thank you, [Plaksha University](https://plaksha.edu.in/)"
  - image: /assets/img/blog/chandigarh-2026/with-prof-ponnurangam-kumaraguru-confai-2026.jpg
    caption: "With Prof. Ponnurangam Kumaraguru (PK), IIIT Hyderabad, at [ConfAI 2026](https://www.conf-ai.in/), [Plaksha University](https://plaksha.edu.in/)"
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
