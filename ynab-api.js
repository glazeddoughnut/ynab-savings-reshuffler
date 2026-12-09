
const clientId = 'StgBpyLMILlKbMk0QwA1iWeeQJ6RjV-DljlJYC-s1-k';
const apiUrl = 'https://api.ynab.com/v1';
const tokenKey = 'ynab_access_token_v2';
const stateKey = 'ynab_oauth_state';

export function authorize() {
    const state = crypto.randomUUID();
    const redirectUri = window.location.origin + window.location.pathname;

    sessionStorage.setItem(stateKey, state);

    const params = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        response_type: 'token',
        scope: 'read-only',
        state
    });

    window.location.replace(
        `https://app.ynab.com/oauth/authorize?${params}`
    );
}

export function findToken() {
    const params = new URLSearchParams(
        window.location.hash.substring(1));

    if (params.has('access_token') || params.has('error')) {
        history.replaceState(
            null, '', window.location.pathname + window.location.search);

        const expectedState =
            sessionStorage.getItem(stateKey);

        sessionStorage.removeItem(stateKey);

        if (!expectedState || params.get('state') !== expectedState) {
            throw new Error('Invalid authorization state.');
        }

        if (params.has('error')) {
            throw new Error('YNAB authorization failed.');
        }

        const accessToken = params.get('access_token');

        if (!accessToken) {
            throw new Error('YNAB did not return an access token.');
        }

        sessionStorage.setItem(tokenKey, accessToken);

        return accessToken;
    }

    return sessionStorage.getItem(tokenKey);
}

export function clearToken() {
    sessionStorage.removeItem(tokenKey);
}

export async function ynabGet(path) {
    const token = sessionStorage.getItem(tokenKey);

    if (!token) {
        throw new Error('YNAB authorization is required.');
    }

    const response = await fetch(`${apiUrl}${path}`, {
        headers: {
            Authorization: `Bearer ${token}`
        },
        cache: 'no-store'
    });

    if (response.status === 401) {
        clearToken();
        throw new Error('YNAB authorization has expired or is invalid.');
    }

    const result = await response.json();

    if (!response.ok) {
        throw new Error(
            result.error?.detail ?? `YNAB API error: ${response.status}`
        );
    }

    return result.data;
}