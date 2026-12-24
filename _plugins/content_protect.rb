# frozen_string_literal: true

require "digest"

# Adds copy protection (assets/js/content-protect.js) to every HTML file of the built site, the standalone greeting
# pages included, when `content_protection: true` is set in _config.yml.
module ContentProtection
  SCRIPT = "assets/js/content-protect.js"
  TAG = %r{<script src="[^"]*/content-protect\.js[^"]*"></script>}

  def self.add(site)
    return unless site.config["content_protection"]

    version = Digest::MD5.file(File.join(site.source, SCRIPT)).hexdigest[0, 8]
    tag = %(<script src="#{site.config["baseurl"]}/#{SCRIPT}?v=#{version}"></script>)
    Dir.glob(File.join(site.dest, "**", "*.html")) do |file|
      html = File.read(file, encoding: "utf-8")
      protected_html = html.gsub(TAG, "").sub("</head>") { "#{tag}</head>" }
      File.write(file, protected_html) unless protected_html == html
    end
  end
end

Jekyll::Hooks.register(:site, :post_write) { |site| ContentProtection.add(site) }
