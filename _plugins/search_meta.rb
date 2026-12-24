# frozen_string_literal: true

require "json"
require "cgi"

# What search engines read: a clear title and description for each page, structured data, and
# blog archive lists kept out of results so that they do not compete with the real pages.
#
# Front matter (both optional): `seo_title` and `seo_description`. Neither changes what visitors see
# on the page; `seo_title` is only the browser tab and search headline.
module SearchMeta
  # Sections a page can sit under, for the "Home > Research > Voice conversion" trail.
  SECTIONS = { "/research/" => "Research", "/projects/" => "Projects", "/blog/" => "Blog" }.freeze

  def self.archive?(page)
    page.class.name.include?("Archive")
  end

  def self.full_name(site)
    site.config.values_at("first_name", "middle_name", "last_name").compact.join(" ")
  end

  def self.address(site, url)
    "#{site.config["url"]}#{site.config["baseurl"]}#{url.sub(/index\.html\z/, "")}"
  end

  # "publications" -> "Publications"; titles that already start with a capital are left alone.
  def self.heading(page)
    text = page.data["seo_title"] || page.data["title"].to_s
    text.sub(/\A[a-z]/, &:upcase)
  end

  def self.profiles(site)
    social = site.data["socials"] || {}
    [
      social["orcid_id"] && "https://orcid.org/#{social["orcid_id"]}",
      social["scholar_userid"] && "https://scholar.google.com/citations?user=#{social["scholar_userid"]}",
      social["github_username"] && "https://github.com/#{social["github_username"]}",
      social["linkedin_username"] && "https://www.linkedin.com/in/#{social["linkedin_username"]}",
    ].compact
  end

  def self.home_data(site)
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

  def self.trail(site, page)
    url = page.url.sub(/index\.html\z/, "")
    steps = [["Home", "/"]]
    section = SECTIONS.find { |root, _| url != root && url.start_with?(root) }
    steps << section.reverse if section
    steps << [heading(page), url]
    items = steps.each_with_index.map do |(label, path), index|
      { "@type" => "ListItem", "position" => index + 1, "name" => label, "item" => address(site, path) }
    end
    [{ "@type" => "BreadcrumbList", "itemListElement" => items }]
  end

  def self.apply(page)
    html = page.output
    return unless page.output_ext == ".html" && html&.include?("</head>")

    site = page.site
    home = page.url == "/"
    name = full_name(site)

    unless page.data["title"].to_s.empty?
      headline = home ? (page.data["seo_title"] || name) : "#{heading(page)} | #{name}"
      safe = CGI.escapeHTML(headline)
      html = html.sub(%r{<title>.*?</title>}m) { "<title>#{safe}</title>" }
      html = html.sub(/(<meta property="og:title" content=")[^"]*(")/) { "#{Regexp.last_match(1)}#{safe}#{Regexp.last_match(2)}" }
      html = html.sub(/(<meta name="twitter:title" content=")[^"]*(")/) { "#{Regexp.last_match(1)}#{safe}#{Regexp.last_match(2)}" }
    end

    if (text = page.data["seo_description"])
      safe = CGI.escapeHTML(text)
      html = html.gsub(/(<meta (?:name="description"|property="og:description"|name="twitter:description") content=")[^"]*(")/) do
        "#{Regexp.last_match(1)}#{safe}#{Regexp.last_match(2)}"
      end
    end

    extra = +""
    extra << %(<meta name="robots" content="noindex, follow">) if archive?(page)
    unless archive?(page) || page.data["redirect"] || page.data["sitemap"] == false || page.data["title"].to_s.empty?
      graph = home ? home_data(site) : trail(site, page)
      json = JSON.generate("@context" => "https://schema.org", "@graph" => graph).gsub("</", "<\\/")
      extra << %(<script type="application/ld+json">#{json}</script>)
    end
    page.output = html.sub("</head>") { "#{extra}</head>" }
  end
end

# Leaves the archive lists out of sitemap.xml.
Jekyll::Hooks.register(:site, :pre_render) do |site|
  site.pages.each { |page| page.data["sitemap"] = false if SearchMeta.archive?(page) }
end

Jekyll::Hooks.register([:pages, :documents], :post_render) { |page| SearchMeta.apply(page) }
