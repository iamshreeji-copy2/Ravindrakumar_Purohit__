---
layout: about
title: about
seo_title: "Ravindrakumar M. Purohit: Speech and Audio Research"
seo_description: "Ph.D. candidate at DAU, Gandhinagar, researching speech synthesis, voice conversion, speaker diarization and audio deepfake detection for Indic languages."
# Under the name: the Hindi spelling (opened by the arrow after the name), then the membership line.
subtitle: '<span class="native-name" id="native-name"><span class="clip"><span class="line"><span lang="hi">रविन्द्रकुमार एम. पुरोहित</span> <span class="say">(pronounced ruh-VIN-druh-koo-MAAR)</span></span></span></span>IEEE &amp; ACL Student Member'
permalink: /
selected_papers: true
social: true

announcements:
  enabled: false # news is rendered from _data/updates.yml (month-precision dates)

latest_posts:
  enabled: true
  scrollable: true
  limit: 5
---

I am a **Ph.D. candidate** in Speech and Audio Signal Processing at the Speech Research Lab, [Dhirubhai Ambani University](https://www.daiict.ac.in/) (DAU, formerly DA-IICT), Gandhinagar, supervised by [Prof. (Dr.) Hemant A. Patil](https://sites.google.com/site/hemantpatildaiict/).

My research develops [deep learning](https://en.wikipedia.org/wiki/Deep_learning) methods for speech, using generative approaches such as [GAN-based](https://en.wikipedia.org/wiki/Generative_adversarial_network) and [diffusion-based](https://en.wikipedia.org/wiki/Diffusion_model) models, with a focus on low-resource and [Indic languages](https://en.wikipedia.org/wiki/Languages_of_India). I work on [speech synthesis](https://en.wikipedia.org/wiki/Speech_synthesis), including text-to-speech and [neural vocoders](https://en.wikipedia.org/wiki/Deep_learning_speech_synthesis), as well as [voice conversion](https://en.wikipedia.org/wiki/Retrieval-based_Voice_Conversion), [speaker diarization](https://en.wikipedia.org/wiki/Speaker_diarisation), and [audio deepfake detection](https://en.wikipedia.org/wiki/Audio_deepfake).

**Email:** {% al_email_protect_link site.data.contact.academic %} (academic) &nbsp;·&nbsp; {% al_email_protect_link site.data.contact.personal %} (personal)

<blockquote class="verse">
  <div class="versions">
    <div data-verse="en">
      <p lang="sa-Latn">
        <strong><span class="pair">sukha-duḥkhe</span> same kṛtvā lābhālābhau jayājayau |<br />
        tato yuddhāya yujyasva naivaṁ pāpam avāpsyasi ||</strong>
      </p>
      <p>
        <em>“Treating victory and defeat, gain and loss, and pleasure and pain alike, engage in battle.<br />
        Fighting in this way, you will not incur sin.”</em>
      </p>
      <p class="source">Shrimad Bhagavad Gita, Chapter 2, Verse 38</p>
    </div>
    <div data-verse="hi" hidden>
      <p lang="sa">
        <strong>सुखदुःखे समे कृत्वा लाभालाभौ जयाजयौ ।<br />
        ततो युद्धाय युज्यस्व नैवं पापमवाप्स्यसि ॥</strong>
      </p>
      <p lang="hi">
        <em>“<span class="pair">जय-पराजय</span>, <span class="pair">लाभ-हानि</span> और <span class="pair">सुख-दुःख</span> को समान करके फिर युद्ध में लग जा।<br />
        इस प्रकार युद्ध करने से तू पाप को प्राप्त नहीं होगा।”</em>
      </p>
      <p class="source" lang="hi">श्रीमद्भगवद्गीता, अध्याय २, श्लोक ३८</p>
    </div>
  </div>
</blockquote>

<script defer src="{{ '/assets/js/name-toggle.js' | relative_url | bust_file_cache }}"></script>
<script defer src="{{ '/assets/js/verse-toggle.js' | relative_url | bust_file_cache }}"></script>

<h2 id="news">
  <a href="{{ '/news/' | relative_url }}" style="color: inherit">news</a>
</h2>

<div class="news">
  <div class="table-responsive news-scroll" tabindex="0">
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
