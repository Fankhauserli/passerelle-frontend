import { isNativePlatform, resolveApiUrl } from '$lib/config';
import { getValidNativeAccessToken, refreshNativeToken } from '$lib/auth/native-oidc';
import type { ApiErrorBody } from '$lib/types';

export class ApiError extends Error {
	status: number;
	code: string;
	details?: Record<string, unknown>;
	requestId?: string;

	constructor(
		status: number,
		code: string,
		message: string,
		details?: Record<string, unknown>,
		requestId?: string
	) {
		super(message);
		this.name = 'ApiError';
		this.status = status;
		this.code = code;
		this.details = details;
		this.requestId = requestId;
	}
}

export interface RequestOptions {
	method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
	body?: unknown;
	signal?: AbortSignal;
	headers?: Record<string, string>;
}

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
	const method = options.method ?? 'GET';
	const headers: Record<string, string> = {
		Accept: 'application/json',
		...(options.headers ?? {})
	};

	if (options.body !== undefined) {
		headers['Content-Type'] = 'application/json';
	}

	const native = isNativePlatform();
	if (native) {
		const token = await getValidNativeAccessToken();
		if (token) {
			headers['Authorization'] = `Bearer ${token}`;
		}
	} else if (MUTATING_METHODS.has(method)) {
		// Required CSRF guard header for cookie-authenticated mutations
		headers['X-Requested-With'] = 'passerelle-web';
	}

	const execute = async (): Promise<Response> =>
		fetch(resolveApiUrl(path), {
			method,
			headers,
			body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
			credentials: native ? 'omit' : 'include',
			signal: options.signal
		});

	let res = await execute();

	// Single automatic token refresh retry on Capacitor native 401
	if (res.status === 401 && native) {
		const refreshed = await refreshNativeToken();
		if (refreshed) {
			headers['Authorization'] = `Bearer ${refreshed}`;
			res = await execute();
		}
	}

	if (res.status === 204) {
		return undefined as T;
	}

	if (!res.ok) {
		let errCode = `HTTP_${res.status}`;
		let errMsg = res.statusText || 'Anfrage fehlgeschlagen';
		let details: Record<string, unknown> | undefined;
		let requestId: string | undefined;

		try {
			const data = (await res.json()) as Partial<ApiErrorBody>;
			if (data?.error) {
				errCode = data.error.code || errCode;
				errMsg = data.error.message || errMsg;
				details = data.error.details;
				requestId = data.error.request_id;
			}
		} catch {
			// Fallback to status message
		}
		throw new ApiError(res.status, errCode, errMsg, details, requestId);
	}

	const contentType = res.headers.get('content-type') || '';
	if (!contentType.includes('application/json')) {
		return undefined as T;
	}
	return (await res.json()) as T;
}
