import { createHmac, timingSafeEqual } from 'crypto';
import { WebhookProvider } from '@prisma/client';
import { AppError, ErrorCodes } from '../errors/AppError';
import { config } from '../config';

export interface VerifySignatureInput {
  provider: WebhookProvider;
  secret: string;
  rawBody: Buffer;
  headers: Record<string, string | string[] | undefined>;
  signatureHeader?: string | null;
}

export class SignatureService {
  verify(input: VerifySignatureInput): void {
    const valid = this.isValid(input);
    if (!valid) {
      throw new AppError(
        ErrorCodes.SIGNATURE_INVALID,
        'Webhook signature verification failed',
        401,
      );
    }
  }

  isValid(input: VerifySignatureInput): boolean {
    const headers = this.normalizeHeaders(input.headers);

    switch (input.provider) {
      case 'github':
        return this.verifyGithub(input.secret, input.rawBody, headers);
      case 'stripe':
        return this.verifyStripe(input.secret, input.rawBody, headers);
      case 'twilio':
        return this.verifyTwilio(input.secret, input.rawBody, headers);
      case 'generic':
      default:
        return this.verifyGeneric(
          input.secret,
          input.rawBody,
          headers,
          input.signatureHeader ?? 'x-signature',
        );
    }
  }

  private normalizeHeaders(
    headers: Record<string, string | string[] | undefined>,
  ): Record<string, string> {
    const normalized: Record<string, string> = {};
    for (const [key, value] of Object.entries(headers)) {
      if (typeof value === 'string') {
        normalized[key.toLowerCase()] = value;
      } else if (Array.isArray(value) && value[0]) {
        normalized[key.toLowerCase()] = value[0];
      }
    }
    return normalized;
  }

  private safeCompare(a: string, b: string): boolean {
    const bufA = Buffer.from(a, 'utf8');
    const bufB = Buffer.from(b, 'utf8');
    if (bufA.length !== bufB.length) {
      return false;
    }
    return timingSafeEqual(bufA, bufB);
  }

  private verifyGithub(
    secret: string,
    rawBody: Buffer,
    headers: Record<string, string>,
  ): boolean {
    const signature = headers['x-hub-signature-256'];
    if (!signature?.startsWith('sha256=')) {
      return false;
    }
    const expected = `sha256=${createHmac('sha256', secret)
      .update(rawBody)
      .digest('hex')}`;
    return this.safeCompare(signature, expected);
  }

  private verifyStripe(
    secret: string,
    rawBody: Buffer,
    headers: Record<string, string>,
  ): boolean {
    const header = headers['stripe-signature'];
    if (!header) {
      return false;
    }

    const elements = header.split(',').reduce<Record<string, string>>(
      (acc, part) => {
        const [key, value] = part.split('=');
        if (key && value) {
          acc[key.trim()] = value.trim();
        }
        return acc;
      },
      {},
    );

    const timestamp = elements.t;
    const signature = elements.v1;
    if (!timestamp || !signature) {
      return false;
    }

    const ts = parseInt(timestamp, 10);
    const now = Math.floor(Date.now() / 1000);
    if (
      Number.isNaN(ts) ||
      Math.abs(now - ts) > config.STRIPE_WEBHOOK_TOLERANCE_SEC
    ) {
      return false;
    }

    const signedPayload = `${timestamp}.${rawBody.toString('utf8')}`;
    const expected = createHmac('sha256', secret)
      .update(signedPayload)
      .digest('hex');

    return this.safeCompare(signature, expected);
  }

  private verifyTwilio(
    secret: string,
    rawBody: Buffer,
    headers: Record<string, string>,
  ): boolean {
    const signature = headers['x-twilio-signature'];
    if (!signature) {
      return false;
    }
    const expected = createHmac('sha256', secret)
      .update(rawBody)
      .digest('base64');
    return this.safeCompare(signature, expected);
  }

  private verifyGeneric(
    secret: string,
    rawBody: Buffer,
    headers: Record<string, string>,
    headerName: string,
  ): boolean {
    const signature =
      headers[headerName.toLowerCase()] ?? headers['x-signature'];
    if (!signature) {
      return false;
    }

    const expectedHex = createHmac('sha256', secret)
      .update(rawBody)
      .digest('hex');

    const normalized = signature.replace(/^sha256=/i, '');
    return this.safeCompare(normalized, expectedHex);
  }
}
