import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const config = window.MIVEYO_THEME_STUDIO_CONFIG || {};
const title = document.getElementById('callback-title');
const message = document.getElementById('callback-message');
const returnLink = document.getElementById('callback-return');

function fail(text) {
  sessionStorage.removeItem('miveyo.theme.pending-action');
  sessionStorage.removeItem('miveyo.theme.pending-report-id');
  sessionStorage.removeItem('miveyo.theme.oauth.state');
  sessionStorage.removeItem('miveyo.theme.oauth.verifier');
  title.textContent = 'Sign-in could not be completed';
  message.textContent = text;
  message.classList.add('callback-error');
  returnLink.hidden = false;
}

async function finish() {
  const params = new URLSearchParams(location.search);
  const oauthError = params.get('error_description') || params.get('error');
  if (oauthError) throw new Error(oauthError);

  const code = params.get('code');
  const returnedState = params.get('state');
  const expectedState = sessionStorage.getItem('miveyo.theme.oauth.state');
  const verifier = sessionStorage.getItem('miveyo.theme.oauth.verifier');
  if (!code || !returnedState || !expectedState || returnedState !== expectedState || !verifier) {
    throw new Error('The sign-in response did not pass its state check. Return to the Theme Studio and start again.');
  }
  if (!config.oauthClientId || config.oauthClientId.includes('REPLACE_WITH')) {
    throw new Error('The Theme Studio OAuth client has not been configured yet.');
  }

  const form = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    client_id: config.oauthClientId,
    redirect_uri: config.redirectUri,
    code_verifier: verifier
  });
  const response = await fetch(`${config.supabaseUrl}/auth/v1/oauth/token`, {
    method: 'POST',
    headers: {
      apikey: config.publishableKey,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: form.toString(),
    cache: 'no-store',
    credentials: 'omit'
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error_description || payload.msg || payload.message || 'Miveyo rejected the authorization code.');
  if (!payload.access_token || !payload.refresh_token) throw new Error('The Miveyo authorization response did not contain a complete session.');

  const client = createClient(config.supabaseUrl, config.publishableKey, {
    auth: { flowType: 'pkce', autoRefreshToken: true, persistSession: true, detectSessionInUrl: false }
  });
  const { error } = await client.auth.setSession({
    access_token: payload.access_token,
    refresh_token: payload.refresh_token
  });
  if (error) throw error;

  sessionStorage.removeItem('miveyo.theme.oauth.state');
  sessionStorage.removeItem('miveyo.theme.oauth.verifier');
  title.textContent = 'Miveyo Account connected';
  message.textContent = 'You are signed in. Returning to DNS Browser Theme Studio…';
  history.replaceState(null, '', '/oauth/callback.html');
  window.location.replace('/#themes');
}

finish().catch(error => {
  console.error('[Miveyo Theme Studio OAuth]', error);
  fail(error.message || 'An unexpected sign-in error occurred.');
});
