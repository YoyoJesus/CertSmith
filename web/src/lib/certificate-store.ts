import { sanitizeCertificateData, type CertificateData } from './types';

// Only the form is saved. Logos and CSV files hold other people's data and stay in memory.
export const CERTIFICATE_STORAGE_KEY = 'certificateData';

export function loadCertificateData(storage: Pick<Storage, 'getItem'> | undefined): CertificateData {
	try {
		const raw = storage?.getItem(CERTIFICATE_STORAGE_KEY);
		return sanitizeCertificateData(raw ? JSON.parse(raw) : null);
	} catch {
		return sanitizeCertificateData(null);
	}
}

export function saveCertificateData(storage: Pick<Storage, 'setItem'> | undefined, data: CertificateData): void {
	try {
		storage?.setItem(CERTIFICATE_STORAGE_KEY, JSON.stringify(data));
	} catch {
		// Storage may be blocked or full; the form keeps working for this page load.
	}
}
