---
layout: page
title: news
seo_description: "Latest news: accepted papers, conferences, workshops and research updates."
permalink: /news/
---

<div class="news">
  <div class="table-responsive">
    <table class="table table-sm table-borderless">
      {% for item in site.data.updates %}
        <tr>
          <th scope="row" style="width: 20%; white-space: nowrap">{{ item.date }}</th>
          <td>{{ item.text | markdownify | remove: '<p>' | remove: '</p>' }}</td>
        </tr>
      {% endfor %}
    </table>
  </div>
</div>
