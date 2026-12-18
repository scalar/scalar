package com.scalar.maven.core;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.scalar.maven.core.config.ScalarAgentOptions;
import com.scalar.maven.core.config.ScalarMcpOptions;
import com.scalar.maven.core.enums.*;
import com.scalar.maven.core.internal.ScalarConfiguration;
import com.scalar.maven.core.internal.ScalarConfigurationMapper;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Test class for ScalarConfiguration and related functionality.
 */
public class ScalarConfigurationTest {

    @Test
    void preservesEmptyHttpClientAllowlist() {
        var mapper = new ObjectMapper();
        var properties = new ScalarProperties();
        assertFalse(mapper.valueToTree(ScalarConfigurationMapper.map(properties)).has("httpClients"));

        properties.setHttpClients(List.of());
        var clients = mapper.valueToTree(ScalarConfigurationMapper.map(properties)).path("httpClients");
        assertTrue(clients.isArray());
        assertTrue(clients.isEmpty());
    }

    @Test
    void serializesAiLinkVisibilityWhenConfigured() {
        var mapper = new ObjectMapper();
        var properties = new ScalarProperties();
        assertFalse(mapper.valueToTree(ScalarConfigurationMapper.map(properties)).has("hideOpenInAiLinks"));

        for (boolean hideOpenInAiLinks : new boolean[] {false, true}) {
            properties.setHideOpenInAiLinks(hideOpenInAiLinks);
            var config = mapper.valueToTree(ScalarConfigurationMapper.map(properties));
            assertEquals(hideOpenInAiLinks, config.get("hideOpenInAiLinks").booleanValue());
        }
    }

    @Test
    void preservesExplicitFalseForRequestVariableInterpolation() {
        var mapper = new ObjectMapper();
        var properties = new ScalarProperties();
        assertFalse(mapper.valueToTree(ScalarConfigurationMapper.map(properties)).has("interpolateRequestVariables"));

        properties.setInterpolateRequestVariables(false);
        var config = mapper.valueToTree(ScalarConfigurationMapper.map(properties));
        assertEquals(false, config.get("interpolateRequestVariables").booleanValue());
    }

    @Test
    public void testMultipartNamingConfiguration() {
        var mapper = new ObjectMapper();
        var properties = new ScalarProperties();

        assertFalse(mapper.valueToTree(ScalarConfigurationMapper.map(properties)).has("multipartNaming"));

        properties.setMultipartNaming(ScalarMultipartNaming.INDEXED_DOT);
        var config = mapper.valueToTree(ScalarConfigurationMapper.map(properties));
        assertEquals("indexed-dot", config.get("multipartNaming").textValue());
    }

    @Test
    public void testEnumSerialization() throws JsonProcessingException {
        ObjectMapper mapper = new ObjectMapper();

        // Test ScalarTheme serialization
        ScalarTheme theme = ScalarTheme.DEEP_SPACE;
        String themeJson = mapper.writeValueAsString(theme);
        assertEquals("\"deepSpace\"", themeJson);

        // Test ScalarLayout serialization
        ScalarLayout layout = ScalarLayout.MODERN;
        String layoutJson = mapper.writeValueAsString(layout);
        assertEquals("\"modern\"", layoutJson);

        // Test DocumentDownloadType serialization
        DocumentDownloadType downloadType = DocumentDownloadType.BOTH;
        String downloadTypeJson = mapper.writeValueAsString(downloadType);
        assertEquals("\"both\"", downloadTypeJson);

        // Test DeveloperToolsVisibility serialization
        DeveloperToolsVisibility visibility = DeveloperToolsVisibility.ALWAYS;
        String visibilityJson = mapper.writeValueAsString(visibility);
        assertEquals("\"always\"", visibilityJson);
    }

    @Test
    public void testEnumDeserialization() throws JsonProcessingException {
        ObjectMapper mapper = new ObjectMapper();

        // Test ScalarTheme deserialization
        ScalarTheme theme = mapper.readValue("\"deepSpace\"", ScalarTheme.class);
        assertEquals(ScalarTheme.DEEP_SPACE, theme);

        // Test ScalarLayout deserialization
        ScalarLayout layout = mapper.readValue("\"modern\"", ScalarLayout.class);
        assertEquals(ScalarLayout.MODERN, layout);

        // Test DocumentDownloadType deserialization
        DocumentDownloadType downloadType = mapper.readValue("\"both\"", DocumentDownloadType.class);
        assertEquals(DocumentDownloadType.BOTH, downloadType);

        // Test DeveloperToolsVisibility deserialization
        DeveloperToolsVisibility visibility = mapper.readValue("\"always\"", DeveloperToolsVisibility.class);
        assertEquals(DeveloperToolsVisibility.ALWAYS, visibility);
    }

    @Test
    public void testScalarConfigurationMapping() {
        ScalarProperties properties = new ScalarProperties();
        properties.setTheme(ScalarTheme.DEEP_SPACE);
        properties.setLayout(ScalarLayout.MODERN);
        properties.setDocumentDownloadType(DocumentDownloadType.BOTH);
        properties.setShowSidebar(false);
        properties.setHideModels(true);
        properties.setTelemetry(false);
        properties.setShowDeveloperTools(DeveloperToolsVisibility.ALWAYS);

        ScalarConfiguration config = ScalarConfigurationMapper.map(properties);

        assertNotNull(config);
        assertEquals(ScalarTheme.DEEP_SPACE, config.getTheme());
        assertEquals(ScalarLayout.MODERN, config.getLayout());
        assertEquals(DocumentDownloadType.BOTH, config.getDocumentDownloadType());
        assertEquals(false, config.getShowSidebar());
        assertEquals(true, config.getHideModels());
        assertEquals(false, config.getTelemetry());
        assertEquals(DeveloperToolsVisibility.ALWAYS, config.getShowDeveloperTools());
    }

