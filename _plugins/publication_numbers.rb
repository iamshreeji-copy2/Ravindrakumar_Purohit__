# frozen_string_literal: true

# Numbers publications from the bottom of the publications page upwards, so the oldest of each
# kind is 1: J (journal), C (conference), W (workshop), B (benchmark). A newly added paper simply
# gets the next number, and it carries the same label wherever it is listed.
module PublicationNumbers
  LIST_URL = "/publications/"
  # The opening of each entry's title, as rendered by the theme's bib layout.
  ENTRY = /(<div id="([^"]+)" class="col-sm-\d+">\s*<!-- Title -->\s*<div class="title">)/

  def self.kind(entry)
    case entry.type.to_s
    when "article" then "J"
    when "misc" then "B"
    else entry["booktitle"].to_s.match?(/workshop/i) ? "W" : "C"
    end
  end

  # { "bibkey" => "C17", ... }, counting down from the top of the list.
  def self.labels(html, bib)
    kinds = html.scan(ENTRY).to_h { |_, key| [key, bib[key] && kind(bib[key])] }.compact
    left = kinds.values.tally
    kinds.to_h do |key, letter|
      label = "#{letter}#{left[letter]}"
      left[letter] -= 1
      [key, label]
    end
  end
end

Jekyll::Hooks.register :site, :post_render do |site|
  list = site.pages.find { |page| page.url == PublicationNumbers::LIST_URL }
  next unless list

  require "bibtex"
  scholar = site.config["scholar"]
  bib = BibTeX.open(File.join(site.source, scholar["source"], scholar["bibliography"]))
  labels = PublicationNumbers.labels(list.output, bib)
  Jekyll.logger.warn("Publication numbers:", "no entries recognised on #{list.url}") if labels.empty?

  (site.pages + site.documents).each do |page|
    next unless page.output&.include?("<!-- Title -->")

    page.output = page.output.gsub(PublicationNumbers::ENTRY) do |opening|
      label = labels[Regexp.last_match(2)]
      label ? %(#{opening}<span class="pub-label">[#{label}]</span> ) : opening
    end
  end
end
