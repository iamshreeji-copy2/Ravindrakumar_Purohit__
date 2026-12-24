# frozen_string_literal: true

require "digest"

# Adds copy protection to every HTML file of the built site, the standalone greeting pages included, when
# `content_protection: true` is set in _config.yml. The styles go into the page itself, so they apply from the first
# moment and even with JavaScript off; assets/js/content-protect.js does the rest.
module ContentProtection
  SCRIPT = "assets/js/content-protect.js"
  STYLE = <<~CSS.lines.map(&:strip).join
    <style id="content-protect">
      *:not(input):not(textarea):not([contenteditable="true"]) {
        -webkit-user-select: none !important;
        user-select: none !important;
        -webkit-touch-callout: none !important;
      }
      img, video, canvas { -webkit-user-drag: none; }
      pre button.copy, button.copy { display: none !important; }
      @media print { body { display: none !important; } }
    </style>
  CSS
  ADDED = %r{<style id="content-protect">.*?</style>|<script src="[^"]*/content-protect\.js[^"]*"></script>}m

  def self.add(site)
    return unless site.config["content_protection"]

    version = Digest::MD5.file(File.join(site.source, SCRIPT)).hexdigest[0, 8]
    tags = %(#{STYLE}<script src="#{site.config["baseurl"]}/#{SCRIPT}?v=#{version}"></script>)
    Dir.glob(File.join(site.dest, "**", "*.html")) do |file|
      html = File.read(file, encoding: "utf-8")
      protected_html = html.gsub(ADDED, "").sub("</head>") { "#{tags}</head>" }
      File.write(file, protected_html) unless protected_html == html
    end
  end
end

Jekyll::Hooks.register(:site, :post_write) { |site| ContentProtection.add(site) }
