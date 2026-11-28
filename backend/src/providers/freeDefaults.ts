import {
  DeliveryCheckResult,
  IBookingProvider,
  IDeliveryProvider,
  INotificationProvider,
  IPaymentGateway,
  NotificationMessage,
  PaymentIntentInput,
  PaymentIntentResult,
} from '../interfaces/providers';

/**
 * Free / Open-Source Default Providers
 * Swap any of these with Razorpay, Shiprocket, Twilio, etc. via environment config.
 */

export class ManualCodAndTestGateway implements IPaymentGateway {
  readonly name = 'manual_cod_and_test';

  async createIntent(input: PaymentIntentInput): Promise<PaymentIntentResult> {
    return {
      provider: this.name,
      referenceId: `PAY-${input.orderNumber}-${Date.now()}`,
      status: 'PENDING',
      checkoutPayload: {
        mode: 'TEST_OR_COD',
        amountInr: input.amountInr,
      },
    };
  }

  async verifyPayment(_referenceId: string, payload: Record<string, unknown>): Promise<boolean> {
    return payload.outcome !== 'FAILED';
  }
}

export class PinCodeTableDeliveryProvider implements IDeliveryProvider {
  readonly name = 'pincode_table';

  async checkPinCode(pinCode: string, cartSubtotalInr: number): Promise<DeliveryCheckResult> {
    const clean = pinCode.trim();
    if (!/^\d{6}$/.test(clean)) {
      return {
        serviceable: false,
        pinCode: clean,
        feeInr: 0,
        estimatedDaysMin: 0,
        estimatedDaysMax: 0,
        codAvailable: false,
      };
    }

    if (clean.startsWith('583')) {
      const freeAbove = 499;
      return {
        serviceable: true,
        pinCode: clean,
        city: 'Ballari / Vijayanagara',
        state: 'Karnataka',
        feeInr: cartSubtotalInr >= freeAbove ? 0 : 29,
        freeAboveInr: freeAbove,
        estimatedDaysMin: 1,
        estimatedDaysMax: 1,
        codAvailable: true,
      };
    }

    if (clean.startsWith('560')) {
      const freeAbove = 699;
      return {
        serviceable: true,
        pinCode: clean,
        city: 'Bengaluru',
        state: 'Karnataka',
        feeInr: cartSubtotalInr >= freeAbove ? 0 : 49,
        freeAboveInr: freeAbove,
        estimatedDaysMin: 2,
        estimatedDaysMax: 3,
        codAvailable: true,
      };
    }

    const freeAbove = 799;
    return {
      serviceable: true,
      pinCode: clean,
      city: 'Pan-India Standard',
      state: 'India',
      feeInr: cartSubtotalInr >= freeAbove ? 0 : 59,
      freeAboveInr: freeAbove,
      estimatedDaysMin: 3,
      estimatedDaysMax: 5,
      codAvailable: true,
    };
  }
}

export class ConsoleNotificationProvider implements INotificationProvider {
  readonly name = 'console_notification';

  async send(message: NotificationMessage): Promise<{ delivered: boolean; messageId?: string }> {
    const messageId = `MSG-${Date.now()}`;
    console.log(`[Notification:${message.channel}] -> ${message.to} (${message.templateKey})`, message.variables);
    return { delivered: true, messageId };
  }
}

export class InternalSlotBookingProvider implements IBookingProvider {
  readonly name = 'internal_booking';

  async getAvailableSlots(_serviceId: string, dateIso: string) {
    const day = new Date(dateIso).getDay();
    if (day === 0) return []; // Sunday closed by default
    return [
      { start: '09:30', end: '11:00', capacityLeft: 2 },
      { start: '11:30', end: '13:00', capacityLeft: 3 },
      { start: '14:30', end: '16:00', capacityLeft: 1 },
      { start: '16:30', end: '18:00', capacityLeft: 2 },
    ];
  }
}

export const defaultPaymentGateway = new ManualCodAndTestGateway();
export const defaultDeliveryProvider = new PinCodeTableDeliveryProvider();
export const defaultNotificationProvider = new ConsoleNotificationProvider();
export const defaultBookingProvider = new InternalSlotBookingProvider();
