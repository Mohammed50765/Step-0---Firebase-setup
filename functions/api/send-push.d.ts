export interface CloudflarePushEnv {
  FIREBASE_PROJECT_ID?: string;
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_KEY?: string;
  VAPID_SUBJECT?: string;
}

export interface CloudflareFunctionContext {
  request: Request;
  env: CloudflarePushEnv;
  fetchImpl?: (url: string, init?: RequestInit) => Promise<Response>;
}

export interface VapidAuthHeaderOptions {
  endpoint: string;
  vapidPublicKey: string;
  vapidPrivateKey: string;
  subject?: string;
  ttlSeconds?: number;
}

export interface EncryptWebPushOptions {
  payloadBytes: Uint8Array;
  p256dh: string;
  auth: string;
}

export interface VerifyFirebaseTokenOptions {
  projectId?: string;
  adminEmail?: string;
  fetchImpl?: (url: string, init?: RequestInit) => Promise<Response>;
  nowSec?: number;
  useCache?: boolean;
}

export interface VerifyFirebaseTokenResult {
  ok: boolean;
  status: number;
  uid?: string;
  email?: string;
  error?: string;
}

export const FIREBASE_PROJECT_ID: string;
export const PLATFORM_PUSH_ADMIN_EMAIL: string;
export const FIREBASE_JWKS_URL: string;

export function clearFirebaseJwksCache(): void;
export function base64UrlEncode(bytes: Uint8Array): string;
export function base64UrlDecode(input: string): Uint8Array;
export function concatBytes(...arrays: Uint8Array[]): Uint8Array;
export function timingSafeEqualStrings(a: string, b: string): Promise<boolean>;
export function isAllowedPushEndpoint(endpoint: string): boolean;
export function verifyFirebaseAdminIdToken(
  authorizationHeader: string,
  options?: VerifyFirebaseTokenOptions
): Promise<VerifyFirebaseTokenResult>;
export function buildVapidAuthHeader(options: VapidAuthHeaderOptions): Promise<string>;
export function encryptWebPushPayload(options: EncryptWebPushOptions): Promise<Uint8Array>;
export function onRequestOptions(context: CloudflareFunctionContext): Promise<Response>;
export function onRequestPost(context: CloudflareFunctionContext): Promise<Response>;
