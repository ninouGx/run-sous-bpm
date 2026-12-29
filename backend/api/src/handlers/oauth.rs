use std::sync::Arc;

use axum::{
    extract::{Path, Query, State},
    http::{
        header::{COOKIE, SET_COOKIE},
        HeaderMap, StatusCode,
    },
    response::{AppendHeaders, IntoResponse, Json, Redirect, Response},
};
use axum_login::AuthSession;
use run_sous_bpm_core::{
    auth::AuthBackend,
    config::OAuthProvider,
    services::{handle_oauth_callback, oauth::start_oauth_flow},
};
use serde_json::{json, Value};
use tracing::{info, warn};

use crate::AppState;

/// Ties an OAuth attempt to the browser that started it
///
/// The session cookie is `SameSite=Strict`, so it is absent when the provider redirects back.
/// Without this `Lax` cookie, a victim who opens someone else's authorization link would
/// connect their provider account to that person's profile.
const STATE_COOKIE: &str = "run_sous_bpm_oauth_state";

fn state_cookie(value: &str, max_age_seconds: u32) -> String {
    let secure = std::env::var("COOKIE_SECURE").is_ok_and(|v| v.eq_ignore_ascii_case("true"));
    let secure = if secure { "; Secure" } else { "" };
    format!(
        "{STATE_COOKIE}={value}; Path=/api; Max-Age={max_age_seconds}; HttpOnly; SameSite=Lax{secure}"
    )
}

fn started_in_this_browser(headers: &HeaderMap, state: &str) -> bool {
    headers
        .get_all(COOKIE)
        .iter()
        .filter_map(|header| header.to_str().ok())
        .flat_map(|header| header.split(';'))
        .filter_map(|cookie| cookie.trim().split_once('='))
        .any(|(name, value)| name == STATE_COOKIE && !value.is_empty() && value == state)
}

pub async fn oauth_callback(
    Path(provider): Path<String>,
    State(app_state): State<Arc<AppState>>,
    auth_session: AuthSession<AuthBackend>,
) -> Response {
    let Some(user) = auth_session.user else {
        return (
            StatusCode::UNAUTHORIZED,
            Json(json!({
                "error": "Unauthorized",
                "message": "You must be logged in to connect OAuth providers"
            })),
        )
            .into_response();
    };

    match provider.parse::<OAuthProvider>() {
        Ok(provider) => {
            let flow = start_oauth_flow(provider, &app_state.oauth_session_store, user.id);
            (
                AppendHeaders([(SET_COOKIE, state_cookie(&flow.state, 600))]),
                Json(json!({
                    "auth_url": flow.auth_url,
                })),
            )
                .into_response()
        }
        Err(_) => (
            StatusCode::BAD_REQUEST,
            Json(json!({
                "error": "Invalid provider",
                "message": format!("Provider '{}' is not supported", provider)
            })),
        )
            .into_response(),
    }
}

#[derive(serde::Deserialize)]
pub struct OAuthCallbackParams {
    code: String,
    state: String,
}

pub async fn oauth_process_callback(
    State(app_state): State<AppState>,
    headers: HeaderMap,
    Query(OAuthCallbackParams { code, state }): Query<OAuthCallbackParams>,
) -> Response {
    let frontend_url = std::env::var("FRONTEND_URL").expect("FRONTEND_URL must be set");
    let finish = |query: &str| {
        (
            AppendHeaders([(SET_COOKIE, state_cookie("", 0))]),
            Redirect::to(&format!("{frontend_url}/oauth/callback?{query}")),
        )
            .into_response()
    };
    let failed = "status=error&error=The%20account%20was%20not%20connected.%20Start%20again%20from%20the%20dashboard.";

    if !started_in_this_browser(&headers, &state) {
        warn!("OAuth callback refused: this browser did not start the attempt");
        return finish(failed);
    }

    match handle_oauth_callback(
        code,
        state,
        &app_state.oauth_session_store,
        &app_state.db_connection,
        &app_state.encryption_service,
    )
    .await
    {
        Ok((_token_response, provider)) => {
            let provider_str = provider.to_string().to_lowercase();
            info!(provider = %provider_str, "OAuth callback successful");
            finish(&format!("status=success&provider={provider_str}"))
        }
        Err(e) => {
            warn!(error = %e, "OAuth callback failed");
            finish(failed)
        }
    }
}

pub async fn remove_oauth_provider(
    State(app_state): State<Arc<AppState>>,
    auth_session: AuthSession<AuthBackend>,
    Path(provider): Path<String>,
) -> (StatusCode, Json<Value>) {
    let Some(user) = auth_session.user else {
        return (
            StatusCode::UNAUTHORIZED,
            Json(json!({
                "error": "Unauthorized",
                "message": "You must be logged in to disconnect OAuth providers"
            })),
        );
    };

    info!(user_id = %user.id, provider = %provider, "Removing OAuth provider connection");

    match provider.parse::<OAuthProvider>() {
        Ok(provider) => {
            match run_sous_bpm_core::database::repositories::delete_oauth_token(
                &app_state.db_connection,
                user.id,
                provider,
            )
            .await
            {
                Ok(()) => (
                    StatusCode::OK,
                    Json(json!({
                        "message": format!("Successfully disconnected {provider}"),
                    })),
                ),
                Err(e) => (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    Json(json!({
                        "error": "Failed to disconnect provider",
                        "message": e.to_string(),
                    })),
                ),
            }
        }
        Err(_) => (
            StatusCode::BAD_REQUEST,
            Json(json!({
                "error": "Invalid provider",
                "message": format!("Provider '{}' is not supported", provider)
            })),
        ),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn headers(cookie: &'static str) -> HeaderMap {
        HeaderMap::from_iter([(COOKIE, cookie.parse().unwrap())])
    }

    #[test]
    fn accepts_only_the_browser_that_started_the_attempt() {
        let cookie = "theme=dark; run_sous_bpm_oauth_state=abc";

        assert!(started_in_this_browser(&headers(cookie), "abc"));
        assert!(!started_in_this_browser(&headers(cookie), "other"));
        assert!(!started_in_this_browser(&HeaderMap::new(), "abc"));
        assert!(!started_in_this_browser(
            &headers("run_sous_bpm_oauth_state="),
            ""
        ));
    }
}
