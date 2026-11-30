export interface CloudflarePushEnv {
  ADMIN_PUSH_SECRET?: string;
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_KEY?: string;
  VAPID_SUBJECT?: string;
}

export interface CloudflareFunctionContext {
  request: Request;
  env: CloudflarePushEnv;
  fetchImpl?: (url: string, init: RequestInit) => Promise<Response>;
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

export function base64UrlEncode(bytes: Uint8Array): string;
export function base64UrlDecode(input: string): Uint8Array;
export function concatBytes(...arrays: Uint8Array[]): Uint8Array;
export function timingSafeEqualStrings(a: string, b: string): Promise<boolean>;
export function isAllowedPushEndpoint(endpoint: string): boolean;
export function buildVapidAuthHeader(options: VapidAuthHeaderOptions): Promise<string>;
export function encryptWebPushPayload(options: EncryptWebPushOptions): Promise<Uint8Array>;
export function onRequestOptions(context: CloudflareFunctionContext): Promise<Response>;
export function onRequestPost(context: CloudflareFunctionContext): Promise<Response>;
