import { z } from 'zod';

/**
 * Email schema matching Zoho Mail API response
 */
export const EmailSchema = z.object({
	messageId: z.string(),
	subject: z.string(),
	summary: z.string(),
	sender: z.string(),
	fromAddress: z.string(),
	toAddress: z.string(),
	ccAddress: z.string(),
	folderId: z.string(),
	receivedTime: z.string(),
	sentDateInGMT: z.string(),
	size: z.string(),
	status: z.string(),
	status2: z.string(),
	priority: z.string(),
	flagid: z.string(),
	hasAttachment: z.string(),
	hasInline: z.string(),
	calendarType: z.number(),
});

export type Email = z.infer<typeof EmailSchema>;

/**
 * Zoho API response schema - adjust based on actual API response
 * TODO: Update this to match Zoho's actual response format
 */
export const ZohoEmailListResponseSchema = z.object({
	status: z.object({
		code: z.number(),
		description: z.string(),
	}),
	data: z.array(EmailSchema),
});

export type ZohoEmailListResponse = z.infer<typeof ZohoEmailListResponseSchema>;

/**
 * Library hold notification data
 * TODO: Define what data you want to extract from hold notifications
 */
export const LibraryHoldSchema = z.object({
	title: z.string(),
	pickupLocation: z.string().optional(),
	holdUntil: z.string().optional(),
	detectedAt: z.string().datetime(),
});

export type LibraryHold = z.infer<typeof LibraryHoldSchema>;
