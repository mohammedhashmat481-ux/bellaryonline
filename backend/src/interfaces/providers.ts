/**
 * Upgradeable service interfaces so Bellary Online can start with 100% free,
 * open-source / internal implementations and swap in Razorpay, Shiprocket,
 * Twilio/WhatsApp Cloud API, etc. later without rewriting core business logic.
 */

export interface PaymentIntentInput {
  orderNumber: string;
  amountInr: number;
  customerPhone: string;
  customerEmail?: string;
}

export interface PaymentIntentResult {
  provider: string;
  referenceId: string;
  status: 'PENDING' | 'CONFIRMED' | 'FAILED';
  checkoutPayload?: Record<string, unknown>;
}

export interface IPaymentGateway {
  readonly name: string;
  createIntent(input: PaymentIntentInput): Promise<PaymentIntentResult>;
  verifyPayment(referenceId: string, payload: Record<string, unknown>): Promise<boolean>;
}

export interface DeliveryCheckResult {
  serviceable: boolean;
  pinCode: string;
  city?: string;
  state?: string;
  feeInr: number;
  freeAboveInr?: number;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
  codAvailable: boolean;
}

export interface IDeliveryProvider {
  readonly name: string;
  checkPinCode(pinCode: string, cartSubtotalInr: number): Promise<DeliveryCheckResult>;
}

export interface NotificationMessage {
  channel: 'EMAIL' | 'SMS' | 'WHATSAPP';
  to: string;
  templateKey: string;
  variables: Record<string, string | number>;
}

export interface INotificationProvider {
  readonly name: string;
  send(message: NotificationMessage): Promise<{ delivered: boolean; messageId?: string }>;
}

export interface IBookingProvider {
  readonly name: string;
  getAvailableSlots(serviceId: string, dateIso: string): Promise<{ start: string; end: string; capacityLeft: number }[]>;
}

export interface IAnalyticsProvider {
  readonly name: string;
  track(event: string, properties: Record<string, unknown>): Promise<void>;
}
