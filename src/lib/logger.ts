/**
 * Simple logging utility for the application
 * Works in both server and client components
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

class Logger {
	private isDevelopment: boolean;
	private isClient: boolean;

	constructor() {
		this.isDevelopment =
			process.env.NODE_ENV === 'development' ||
			process.env.NODE_ENV !== 'production';
		this.isClient = typeof window !== 'undefined';
	}

	private log(level: LogLevel, message: string, ...args: unknown[]): void {
		// Skip debug logs in production
		if (!this.isDevelopment && level === 'debug') {
			return;
		}

		const prefix = `[${level.toUpperCase()}]`;
		const timestamp = new Date().toISOString();
		const logMessage = `${timestamp} ${prefix} ${message}`;

		// Use appropriate console method
		switch (level) {
			case 'error':
				console.error(logMessage, ...args);
				break;
			case 'warn':
				console.warn(logMessage, ...args);
				break;
			case 'debug':
				console.debug(logMessage, ...args);
				break;
			case 'info':
			default:
				console.log(logMessage, ...args);
				break;
		}
	}

	debug(message: string, ...args: unknown[]): void {
		this.log('debug', message, ...args);
	}

	info(message: string, ...args: unknown[]): void {
		this.log('info', message, ...args);
	}

	warn(message: string, ...args: unknown[]): void {
		this.log('warn', message, ...args);
	}

	error(message: string, ...args: unknown[]): void {
		this.log('error', message, ...args);
	}
}

export const logger = new Logger();
