import { describe, expect, it } from 'vitest';
import {
  filterActiveSocialProviders,
  getOAuthErrorMessage,
  SOCIAL_PROVIDERS,
} from '@/components/auth/SocialAuthButtons';

describe('SocialAuthButtons — Active Provider Filtering & Error Mapping', () => {
  it('exposes Google, Facebook, Discord, and GitHub providers with non-empty metadata', () => {
    const ids = SOCIAL_PROVIDERS.map((p) => p.id);
    expect(ids).toEqual(['google', 'facebook', 'discord', 'github']);
    for (const provider of SOCIAL_PROVIDERS) {
      expect(provider.label.length).toBeGreaterThan(0);
      expect(provider.envHint).toContain('_CLIENT_ID');
    }
  });

  it('auto-hides unconfigured providers and returns only live enabled providers', () => {
    expect(filterActiveSocialProviders({ google: false, facebook: false, discord: false, github: true }).map((p) => p.id)).toEqual([
      'github',
    ]);
    expect(filterActiveSocialProviders({ google: true, discord: true, github: true }).map((p) => p.id)).toEqual([
      'google',
      'discord',
      'github',
    ]);
    expect(filterActiveSocialProviders({})).toEqual([]);
  });

  it('maps every OAuth error code to a user-friendly Vietnamese message', () => {
    expect(getOAuthErrorMessage('google_not_configured')).toContain('Google OAuth');
    expect(getOAuthErrorMessage('facebook_not_configured')).toContain('Facebook OAuth');
    expect(getOAuthErrorMessage('discord_not_configured')).toContain('Discord OAuth');
    expect(getOAuthErrorMessage('github_not_configured')).toContain('GitHub OAuth');
    expect(getOAuthErrorMessage('oauth_state_invalid')).toContain('hết hạn');
    expect(getOAuthErrorMessage('oauth_denied')).toContain('hủy cấp quyền');
    expect(getOAuthErrorMessage('unknown_err')).toContain('thất bại');
  });
});
