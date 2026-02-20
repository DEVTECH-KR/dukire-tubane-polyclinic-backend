import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { ErrorCodes } from '../constants';

/**
 * Global HTTP Exception Filter
 * Standardizes error responses across the entire application
 * Returns error codes (not messages) for frontend translation
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status: number = HttpStatus.INTERNAL_SERVER_ERROR;
    let errorCode: string = ErrorCodes.INTERNAL_SERVER_ERROR;
    let params: Record<string, unknown> | undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        errorCode = this.mapStatusToErrorCode(status);
      } else if (typeof exceptionResponse === 'object') {
        const responseObj = exceptionResponse as Record<string, unknown>;
        
        // Check if errorCode is provided (from our services)
        if (responseObj.errorCode) {
          errorCode = responseObj.errorCode as string;
          params = responseObj.params as Record<string, unknown>;
        } else if (responseObj.code) {
          // Legacy support
          errorCode = responseObj.code as string;
        } else {
          errorCode = this.mapStatusToErrorCode(status);
        }
        
        // Handle validation errors
        if (Array.isArray(responseObj.message)) {
          errorCode = ErrorCodes.VALIDATION_FAILED;
          params = { validationErrors: responseObj.message };
        }
      }
    } else {
      // Log the full error for debugging
      this.logger.error(
        `Unhandled exception: ${exception instanceof Error ? exception.message : 'Unknown error'}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    // Log the error
    this.logger.error(
      `${request.method} ${request.url} - ${status} - ${errorCode}`,
      {
        statusCode: status,
        errorCode,
        path: request.url,
        method: request.method,
        ip: request.ip,
        userAgent: request.get('user-agent'),
      },
    );

    // Send standardized error response
    // Only send errorCode and params - frontend handles translation
    response.status(status).json({
      success: false,
      errorCode,
      ...(params && { params }),
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }

  private mapStatusToErrorCode(status: number): string {
    const statusCodes: Record<number, string> = {
      400: ErrorCodes.VALIDATION_FAILED,
      401: ErrorCodes.AUTH_UNAUTHORIZED,
      403: ErrorCodes.AUTH_FORBIDDEN,
      404: ErrorCodes.RESOURCE_NOT_FOUND,
      409: ErrorCodes.USER_ALREADY_EXISTS,
      422: ErrorCodes.VALIDATION_INVALID_INPUT,
      429: ErrorCodes.TOO_MANY_REQUESTS,
      500: ErrorCodes.INTERNAL_SERVER_ERROR,
      503: ErrorCodes.SERVICE_UNAVAILABLE,
    };

    return statusCodes[status] || ErrorCodes.INTERNAL_SERVER_ERROR;
  }
}