    @Test
    public void testScalarConfigurationWithEnums() {
        ScalarProperties properties = new ScalarProperties();
        properties.setTheme(ScalarTheme.BLUE_PLANET);
        properties.setLayout(ScalarLayout.CLASSIC);
        properties.setDocumentDownloadType(DocumentDownloadType.JSON);
        properties.setOperationTitleSource(OperationTitleSource.SUMMARY);
        properties.setTagSorter(TagSorter.ALPHA);
        properties.setOperationSorter(OperationSorter.METHOD);
        properties.setForceThemeMode(ThemeMode.DARK);
        properties.setSchemaPropertyOrder(PropertyOrder.ALPHA);
        properties.setShowDeveloperTools(DeveloperToolsVisibility.NEVER);

        ScalarConfiguration config = ScalarConfigurationMapper.map(properties);

        assertNotNull(config);
        assertEquals(ScalarTheme.BLUE_PLANET, config.getTheme());
        assertEquals(ScalarLayout.CLASSIC, config.getLayout());
        assertEquals(DocumentDownloadType.JSON, config.getDocumentDownloadType());
        assertEquals(OperationTitleSource.SUMMARY, config.getOperationTitleSource());
        assertEquals(TagSorter.ALPHA, config.getTagSorter());
        assertEquals(OperationSorter.METHOD, config.getOperationsSorter());
        assertEquals(ThemeMode.DARK, config.getForceDarkModeState());
        assertEquals(PropertyOrder.ALPHA, config.getOrderSchemaPropertiesBy());
        assertEquals(DeveloperToolsVisibility.NEVER, config.getShowDeveloperTools());
    }

    @Test
    public void testScalarConfigurationMappingIncludesAgent() {
        ScalarProperties properties = new ScalarProperties();
        ScalarAgentOptions agent = new ScalarAgentOptions();
        agent.setKey("production-agent-key");
        agent.setDisabled(false);
        properties.setAgent(agent);

        ScalarConfiguration config = ScalarConfigurationMapper.map(properties);

        assertNotNull(config.getAgent());
        assertEquals("production-agent-key", config.getAgent().getKey());
        assertEquals(false, config.getAgent().getDisabled());
    }

    @Test
    public void testScalarConfigurationMappingIncludesPluginUrls() throws JsonProcessingException {
        ScalarProperties properties = new ScalarProperties();
        properties.setPluginUrls(List.of("https://example.com/plugin.js"));

        ScalarConfiguration config = ScalarConfigurationMapper.map(properties);

        assertEquals(List.of("https://example.com/plugin.js"), config.getPluginUrls());

        String json = new ObjectMapper().writeValueAsString(config);
        assertTrue(json.contains("\"pluginUrls\":[\"https://example.com/plugin.js\"]"));
    }

    @Test
    public void testPluginUrlsOmittedWhenNotConfigured() throws JsonProcessingException {
        ScalarConfiguration config = ScalarConfigurationMapper.map(new ScalarProperties());
        String json = new ObjectMapper().writeValueAsString(config);

        // No plugin URLs configured, so the key must not leak into the serialized configuration
        assertFalse(json.contains("pluginUrls"));
    }

    @Test
    public void testNewConfigurationOptionsSerialization() throws JsonProcessingException {
        ScalarProperties properties = new ScalarProperties();
        properties.setModelsSectionLabel("Schemas");
        properties.setExpandAllSchemaProperties(true);
        properties.setDefaultOpenFirstTag(false);

        ScalarMcpOptions mcp = new ScalarMcpOptions();
        mcp.setName("My API");
        mcp.setUrl("https://mcp.example.com");
        properties.setMcp(mcp);

        ScalarConfiguration config = ScalarConfigurationMapper.map(properties);
        String json = new ObjectMapper().writeValueAsString(config);

        assertTrue(json.contains("\"modelsSectionLabel\":\"Schemas\""));
        assertTrue(json.contains("\"expandAllSchemaProperties\":true"));
        assertTrue(json.contains("\"defaultOpenFirstTag\":false"));
        assertTrue(json.contains("\"mcp\":{"));
        assertTrue(json.contains("\"name\":\"My API\""));
        assertTrue(json.contains("\"url\":\"https://mcp.example.com\""));
    }

    @Test
    public void testNewConfigurationOptionDefaults() throws JsonProcessingException {
        ScalarConfiguration config = ScalarConfigurationMapper.map(new ScalarProperties());
        String json = new ObjectMapper().writeValueAsString(config);

        // Defaults follow the universal configuration
        assertTrue(json.contains("\"defaultOpenFirstTag\":true"));
        assertTrue(json.contains("\"expandAllSchemaProperties\":false"));
    }

    @Test
    public void testScalarConfigurationMappingWithAgentDisabled() {
        ScalarProperties properties = new ScalarProperties();
        ScalarAgentOptions agent = new ScalarAgentOptions();
        agent.setDisabled(true);
        properties.setAgent(agent);

        ScalarConfiguration config = ScalarConfigurationMapper.map(properties);

        assertNotNull(config.getAgent());
        assertEquals(true, config.getAgent().getDisabled());
    }

}

