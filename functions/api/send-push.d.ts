export declare const FIREBASE_PROJECT_ID: string;
export declare const PLATFORM_PUSH_ADMIN_EMAIL: string;
export declare const FIREBASE_JWKS_URL: string;

export interface VerifyFirebaseAdminIdTokenOptions {
  projectId?: string;
  adminEmail?: string;
  fetchImpl?: (input: string, init?: RequestInit) => Promise<Response>;
  nowSec?: number;
  useCache?: boolean;
}

export type VerifyFirebaseAdminIdTokenResult =
  | { ok: true; status: number; uid: string; email: string }
  | { ok: false; status: number; error: string; uid?: undefined; email?: undefined };

export interface BuildVapidAuthHeaderInput {
  endpoint: string;
  vapidPublicKey: string;
  vapidPrivateKey: string;
  subject?: string;
  ttlSeconds?: number;
}

export interface EncryptWebPushPayloadInput {
  payloadBytes: Uint8Array;
  p256dh: string;
  auth: string;
}

export interface SendPushEnv {
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_KEY?: string;
  VAPID_SUBJECT?: string;
  FIREBASE_PROJECT_ID?: string;
}

export interface SendPushContext {
  request: Request;
  env?: SendPushEnv;
  fetchImpl?: (input: string, init?: RequestInit) => Promise<Response>;
}

export declare function clearFirebaseJwksCache(): void;
export declare function base64UrlEncode(bytes: Uint8Array | ArrayLike<number>): string;
export declare function base64UrlDecode(str: string): Uint8Array;
export declare function concatBytes(...chunks: Uint8Array[]): Uint8Array;
export declare function isAllowedPushEndpoint(endpoint: string): boolean;
export declare function timingSafeEqualStrings(a: string, b: string): Promise<boolean>;
export declare function verifyFirebaseAdminIdToken(
  authorizationHeader: string,
  options?: VerifyFirebaseAdminIdTokenOptions
): Promise<VerifyFirebaseAdminIdTokenResult>;
export declare function buildVapidAuthHeader(input: BuildVapidAuthHeaderInput): Promise<string>;
export declare function encryptWebPushPayload(input: EncryptWebPushPayloadInput): Promise<Uint8Array>;
export declare function onRequestOptions(context: SendPushContext): Promise<Response>;
export declare function onRequestPost(context: SendPushContext): Promise<Response>;
