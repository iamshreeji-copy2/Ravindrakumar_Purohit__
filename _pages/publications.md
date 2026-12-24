---
layout: page
permalink: /publications/
title: publications
seo_title: "Publications"
seo_description: "Research publications in international conferences and academic journals."
description: "Peer-reviewed journal articles, conference and workshop papers, and open benchmarks, newest first. J: journal, C: conference, W: workshop, B: benchmark."
nav: true
nav_order: 1
---

<!-- _pages/publications.md -->

<p>
  <a href="{{ '/assets/bibliography/ravindrakumar_purohit_publications.bib' | relative_url }}" download><i class="fa-solid fa-download"></i> Download all BibTeX</a>
  &nbsp;·&nbsp;
  <a href="https://scholar.google.com/citations?user={{ site.data.socials.scholar_userid }}"><i class="ai ai-google-scholar"></i> Google Scholar</a>
  &nbsp;·&nbsp;
  <a href="https://orcid.org/{{ site.data.socials.orcid_id }}"><i class="ai ai-orcid"></i> ORCID</a>
</p>

<!-- Bibsearch Feature -->

{% include bib_search.liquid %}

<div class="publications">

<h2 class="pub-section">journal articles</h2>

{% bibliography --query @article %}

<h2 class="pub-section">conference and workshop papers</h2>

{% bibliography --query @inproceedings %}

<h2 class="pub-section">benchmarks</h2>

{% bibliography --query @misc %}

</div>
