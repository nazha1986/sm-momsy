package com.sm.oms.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.servers.Server;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
@RequiredArgsConstructor
public class OpenApiConfig {

	private final ApplicationProperties applicationProperties;

	@Bean
	public OpenAPI customOpenAPI() {
		final String jwtSchemeName = "bearerAuth";
		final String csrfSchemeName = "csrfToken"; // Solo se usi CSRF

		String appName = applicationProperties.getName() != null ? applicationProperties.getName()
				: "SM Momsy OMS";
		String appVersion = applicationProperties.getVersion() != null ? applicationProperties.getVersion() : "1.0.0";
		String appDescription = applicationProperties.getDescription() != null ? applicationProperties.getDescription()
				: "Order Management System for SM Momsy";

		OpenAPI openAPI = new OpenAPI()
				.info(new Info().title(appName + " API").version(appVersion).description(appDescription + "\n\n"
						+ "## Authentication\n" + "1. Call POST `/api/v1/auth/login` to get JWT tokens\n"
						+ "2. Click 'Authorize' button and paste the **access token** (without 'Bearer')\n"
						+ "3. All subsequent requests will include the token automatically\n\n"
						+ (applicationProperties.getDeploy().isCsrfDisable()
								? "**CSRF Protection**: Disabled for this environment"
								: "**CSRF Protection**: Enabled - Get token from `/api/v1/csrf/token` and include in `X-XSRF-TOKEN` header"))
						.contact(new Contact().name("SM Momsy").email("admin@sm.com")
								.url("https://sm-momsy.com"))
						.license(new License().name("Proprietary").url("https://sm-momsy.com/license")))
				.servers(List.of(new Server().url("http://localhost:8080").description("Development server"),
						new Server().url("https://api.sm-momsy.com").description("Production server")))
				// JWT Bearer Authentication
				.addSecurityItem(new SecurityRequirement().addList(jwtSchemeName))
				.components(new Components().addSecuritySchemes(jwtSchemeName,
						new SecurityScheme().name(jwtSchemeName).type(SecurityScheme.Type.HTTP).scheme("bearer")
								.bearerFormat("JWT")
								.description("JWT Authorization header using the Bearer scheme.\n\n"
										+ "Enter your JWT token in the text input below.\n\n"
										+ "Example: \"eyJhbGciOiJIUzUxMiJ9...\"\n\n"
										+ "Note: Do NOT add 'Bearer ' prefix - it will be added automatically.")));

		// Aggiungi CSRF solo se abilitato
		if (!applicationProperties.getDeploy().isCsrfDisable()) {
			openAPI.addSecurityItem(new SecurityRequirement().addList(csrfSchemeName))
					.components(openAPI.getComponents().addSecuritySchemes(csrfSchemeName,
							new SecurityScheme().name("X-XSRF-TOKEN").type(SecurityScheme.Type.APIKEY)
									.in(SecurityScheme.In.HEADER)
									.description("CSRF Token obtained from /api/v1/csrf/token endpoint.\n\n"
											+ "Steps:\n" + "1. First authenticate and get JWT token\n"
											+ "2. Call GET /api/v1/csrf/token to get CSRF token\n"
											+ "3. Copy the token value\n" + "4. Click Authorize and paste it here\n"
											+ "5. The token will be included in X-XSRF-TOKEN header automatically")));
		}

		return openAPI;
	}
}