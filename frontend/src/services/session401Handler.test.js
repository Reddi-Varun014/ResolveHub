import axios from 'axios';
import { describe, expect, it, vi } from 'vitest';
import { installSession401Handler } from './session401Handler.js';

function unauthorizedAdapter(config) {
  return Promise.reject({
    config,
    isAxiosError: true,
    response: { config, status: 401 },
  });
}

function createClient() {
  return axios.create({ adapter: unauthorizedAdapter });
}

describe('authenticated API session expiry handling', () => {
  it('invalidates once when concurrent authenticated requests return 401', async () => {
    const client = createClient();
    let epoch = 5;
    const onSessionExpired = vi.fn(() => {
      epoch += 1;
    });
    const uninstall = installSession401Handler(client, {
      getSessionEpoch: () => epoch,
      onSessionExpired,
    });

    await Promise.allSettled([
      client.get('/tickets'),
      client.get('/dashboard/stats'),
    ]);

    expect(onSessionExpired).toHaveBeenCalledOnce();
    expect(onSessionExpired).toHaveBeenCalledWith(5);
    uninstall();
  });

  it.each(['/auth/login', '/api/auth/register', '/auth/me', '/auth/logout'])(
    'excludes authentication endpoint %s from global invalidation',
    async (url) => {
      const client = createClient();
      const onSessionExpired = vi.fn();
      const uninstall = installSession401Handler(client, {
        getSessionEpoch: () => 1,
        onSessionExpired,
      });

      await client.get(url).catch(() => {});

      expect(onSessionExpired).not.toHaveBeenCalled();
      uninstall();
    },
  );

  it('does not expire a newer session because of a stale response', async () => {
    let rejectResponse;
    const client = axios.create({
      adapter: (config) => new Promise((resolve, reject) => {
        rejectResponse = () => reject({
          config,
          isAxiosError: true,
          response: { config, status: 401 },
        });
      }),
    });
    let epoch = 1;
    const onSessionExpired = vi.fn();
    const uninstall = installSession401Handler(client, {
      getSessionEpoch: () => epoch,
      onSessionExpired,
    });
    const request = client.get('/tickets').catch(() => {});
    await new Promise((resolve) => setTimeout(resolve, 0));
    epoch = 2;
    rejectResponse();
    await request;

    expect(onSessionExpired).not.toHaveBeenCalled();
    uninstall();
  });
});
