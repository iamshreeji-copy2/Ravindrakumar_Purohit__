# frozen_string_literal: true

require "json"
require "cgi"

# The one place that writes each page's title, description, canonical address, link-preview tags
# and structured data. The theme's own Open Graph and schema tags are switched off in _config.yml.
#
# Front matter: `seo_title` (what follows the name) and `seo_description` (50-95 characters).
# Neither changes anything visitors see on the page. Files without front matter are listed in
# _data/seo.yml. A build warning appears when a description is missing or outside that length.
#
# A description comes from the first of these that exists, and never from the home page:
#   1. `seo_description`  2. the page's own `description`  3. the start of its text
#   4. "<title>, from the academic website of <name>."
# test/seo_metadata.py checks the built pages and stops a publish that gets this wrong.
module SeoMetadata
  LENGTH = (50..95)
  # Sections a page can sit under, for the "Home > Research > Voice Conversion" trail.
  SECTIONS = { "/research/" => "Research", "/projects/" => "Projects", "/blog/" => "Blog" }.freeze
  # Every tag this file writes, removed first so that none appears twice.
  OWNED = [
    %r{<title>.*?</title>\s*}m,
    /<meta\s+name="(?:description|twitter:card|twitter:title|twitter:description)"[^>]*>\s*/m,
    /<meta\s+property="(?:og:(?:site_name|type|title|description|url|locale)|article:(?:published_time|author))"[^>]*>\s*/m,
    /<link\s+rel="canonical"[^>]*>\s*/m,
  ].freeze

  class << self
    def full_name(site)
      site.config.values_at("first_name", "middle_name", "last_name").compact.join(" ")
    end

    def clean(url)
      url.sub(/index\.html\z/, "")
    end

    def address(site, url)
      "#{site.config["url"]}#{site.config["baseurl"]}#{url}"
    end

    def capitalize(text)
      text.sub(/\A[a-z]/, &:upcase)
    end

    # Plain text cut to fit a link preview: a whole first sentence if one fits, else whole words.
    def concise(source)
      text = source.to_s.gsub(%r{<(script|style|figure|pre|table|h[1-6])\b.*?</\1>}mi, " ").gsub(/<[^>]*>/, " ")
      text = CGI.unescapeHTML(text).gsub(/\[([^\]]*)\]\([^)]*\)/, '\1').delete("*`").split.join(" ")
      return if text.length < 20
      return text if text.length <= LENGTH.max

      sentence = text[/\A.{#{LENGTH.min - 1},#{LENGTH.max - 1}}?[.!?](?= )/]
      return sentence if sentence

      cut = text[0, LENGTH.max]
      "#{(cut[/\A.*(?= )/] || cut[0, LENGTH.max - 1]).sub(/[ ,;:(\-\u2013\u2014]+\z/, "")}\u2026"
    end

    def archive?(page)
      page.class.name.include?("Archive")
    end

    def post?(page)
      page.is_a?(Jekyll::Document) && page.collection.label == "posts"
    end

    # "speech-processing" -> "Speech Processing"
    def words(slug)
      slug.split("-").map(&:capitalize).join(" ")
    end

    # Titles and descriptions for the generated tag, category and year lists.
    def archive_meta(site, url)
      name = full_name(site)
      kind, value = url.delete_prefix("/blog/").split("/")
      title, description =
        case kind
        when "tag" then ["Posts Tagged #{words(value)}", "All blog posts tagged #{words(value).downcase} by #{name}."]
        when "category" then ["Posts in #{words(value)}", "All posts in the #{words(value).downcase} category by #{name}."]
        else ["Posts from #{kind}", "All blog posts from #{kind}, written by #{name}."]
        end
      { title: title, description: description, url: url, type: "website", image: site.config["og_image"], noindex: true }
    end

    # What one page should say about itself.
    def meta_for(page)
      site = page.site
      url = clean(page.url)
      return archive_meta(site, url) if archive?(page)

      redirect = page.data["redirect"]
      # An old address that forwards within the site speaks for the page it forwards to.
      if redirect.is_a?(String) && !redirect.include?("://")
        target = (site.pages + site.documents).find { |other| clean(other.url) == redirect }
        return meta_for(target) if target
      end

      title = page.data["seo_title"] || capitalize(page.data["title"].to_s)
      description = page.data["seo_description"]
      unless description
        description = concise(page.data["description"]) || concise(page.content) ||
                      "#{title}, from the academic website of #{full_name(site)}."
        Jekyll.logger.warn("SEO:", "#{url} has no seo_description; using: #{description}")
      end

      number = page.data.dig("pagination_info", "curr_page").to_i
      if number > 1
        title = "#{title}, Page #{number}"
        description = "#{description.chomp(".")}, page #{number}."
      end

      {
        title: title,
        description: description,
        url: url,
        type: post?(page) ? "article" : "website",
        published: post?(page) ? page.date : nil,
        image: page.data["og_image"] || site.config["og_image"],
        # The "page not found" page and pages that only forward to another website.
        noindex: !redirect.nil? && redirect != false,
        missing: url == "/404.html",
      }
    end

    def tag(attribute, name, value)
      %(<meta #{attribute}="#{name}" content="#{CGI.escapeHTML(value.to_s)}">)
    end

    def block(site, meta, has_image)
      name = meta[:name] || full_name(site)
      title = "#{name} | #{meta[:title]}"
      url = address(site, meta[:url])
      lines = ["<title>#{CGI.escapeHTML(title)}</title>", tag("name", "description", meta[:description])]
      lines << %(<meta name="robots" content="noindex, follow">) if meta[:noindex]
      lines << %(<link rel="canonical" href="#{CGI.escapeHTML(url)}">) unless meta[:missing]
      lines << tag("property", "og:site_name", name)
      lines << tag("property", "og:type", meta[:type])
      lines << tag("property", "og:title", title)
      lines << tag("property", "og:description", meta[:description])
      lines << tag("property", "og:url", url)
      lines << tag("property", "og:locale", site.config["og_locale"] || "en_US")
      if meta[:published]
        lines << tag("property", "article:published_time", meta[:published].strftime("%Y-%m-%d"))
        lines << tag("property", "article:author", name)
      end
      if meta[:image]
        image = meta[:image].include?("://") ? meta[:image] : address(site, meta[:image])
        lines << tag("property", "og:image", image) << tag("name", "twitter:image", image)
        # The size and description of the site's own picture, which some apps want up front.
        if meta[:image] == site.config["og_image"]
          width, height = site.config["og_image_size"]
          alt = "Speech waveform above the name #{name}"
          lines << tag("property", "og:image:type", "image/png")
          lines << tag("property", "og:image:width", width) << tag("property", "og:image:height", height)
          lines << tag("property", "og:image:alt", alt) << tag("name", "twitter:image:alt", alt)
        end
      end
      lines << tag("name", "twitter:card", has_image || meta[:image] ? "summary_large_image" : "summary")
      lines << tag("name", "twitter:title", title)
      lines << tag("name", "twitter:description", meta[:description])
      lines.join("\n")
    end

    # Replaces the head's tags with ours, where the title was.
    def rewrite(site, html, meta)
      head, rest = html.split("</head>", 2)
      return html unless rest && head.include?("<title>")

      has_image = head.include?('property="og:image"')
      marker = "<!--seo-->"
      head = head.sub(%r{<title>.*?</title>}m) { marker }
      OWNED.each { |pattern| head = head.gsub(pattern, "") }
      head = head.sub(marker) { block(site, meta, has_image) }
      "#{head}</head>#{rest}"
    end

    def profiles(site)
      social = site.data["socials"] || {}
      [
        social["orcid_id"] && "https://orcid.org/#{social["orcid_id"]}",
        social["scholar_userid"] && "https://scholar.google.com/citations?user=#{social["scholar_userid"]}",
        social["github_username"] && "https://github.com/#{social["github_username"]}",
        social["linkedin_username"] && "https://www.linkedin.com/in/#{social["linkedin_username"]}",
      ].compact
    end

    def home_data(site)
      name = full_name(site)
      home = address(site, "/")
      person = {
        "@type" => "Person",
        "@id" => "#{home}#person",
        "name" => name,
        "alternateName" => site.config["person_alternate_names"],
        "url" => home,
        "jobTitle" => "Ph.D. Candidate",
        "affiliation" => { "@type" => "CollegeOrUniversity", "name" => "Dhirubhai Ambani University", "url" => "https://www.daiict.ac.in/" },
        "knowsAbout" => ["Speech synthesis", "Audio deepfake detection", "Voice conversion", "Speaker diarization", "Speech recognition"],
        "sameAs" => profiles(site),
      }.compact
      [
        { "@type" => "WebSite", "name" => name, "alternateName" => ["Ravindrakumar Purohit", URI(home).host], "url" => home },
        { "@type" => "ProfilePage", "url" => home, "mainEntity" => person },
      ]
    end

    def trail(site, meta)
      url = meta[:url]
      steps = [["Home", "/"]]
      section = SECTIONS.find { |root, _| url != root && url.start_with?(root) }
      steps << section.reverse if section
      steps << [meta[:title], url]
      items = steps.each_with_index.map do |(label, path), index|
        { "@type" => "ListItem", "position" => index + 1, "name" => label, "item" => address(site, path) }
      end
      [{ "@type" => "BreadcrumbList", "itemListElement" => items }]
    end

    def apply(page)
      return unless page.output_ext == ".html" && page.output&.include?("<title>")

      site = page.site
      meta = meta_for(page)
      html = rewrite(site, page.output, meta)
      unless meta[:noindex] || page.data["redirect"] || page.data["sitemap"] == false
        graph = meta[:url] == "/" ? home_data(site) : trail(site, meta)
        json = JSON.generate("@context" => "https://schema.org", "@graph" => graph).gsub("</", "<\\/")
        html = html.sub("</head>") { %(<script type="application/ld+json">#{json}</script></head>) }
      end
      page.output = html
      return if LENGTH.cover?(meta[:description].length) || meta[:missing]

      Jekyll.logger.warn("SEO:", "#{meta[:url]} description is #{meta[:description].length} characters")
    end

    # Hand-written files are copied as they are, so their head is updated after the build.
    def standalone(site)
      (site.data.dig("seo", "standalone") || {}).each do |path, values|
        file = File.join(site.dest, path)
        next Jekyll.logger.warn("SEO:", "#{path} in _data/seo.yml was not built") unless File.file?(file)

        html = File.read(file, encoding: "utf-8")
        # `name` is for a page written by someone else; without it the site's owner is named.
        meta = { name: values["name"], title: values["title"], description: values["description"], url: clean("/#{path}"), type: "website" }
        updated = rewrite(site, html, meta)
        File.write(file, updated) unless updated == html
      end
    end
  end
end

# Leaves the archive lists out of sitemap.xml.
Jekyll::Hooks.register(:site, :pre_render) do |site|
  site.pages.each { |page| page.data["sitemap"] = false if SeoMetadata.archive?(page) }
end

Jekyll::Hooks.register([:pages, :documents], :post_render) { |page| SeoMetadata.apply(page) }
Jekyll::Hooks.register(:site, :post_write) { |site| SeoMetadata.standalone(site) }
