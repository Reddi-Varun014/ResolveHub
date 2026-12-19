function isAuthenticationEndpoint(url = '') {
  try {
    const pathname = new URL(url, 'http://localhost').pathname;
    return /\/auth\/(?:register|login|me|logout)\/?$/.test(pathname);
  } catch {
    return false;
  }
}

export function installSession401Handler(
  client,
  { getSessionEpoch, onSessionExpired },
) {
  const requestId = client.interceptors.request.use((config) => ({
    ...config,
    resolveHubSessionEpoch: getSessionEpoch(),
  }));
  const responseId = client.interceptors.response.use(
    (response) => response,
    (error) => {
      const { config } = error;
      const requestEpoch = config?.resolveHubSessionEpoch;

      if (
        error.response?.status === 401
        && config
        && !isAuthenticationEndpoint(config.url)
        && requestEpoch === getSessionEpoch()
      ) {
        onSessionExpired(requestEpoch);
      }

      return Promise.reject(error);
    },
  );

  return () => {
    client.interceptors.request.eject(requestId);
    client.interceptors.response.eject(responseId);
  };
}
