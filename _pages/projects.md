---
layout: page
title: projects
seo_title: "Projects"
seo_description: "Speech AI projects, models, datasets, and research demonstrations."
permalink: /projects/
description: Research implementations, speech models, datasets, and engineering projects.
nav: true
nav_order: 2
display_categories: [Speech and Audio Processing, Machine Learning and Computer Vision, Web Applications and Distributed Systems]
---

<!-- pages/projects.md -->
<div class="projects">
  {% for category in page.display_categories %}
    <a id="{{ category | slugify }}" href="#{{ category | slugify }}">
      <h2 class="category">{{ category }}</h2>
    </a>
    {% assign categorized_projects = site.projects | where: "category", category %}
    {% assign sorted_projects = categorized_projects | sort: "importance" %}
    <div class="row row-cols-1 row-cols-md-3">
      {% for project in sorted_projects %}
        {% include projects.liquid %}
      {% endfor %}
    </div>
  {% endfor %}
</div>
