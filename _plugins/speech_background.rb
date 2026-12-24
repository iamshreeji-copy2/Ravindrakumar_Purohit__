# frozen_string_literal: true

require "digest"

# Loads the speech-processing background animation on every page Jekyll renders (not the standalone greeting pages),
# but only when `speech_background: true` is set in _config.yml.
module SpeechBackground
  SCRIPT = "assets/js/speech-background.js"

  def self.add(page)
    return unless page.site.config["speech_background"]
    return unless page.output_ext == ".html" && page.output&.include?("</body>")

    version = Digest::MD5.file(File.join(page.site.source, SCRIPT)).hexdigest[0, 8]
    tag = %(<script defer src="#{page.site.config["baseurl"]}/#{SCRIPT}?v=#{version}"></script>)
    page.output = page.output.sub("</body>", "#{tag}</body>")
  end
end

Jekyll::Hooks.register([:pages, :documents], :post_render) { |page| SpeechBackground.add(page) }
