import { google, Auth, calendar_v3 } from 'googleapis';
import { storage } from './storage';

/**
 * Build a Google OAuth2 client using environment variables
 */
export function createOAuth2Client(): Auth.OAuth2Client {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI;

  if (!clientId || !clientSecret || !redirectUri) {
    throw new Error('Missing Google OAuth2 environment variables: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI');
  }

  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

/**
 * Build an authenticated Google Calendar client using stored tokens
 * @returns Calendar client or null if no valid tokens available
 */
export async function getCalendarClient(): Promise<calendar_v3.Calendar | null> {
  try {
    const oauth2Client = createOAuth2Client();
    
    // Try to get stored tokens
    const tokens = await storage.getGoogleToken();
    if (!tokens) {
      console.log('No Google tokens found in storage');
      return null;
    }

    // Set the credentials
    oauth2Client.setCredentials({
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      expiry_date: tokens.expiry_date,
      token_type: tokens.token_type || 'Bearer'
    });

    // Auto-refresh tokens if needed
    oauth2Client.on('tokens', async (newTokens) => {
      try {
        await storage.setGoogleToken({
          access_token: newTokens.access_token || tokens.access_token,
          refresh_token: newTokens.refresh_token || tokens.refresh_token,
          expiry_date: newTokens.expiry_date,
          token_type: newTokens.token_type || tokens.token_type
        });
        console.log('Google tokens refreshed and saved');
      } catch (error) {
        console.error('Failed to save refreshed Google tokens:', error);
      }
    });

    // Create and return the Calendar client
    return google.calendar({ version: 'v3', auth: oauth2Client });
  } catch (error) {
    console.error('Failed to create Google Calendar client:', error);
    return null;
  }
}

/**
 * Exchange authorization code for tokens and store them
 * @param code Authorization code from OAuth callback
 * @returns Token information
 */
export async function exchangeCodeForTokens(code: string) {
  const oauth2Client = createOAuth2Client();
  
  try {
    const { tokens } = await oauth2Client.getToken(code);
    
    // Store the tokens
    await storage.setGoogleToken({
      access_token: tokens.access_token || undefined,
      refresh_token: tokens.refresh_token || undefined,
      expiry_date: tokens.expiry_date || undefined,
      token_type: tokens.token_type || 'Bearer'
    });

    console.log('Google OAuth tokens obtained and stored successfully');
    return tokens;
  } catch (error) {
    console.error('Failed to exchange authorization code for tokens:', error);
    throw error;
  }
}

/**
 * Generate OAuth2 authorization URL
 * @param scopes Array of required scopes
 * @returns Authorization URL
 */
export function getAuthUrl(scopes: string[] = ['https://www.googleapis.com/auth/calendar.readonly']): string {
  const oauth2Client = createOAuth2Client();
  
  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: scopes,
    prompt: 'consent' // Force consent to get refresh token
  });
}
