import type { TemplateId } from '../types';
import { classic } from './classic';
import { modern } from './modern';
import type { CertificateTemplate } from './types';

export type { CertificateTemplate } from './types';

export const templates: CertificateTemplate[] = [classic, modern];

export function getTemplate(id: TemplateId): CertificateTemplate {
	return templates.find((template) => template.id === id) ?? classic;
}
