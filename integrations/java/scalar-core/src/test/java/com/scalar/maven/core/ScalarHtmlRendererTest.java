package com.scalar.maven.core;

import com.scalar.maven.core.config.ScalarLocalizationOptions;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.io.IOException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@DisplayName("ScalarHtmlRenderer")
class ScalarHtmlRendererTest {

    @Nested
    @DisplayName("render")
    class Render {

        @Test
        @DisplayName("should render HTML with default properties")
        void shouldRenderHtmlWithDefaultProperties() throws IOException {
            ScalarProperties properties = new ScalarProperties();
            String html = ScalarHtmlRenderer.render(properties);
            assertThat(html)
                    .isNotNull()
                    .contains("<!doctype html>")
                    .contains("<html lang=\"en\">")
                    .contains("<head>")
                    .contains("<title>Scalar API Reference</title>")
                    .contains("<body>")
                    .contains("<div id=\"app\"></div>")
                    .contains("Scalar.createApiReference('#app',")
                    .contains("src=\"scalar/scalar.js\"");
        }

        @ParameterizedTest
        @CsvSource({
                "fr,fr", "zh_TW,zh-TW", "fr_FR.UTF-8,fr", "_,en",
                "EN_us,EN-us", "i-Klingon,i-Klingon", "zh-yue,zh-yue",
                "de-DE-1901-1901,de", "en-u-ca-gregory-U-nu-latn,en"
        })
        void rendersDocumentLanguage(String locale, String language) throws IOException {
            ScalarProperties properties = new ScalarProperties();
            ScalarLocalizationOptions localization = new ScalarLocalizationOptions();
            localization.setLocale(locale);
            properties.setLocalization(localization);

            String root = "<html lang=\"" + language + "\">";
            assertThat(ScalarHtmlRenderer.render(properties)).contains(root);
            assertThat(ScalarHtmlRenderer.renderForActuator(properties)).contains(root);
        }

        @Test
        @DisplayName("should render HTML with custom page title")
        void shouldRenderHtmlWithCustomPageTitle() throws IOException {
            ScalarProperties properties = new ScalarProperties();
            properties.setPageTitle("My Custom API");
            String html = ScalarHtmlRenderer.render(properties);
            assertThat(html)
                    .isNotNull()
                    .contains("<title>My Custom API</title>");
        }

        @Test
        void escapesHtmlInPageTitle() throws IOException {
            ScalarProperties properties = new ScalarProperties();
            properties.setPageTitle("API & </title><script>alert(1)</script>");
            assertThat(ScalarHtmlRenderer.render(properties))
                    .contains("<title>API &amp; &lt;/title&gt;&lt;script&gt;alert(1)&lt;/script&gt;</title>")
                    .doesNotContain("<script>alert(1)</script>");
        }

        @Test
        @DisplayName("should render HTML with custom path")
        void shouldRenderHtmlWithCustomPath() throws IOException {
            ScalarProperties properties = new ScalarProperties();
            properties.setPath("/api/docs");
            String html = ScalarHtmlRenderer.render(properties);
            assertThat(html)
                    .isNotNull()
                    .contains("src=\"docs/scalar.js\"");
        }

        @Test
        @DisplayName("should render script URL with last path segment for context path deployment")
        void shouldRenderScriptUrlWithLastSegmentForContextPath() throws IOException {
            ScalarProperties properties = new ScalarProperties();
            properties.setPath("/myapp/scalar-ui");
            String html = ScalarHtmlRenderer.render(properties);
            assertThat(html)
                    .isNotNull()
                    .contains("src=\"scalar-ui/scalar.js\"");
        }

        @Test
        @DisplayName("should handle null properties")
        void shouldHandleNullProperties() {
            assertThatThrownBy(() -> ScalarHtmlRenderer.render(null))
                    .isInstanceOf(NullPointerException.class)
                    .hasMessageContaining("properties must not be null");
        }

        @Test
        @DisplayName("should handle null path in properties")
        void shouldHandleNullPathInProperties() throws IOException {
            ScalarProperties properties = new ScalarProperties();
            properties.setPath(null);
            // Should use default path when path is null
            String html = ScalarHtmlRenderer.render(properties);
            assertThat(html)
                    .isNotNull()
                    .contains("src=\"scalar/scalar.js\"");
        }
    }

    @Nested
    @DisplayName("getScalarJsContent")
    class GetScalarJsContent {

        @Test
        @DisplayName("should return JavaScript content")
        void shouldReturnJavaScriptContent() throws IOException {
            byte[] jsContent = ScalarHtmlRenderer.getScalarJsContent();
            assertThat(jsContent)
                    .isNotNull()
                    .isNotEmpty();
        }
    }
}

