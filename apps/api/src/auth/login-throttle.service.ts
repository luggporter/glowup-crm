import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

@Injectable()
export class LoginThrottleService {
  private readonly attempts = new Map<string, number[]>();

  private get maxAttempts(): number {
    const n = Number(process.env.LOGIN_MAX_ATTEMPTS);
    return Number.isFinite(n) && n > 0 ? n : 5;
  }

  private get windowMs(): number {
    const n = Number(process.env.LOGIN_WINDOW_SECONDS);
    return (Number.isFinite(n) && n > 0 ? n : 60) * 1000;
  }

  private key(ip: string | null | undefined, email: string): string {
    return `${ip ?? 'unknown'}|${email.trim().toLowerCase()}`;
  }

  private prune(list: number[], now: number): number[] {
    const cutoff = now - this.windowMs;
    return list.filter((t) => t > cutoff);
  }

  assertAllowed(ip: string | null | undefined, email: string): void {
    const now = Date.now();
    const key = this.key(ip, email);
    const recent = this.prune(this.attempts.get(key) ?? [], now);
    if (recent.length >= this.maxAttempts) {
      const retryAfter = Math.ceil((recent[0] + this.windowMs - now) / 1000);
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          message: `로그인 시도가 너무 많습니다. ${retryAfter}초 후 다시 시도해 주세요.`,
          retryAfter,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    if (recent.length) this.attempts.set(key, recent);
  }

  recordFailure(ip: string | null | undefined, email: string): void {
    const now = Date.now();
    const key = this.key(ip, email);
    const recent = this.prune(this.attempts.get(key) ?? [], now);
    recent.push(now);
    this.attempts.set(key, recent);
    if (this.attempts.size > 10000) this.sweep(now);
  }

  recordSuccess(ip: string | null | undefined, email: string): void {
    this.attempts.delete(this.key(ip, email));
  }

  private sweep(now: number): void {
    for (const [key, list] of this.attempts) {
      const recent = this.prune(list, now);
      if (recent.length) this.attempts.set(key, recent);
      else this.attempts.delete(key);
    }
  }
}
