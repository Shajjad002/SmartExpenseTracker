import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { track } from '@vercel/analytics/server';

/**
 * Middleware to track API requests with Vercel Web Analytics.
 * 
 * This middleware captures metrics for all API requests including:
 * - HTTP method
 * - Request path
 * - Response status code
 * - Request duration
 * 
 * The tracking is done asynchronously to avoid blocking the response.
 */
@Injectable()
export class AnalyticsMiddleware implements NestMiddleware {
  private readonly logger = new Logger(AnalyticsMiddleware.name);

  use(req: Request, res: Response, next: NextFunction): void {
    const startTime = Date.now();

    // Capture response finish event to track after the response is sent
    res.on('finish', () => {
      const duration = Date.now() - startTime;

      // Track asynchronously without blocking
      this.trackRequest(req.method, req.path, res.statusCode, duration).catch((error) => {
        // Log errors but don't disrupt API operations
        this.logger.error(`Failed to track analytics: ${error.message}`);
      });
    });

    next();
  }

  private async trackRequest(
    method: string,
    path: string,
    statusCode: number,
    duration: number,
  ): Promise<void> {
    await track('api_request', {
      method,
      path,
      status_code: statusCode,
      duration_ms: duration,
    });
  }
}
