how the settings for the app must be resolved, the following is an example, but its only for site settings and country, for the app the settings will be for the site, the country, the univerisity, the branch, etc
//bidz4u\backend\src\services\settingsResolver.ts

/**
 * Resolves an effective settings object for a given country:
 * country-level value wins if non-null, otherwise falls back to admn_settings.
 *
 * Money fields need to know WHICH currency they're denominated in, since a
 * country override is assumed to be in that country's own currency, while an
 * admn_settings fallback is in admn_settings.prefferedSettingsCurrency.
 * `minimumAmountBeforeBid`, `minimumAuctionStartingPrice`, and `commission`
 * are money fields among the resolved settings — everything else is a boolean,
 * enum, percentage, or duration in minutes.
 */

const FIELD_MAP: Record<string, string> = {
  allowAffiliate: 'fallbackAllowAffiliate',
  allowSelfDelivery: 'fallbackAllowSelfDelivery',
  minimumAmountBeforeBidType: 'fallbackMinimumAmountBeforeBidType',
  minimumAmountBeforeBid: 'fallbackMinimumAmountBeforeBid',
  minimumAuctionStartingPrice: 'fallbackMinimumAuctionStartingPrice',
  lowestBidAmount: 'fallbackLowestBidAmount',
  commissionType: 'fallbackCommissionType',
  commission: 'fallbackCommission',
  timeToAllowBidWinnerToPayInMins: 'fallbackTimeToAllowBidWinnerToPayInMins',
  maximumTimeBeforeBiddingClosesInMins: 'fallbackMaximumTimeBeforeBiddingClosesInMins',
  minimumBidsBeforeAuctionClose: 'fallbackMinimumBidsBeforeAuctionClose',
  bidExtensionTriggerWindowMins: 'fallbackBidExtensionTriggerWindowMins',
  maxSimultaneousBidsPerUser: 'fallbackMaxSimultaneousBidsPerUser',
  forfeitureSplitSellerPercentage: 'fallbackForfeitureSplitSellerPercentage',
  coolDownPeriodAfterForfeitMins: 'fallbackCoolDownPeriodAfterForfeitMins',
  agentCommissionSplitPercentage: 'fallbackAgentCommissionSplitPercentage',
  absorbPaymentFees: 'fallbackAbsorbPaymentFees',
  paymentGateway: 'fallbackPaymentGateway',
  cntPollIntervalMs: 'fallbackPollIntervalMs',
};

export async function resolveSettingsForCountry(strapi: any, countryId?: number | null) {
  const admnSettings = await strapi.db.query('api::admn-setting.admn-setting').findOne({
    populate: { prefferedSettingsCurrency: true },
  });

  let country: any = null;
  if (countryId) {
    country = await strapi.db.query('api::country.country').findOne({
      where: { id: countryId },
      populate: { currency: true },
    });
  }

  const resolved: Record<string, any> = {};
  for (const [countryField, admnField] of Object.entries(FIELD_MAP)) {
    const countryVal = country?.[countryField];
    resolved[countryField] = countryVal !== null && countryVal !== undefined
      ? countryVal
      : admnSettings?.[admnField];
  }

  const settingsBaseCurrency = admnSettings?.prefferedSettingsCurrency?.currCode || 'ZMW';
  const userCurrency = country?.currency?.currCode || settingsBaseCurrency;

  resolved._settingsBaseCurrency = settingsBaseCurrency;
  resolved._userCurrency = userCurrency;
  resolved._pollIntervalMs = resolved.cntPollIntervalMs;
  resolved.notificationAutoHideSeconds = Number(admnSettings?.notificationAutoHideSeconds) || 5;

  // minimumAmountBeforeBid is denominated in the country's currency if the
  // country overrode it, otherwise in admn_settings.prefferedSettingsCurrency.
  const minimumAmountCameFromCountry = country?.minimumAmountBeforeBid !== null && country?.minimumAmountBeforeBid !== undefined;
  resolved._minimumAmountBeforeBidCurrency = minimumAmountCameFromCountry ? userCurrency : settingsBaseCurrency;

  // Same rule for minimumAuctionStartingPrice.
  const minimumStartingPriceCameFromCountry = country?.minimumAuctionStartingPrice !== null && country?.minimumAuctionStartingPrice !== undefined;
  resolved._minimumAuctionStartingPriceCurrency = minimumStartingPriceCameFromCountry ? userCurrency : settingsBaseCurrency;

  const lowestBidAmountCameFromCountry = country?.lowestBidAmount !== null && country?.lowestBidAmount !== undefined;
  resolved._lowestBidAmountCurrency = lowestBidAmountCameFromCountry ? userCurrency : settingsBaseCurrency;

  const commissionCameFromCountry = country?.commission !== null && country?.commission !== undefined;
  resolved._commissionCurrency = commissionCameFromCountry ? userCurrency : settingsBaseCurrency;

  return resolved;
}

//bidz4u\backend\src\api\country\controllers\country.ts
import { factories } from '@strapi/strapi';

export default factories.createCoreController('api::country.country', ({ strapi }) => ({
  async effectiveSettings(ctx) {
    try {
      const { id } = ctx.params;
      const { resolveSettingsForCountry } = await import('../../../services/settingsResolver');
      const settings = await resolveSettingsForCountry(strapi, id ? Number(id) : null);
      ctx.send({ success: true, settings });
    } catch (error) {
      console.error('Error resolving effective settings:', error);
      ctx.internalServerError('Failed to resolve settings');
    }
  },
}))
//bidz4u\backend\src\api\country\routes\01-custom-routes.ts
export default {
  routes: [
    {
      method: "GET",
      path: "/countries/:id/effective-settings",
      handler: "country.effectiveSettings",
      config: { auth: false },
    },
  ],
};

// backend/src/api/account-exist-check/controllers/account-exist-check.ts

interface CheckUserRequestBody {
  username?: string;
}

interface CheckUserResponse {
  userExists: boolean;
}

interface CheckUserContext {
  request: {
    body: CheckUserRequestBody;
  };
  badRequest(message: string): unknown;
  body: CheckUserResponse;
}

export default {
  async checkUser(ctx: CheckUserContext): Promise<unknown> {
    const { username } = ctx.request.body;
    if (!username) return ctx.badRequest('username is required');

    const user = await strapi.db.query('plugin::users-permissions.user').findOne({ where: { username } });
    ctx.body = { userExists: !!user };
  },
};
// bidz4u\backend\src\api\account-exist-check\routes\account-exist-check.ts
export default {
  routes: [
    {
      method: "POST",
      path: "/account-exist-check/check-user",
      handler: "account-exist-check.checkUser",
      config: { auth: false },
    },
  ],
};
//Okrarides\backend\src\services\messages.ts
import axios from 'axios'
import nodemailer from 'nodemailer'

const returnNineDigitNumber = (phoneNumber: string): string => {
  return phoneNumber.replace(/\D/g, '').slice(-9)
}

export const getPhoneDigits = (phoneNumber, phoneNumberDigitLength = 9) => {
  if (!phoneNumber) return '';
  let numberLength = phoneNumberDigitLength ? phoneNumberDigitLength : 9
  const digits = String(phoneNumber).replace(/\D/g, '');
  return digits.slice(-numberLength)
}

export const SendSmsNotification = async (phoneNumber: string, notificationBody: string): Promise<void> => {
  try {
    let user: any = await strapi.db.query('plugin::users-permissions.user').findOne({
      where: { username: String(phoneNumber).replace(/\D/g, '') },
      populate: {
        country: true
      }
    })
    if (!user) { // if not found, try using the number to check the account phoneNumber
      user = await strapi.db.query('plugin::users-permissions.user').findOne({
        where: { phoneNumber: String(phoneNumber).replace(/\D/g, '') },
        populate: {
          country: true
        }
      })
    }
    const phoneCode = (user?.country?.phoneCode || "+260")
    const validPhoneNumber = phoneCode + getPhoneDigits(phoneNumber, user?.country?.phoneNumberDigitLength)
    axios.post(process.env.SMSGATEWAYURL + "/send-sms", {
      apiKey: process.env.SMSGATEWAYAPIKEY,
      username: process.env.SMSGATEWAYAPIUSERNAME,
      recipients: [validPhoneNumber],
      message: notificationBody,
      from: process.env.SMSGATEWAYAPICALLERID
    }, {
      headers: { 'Content-Type': 'application/json' }
    })
      .then(response => console.log('SMS sent:', response.data))
      .catch(error => console.error('Error sending SMS:', error))

    console.log('sending sms notification', validPhoneNumber, notificationBody)

  }
  catch (e) {
    console.log(e)
  }
}

export const SendEmailNotification = async (email: string, notificationBody: string): Promise<void> => {
  const emailConfig = await strapi.db.query('api::email-configuration.email-configuration').findOne()
  const EMAILSERVICEHOST = emailConfig?.config?.EMAILSERVICEHOST
  const EMAILSERVICEUSERNAME = emailConfig?.config?.EMAILSERVICEUSERNAME
  const EMAILSERVICEPASSWORD = emailConfig?.config?.EMAILSERVICEPASSWORD
  const EMAILSERVICEFROMEMAIL = emailConfig?.config?.EMAILSERVICEFROMEMAIL

  const transporter = nodemailer.createTransport({
    host: EMAILSERVICEHOST || process.env.EMAILSERVICEHOST,
    port: 465,
    secure: true, // true for 465, false for 587 (STARTTLS)
    auth: {
      user: EMAILSERVICEUSERNAME || process.env.EMAILSERVICEUSERNAME,
      pass: EMAILSERVICEPASSWORD || process.env.EMAILSERVICEPASSWORD
    }
  })

  transporter.sendMail({
    from: EMAILSERVICEFROMEMAIL || process.env.EMAILSERVICEFROMEMAIL,
    to: email,
    subject: 'Message from Okra Technologies',
    text: notificationBody
  }, (error, info) => {
    if (error) console.log('Error sending email:', error)
    else console.log('Email sent:', info.response)
  })

  console.log('sending email notification', email, notificationBody)
}
//okrarides\backend\src\services\verifyOtp.ts
const returnNineDigitNumber = (phoneNumber: string): string =>
  phoneNumber.replace(/\D/g, '').slice(-9)

const updateClientNumbers = async (strapi: any, phoneNumber: string, identifierType: string) => {
  if (identifierType === 'email') return

  // const normalized = "+260" + returnNineDigitNumber(phoneNumber)
  const normalized = "+"+phoneNumber // because number will come in the form countryCode + number, without +, like: 26097XXXX
  const entry = await strapi.db.query("api::phone-numbers-list.phone-numbers-list").findOne()
  if (!entry.clientNumbers || entry.clientNumbers.includes(normalized)) {
    await strapi.db.query("api::phone-numbers-list.phone-numbers-list").update({
      where: { id: entry.id },
      data: { clientNumbers: [normalized, ...entry.clientNumbers] }
    })
  }
}

const updateClientEmails = async (strapi: any, email: string, identifierType: string) => {
  if (identifierType === 'phoneNumber') return

  const entry = await strapi.db.query("api::email-addresses-list.email-addresses-list").findOne()
  if (!entry.clientEmailAddresses || !entry.clientEmailAddresses.includes(email)) {
    await strapi.db.query("api::email-addresses-list.email-addresses-list").update({
      where: { id: entry.id },
      data: { clientEmailAddresses: [email, ...entry.clientEmailAddresses] }
    })
  }
}

const verifyOtp = async (
  strapi: any,
  identifier: string,
  identifierType: string,
  otp: string | number
): Promise<boolean> => {
  let otpEntry = await strapi.db.query("api::otp-verification.otp-verification").findOne({
      where: { email: identifier }
  })

  if (identifierType === "phoneNumber") {
      otpEntry = await strapi.db.query("api::otp-verification.otp-verification").findOne({
        where: { phoneNumber: identifier.replace(/\D/g, '') }
      })
  }

  if (!otpEntry) return false
  if (parseInt(otpEntry.otp) !== parseInt(otp as string)) return false

  await strapi.db.query("api::otp-verification.otp-verification").delete({
        where: { id: otpEntry.id }
  })

  await updateClientNumbers(strapi, identifier, identifierType)
  await updateClientEmails(strapi, identifier, identifierType)

  return true
}

export default verifyOtp
// // src/services/socketService.ts
// ============================================
// Socket Service - Centralized Socket Event Emitter with Event Listeners
// ============================================

import { io, Socket } from 'socket.io-client';

class SocketService {
  private socket: Socket | null = null;
  private connected: boolean = false;
  private readonly SOCKET_SERVER_URL: string = process.env.SOCKET_SERVER_URL || 'http://localhost:3005';
  private reconnectAttempts: number = 0;
  private readonly maxReconnectAttempts: number = 5;

  /**
   * Initialize socket connection to the Socket.IO server
   */
  public connect(): void {
    if (this.socket?.connected) {
      console.log('✅ Socket already connected');
      return;
    }

    console.log(`🔌 Connecting to Socket Server: ${this.SOCKET_SERVER_URL}`);

    this.socket = io(this.SOCKET_SERVER_URL, {
      autoConnect: true,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: this.maxReconnectAttempts,
      transports: ['websocket', 'polling'],
    });

    // Connection events
    this.socket.on('connect', () => {
      console.log('✅ Strapi connected to Socket Server');
      this.connected = true;
      this.reconnectAttempts = 0;
    });

    this.socket.on('disconnect', (reason: string) => {
      console.log('❌ Strapi disconnected from Socket Server:', reason);
      this.connected = false;
    });

    this.socket.on('connect_error', (error: Error) => {
      console.error('❌ Socket connection error:', error.message);
      this.reconnectAttempts++;
      
      if (this.reconnectAttempts >= this.maxReconnectAttempts) {
        console.error('❌ Max reconnection attempts reached');
      }
    });

    this.socket.on('error', (error: any) => {
      console.error('❌ Socket error:', error);
    });
  }

  /**
   * Disconnect from socket server
   */
  public disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.connected = false;
      console.log('🔌 Disconnected from Socket Server');
    }
  }

  /**
   * Emit event to socket server
   */
  public emit(event: string, data: any): boolean {
    if (!this.socket || !this.connected) {
      console.warn(`⚠️ Cannot emit '${event}': Socket not connected`);
      return false;
    }

    try {
      this.socket.emit(event, data);
      console.log(`📤 Emitted '${event}':`, JSON.stringify(data).substring(0, 100));
      return true;
    } catch (error) {
      console.error(`❌ Error emitting '${event}':`, error);
      return false;
    }
  }

  /**
   * Listen to socket events
   */
  public on(event: string, callback: (...args: any[]) => void): void {
    if (!this.socket) {
      console.warn(`⚠️ Cannot listen to '${event}': Socket not initialized. Call connect() first.`);
      return;
    }

    this.socket.on(event, callback);
    console.log(`👂 Listening to event: '${event}'`);
  }

  /**
   * Listen to socket events (one-time listener)
   */
  public once(event: string, callback: (...args: any[]) => void): void {
    if (!this.socket) {
      console.warn(`⚠️ Cannot listen to '${event}': Socket not initialized. Call connect() first.`);
      return;
    }

    this.socket.once(event, callback);
    console.log(`👂 One-time listener added for: '${event}'`);
  }

  /**
   * Remove event listener
   */
  public off(event: string, callback?: (...args: any[]) => void): void {
    if (!this.socket) {
      console.warn(`⚠️ Cannot remove listener for '${event}': Socket not initialized.`);
      return;
    }

    if (callback) {
      this.socket.off(event, callback);
      console.log(`🔇 Removed specific listener for: '${event}'`);
    } else {
      this.socket.off(event);
      console.log(`🔇 Removed all listeners for: '${event}'`);
    }
  }

  /**
   * Remove all listeners for all events
   */
  public removeAllListeners(): void {
    if (!this.socket) {
      console.warn(`⚠️ Cannot remove listeners: Socket not initialized.`);
      return;
    }

    this.socket.removeAllListeners();
    console.log(`🔇 Removed all event listeners`);
  }

  /**
   * Check if socket is connected
   */
  public isConnected(): boolean {
    return this.connected && (this.socket?.connected ?? false);
  }

  /**
   * Get the underlying socket instance (use with caution)
   */
  public getSocket(): Socket | null {
    return this.socket;
  }

  // ============================================
  // RIDE EVENTS
  // ============================================

  /**
   * Notify that a new ride request has been created
   */
  public emitRideRequestCreated(ride: any): boolean {
    return this.emit('ride:request:created', {
      rideId: ride.id,
      riderId: ride.rider?.id || ride.rider,
      pickupLocation: ride.pickupLocation,
      dropoffLocation: ride.dropoffLocation,
      rideType: ride.taxiType || ride.rideType,
      estimatedFare: ride.totalFare,
      searchRadius: 10, // km
    });
  }

  /**
   * Notify drivers about ride request
   */
  public emitRideRequestSent(rideId: string | number, driverIds: (string | number)[], requestData: any): boolean {
    return this.emit('ride:request:sent', {
      rideId,
      driverIds,
      requestData,
    });
  }

  /**
   * Notify that driver arrived at pickup
   */
  public emitDriverArrived(ride: any): boolean {
    return this.emit('ride:driver:arrived', {
      rideId: ride.id,
      driverId: ride.driver?.id || ride.driver,
      arrivedAt: ride.arrivedAt || new Date().toISOString(),
    });
  }

  /**
   * Notify that trip has started
   */
  public emitTripStarted(ride: any): boolean {
    return this.emit('ride:trip:started', {
      rideId: ride.id,
      driverId: ride.driver?.id || ride.driver,
      tripStartedAt: ride.tripStartedAt || new Date().toISOString(),
    });
  }

  /**
   * Notify that trip has been completed
   */
  public emitTripCompleted(ride: any): boolean {
    return this.emit('ride:trip:completed', {
      rideId: ride.id,
      driverId: ride.driver?.id || ride.driver,
      finalFare: ride.totalFare,
      distance: ride.actualDistance || ride.estimatedDistance,
      duration: ride.actualDuration || ride.estimatedDuration,
      tripCompletedAt: ride.tripCompletedAt || new Date().toISOString(),
    });
  }

  /**
   * Notify that ride has been cancelled
   */
  public emitRideCancelled(ride: any, cancelledBy: string, reason: string, cancellationFee: number = 0): boolean {
    return this.emit('ride:cancelled', {
      rideId: ride.id,
      cancelledBy,
      reason,
      cancellationFee,
    });
  }

  // ============================================
  // DRIVER EVENTS
  // ============================================

  /**
   * Force driver offline (subscription expired, etc.)
   */
  public emitDriverForcedOffline(driverId: string | number, reason: string, message: string): boolean {
    return this.emit('driver:forced:offline', {
      driverId,
      reason,
      message,
    });
  }

  // ============================================
  // SUBSCRIPTION EVENTS
  // ============================================

  /**
   * Warn driver that subscription is expiring soon
   */
  public emitSubscriptionExpiring(driverId: string | number, subscription: any): boolean {
    const daysRemaining = Math.ceil(
      (new Date(subscription.expiresAt).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
    );

    return this.emit('subscription:expiring:warning', {
      driverId,
      daysRemaining,
      expiresAt: subscription.expiresAt,
      planName: subscription.subscriptionPlan?.name || 'Subscription',
    });
  }

  /**
   * Notify driver that subscription has expired
   */
  public emitSubscriptionExpired(driverId: string | number, expiredAt: string, message: string = 'Your subscription has expired'): boolean {
    return this.emit('subscription:expired', {
      driverId,
      expiredAt,
      message,
    });
  }

  /**
   * Notify driver that subscription has been activated/renewed
   */
  public emitSubscriptionActivated(driverId: string | number, subscription: any): boolean {
    return this.emit('subscription:activated', {
      driverId,
      planName: subscription.subscriptionPlan?.name || 'Subscription',
      expiresAt: subscription.expiresAt,
    });
  }

  // ============================================
  // PAYMENT EVENTS
  // ============================================

  /**
   * Notify user of successful payment
   */
  public emitPaymentReceived(
    rideId:   string | number,
    riderId:  string | number,
    driverId: string | number,
    amount:   number,
    method:   string = 'cash',
  ): boolean {
    return this.emit('payment:received', {
      rideId,
      riderId,
      driverId,
      amount,
      method,
      rideStatus:    'completed',
      paymentStatus: 'completed',
      paidAt:        new Date().toISOString(),
    });
  }
  
  public emitPaymentSuccess(userId: string | number, userType: string, amount: number, transactionId: string | number, type: string = 'ride'): boolean {
    return this.emit('payment:success', {
      userId,
      userType,
      amount,
      transactionId,
      type,
    });
  }

  /**
   * Notify user of failed payment
   */
  public emitPaymentFailed(userId: string | number, userType: string, amount: number, reason: string, transactionId: string | number): boolean {
    return this.emit('payment:failed', {
      userId,
      userType,
      amount,
      reason,
      transactionId,
    });
  }

  /**
   * Notify driver of processed withdrawal
   */
  public emitWithdrawalProcessed(driverId: string | number, amount: number, method: string, transactionId: string | number): boolean {
    return this.emit('withdrawal:processed', {
      driverId,
      amount,
      method,
      transactionId,
    });
  }

  // ============================================
  // RATING EVENTS
  // ============================================

  /**
   * Request rating from rider
   */
  public emitRatingRequestRider(riderId: string | number, rideId: string | number, driverId: string | number): boolean {
    return this.emit('rating:request:rider', {
      riderId,
      rideId,
      driverId,
    });
  }

  /**
   * Request rating from driver
   */
  public emitRatingRequestDriver(driverId: string | number, rideId: string | number, riderId: string | number): boolean {
    return this.emit('rating:request:driver', {
      driverId,
      rideId,
      riderId,
    });
  }

  /**
   * Confirm rating submission
   */
  public emitRatingSubmitted(userId: string | number, userType: string, rideId: string | number, rating: number): boolean {
    return this.emit('rating:submitted', {
      userId,
      userType,
      rideId,
      rating,
    });
  }
  // ─── Delivery events ─────────────────────────────────────────────────────
 
  public emitDeliveryRequestCreated(delivery: any): boolean {
    return this.emit('delivery:request:created', {
      deliveryId:      delivery.id,
      senderId:        delivery.sender?.id || delivery.sender,
      pickupLocation:  delivery.pickupLocation,
      dropoffLocation: delivery.dropoffLocation,
      estimatedFare:   delivery.totalFare,
    });
  }
 
  public emitDeliveryRequestSent(
    deliveryId: string | number,
    driverIds: (string | number)[],
    requestData: any
  ): boolean {
    return this.emit('delivery:request:sent', { deliveryId, driverIds, requestData });
  }
 
  public emitDeliveryDriverArrived(delivery: any): boolean {
    return this.emit('delivery:driver:arrived', {
      deliveryId:  delivery.id,
      delivererId: delivery.deliverer?.id || delivery.deliverer,
      arrivedAt:   delivery.arrivedAt || new Date().toISOString(),
    });
  }
 
  public emitDeliveryStarted(delivery: any): boolean {
    return this.emit('delivery:started', {
      deliveryId:    delivery.id,
      delivererId:   delivery.deliverer?.id || delivery.deliverer,
      tripStartedAt: delivery.tripStartedAt || new Date().toISOString(),
    });
  }
 
  public emitDeliveryCompleted(delivery: any): boolean {
    return this.emit('delivery:completed', {
      deliveryId:   delivery.id,
      delivererId:  delivery.deliverer?.id || delivery.deliverer,
      finalFare:    delivery.totalFare,
      distance:     delivery.actualDistance || delivery.estimatedDistance,
      duration:     delivery.actualDuration || delivery.estimatedDuration,
      tripCompletedAt: delivery.tripCompletedAt || new Date().toISOString(),
    });
  }
 
  public emitDeliveryCancelled(
    delivery: any,
    cancelledBy: string,
    reason: string,
    cancellationFee: number = 0
  ): boolean {
    return this.emit('delivery:cancelled', {
      deliveryId: delivery.id,
      cancelledBy,
      reason,
      cancellationFee,
    });
  }
 

  // ============================================
  // NOTIFICATION EVENTS
  // ============================================

  /**
   * Send notification to specific user
   */
  public emitNotification(userId: string | number, userType: string, notification: any): boolean {
    return this.emit('notification:send', {
      userId,
      userType,
      notification,
    });
  }

  /**
   * Broadcast notification to all users of a type
   */
  public emitNotificationBroadcast(userType: string, notification: any): boolean {
    return this.emit('notification:broadcast', {
      userType, // 'all', 'riders', 'drivers', 'conductors', 'delivery'
      notification,
    });
  }

  // ============================================
  // SOS & EMERGENCY EVENTS
  // ============================================

  /**
   * Acknowledge SOS alert
   */
  public emitSOSAcknowledged(alertId: string | number, userId: string | number, userType: string, acknowledgedBy: string): boolean {
    return this.emit('sos:acknowledged', {
      alertId,
      userId,
      userType,
      acknowledgedBy,
    });
  }

  // ============================================
  // ADMIN EVENTS
  // ============================================

  /**
   * Send system announcement
   */
  public emitSystemAnnouncement(targetAudience: string, message: string, priority: string = 'normal'): boolean {
    return this.emit('admin:announcement', {
      targetAudience, // 'all', 'riders', 'drivers', etc.
      message,
      priority,
    });
  }

  // ============================================
  // AFFILIATE EVENTS
  // ============================================

  /**
   * Notify affiliate of referral signup
   */
  public emitAffiliateReferralSignup(affiliateId: string | number, referredUser: any, points: number): boolean {
    return this.emit('affiliate:referral:signup', {
      affiliateId,
      referredUser,
      points,
    });
  }

  /**
   * Notify affiliate of commission earned
   */
  public emitAffiliateCommissionEarned(affiliateId: string | number, amount: number, rideId: string | number, points: number): boolean {
    return this.emit('affiliate:commission:earned', {
      affiliateId,
      amount,
      rideId,
      points,
    });
  }
}

// Export singleton instance
const socketService = new SocketService();
export default socketService;

when setting up the user account, like the student account, this is an inspiration of how it should be that the other fields get created automatically 
//Okrarides\backend\src\pluginExtensionsFiles\userLifecycleMethods.ts
import crypto from 'crypto';
import QRCode from 'qrcode';
import { Readable } from 'stream';
import { uploadQRCodeWithClient } from "../services/uploadQrCode"
import { SendSmsNotification } from '../services/messages'; // ← CHANGE 1: new import
// ← ADDITION: affiliate promotion service imports
import { processAffiliatePoints } from '../services/affiliateService';

// Interface definitions
interface User {
  id: number;
  documentId?: string;
  email?: string;
  phoneNumber?: string;
  referredBy?: number;
  affiliateProfile?: any;
  riderProfile?: any;
  driverProfile?: any;
  deliveryProfile?: any;
  conductorProfile?: any;
  sessionExpiry?: Date;
  phoneVerified?: boolean;
  activeProfile?: string;
  profileActivityStatus?: any;
}
interface ReferrerUser {
  id: number;
  documentId?: string;
  phoneNumber?: string;
  affiliateProfile?: any;
}
interface StrapiInstance {
  db: {
    query: (uid: string) => {
      update: (params: { where: { id: number }, data: any, populate?: any }) => Promise<any>;
      findOne: (params: { where: { id: number }, populate?: any, select?: any }) => Promise<any>;
      create: (params: { data: any }) => Promise<any>;
    };
  };
  documents: (uid: string) => {
    update: (params: { documentId: string, data: any, populate?: any }) => Promise<any>;
    findOne: (params: { documentId: string, populate?: any, select?: any }) => Promise<any>;
    create: (params: { data: any }) => Promise<any>;
  };
  plugin: (name: string) => {
    service: (serviceName: string) => any;
  };
  query: (uid: string) => {
    findOne: (params: { where: any, populate?: any }) => Promise<any>;
    update: (params: { where: any, data: any }) => Promise<any>;
  };
  entityService: {
    update: (uid: string, id: number, data: any) => Promise<any>;
  };
  log?: {
    error: (message: string, error?: any) => void;
    info: (message: string) => void;
  };
}
// Helper functions
function generateUniqueAffiliateCode(): string {
  return 'OKRA' + crypto.randomBytes(2).toString('hex').toUpperCase();
}
async function generateQRCode(data: string): Promise<string | null> {
  try {
    return await QRCode.toDataURL(data);
  } catch (error) {
    console.error('QR Code generation failed:', error);
    return null;
  }
}
function addMonths(date: Date, months: number): Date {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
}
/**
 * Convert buffer to readable stream
 */
function bufferToStream(buffer: Buffer): Readable {
  const readable = new Readable();
  readable._read = () => {}; // _read is required but we can noop it
  readable.push(buffer);
  readable.push(null);
  return readable;
}
/**
 * Upload QR code to Strapi media library using V5 buffer approach
 */
async function uploadQRCode(strapi: StrapiInstance, qrCodeImage: string, userId: number): Promise<any | null> {
  try {
    if (!qrCodeImage) {
      console.error('QR code image is empty');
      return null;
    }
    // Validate and extract base64 data
    const base64Match = qrCodeImage.match(/^data:image\/(png|jpg|jpeg);base64,/);
    if (!base64Match) {
      console.error('Invalid QR code data URL format');
      return null;
    }
    const base64Data = qrCodeImage.replace(/^data:image\/(png|jpg|jpeg);base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');
    const imageType = base64Match[1] || 'png';
    const fileName = `qr_code_${userId}.${imageType}`;
    const mimeType = `image/${imageType}`;
    
    console.log(`Attempting to upload QR code for user ${userId}...`);
    
    // Get the upload service
    const uploadService = strapi.plugin('upload').service('upload');
    
    // Convert buffer to stream
    const stream = bufferToStream(buffer);
    
    // Upload using uploadStream method with proper file object structure
    const uploadedFiles = await uploadService.uploadStream({
      stream,
      name: fileName,
      type: mimeType,
      size: buffer.length,
    }, {
      fileInfo: {
        name: `QR Code for User ${userId}`,
        alternativeText: `Affiliate referral QR code for user ${userId}`,
        caption: 'Automatically generated affiliate QR code',
      },
    });
    if (uploadedFiles && uploadedFiles.length > 0) {
      console.log(`✅ QR code uploaded successfully: ${uploadedFiles[0].url}`);
      return uploadedFiles[0];
    } else if (uploadedFiles && !Array.isArray(uploadedFiles)) {
      // Sometimes it returns a single object instead of array
      console.log(`✅ QR code uploaded successfully: ${uploadedFiles.url}`);
      return uploadedFiles;
    }
    console.error('Upload returned no files');
    return null;
  } catch (error) {
    console.error('❌ Error uploading QR code:', error);
    console.error('Error details:', JSON.stringify(error, null, 2));
    return null;
  }
}
// Extracted functions for afterCreate lifecycle
async function generateUserEmail(user: User): Promise<{user: User, emailGenerated: boolean}> {
  const userCopy = { ...user };
  let emailGenerated = false;
  // Check if we need to generate an email
  if (!userCopy.email || (userCopy.email && userCopy.email.startsWith('unset_'))) {
    // Use phone number to generate email if available
    if (userCopy.phoneNumber) {
      const cleanPhone = userCopy.phoneNumber.replace(/^\+/, '').replace(/\D/g, '');
      userCopy.email = `unset_${cleanPhone}@email.com`;
      emailGenerated = true;
    } else {
      // If no phone number, generate a random email
      const randomSuffix = crypto.randomBytes(4).toString('hex');
      userCopy.email = `unset_${randomSuffix}@email.com`;
      emailGenerated = true;
    }
  }
  return { user: userCopy, emailGenerated };
}
async function initializeUserProfiles(
  strapi: StrapiInstance, 
  user: User, 
  emailGenerated: boolean
): Promise<void> {
  const affiliateCode = generateUniqueAffiliateCode();
  
  // Generate QR code data
  let qrCodeData = '';
  if (user.phoneNumber) {
    qrCodeData = `${process.env.FRONTEND_URL || 'http://localhost:3000'}?afcode=${affiliateCode}&phone=${user.phoneNumber}`;
  } else {
    qrCodeData = `${process.env.FRONTEND_URL || 'http://localhost:3000'}?afcode=${affiliateCode}&userId=${user.id}`;
  }
  
  // Generate and upload QR code
  const qrCodeImage = await generateQRCode(qrCodeData);
  const sessionExpiry = addMonths(new Date(), 6);
  try {
    // Upload QR code to media library
    let qrCodeFileEntry = null;
    if (qrCodeImage) {
      //qrCodeFileEntry = await uploadQRCode(strapi, qrCodeImage, user.id);
      qrCodeFileEntry = await uploadQRCodeWithClient(qrCodeImage, user.id);
    }
    // Prepare affiliate profile data with QR code
    const affiliateProfileData: any = {
      affiliateCode: affiliateCode,
      totalReferrals: 0,
      activeReferrals: 0,
      totalPoints: 0,
      totalEarnings: 0,
      pointsBalance: 0,
      pendingEarnings: 0,
      withdrawableBalance: 0,
      blocked: false,
      qrCode: qrCodeFileEntry ? qrCodeFileEntry.id : null
    };
    // Changed snake_case fields to camelCase to match Strapi schema conventions
    const updateData = {
      affiliateProfile: affiliateProfileData,
      riderProfile: {
        totalRides: 0,
        totalSpent: 0,
        averageRating: 0,
        isActive: false,
        completedRides: 0,
        cancelledRides: 0,
        totalRatings: 0,
        savedLocations: JSON.stringify([]),
        ridePreferences: JSON.stringify({}),
        blocked: false,
        affiliateCodes: {}, // ← ADDITION: tracks affiliate code usage per code per promotion
      },
      driverProfile: {
        verificationStatus: 'not_started',
        isActive: false,
        taxiDriver: null,
        busDriver: null,
        motorbikeRider: null,
        subscriptionStatus: 'inactive',
        subscriptionPlan: null,
        currentSubscription: null,
        blocked: false,
        // ← ADDITION: affiliate float promotion tracking
        affiliateFloatApplied: false,
        affiliateFloatAmount: 0,
      },
      deliveryProfile: {
        verificationStatus: 'not_started',
        isActive: false,
        taxi: null,
        motorbike: null,
        motorcycle: null,
        truck: null,
        blocked: false
      },
      conductorProfile: {
        verificationStatus: 'not_started',
        isActive: false,
        assignedDriver: null,
        blocked: false
      },
      sessionExpiry: sessionExpiry,
      ...(emailGenerated && { email: user.email })
    };
    // Try document service first, fallback to db.query
    // We capture the updated user here to access the created profile IDs
    let updatedUser;
    
    if (user.documentId) {
      updatedUser = await strapi.documents('plugin::users-permissions.user').update({
        documentId: user.documentId,
        data: updateData,
        populate: ['riderProfile', 'driverProfile', 'deliveryProfile', 'conductorProfile', 'affiliateProfile']
      });
    } else {
      // Fallback to db.query
      updatedUser = await strapi.db.query('plugin::users-permissions.user').update({
        where: { id: user.id },
        data: updateData,
        populate: ['riderProfile', 'driverProfile', 'deliveryProfile', 'conductorProfile', 'affiliateProfile']
      });
    }
    // Extract IDs and save to profileIds field
    if (updatedUser) {
      const profileIds = {
        riderProfileId: updatedUser.riderProfile?.id,
        driverProfileId: updatedUser.driverProfile?.id,
        deliveryProfileId: updatedUser.deliveryProfile?.id,
        conductorProfileId: updatedUser.conductorProfile?.id,
        affiliateProfileId: updatedUser.affiliateProfile?.id
      };
      if (user.documentId) {
        await strapi.documents('plugin::users-permissions.user').update({
          documentId: user.documentId,
          data: { profileIds }
        });
      } else {
        await strapi.db.query('plugin::users-permissions.user').update({
          where: { id: user.id },
          data: { profileIds }
        });
      }
    }
    console.log(`✅ User ${user.id} profiles initialized successfully with QR code`);

  } catch (error) {
    console.error('❌ Error initializing user profiles:', error);
    throw error;
  }
}
async function handleReferralBonus(
  strapi: StrapiInstance, 
  user: User
): Promise<void> {
  if (!user.referredBy) return;
  await processAffiliatePoints({
    eventType: 'onReferralSignup',
    triggeringUserId: user.id,
  });
}
async function createAuditLog(
  strapi: StrapiInstance, 
  user: User
): Promise<void> {
  try {
    try {
      await strapi.documents('api::audit-log.audit-log').create({
        data: {
          action: 'user_registration',
          actor: user.id,
          actorType: 'user',
          timestamp: new Date(),
          metadata: {
            phoneNumber: user.phoneNumber || 'N/A',
            referredBy: user.referredBy || null
          }
        }
      });
    } catch (docError) {
      await strapi.db.query('api::audit-log.audit-log').create({
        data: {
          action: 'user_registration',
          actor: user.id,
          actorType: 'user',
          timestamp: new Date(),
          metadata: {
            phoneNumber: user.phoneNumber || 'N/A',
            referredBy: user.referredBy || null
          }
        }
      });
    }
  } catch (error) {
    console.error('Error creating audit log:', error);
  }
}
export async function handleUserCreation(
  strapi: StrapiInstance, 
  user: User
): Promise<void> {
  console.log('User creation lifecycle triggered for user:', user.id);
  
  try {
    if (!user.id) {
      console.error('User ID is required for profile initialization');
      return;
    }
    const { user: updatedUser, emailGenerated } = await generateUserEmail(user);
    
    await initializeUserProfiles(strapi, updatedUser, emailGenerated);
    
    if (updatedUser.referredBy) {
      await handleReferralBonus(strapi, updatedUser);
    }
    
    await createAuditLog(strapi, updatedUser);
    
    console.log(`✅ User ${updatedUser.id} profiles initialized successfully`);
  } catch (error) {
    console.error('❌ Error in user creation lifecycle:', error);
  }
}
// ← CHANGE 2: handleUserUpdate stub replaced with real implementation
export async function handleUserUpdate(
  strapi: StrapiInstance,
  user: User,
  params?: any,
): Promise<void> {
  console.log('User update lifecycle triggered for user:', user?.id);
  strapi.log?.info(`User ${user?.id} was updated`);

  try {
    if (user?.id && params?.data?.referredBy) {
      await processAffiliatePoints({
        eventType: 'onReferralSignup',
        triggeringUserId: user.id,
      });
    }

    // Only proceed when this update explicitly sets verificationStatus to "approved"
    const incomingStatus = params?.data?.driverProfile?.verificationStatus;
    if (incomingStatus !== 'approved') return;

    // Re-fetch the full user so we have phone details and can confirm the DB committed
    const fullUser = await strapi.db.query('plugin::users-permissions.user').findOne({
      where:    { id: user.id },
      select:   ['id', 'firstName', 'lastName', 'username', 'phoneNumber'],
      populate: { driverProfile: { select: ['id', 'verificationStatus'] } },
    });

    if (!fullUser) {
      strapi.log?.info(`[lifecycle:update] Could not fetch user ${user.id} — aborting`);
      return;
    }

    // Double-check the DB record is now approved (guards against race conditions)
    if (fullUser.driverProfile?.verificationStatus !== 'approved') {
      strapi.log?.info(`[lifecycle:update] User ${user.id} driverProfile not yet approved in DB — skipping SMS`);
      return;
    }

    // Resolve phone — prefer username if it looks like a phone number, else phoneNumber field
    const isPhoneNumber = (str: string): boolean => {
      if (!str) return false;
      const digits = str.replace(/[\s\-().+]/g, '');
      return /^\d{7,15}$/.test(digits);
    };
    const phone: string | null = isPhoneNumber(fullUser.username || '')
      ? fullUser.username
      : (fullUser.phoneNumber || null);

    if (!phone) {
      strapi.log?.info(`[lifecycle:update] No phone number for user ${user.id} — skipping SMS`);
      return;
    }

    // Build and send the approval message
    const firstName = fullUser.firstName?.trim() || '';
    const lastName  = fullUser.lastName?.trim()  || '';
    const name      = [firstName, lastName].filter(Boolean).join(' ') || 'driver';

    const message =
      `Dear ${name}, your Okrarides account has been approved, ` +
      `you can now receive orders, open the app and start earning now!`;

    SendSmsNotification(phone, message);
    strapi.log?.info(`[lifecycle:update] Approval SMS sent to driver ${user.id} (${phone})`);

  } catch (error) {
    console.error(`❌ Error in handleUserUpdate for user ${user?.id}:`, error);
  }
}
export default {
  async afterCreate(event: any) {
    console.log('✅ afterCreate lifecycle triggered');
    const { result: user } = event;
    
    console.log('User data received:', {
      id: user?.id,
      documentId: user?.documentId,
      email: user?.email,
      phoneNumber: user?.phoneNumber,
      referredBy: user?.referredBy
    });
    
    if (!user?.id) {
      console.error('User ID is missing in afterCreate');
      return;
    }
    
    try {
      await handleUserCreation(strapi, user);
    } catch (error) {
      console.error('Error in afterCreate:', error);
    }
  },
  async afterUpdate(event: any) {
    console.log('✅ afterUpdate lifecycle triggered');
    const { result: user, params } = event; // ← CHANGE 3: destructure params
    
    if (!user?.id) {
      console.error('User ID is missing in afterUpdate');
      return;
    }
    
    try {
      await handleUserUpdate(strapi, user, params); // ← CHANGE 3: call handleUserUpdate
    } catch (error) {
      console.error('Error in afterUpdate:', error);
    }
  }
};
//okrarides\backend\src\api\otp-verification\content-types\otp-verification\lifecycles.ts
import { SendSmsNotification, SendEmailNotification } from "../../../../services/messages"

interface OTPVerification {
  id: number
  phoneNumber?: string
  email?: string
  purpose: string
  otp?: string
  expiresAt?: Date
}

const generateOTP = (): number => {
  const length = 6
  const chars = '0123456789'
  let otp = ''

  for (let i = 0; i < length; i++) {
    const randomIndex = Math.floor(Math.random() * chars.length)
    otp += chars[randomIndex]
  }

  const otpNum = parseInt(otp)
  if (otpNum.toString().length !== 6) return generateOTP()
  return otpNum
}

const returnNineDigitNumber = (phoneNumber: string): string => {
  return phoneNumber.replace(/\D/g, '').slice(-9)
}

export default {
  async afterCreate(event: any) {
      const { result } = event as { result: OTPVerification }

      const { id, phoneNumber, email, purpose } = result

      // Generate OTP
      const otp = generateOTP()

      // 10-minute expiry
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000)

      // Update record with new OTP + expiry timestamp
      await strapi.db.query('api::otp-verification.otp-verification').update({
        where: { id },
        data: {
          otp: otp.toString(),
          expiresAt,
        },
      })


      // Format message
      const message = `Your Okrarides ${purpose.replace('_', ' ')} OTP is: ${otp}`

      // --- SEND SMS ---
      if (phoneNumber) {
        try {
          SendSmsNotification(phoneNumber, message)
        } catch (err) {
          strapi.log.error("Failed to send OTP SMS:", err)
        }
      }

      // --- SEND EMAIL ---
      if (email) {
        try {
          SendEmailNotification(email, message)
        } catch (err) {
          strapi.log.error("Failed to send OTP Email:", err)
        }
      }

      if (!phoneNumber && !email) {
        strapi.log.warn("OTP created but no phoneNumber or email was provided")
      }
    }
}
//okrarides\backend\src\api\otp-verification\content-types\otp-verification\schema.json
{
  "kind": "collectionType",
  "collectionName": "otp_verifications",
  "info": {
    "singularName": "otp-verification",
    "pluralName": "otp-verifications",
    "displayName": "OTP Verification",
    "name": "otpVerification"
  },
  "options": {
    "draftAndPublish": false
  },
  "pluginOptions": {
    "content-manager": {
      "visible": true
    },
    "content-type-builder": {
      "visible": true
    }
  },
  "attributes": {
    "phoneNumber": {
      "type": "string",
      "required": false,
      "unique": true
    },
    "email": {
      "type": "email",
      "unique": true
    },
    "otp": {
      "type": "string",
      "private": true,
      "required": false
    },
    "purpose": {
      "type": "enumeration",
      "required": true,
      "enum": [
        "registration",
        "phone_verification",
        "password_reset",
        "login"
      ]
    },
    "expiresAt": {
      "type": "datetime",
      "required": false
    },
    "verified": {
      "type": "boolean",
      "default": false
    },
    "verifiedAt": {
      "type": "datetime"
    },
    "attempts": {
      "type": "integer",
      "default": 0
    },
    "maxAttempts": {
      "type": "integer",
      "default": 3
    },
    "ipAddress": {
      "type": "string"
    }
  }
}
// PATH: Okra/Okrarides/backend/src/api/device/controllers/device.ts
//
// Only updateUserCurrentLocation has changed vs the original:
//   • Uses mapProviderService.reverseGeocode() instead of googleMapService directly
//   • All other methods are unchanged from the original file

import { factories } from '@strapi/strapi';
import RideBookingService from '../../../services/rideBookingService';
import socketService from '../../../services/socketService';
import DeliveryBookingService from '../../../services/deliveryBookingService';

export default factories.createCoreController('api::device.device', ({ strapi }) => ({
  // ========================
  // DEFAULT CRUD OPERATIONS  (unchanged)
  // ========================

  async find(ctx) {
    try {
      const sanitizedQuery = await this.sanitizeQuery(ctx);
      const { results, pagination } = await strapi.service('api::device.device').find(sanitizedQuery);
      const sanitizedResults = await this.sanitizeOutput(results, ctx);
      return this.transformResponse(sanitizedResults, { pagination });
    } catch (error) {
      console.error('Error finding devices:', error);
      ctx.internalServerError('Failed to fetch devices');
    }
  },

  async findOne(ctx) {
    try {
      const { id } = ctx.params;
      const sanitizedQuery = await this.sanitizeQuery(ctx);
      const entity = await strapi.service('api::device.device').findOne(id, sanitizedQuery);
      if (!entity) return ctx.notFound('Device not found');
      const sanitizedEntity = await this.sanitizeOutput(entity, ctx);
      return this.transformResponse(sanitizedEntity);
    } catch (error) {
      console.error('Error finding device:', error);
      ctx.internalServerError('Failed to fetch device');
    }
  },

  async create(ctx) {
    try {
      const sanitizedInput = await this.sanitizeInput(ctx.request.body, ctx);
      const entity = await strapi.service('api::device.device').create({ data: sanitizedInput });
      const sanitizedEntity = await this.sanitizeOutput(entity, ctx);
      return this.transformResponse(sanitizedEntity);
    } catch (error) {
      console.error('Error creating device:', error);
      ctx.internalServerError('Failed to create device');
    }
  },

  async update(ctx) {
    try {
      const { id } = ctx.params;
      const sanitizedInput = await this.sanitizeInput(ctx.request.body, ctx);
      const existingDevice = await strapi.service('api::device.device').findOne(id);
      if (!existingDevice) return ctx.notFound('Device not found');
      const entity = await strapi.service('api::device.device').update(id, { data: sanitizedInput });
      const sanitizedEntity = await this.sanitizeOutput(entity, ctx);
      return this.transformResponse(sanitizedEntity);
    } catch (error) {
      console.error('Error updating device:', error);
      ctx.internalServerError('Failed to update device');
    }
  },

  async delete(ctx) {
    try {
      const { id } = ctx.params;
      const existingDevice = await strapi.service('api::device.device').findOne(id);
      if (!existingDevice) return ctx.notFound('Device not found');
      const entity = await strapi.service('api::device.device').delete(id);
      const sanitizedEntity = await this.sanitizeOutput(entity, ctx);
      return this.transformResponse(sanitizedEntity);
    } catch (error) {
      console.error('Error deleting device:', error);
      ctx.internalServerError('Failed to delete device');
    }
  },

  // ========================
  // CUSTOM OPERATIONS
  // ========================

  async registerDevices(ctx) {
    const { userId, devices } = ctx.request.body;
    if (!Array.isArray(devices)) return ctx.badRequest('Devices array is required');

    const user = await strapi.entityService.findOne('plugin::users-permissions.user', userId);
    if (!user) return ctx.notFound('User not found');

    const registeredDevices = [];

    for (const device of devices) {
      const { deviceId, notificationToken, deviceInfo, frontendName } = device;
      const existing = await strapi.entityService.findMany('api::device.device', {
        filters: { deviceId },
        limit: 1,
      });

      const baseDeviceInfo = {
        ...(deviceInfo || {}),
        frontendName,
        lastSeen: new Date().toISOString(),
        active: true,
        updatedAt: new Date().toISOString(),
      };

      if (existing.length) {
        const updated = await strapi.entityService.update('api::device.device', existing[0].id, {
          data: {
            notificationToken,
            deviceInfo: { ...((existing[0].deviceInfo as Record<string, any>) || {}), ...baseDeviceInfo },
            user: userId,
          },
        });
        await strapi.db.query('plugin::users-permissions.user').update({
          where: { id: userId },
          data: { activeDevice: existing[0].id, devices: { connect: [existing[0].id] } },
        });
        registeredDevices.push(updated);
      } else {
        const created = await strapi.entityService.create('api::device.device', {
          data: {
            deviceId,
            notificationToken,
            deviceInfo: { ...baseDeviceInfo, registeredAt: new Date().toISOString() },
            user: userId,
          },
        });
        await strapi.db.query('plugin::users-permissions.user').update({
          where: { id: userId },
          data: { devices: { connect: [created.id] }, activeDevice: created.id },
        });
        registeredDevices.push(created);
      }
    }

    ctx.send({ success: true, deviceCount: registeredDevices.length, devices: registeredDevices });
  },

  // ─── UPDATED: uses mapProviderService for priority-based geocoding ─────────
  async updateUserCurrentLocation(ctx) {
    try {
      const { deviceId, location } = ctx.request.body;
      if (!deviceId) return ctx.badRequest('Device ID is required');
      if (!location || typeof location !== 'object') return ctx.badRequest('Location object is required');
      if (!location.latitude || !location.longitude)
        return ctx.badRequest('Location must include latitude and longitude');

      const device = await strapi.db.query('api::device.device').findOne({
        where: { deviceId },
        populate: ['user'],
      });

      if (!device) return ctx.notFound('Device not found');
      if (!device.user) return ctx.badRequest('Device is not associated with a user');

      let locationDetails: any = {
        latitude: location.latitude,
        longitude: location.longitude,
        ...(location.accuracy !== undefined && { accuracy: location.accuracy }),
        ...(location.altitude !== undefined && { altitude: location.altitude }),
        ...(location.altitudeAccuracy !== undefined && { altitudeAccuracy: location.altitudeAccuracy }),
        ...(location.heading !== undefined && { heading: location.heading }),
        ...(location.speed !== undefined && { speed: location.speed }),
        timestamp: location.timestamp
          ? new Date(location.timestamp).toISOString()
          : new Date().toISOString(),
      };

      // ── Priority-based geocoding (Yandex → Google → local) ───────────────
      // try { // for now, we are not going to reverse geo code on each location update, we will do so on demand
      //   const geocodingData = await reverseGeocode(location.latitude, location.longitude);

      //   if (geocodingData) {
      //     locationDetails = {
      //       ...locationDetails,
      //       name: geocodingData.name,
      //       address: geocodingData.address,
      //       placeId: geocodingData.placeId,
      //       city: geocodingData.city,
      //       country: geocodingData.country,
      //       postalCode: geocodingData.postalCode,
      //       state: geocodingData.state,
      //       streetAddress: geocodingData.streetAddress,
      //       streetNumber: geocodingData.streetNumber,
      //     };
      //   } else {
      //     console.warn('[device controller] No geocoding result from any provider');
      //   }
      // } catch (geocodingError) {
      //   console.error('[device controller] Geocoding error (non-fatal):', geocodingError);
      // }

      // Update user's current location
      const updatedUser = await strapi.db.query('plugin::users-permissions.user').update({
        where: { id: device.user.id },
        data: { currentLocation: locationDetails },
      });

      // Update device lastSeen + lastLocation
      const user = await strapi.db.query('plugin::users-permissions.user').findOne({
        where: { id: device.user.id },
        populate: ['activeDevice'],
      });

      await strapi.db.query('api::device.device').update({
        where: { id: user?.activeDevice?.id || device.id },
        data: {
          deviceInfo: {
            ...(device.deviceInfo || {}),
            lastSeen: new Date().toISOString(),
            lastLocation: {
              latitude: location.latitude,
              longitude: location.longitude,
              timestamp: locationDetails.timestamp,
            },
          },
        },
      });

      ctx.send({
        success: true,
        message: 'User location updated successfully',
        userId: device.user.id,
        location: updatedUser.currentLocation,
      });
    } catch (error) {
      console.error('Error updating user location:', error);
      ctx.internalServerError('Failed to update user location');
    }
  },

  // ─── All remaining methods unchanged from original ────────────────────────

  async updateDevice(ctx) {
    const { userId, deviceId } = ctx.params;
    const updateData = ctx.request.body;
    try {
      const device = await strapi.db.query('api::device.device').findOne({
        where: { deviceId },
        populate: ['user'],
      });
      if (!device) return ctx.notFound('Device not found');
      if (device.user.id !== parseInt(userId)) return ctx.forbidden('Device does not belong to this user');

      const user = await strapi.db.query('plugin::users-permissions.user').findOne({
        where: { id: device.user.id },
        populate: ['activeDevice'],
      });

      const updatedDevice = await strapi.db.query('api::device.device').update({
        where: { id: user?.activeDevice?.id || device.id },
        data: {
          notificationToken: updateData.notificationToken || device.notificationToken,
          deviceInfo: {
            ...(device.deviceInfo || {}),
            ...(updateData.deviceInfo || {}),
            lastSeen: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        },
      });

      ctx.send({ success: true, message: 'Device updated successfully', device: updatedDevice });
    } catch (error) {
      console.error('Error updating device:', error);
      ctx.internalServerError('Failed to update device');
    }
  },

  async getUserDevices(ctx) {
    const { userId } = ctx.params;
    try {
      const user = await strapi.db.query('plugin::users-permissions.user').findOne({ where: { id: userId } });
      if (!user) return ctx.notFound('User not found');
      const devices = await strapi.db.query('api::device.device').findMany({ where: { user: userId } });
      ctx.send({ success: true, devices: devices || [] });
    } catch (error) {
      console.error('Error getting user devices:', error);
      ctx.internalServerError('Failed to get devices');
    }
  },

  async removeDevice(ctx) {
    const { userId, deviceId } = ctx.params;
    try {
      const device = await strapi.db.query('api::device.device').findOne({ where: { deviceId }, populate: ['user'] });
      if (!device) return ctx.notFound('Device not found');
      if (device.user.id !== parseInt(userId)) return ctx.forbidden('Device does not belong to this user');
      await strapi.db.query('api::device.device').delete({ where: { id: device.id } });
      ctx.send({ success: true, message: 'Device removed successfully' });
    } catch (error) {
      console.error('Error removing device:', error);
      ctx.internalServerError('Failed to remove device');
    }
  },

  async checkDevicePermissions(ctx) {
    const { deviceId } = ctx.params;
    try {
      const device = await strapi.db.query('api::device.device').findOne({ where: { deviceId } });
      if (!device) return ctx.notFound('Device not found');
      const hasPermissions = !!(
        device.deviceInfo?.permissions && Object.keys(device.deviceInfo.permissions).length > 0
      );
      ctx.send({ permissions: device?.deviceInfo?.permissions, success: true, hasPermissions, deviceId });
    } catch (error) {
      console.error('Error checking device permissions:', error);
      ctx.internalServerError('Failed to check device permissions');
    }
  },

  async count(ctx) {
    try {
      const sanitizedQuery = await this.sanitizeQuery(ctx);
      const count = await strapi.service('api::device.device').count(sanitizedQuery);
      return { data: { count, timestamp: new Date().toISOString() } };
    } catch (error) {
      console.error('Error counting devices:', error);
      ctx.internalServerError('Failed to count devices');
    }
  },

  async bulkCreate(ctx) {
    try {
      const { devices } = ctx.request.body;
      if (!Array.isArray(devices) || devices.length === 0)
        return ctx.badRequest('Devices array is required and cannot be empty');
      const createdDevices = [];
      for (const deviceData of devices) {
        const sanitizedInput = await this.sanitizeInput(deviceData, ctx);
        const entity = await strapi.service('api::device.device').create({ data: sanitizedInput });
        createdDevices.push(entity);
      }
      const sanitizedResults = await this.sanitizeOutput(createdDevices, ctx);
      return this.transformResponse(sanitizedResults, {
        message: `Successfully created ${createdDevices.length} devices`,
      });
    } catch (error) {
      console.error('Error in bulk create:', error);
      ctx.internalServerError('Failed to bulk create devices');
    }
  },

  async bulkDelete(ctx) {
    try {
      const { ids } = ctx.request.body;
      if (!Array.isArray(ids) || ids.length === 0)
        return ctx.badRequest('Device IDs array is required and cannot be empty');
      const deletedDevices = [];
      for (const id of ids) {
        const entity = await strapi.service('api::device.device').delete(id);
        if (entity) deletedDevices.push(entity);
      }
      const sanitizedResults = await this.sanitizeOutput(deletedDevices, ctx);
      return this.transformResponse(sanitizedResults, {
        message: `Successfully deleted ${deletedDevices.length} devices`,
      });
    } catch (error) {
      console.error('Error in bulk delete:', error);
      ctx.internalServerError('Failed to bulk delete devices');
    }
  },

  async search(ctx) {
    try {
      const { query, field = 'deviceId' } = ctx.query as { query: string; field?: string };
      if (!query) return ctx.badRequest('Search query is required');
      const sanitizedQuery = await this.sanitizeQuery(ctx);
      const { results, pagination } = await strapi.service('api::device.device').find({
        ...sanitizedQuery,
        filters: { [field as string]: { $contains: query } },
      });
      const sanitizedResults = await this.sanitizeOutput(results, ctx);
      return this.transformResponse(sanitizedResults, {
        pagination,
        searchInfo: { query, field, count: results.length },
      });
    } catch (error) {
      console.error('Error searching devices:', error);
      ctx.internalServerError('Failed to search devices');
    }
  },

  async getActiveRideByDevice(ctx) {
    try {
      const { deviceId } = ctx.params;
      if (!deviceId) return ctx.badRequest('Device ID is required');

      const device = await strapi.db.query('api::device.device').findOne({
        where: { deviceId },
        populate: {
          user: {
            populate: {
              riderProfile: { populate: true },
              driverProfile: { populate: { assignedVehicle: true } },
              profileActivityStatus: true,
            },
          },
        },
      });

      if (!device) return ctx.notFound('Device not found');
      if (!device.user) return ctx.badRequest('Device is not associated with a user');

      const user = device.user;
      const userId = user.id;
      const riderActiveStatuses = ['pending', 'accepted', 'arrived', 'passenger_onboard'];
      const excludedDriverStatuses = ['completed', 'cancelled', 'no_drivers_available'];

      if (user.riderProfile) {
        const riderActiveRide = await strapi.db.query('api::ride.ride').findOne({
          where: {
            rider: { id: { $eq: userId }, riderProfile: { isActive: { $eq: true }, blocked: { $eq: false } } },
            rideStatus: { $in: riderActiveStatuses },
          },
          populate: {
            rider: { populate: { riderProfile: true } },
            driver: { populate: { driverProfile: { populate: { assignedVehicle: true } } } },
            vehicle: true, rideClass: true, taxiType: true, pickupStation: true, dropoffStation: true,
          },
          orderBy: { createdAt: 'desc' },
        });

        if (riderActiveRide) {
          return ctx.send({ success: true, data: riderActiveRide, userRole: 'rider', message: 'Active ride found as rider' });
        }
      }

      if (user.driverProfile) {
        const driverActiveRide = await strapi.db.query('api::ride.ride').findOne({
          where: {
            driver: { id: { $eq: userId }, driverProfile: { isActive: { $eq: true }, blocked: { $eq: false }, verificationStatus: { $eq: 'approved' } } },
            rideStatus: { $notIn: excludedDriverStatuses },
          },
          populate: {
            rider: { populate: { riderProfile: true } },
            driver: { populate: { driverProfile: { populate: { assignedVehicle: true, taxiDriver: true, busDriver: true, motorbikeRider: true, currentSubscription: true } } } },
            vehicle: true, rideClass: true, taxiType: true, pickupStation: true, dropoffStation: true,
          },
          orderBy: { createdAt: 'desc' },
        });

        if (driverActiveRide) {
          return ctx.send({ success: true, data: driverActiveRide, userRole: 'driver', message: 'Active ride found as driver' });
        }
      }

      return ctx.send({ success: true, data: null, userRole: null, message: 'No active rides' });
    } catch (error) {
      strapi.log.error('Get active ride by device error:', error);
      return ctx.internalServerError('Failed to get active ride');
    }
  },

  async getPendingRideByDevice(ctx) {
    const { deviceId } = ctx.params;
    if (!deviceId) return ctx.badRequest('Device ID is required');

    try {
      const device = await strapi.db.query('api::device.device').findOne({
        where: { deviceId },
        populate: ['user'],
      });
      if (!device) return ctx.notFound('Device not found');
      const user = device.user;
      if (!user) return ctx.badRequest('Device not associated with a user');

      const rides = await strapi.db.query('api::ride.ride').findMany({
        where: { rideStatus: 'pending', requestedDriverAccounts: { id: user.id } },
        populate: { rider: { select: ['id', 'username', 'firstName', 'lastName', 'phoneNumber'] } },
        orderBy: { createdAt: 'desc' },
      });

      if (!rides.length) return ctx.send({ success: true, data: [], message: 'No pending ride requests' });

      const enrichedRides = rides.map((ride) => ({
        rideId: ride.id, rideCode: ride.rideCode, rideStatus: ride.rideStatus,
        requestedAt: ride.requestedAt, distance: ride.estimatedDistance, estimatedFare: ride.totalFare,
        rider: ride.rider ? {
          id: ride.rider.id,
          name: ride.rider.firstName && ride.rider.lastName
            ? `${ride.rider.firstName} ${ride.rider.lastName}`
            : ride.rider.username || 'Rider',
          phoneNumber: ride.rider.phoneNumber,
          profilePicture: ride.rider.profilePicture,
        } : null,
        pickupLocation: ride.pickupLocation,
        dropoffLocation: ride.dropoffLocation,
      }));

      ctx.send({ success: true, data: enrichedRides, message: `Found ${enrichedRides.length} pending ride(s)` });
    } catch (error) {
      strapi.log.error('Error fetching pending ride by device:', error);
      ctx.internalServerError('Failed to fetch pending ride');
    }
  },
async getPendingDeliveryByDevice(ctx) {
  const { deviceId } = ctx.params;
  if (!deviceId) return ctx.badRequest('Device ID is required');

  try {
    const device = await strapi.db.query('api::device.device').findOne({
      where: { deviceId },
      populate: ['user'],
    });
    if (!device)       return ctx.notFound('Device not found');
    if (!device.user)  return ctx.badRequest('Device not associated with a user');

    const userId = device.user.id;

    const deliveries = await strapi.db.query('api::delivery.delivery').findMany({
      where: {
        rideStatus: 'pending',
        requestedDriverAccounts: { id: userId },
      },
      populate: {
        sender: { select: ['id', 'username', 'firstName', 'lastName', 'phoneNumber'] },
        package: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!deliveries.length) {
      return ctx.send({ success: true, data: [], message: 'No pending delivery requests' });
    }

    const enriched = deliveries.map((delivery) => ({
      deliveryId:    delivery.id,
      rideCode:      delivery.rideCode,
      rideStatus:    delivery.rideStatus,
      requestedAt:   delivery.requestedAt,
      distance:      delivery.estimatedDistance,
      estimatedFare: delivery.totalFare,
      sender: delivery.sender
        ? {
            id:   delivery.sender.id,
            name: delivery.sender.firstName && delivery.sender.lastName
              ? `${delivery.sender.firstName} ${delivery.sender.lastName}`
              : delivery.sender.username || 'Sender',
            phoneNumber: delivery.sender.phoneNumber,
          }
        : null,
      pickupLocation:  delivery.pickupLocation,
      dropoffLocation: delivery.dropoffLocation,
      package: delivery.package
        ? {
            packageType:  delivery.package.packageType,
            description:  delivery.package.description,
            weight:       delivery.package.weight,
            fragile:      delivery.package.fragile,
            recipientName: delivery.package.recipient?.name,
          }
        : null,
    }));

    return ctx.send({
      success: true,
      data: enriched,
      message: `Found ${enriched.length} pending delivery request(s)`,
    });
  } catch (error) {
    strapi.log.error('Error fetching pending delivery by device:', error);
    return ctx.internalServerError('Failed to fetch pending delivery');
  }
},
  async acceptRideByDevice(ctx) {
    try {
      const { deviceId } = ctx.params;
      if (!deviceId) return ctx.badRequest('Device ID is required');

      const device = await strapi.db.query('api::device.device').findOne({
        where: { deviceId },
        populate: { user: { populate: { driverProfile: { populate: { assignedVehicle: true, currentSubscription: true } } } } },
      });

      if (!device) return ctx.notFound('Device not found');
      if (!device.user) return ctx.badRequest('Device is not associated with a user');

      const user = device.user;
      const driverId = user.id;
      if (!user.driverProfile) return ctx.badRequest('User does not have a driver profile');

      const eligibilityCheck = await RideBookingService.canDriverAcceptRides(driverId);
      if (!eligibilityCheck.canAccept) return ctx.forbidden(eligibilityCheck.reason);

      const pendingRides = await strapi.db.query('api::ride.ride').findMany({
        where: { rideStatus: 'pending' },
        populate: ['rider', 'driver'],
        orderBy: { createdAt: 'desc' },
        limit: 50,
      });

      const ride = pendingRides.find((r) => {
        const requestedDrivers = r.requestedDrivers || [];
        return requestedDrivers.some((rd) => rd.driverId === driverId);
      });

      if (!ride) return ctx.notFound('No pending ride request found for this driver');

      const currentRide = await strapi.db.query('api::ride.ride').findOne({
        where: { id: ride.id },
        populate: ['rider', 'driver'],
      });

      if (!currentRide || currentRide.rideStatus !== 'pending') return ctx.badRequest('Ride is no longer available');

      const updatedRide = await strapi.db.query('api::ride.ride').update({
        where: { id: currentRide.id },
        data: {
          rideStatus: 'accepted', driver: driverId,
          vehicle: user.driverProfile.assignedVehicle?.id || null,
          acceptedAt: new Date(),
        },
        populate: {
          rider: { populate: { riderProfile: true } },
          driver: { populate: { driverProfile: { populate: { assignedVehicle: true } } } },
          vehicle: true, rideClass: true, taxiType: true, pickupStation: true, dropoffStation: true,
        },
      });

      socketService.emit('ride:accepted', {
        rideId: updatedRide.id, driverId, riderId: currentRide.rider?.id,
        driver: {
          id: user.id, firstName: user.firstName, lastName: user.lastName,
          phoneNumber: user.phoneNumber, profilePicture: user.profilePicture,
          driverProfile: {
            averageRating: user.driverProfile.averageRating,
            totalRatings: user.driverProfile.totalRatings || 0,
            completedRides: user.driverProfile.completedRides || 0,
          },
        },
        vehicle: user.driverProfile.assignedVehicle ? {
          id: user.driverProfile.assignedVehicle.id,
          numberPlate: user.driverProfile.assignedVehicle.numberPlate,
          make: user.driverProfile.assignedVehicle.make,
          model: user.driverProfile.assignedVehicle.model,
          color: user.driverProfile.assignedVehicle.color,
        } : null,
        eta: 180, distance: 1.5,
      });

      await strapi.db.query('plugin::users-permissions.user').update({
        where: { id: driverId },
        data: { driverProfile: { id: user.driverProfile.id, isAvailable: false, currentRide: currentRide.id } },
      });

      const requestedDrivers = currentRide.requestedDrivers || [];
      const otherDriverIds = requestedDrivers.filter((rd) => rd.driverId !== driverId).map((rd) => rd.driverId);
      if (otherDriverIds.length > 0) socketService.emit('ride:taken', { rideId: currentRide.id, driverIds: otherDriverIds });

      return ctx.send({ success: true, data: updatedRide, message: 'Ride accepted successfully' });
    } catch (error) {
      strapi.log.error('Accept ride by device error:', error);
      return ctx.internalServerError('Failed to accept ride');
    }
  },
  async acceptDeliveryByDevice(ctx) {
  try {
    const { deviceId } = ctx.params;
    if (!deviceId) return ctx.badRequest('Device ID is required');

    // ── 1. Resolve device → user with both profiles ───────────────────────
    const device = await strapi.db.query('api::device.device').findOne({
      where: { deviceId },
      populate: {
        user: {
          populate: {
            // deliveryProfile holds availability, sub-profile vehicles, etc.
            deliveryProfile: {
              populate: {
                taxi:       { populate: { vehicle: true } },
                motorbike:  { populate: { vehicle: true } },
                motorcycle: { populate: { vehicle: true } },
                truck:      { populate: { vehicle: true } },
              },
            },
            // driverProfile still needed for float/subscription eligibility check
            driverProfile: {
              populate: { currentSubscription: true },
            },
            profilePicture:{
              populate: true
            }
          },
        },
      },
    });

    if (!device)      return ctx.notFound('Device not found');
    if (!device.user) return ctx.badRequest('Device is not associated with a user');

    const user       = device.user;
    const delivererId = user.id;

    if (!user.deliveryProfile) {
      return ctx.badRequest('User does not have a delivery profile');
    }
    if (!user.driverProfile) {
      return ctx.badRequest('User does not have a driver profile — delivery drivers require a driver profile for eligibility');
    }

    const dp = user.deliveryProfile; // shorthand

    // ── 2. Eligibility check (float / subscription) — same service as rides ─
    const eligibilityCheck = await DeliveryBookingService.canDriverAcceptDeliveries(delivererId);
    if (!eligibilityCheck.canAccept) {
      return ctx.forbidden(eligibilityCheck.reason);
    }

    // ── 3. Resolve the vehicle from the active delivery sub-profile ──────────
    //  activeVehicleType: 'taxi' | 'motorbike' | 'motorcycle' | 'truck' | 'none'
    const activeVehicleType = dp.activeVehicleType || 'none';
    const activeSubProfile  = activeVehicleType !== 'none' ? dp[activeVehicleType] : null;
    const vehicleId         = activeSubProfile?.vehicle?.id ?? activeSubProfile?.vehicle ?? null;

    if (!activeSubProfile || !activeSubProfile.isActive) {
      return ctx.badRequest(
        `No active delivery sub-profile found. Please set an active vehicle type (taxi / motorbike / motorcycle / truck).`,
      );
    }

    // ── 4. Find the pending delivery this driver was requested for ───────────
    //  We scan recent pending deliveries and find one where requestedDrivers
    //  contains this delivererId — same pattern as ride acceptance.
    const pendingDeliveries = await strapi.db.query('api::delivery.delivery').findMany({
      where: { rideStatus: 'pending' },
      populate: ['sender', 'deliverer', 'package'],
      orderBy: { createdAt: 'desc' },
      limit: 50,
    });

    const delivery = pendingDeliveries.find((d) => {
      const requestedDrivers = d.requestedDrivers || [];
      return requestedDrivers.some((rd: any) => rd.driverId === delivererId);
    });

    if (!delivery) {
      return ctx.notFound('No pending delivery request found for this driver');
    }

    // ── 5. Re-fetch with a fresh status check ────────────────────────────────
    const fresh = await strapi.db.query('api::delivery.delivery').findOne({
      where: { id: delivery.id },
      populate: ['sender', 'deliverer', 'package'],
    });

    if (!fresh || fresh.rideStatus !== 'pending') {
      return ctx.badRequest('Delivery is no longer available');
    }

    // ── 6. Accept the delivery ────────────────────────────────────────────────
    const updatedDelivery = await strapi.db.query('api::delivery.delivery').update({
      where: { id: fresh.id },
      data: {
        rideStatus: 'accepted',
        deliverer:  delivererId,
        vehicle:    vehicleId,
        acceptedAt: new Date(),
      },
      populate: {
        sender: {
          select: ['id', 'firstName', 'lastName', 'phoneNumber'],
          populate: {
            profilePicture: true
          }
        },
        deliverer: {
          populate: {
            deliveryProfile: true,
            driverProfile:   { populate: { assignedVehicle: true } },
          },
        },
        vehicle:  true,
        package:  true,
      },
    });

    // ── 7. Emit socket event to sender's device ───────────────────────────────
    socketService.emit('delivery:accepted', {
      deliveryId:  updatedDelivery.id,
      delivererId,
      senderId:    fresh.sender?.id,
      deliverer: {
        id:           user.id,
        firstName:    user.firstName,
        lastName:     user.lastName,
        phoneNumber:  user.phoneNumber,
        profilePicture: user.profilePicture,
        deliveryProfile: {
          averageRating:       dp.averageRating       || 0,
          completedDeliveries: dp.completedDeliveries || 0,
          activeVehicleType,
        },
      },
      vehicle: vehicleId
        ? {
            id:          activeSubProfile.vehicle?.id,
            numberPlate: activeSubProfile.vehicle?.numberPlate,
            make:        activeSubProfile.vehicle?.make,
            model:       activeSubProfile.vehicle?.model,
            color:       activeSubProfile.vehicle?.color,
          }
        : null,
      eta:      180,
      distance: 1.5,
    });

    // ── 8. Mark deliverer as unavailable / on a delivery ─────────────────────
    await strapi.db.query('delivery-profiles.delivery-profile').update({
      where: { id: dp.id },
      data: {
        isAvailable:     false,
        isEnroute:       false,
        currentDelivery: fresh.id,
      },
    });

    // ── 9. Notify other requested drivers that the delivery was taken ─────────
    const requestedDrivers = fresh.requestedDrivers || [];
    const otherDriverIds   = requestedDrivers
      .filter((rd: any) => rd.driverId !== delivererId)
      .map((rd: any) => rd.driverId);

    if (otherDriverIds.length > 0) {
      socketService.emit('delivery:taken', {
        deliveryId: fresh.id,
        driverIds:  otherDriverIds,
      });
    }

    strapi.log.info(`Delivery ${fresh.id} accepted by deliverer ${delivererId}`);

    return ctx.send({
      success: true,
      data:    updatedDelivery,
      message: 'Delivery accepted successfully',
    });
  } catch (error) {
    strapi.log.error('Accept delivery by device error:', error);
    return ctx.internalServerError('Failed to accept delivery');
  }
},
}));

// src/api/device/routes/custom-routes.ts

export default {
  routes: [
    // ─── 1. Literal sub-paths (must come before /:id) ───────────────────────
    {
      method: 'POST',
      path: '/devices/register',
      handler: 'device.registerDevices',
      config: { policies: [], middlewares: [] },
    },
    {
      method: 'POST',
      path: '/devices/updatecurrentloc',
      handler: 'device.updateUserCurrentLocation',
      config: { policies: [], middlewares: [] },
    },

    // ─── 2. Literal prefix + single param ───────────────────────────────────
    {
      method: 'GET',
      path: '/devices/activeride/:deviceId',
      handler: 'device.getActiveRideByDevice',
      config: { policies: [], middlewares: [] },
    },
    {
      method: 'POST',
      path: '/devices/acceptride/:deviceId',
      handler: 'device.acceptRideByDevice',
      config: { policies: [], middlewares: [] },
    },
    {
      method: 'POST',
      path: '/devices/acceptdelivery/:deviceId',
      handler: 'device.acceptDeliveryByDevice',
      config: { policies: [], middlewares: [] },
    },

    {
      method: 'GET',
      path: '/devices/user/:userId',
      handler: 'device.getUserDevices',
      config: { policies: [], middlewares: [] },
    },
    
    {
      method: 'GET',
      path: '/devices/pending-ride/:deviceId',
      handler: 'device.getPendingRideByDevice',
      config: { auth: false, policies: [], middlewares: [] },
    },
    {
      method: 'GET',
      path: '/devices/pending-delivery/:deviceId',
      handler: 'device.getPendingDeliveryByDevice',
      config: { policies: [], middlewares: [] },
    },
    
    // ─── 3. Unrelated prefix (/device singular) ─────────────────────────────
    {
      method: 'GET',
      path: '/device/:deviceId/permissions',
      handler: 'device.checkDevicePermissions',
      config: { policies: [], middlewares: [] },
    },
    // ─── 6. Two generic params (:userId/:deviceId) ──────────────────────────
    {
      method: 'PUT',
      path: '/devices/:userId/:deviceId',
      handler: 'device.updateDevice',
      config: { policies: [], middlewares: [] },
    },
    {
      method: 'DELETE',
      path: '/devices/:userId/:deviceId',
      handler: 'device.removeDevice',
      config: { policies: [], middlewares: [] },
    },
  ],
};
sockets servers 
// device-socket-server/src/index.js (Complete)
// ==================== DEVICE SOCKET SERVER ====================
// This server allows ALL origins for native device connections
// and routes messages to the main socket server

const { createServer } = require("http");
const { Server } = require("socket.io");
const fs = require('fs');
const path = require('path');
const axios = require("axios");
const winston = require("winston");

// ==================== ENVIRONMENT CONFIGURATION ====================
const environment = process.env.NODE_ENV || 'local';
const MAIN_SOCKET_URL = process.env.MAIN_SOCKET_URL || 'http://localhost:3005';
const PORT = process.env.DEVICESPORT || 3008;
const LOG_FILE_MAX_SIZE = 100 * 1024 * 1024; // 100MB

// ==================== LOGGER SETUP ====================
const checkAndRotateLog = (filename) => {
  const filepath = path.join(__dirname, '..', 'logs', filename);
  try {
    const stats = fs.statSync(filepath);
    if (stats.size > LOG_FILE_MAX_SIZE) {
      fs.unlinkSync(filepath);
      console.error(`Rotated log file: ${filename}`);
    }
  } catch (error) {
    // File doesn't exist yet
  }
};

const logger = winston.createLogger({
  level: 'error',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      ),
      level: 'error'
    }),
    new winston.transports.File({
      filename: 'logs/device-error.log',
      level: 'error',
      maxsize: LOG_FILE_MAX_SIZE,
      maxFiles: 1
    })
  ]
});

checkAndRotateLog('device-error.log');
checkAndRotateLog('device-combined.log');


// ==================== HTTP & SOCKET.IO SERVER SETUP ====================
const httpServer = createServer();

// ALLOW ALL ORIGINS - Critical for native devices
const io = new Server(httpServer, {
  cors: {
    origin: "*", // Allow all origins
    methods: ["GET", "POST"],
    credentials: true
  },
  pingTimeout: 60000,
  pingInterval: 25000,
  transports: ['websocket', 'polling']
});

// ==================== DEVICE CONNECTION TRACKING ====================
const deviceConnections = new Map(); // deviceId -> { socketId, userId, userType, metadata }
const userDevices = new Map();       // userId (string) -> Set of deviceIds

// ==================== HELPER: Normalize userId to string ====================
// FIX: Always coerce userId to string so Map lookups are consistent
// regardless of whether the caller passes a number or a string.
function normalizeUserId(userId) {
  return String(userId);
}

// ==================== SOCKET.IO CLIENT TO MAIN SERVER ====================
const { io: ioClient } = require("socket.io-client");
let mainSocket = null;

function connectToMainServer() {
  mainSocket = ioClient(MAIN_SOCKET_URL, {
    autoConnect: true,
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionAttempts: 10,
    transports: ['websocket', 'polling']
  });

  mainSocket.on('connect', () => {
    console.log('✅ Device server connected to main socket server');
  });

  mainSocket.on('disconnect', (reason) => {
    logger.warn('❌ Device server disconnected from main socket server:', reason);
  });

  mainSocket.on('connect_error', (error) => {
    logger.error('❌ Connection error to main server:', error.message);
  });

  // Forward events from main server to devices
  setupMainServerEventForwarding();
}

// ==================== HELPER FUNCTION ====================
// FIX: Normalize userId on every lookup so string/number mismatches never
// silently drop events.
function forwardToUserDevices(userId, eventName, data) {
  const key = normalizeUserId(userId);
  const deviceIds = userDevices.get(key);
  if (!deviceIds || deviceIds.size === 0) {
    console.log(`No devices found for user ${key} for event ${eventName}`);
    return;
  }

  let sentCount = 0;
  deviceIds.forEach(deviceId => {
    const device = deviceConnections.get(deviceId);
    if (device) {
      const socket = io.sockets.sockets.get(device.socketId);
      if (socket) {
        socket.emit(eventName, data);
        sentCount++;
      }
    }
  });

  console.log(`📤 Forwarded '${eventName}' to ${sentCount} device(s) for user ${key}`);
}

function setupMainServerEventForwarding() {
  // ==================== RIDE EVENTS ====================
  
  mainSocket.on('ride:request:created', (data) => {
    const { riderId } = data;
    if (riderId) forwardToUserDevices(riderId, 'ride:request:created', data);
  });

  mainSocket.on('ride:request:new', (data) => {
    console.log('user devices', userDevices);
    const { driverId } = data;
    console.log('driverId', driverId);
    if (driverId) forwardToUserDevices(driverId, 'ride:request:new', data);
  });

  mainSocket.on('ride:request:received', (data) => {
    const { driverId } = data;
    if (driverId) forwardToUserDevices(driverId, 'ride:request:received', data);
  });

  mainSocket.on('ride:accepted', (data) => {
    const { riderId } = data;
    if (riderId) forwardToUserDevices(riderId, 'ride:accepted', data);
  });

  mainSocket.on('ride:taken', (data) => {
    const { driverId } = data;
    if (driverId) forwardToUserDevices(driverId, 'ride:taken', data);
  });

  mainSocket.on('ride:driver:arrived', (data) => {
    const { riderId, driverId } = data;
    if (riderId) forwardToUserDevices(riderId, 'ride:driver:arrived', data);
    if (driverId) forwardToUserDevices(driverId, 'ride:driver:arrived', data);
  });

  mainSocket.on('ride:trip:started', (data) => {
    console.log('ride:trip:started', data);
    const { riderId, driverId } = data;
    if (riderId) forwardToUserDevices(riderId, 'ride:trip:started', data);
    if (driverId) forwardToUserDevices(driverId, 'ride:trip:started', data);
  });

  mainSocket.on('ride:trip:completed', (data) => {
    const { riderId, driverId } = data;
    if (riderId) forwardToUserDevices(riderId, 'ride:trip:completed', data);
    if (driverId) forwardToUserDevices(driverId, 'ride:trip:completed', data);
  });

  mainSocket.on('ride:payment:requested', (data) => {
    console.log('ride:payment:requested', data);
    const { riderId, driverId } = data;
    if (riderId) forwardToUserDevices(riderId, 'ride:payment:requested', data);
    if (driverId) forwardToUserDevices(driverId, 'ride:payment:requested', data);
  });

  mainSocket.on('payment:received', (data) => {
    const { riderId, driverId } = data;
    if (riderId) forwardToUserDevices(riderId, 'payment:received', data);
    if (driverId) forwardToUserDevices(driverId, 'payment:received', data);
  });

  mainSocket.on('ride:cancelled', (data) => {
    const { riderId, driverId } = data;
    if (riderId) forwardToUserDevices(riderId, 'ride:cancelled', data);
    if (driverId) forwardToUserDevices(driverId, 'ride:cancelled', data);
  });

  // ==================== LOCATION EVENTS ====================

  mainSocket.on('driver:location:updated', (data) => {
    const { riderId } = data;
    if (riderId) forwardToUserDevices(riderId, 'driver:location:updated', data);
  });

  mainSocket.on('rider:location:updated', (data) => {
    const { driverId } = data;
    if (driverId) forwardToUserDevices(driverId, 'rider:location:updated', data);
  });

  mainSocket.on('device:location:request', (data) => {
    const { userId } = data;
    if (userId) forwardToUserDevices(userId, 'getCurrentLocation', data);
  });

  // ==================== DRIVER AVAILABILITY EVENTS ====================

  mainSocket.on('driver:online:success', (data) => {
    const { driverId } = data;
    if (driverId) forwardToUserDevices(driverId, 'driver:online:success', data);
  });

  mainSocket.on('driver:offline:success', (data) => {
    const { driverId } = data;
    if (driverId) forwardToUserDevices(driverId, 'driver:offline:success', data);
  });

  mainSocket.on('driver:forced:offline', (data) => {
    const { driverId } = data;
    if (driverId) forwardToUserDevices(driverId, 'driver:forced:offline', data);
  });

  // ==================== SUBSCRIPTION EVENTS ====================

  mainSocket.on('subscription:expiring:warning', (data) => {
    const { driverId } = data;
    if (driverId) forwardToUserDevices(driverId, 'subscription:expiring:warning', data);
  });

  mainSocket.on('subscription:expired', (data) => {
    const { driverId } = data;
    if (driverId) forwardToUserDevices(driverId, 'subscription:expired', data);
  });

  mainSocket.on('subscription:activated', (data) => {
    const { driverId } = data;
    if (driverId) forwardToUserDevices(driverId, 'subscription:activated', data);
  });

  // ==================== PAYMENT EVENTS ====================

  mainSocket.on('payment:success', (data) => {
    const { userId } = data;
    if (userId) forwardToUserDevices(userId, 'payment:success', data);
  });

  mainSocket.on('payment:failed', (data) => {
    const { userId } = data;
    if (userId) forwardToUserDevices(userId, 'payment:failed', data);
  });

  mainSocket.on('withdrawal:processed', (data) => {
    const { driverId } = data;
    if (driverId) forwardToUserDevices(driverId, 'withdrawal:processed', data);
  });

  // ==================== RATING EVENTS ====================

  mainSocket.on('rating:request', (data) => {
    const { riderId, driverId } = data;
    if (riderId) forwardToUserDevices(riderId, 'rating:request', data);
    if (driverId) forwardToUserDevices(driverId, 'rating:request', data);
  });

  mainSocket.on('rating:request:rider', (data) => {
    const { riderId } = data;
    if (riderId) forwardToUserDevices(riderId, 'rating:request', data);
  });

  mainSocket.on('rating:request:driver', (data) => {
    const { driverId } = data;
    if (driverId) forwardToUserDevices(driverId, 'rating:request', data);
  });

  mainSocket.on('rating:submitted', (data) => {
    const { userId } = data;
    if (userId) forwardToUserDevices(userId, 'rating:submitted', data);
  });

  // ==================== NOTIFICATION EVENTS ====================

  mainSocket.on('notification:new', (data) => {
    const { userId } = data;
    if (userId) forwardToUserDevices(userId, 'notification:new', data);
  });

  mainSocket.on('device:notification:send', (data) => {
    const { userId, notification } = data;
    if (userId) forwardToUserDevices(userId, 'showNotification', notification);
  });

  mainSocket.on('notification:broadcast', (data) => {
    deviceConnections.forEach((device) => {
      const socket = io.sockets.sockets.get(device.socketId);
      if (socket) {
        socket.emit('notification:broadcast', data);
      }
    });
    console.log(`📢 Broadcast notification to ${deviceConnections.size} devices`);
  });

  // ==================== SOS & EMERGENCY EVENTS ====================

  mainSocket.on('sos:triggered', (data) => {
    const { userId } = data;
    if (userId) forwardToUserDevices(userId, 'sos:triggered', data);
  });

  mainSocket.on('sos:acknowledged', (data) => {
    const { userId } = data;
    if (userId) forwardToUserDevices(userId, 'sos:acknowledged', data);
  });

  mainSocket.on('sos:alert', (data) => {
    console.log('SOS alert received (admin-only event)');
  });

  // ==================== BUS ROUTE EVENTS ====================

  mainSocket.on('bus:route:started', (data) => {
    const { riderId, driverId } = data;
    if (riderId) forwardToUserDevices(riderId, 'bus:route:started', data);
    if (driverId) forwardToUserDevices(driverId, 'bus:route:started', data);
  });

  mainSocket.on('bus:location:updated', (data) => {
    const { riderId } = data;
    if (riderId) forwardToUserDevices(riderId, 'bus:location:updated', data);
  });

  // ==================== AFFILIATE EVENTS ====================

  mainSocket.on('affiliate:referral:signup', (data) => {
    const { affiliateId } = data;
    if (affiliateId) forwardToUserDevices(affiliateId, 'affiliate:referral:signup', data);
  });

  mainSocket.on('affiliate:commission:earned', (data) => {
    const { affiliateId } = data;
    if (affiliateId) forwardToUserDevices(affiliateId, 'affiliate:commission:earned', data);
  });

  // ==================== SYSTEM EVENTS ====================

  mainSocket.on('system:announcement', (data) => {
    deviceConnections.forEach((device) => {
      const socket = io.sockets.sockets.get(device.socketId);
      if (socket) {
        socket.emit('system:announcement', data);
      }
    });
    console.log(`📢 System announcement sent to ${deviceConnections.size} devices`);
  });

  // ==================== SESSION REPLACED EVENTS ====================

  mainSocket.on('rider:session-replaced', (data) => {
    const { riderId } = data;
    if (riderId) forwardToUserDevices(riderId, 'rider:session-replaced', data);
  });

  mainSocket.on('driver:session-replaced', (data) => {
    const { driverId } = data;
    if (driverId) forwardToUserDevices(driverId, 'driver:session-replaced', data);
  });

  mainSocket.on('conductor:session-replaced', (data) => {
    const { conductorId } = data;
    if (conductorId) forwardToUserDevices(conductorId, 'conductor:session-replaced', data);
  });

  mainSocket.on('delivery:session-replaced', (data) => {
    const { deliveryPersonId } = data;
    if (deliveryPersonId) forwardToUserDevices(deliveryPersonId, 'delivery:session-replaced', data);
  });

  // ==================== DELIVERY EVENT FORWARDING ====================

  mainSocket.on('delivery:request:created', (data) => {
    const { senderId } = data;
    if (senderId) forwardToUserDevices(senderId, 'delivery:request:created', data);
  });

  mainSocket.on('delivery:request:received', (data) => {
    const { driverId } = data;
    if (driverId) forwardToUserDevices(driverId, 'delivery:request:received', data);
  });

  mainSocket.on('delivery:request:new', (data) => {
    const { driverId } = data;
    if (driverId) forwardToUserDevices(driverId, 'delivery:request:new', data);
  });

  mainSocket.on('delivery:accepted', (data) => {
    const { senderId, delivererId } = data;
    if (senderId)    forwardToUserDevices(senderId,    'delivery:accepted', data);
    if (delivererId) forwardToUserDevices(delivererId, 'delivery:accepted', data);
  });

  mainSocket.on('delivery:taken', (data) => {
    const { driverId } = data;
    if (driverId) forwardToUserDevices(driverId, 'delivery:taken', data);
  });

  mainSocket.on('delivery:driver:arrived', (data) => {
    const { senderId, delivererId } = data;
    if (senderId)    forwardToUserDevices(senderId,    'delivery:driver:arrived', data);
    if (delivererId) forwardToUserDevices(delivererId, 'delivery:driver:arrived', data);
  });

  mainSocket.on('delivery:started', (data) => {
    const { senderId, delivererId } = data;
    if (senderId)    forwardToUserDevices(senderId,    'delivery:started', data);
    if (delivererId) forwardToUserDevices(delivererId, 'delivery:started', data);
  });

  mainSocket.on('delivery:payment:requested', (data) => {
    const { senderId, delivererId } = data;
    if (senderId)    forwardToUserDevices(senderId,    'delivery:payment:requested', data);
    if (delivererId) forwardToUserDevices(delivererId, 'delivery:payment:requested', data);
  });

  mainSocket.on('delivery:completed', (data) => {
    const { senderId, delivererId } = data;
    if (senderId)    forwardToUserDevices(senderId,    'delivery:completed', data);
    if (delivererId) forwardToUserDevices(delivererId, 'delivery:completed', data);
  });

  mainSocket.on('delivery:cancelled', (data) => {
    const { senderId, delivererId } = data;
    if (senderId)    forwardToUserDevices(senderId,    'delivery:cancelled', data);
    if (delivererId) forwardToUserDevices(delivererId, 'delivery:cancelled', data);
  });

  mainSocket.on('delivery:no_drivers', (data) => {
    const { senderId } = data;
    if (senderId) forwardToUserDevices(senderId, 'delivery:no_drivers', data);
  });

  // ==================== DRAW-OVER EVENTS ====================

  mainSocket.on('device:drawover:show', (data) => {
    const { userId, overlayData } = data;
    if (userId) forwardToUserDevices(userId, 'showDrawOver', overlayData);
  });

  // ==================== SUCCESS/CONFIRMATION EVENTS ====================

  mainSocket.on('ride:accept:success', (data) => {
    const { driverId } = data;
    if (driverId) forwardToUserDevices(driverId, 'ride:accept:success', data);
  });

  mainSocket.on('ride:decline:success', (data) => {
    const { driverId } = data;
    if (driverId) forwardToUserDevices(driverId, 'ride:decline:success', data);
  });

  // ==================== ERROR EVENTS ====================

  mainSocket.on('error', (data) => {
    const { userId } = data;
    if (userId) forwardToUserDevices(userId, 'error', data);
  });

  // ==================== PONG EVENTS ====================

  mainSocket.on('pong', (data) => {
    console.log('Received pong from main server');
  });
}

// ==================== DEVICE SOCKET HANDLERS ====================
io.on("connection", (socket) => {
  console.log(`📱 New device connection: ${socket.id}`);

  // ── Device registration ────────────────────────────────────────────────
  socket.on('device:register', async (data) => {
    const {
      deviceId,
      userType,
      frontendName,
      notificationToken,
      deviceInfo,
      socketServerUrl
    } = data;

    // FIX: Normalize userId to string immediately so all Map operations
    // use the same type, preventing silent lookup misses after reconnects.
    const userId = normalizeUserId(data.userId);

    if (!deviceId || !userId || !userType) {
      socket.emit('device:register:error', { message: 'Missing required fields' });
      return;
    }

    // FIX: Handle re-registration from the same device (reconnect scenario).
    // If this deviceId was previously registered under a different socketId,
    // clean up the stale userDevices entry for the OLD userId before writing
    // the new one.  This prevents ghost entries that point to dead sockets
    // and silently swallow forwarded events.
    const existingDevice = deviceConnections.get(deviceId);
    if (existingDevice && existingDevice.socketId !== socket.id) {
      const oldUserId = normalizeUserId(existingDevice.userId);
      const oldSocket = io.sockets.sockets.get(existingDevice.socketId);

      // Only evict the ghost if the old socket is already gone. If it is
      // still alive the user has two active sessions — leave it alone so the
      // disconnect handler can tidy up naturally.
      if (!oldSocket) {
        const oldUserDeviceSet = userDevices.get(oldUserId);
        if (oldUserDeviceSet) {
          oldUserDeviceSet.delete(deviceId);
          if (oldUserDeviceSet.size === 0) userDevices.delete(oldUserId);
        }
        console.log(`🧹 Evicted stale device entry for deviceId=${deviceId} (old socketId=${existingDevice.socketId})`);
      }
    }

    // Always write the latest socketId so forwarding targets the live socket.
    deviceConnections.set(deviceId, {
      socketId: socket.id,
      userId,
      userType,
      frontendName,
      notificationToken,
      deviceInfo,
      registeredAt: Date.now()
    });

    if (!userDevices.has(userId)) {
      userDevices.set(userId, new Set());
    }
    userDevices.get(userId).add(deviceId);

    console.log(`✅ Device ${deviceId} registered for user ${userId} (${userType}) on socket ${socket.id}`);

    // Notify main socket server about device registration
    if (mainSocket && mainSocket.connected) {
      mainSocket.emit('device:registered', {
        deviceId,
        userId,
        userType,
        frontendName,
        notificationToken,
        deviceInfo
      });
    }

    // Persist device info to backend API
    try {
      await axios.post(`${process.env.BACKEND_URL || 'http://localhost:1343'}/api/devices/register`, {
        userId,
        devices: [{
          deviceId,
          notificationToken,
          deviceInfo,
          frontendName,
          registeredAt: new Date().toISOString()
        }]
      });
    } catch (error) {
      logger.error('Error saving device to backend:', error.message);
    }

    socket.emit('device:register:success', { deviceId, userId });

    // Join the relevant room on the main socket server
    if (mainSocket && mainSocket.connected) {
      const joinEvent = `${userType}:join`;
      mainSocket.emit(joinEvent, {
        [`${userType}Id`]: userId,
        metadata: deviceInfo
      });
    }
  });

  // ── Location update from device ────────────────────────────────────────
  socket.on('device:location:update', async (data) => {
    const { deviceId, location, heading, speed } = data;
    const device = deviceConnections.get(deviceId);
    if (!device) {
      logger.warn(`Location update from unregistered device: ${deviceId}`);
      return;
    }

    try {
      await axios.post(`${process.env.BACKEND_URL || 'http://localhost:1343'}/api/devices/updatecurrentloc`, {
        deviceId,
        location: {
          latitude: location.lat,
          longitude: location.lng,
          accuracy: location.accuracy,
          altitude: location.altitude,
          altitudeAccuracy: location.altitudeAccuracy,
          heading: location.heading,
          speed: location.speed,
          location: location.location
        }
      });
    } catch (error) {
      console.log(error);
      logger.error('Error saving current location to backend:', error.message);
    }

    if (mainSocket && mainSocket.connected && device?.userType) {
      const locationEvent = `${device.userType}:location:update`;
      mainSocket.emit(locationEvent, {
        [`${device.userType}Id`]: device.userId,
        location,
        heading,
        speed
      });
    }

    logger.debug(`Location update from device ${deviceId}`);
  });

  // ── Notification acknowledgment ────────────────────────────────────────
  socket.on('device:notification:acknowledged', (data) => {
    const { deviceId, notificationId } = data;
    const device = deviceConnections.get(deviceId);
    if (device && mainSocket && mainSocket.connected) {
      mainSocket.emit('device:notification:acknowledged', {
        userId: device.userId,
        notificationId
      });
    }
  });

  // ── Draw-over dismissed ────────────────────────────────────────────────
  socket.on('device:drawover:dismissed', (data) => {
    const { deviceId, overlayId } = data;
    const device = deviceConnections.get(deviceId);
    if (device && mainSocket && mainSocket.connected) {
      mainSocket.emit('device:drawover:dismissed', {
        userId: device.userId,
        overlayId
      });
    }
  });

  // ── Permission status update ───────────────────────────────────────────
  socket.on('device:permissions:update', async (data) => {
    const { deviceId, permissions } = data;
    const device = deviceConnections.get(deviceId);
    if (!device) return;

    try {
      await axios.patch(
        `${process.env.BACKEND_URL || 'http://localhost:1343'}/api/devices/${device.userId}/${deviceId}`,
        { permissions }
      );
    } catch (error) {
      logger.error('Error updating device permissions:', error.message);
    }
  });

  // ── Generic forwarding to main server ─────────────────────────────────
  socket.on('forward:to:main', (data) => {
    const { event, payload } = data;
    if (mainSocket && mainSocket.connected) {
      mainSocket.emit(event, payload);
    }
  });

  // ── Keepalive ──────────────────────────────────────────────────────────
  socket.on('ping', () => {
    socket.emit('pong', { timestamp: Date.now() });
  });

  // ── Disconnect handler ─────────────────────────────────────────────────
  // FIX: Normalize userId when cleaning up so the Map key matches what was
  // written during registration.
  socket.on('disconnect', (reason) => {
    console.log(`📱 Device disconnected: ${socket.id}, reason: ${reason}`);

    for (const [deviceId, device] of deviceConnections.entries()) {
      if (device.socketId === socket.id) {
        const userId = normalizeUserId(device.userId);

        const userDeviceSet = userDevices.get(userId);
        if (userDeviceSet) {
          userDeviceSet.delete(deviceId);
          if (userDeviceSet.size === 0) {
            userDevices.delete(userId);
          }
        }

        deviceConnections.delete(deviceId);
        console.log(`🧹 Cleaned up device ${deviceId} for user ${userId}`);
        break;
      }
    }
  });
});

// ==================== HTTP HEALTH CHECK ====================
httpServer.on('request', (req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'ok',
      environment,
      connections: {
        devices: deviceConnections.size,
        users: userDevices.size,
        mainServerConnected: mainSocket?.connected || false
      },
      timestamp: new Date().toISOString()
    }));
  } else if (req.url === '/stats') {
    res.writeHead(200, { 'Content-Type': 'application/json' });

    const devicesByType = {};
    deviceConnections.forEach(device => {
      devicesByType[device.userType] = (devicesByType[device.userType] || 0) + 1;
    });

    res.end(JSON.stringify({
      connections: {
        totalDevices: deviceConnections.size,
        uniqueUsers: userDevices.size,
        devicesByType
      },
      mainServer: {
        connected: mainSocket?.connected || false,
        url: MAIN_SOCKET_URL
      },
      timestamp: new Date().toISOString()
    }));
  } else {
    res.writeHead(404);
    res.end('Not Found');
  }
});

// ==================== SERVER START ====================
connectToMainServer();

httpServer.listen(PORT, () => {
  console.log(`🚀 Device Socket Server started`);
  console.log(`📡 Listening on port ${PORT}`);
  console.log(`🌍 Environment: ${environment}`);
  console.log(`🔓 CORS: Allow ALL origins (for native devices)`);
  console.log(`🔗 Main Socket Server: ${MAIN_SOCKET_URL}`);
});

// ==================== GRACEFUL SHUTDOWN ====================
process.on('SIGTERM', () => {
  console.log('SIGTERM received, closing server gracefully...');
  if (mainSocket) mainSocket.disconnect();
  httpServer.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received, closing server gracefully...');
  if (mainSocket) mainSocket.disconnect();
  httpServer.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});
// // sockets/src/index.js
const { createServer } = require("http");
const { Server } = require("socket.io");
const fs = require('fs');
const path = require('path');
const winston = require("winston");
// Check log file sizes and rotate if needed
const LOG_FILE_MAX_SIZE = 100 * 1024 * 1024; // 100MB

// ==================== ENVIRONMENT CONFIGURATION ====================
let clientUrls, environment;

environment = process.env.NODE_ENV || 'local';
// environment = 'local';
// environment = 'test';
// environment = 'production';

if (environment === 'local' || environment === 'development') {
  clientUrls = [
    'http://localhost:3000',  // Main frontend
    'http://localhost:3001',  // Rider app
    'http://localhost:3002',  // Driver app
    'http://localhost:3003',  // Conductor app
    'http://localhost:3004',  // Delivery app
    'http://localhost:3005',  // Admin panel
    'http://localhost:1343',  // Strapi backend
    'http://localhost:3008',  // Device socket server
  ];
} else if (environment === 'test') {
  let clientUrls;

  if (environment === 'production') {
    clientUrls = [
      'https://okratech.online',
      'https://book.okratech.online',
      'https://driver.okratech.online',
      'https://conductor.okratech.online',
      'https://delivery.okratech.online',
      'https://admin.okratech.online',
    ];
  } else if (environment === 'development' || environment === 'staging' || environment === 'test') {
    clientUrls = [
      'https://test.okratech.online',
      'https://book.test.okratech.online',
      'https://driver.test.okratech.online',
      'https://conductor.test.okratech.online',
      'https://delivery.test.okratech.online',
      'https://admin.test.okratech.online',
    ];
  } else {
    clientUrls = ['http://localhost:3000'];
  }
}

// ==================== LOGGER SETUP ====================
const checkAndRotateLog = (filename) => {
  const filepath = path.join(__dirname, '..', 'logs', filename);
  try {
    const stats = fs.statSync(filepath);
    if (stats.size > LOG_FILE_MAX_SIZE) {
      fs.unlinkSync(filepath);
      console.error(`Rotated log file: ${filename}`);
    }
  } catch (error) {
    // File doesn't exist yet, ignore
  }
};

const logger = winston.createLogger({
  level: 'error',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      ),
      level: 'error'
    }),
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',
      maxsize: LOG_FILE_MAX_SIZE,
      maxFiles: 1
    })
  ]
});
// Check log files on startup
checkAndRotateLog('error.log');
checkAndRotateLog('combined.log');

// ==================== HTTP & SOCKET.IO SERVER SETUP ====================
const httpServer = createServer();
const allowedOrigins = clientUrls;

const io = new Server(httpServer, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"],
    credentials: true
  },
  pingTimeout: 60000,
  pingInterval: 25000,
  transports: ['websocket', 'polling']
});

// ==================== CONNECTION TRACKING ====================
const connections = {
  riders: new Map(),      // riderId -> socket.id
  drivers: new Map(),     // driverId -> socket.id
  conductors: new Map(),  // conductorId -> socket.id
  delivery: new Map(),    // deliveryPersonId -> socket.id
  admins: new Map(),      // adminId -> socket.id
  partners: new Map(),    // partnerId > socket.id
  sockets: new Map()      // socket.id -> { type, id, metadata }
};

// Active rides tracking
const activeRides = new Map(); // rideId -> { riderId, driverId, status, socketIds }

// Driver locations cache (for proximity matching)
const driverLocations = new Map(); // driverId -> { lat, lng, timestamp, isAvailable }

// ==================== HELPER FUNCTIONS ====================

function getSocketByEntity(type, entityId) {
  const map = connections[type];
  if (!map) return null;
  const socketId = map.get(entityId);
  return socketId ? io.sockets.sockets.get(socketId) : null;
}

function emitToRoom(room, event, data) {
  io.to(room).emit(event, data);
  console.log(`Emitted '${event}' to room '${room}'`, { event, room, dataKeys: Object.keys(data) });
}

// MODIFIED: Also emit to device socket server
function emitToUser(type, userId, event, data) {
  const room = `${type}:${userId}`;

  // Emit to web clients in the room
  io.to(room).emit(event, data);

  // ALSO emit to device socket server with userId info
  io.emit(event, {
    ...data,
    userId,
    userType: type,
    // Ensure the specific ID field is also present
    [`${type}Id`]: userId
  });

  console.log(`Emitted '${event}' to ${type} ${userId} (web + devices)`);
}

function broadcastToNearbyDrivers(location, radius, event, data) {
  const { lat, lng } = location;
  const nearbyDrivers = [];

  driverLocations.forEach((driverLoc, driverId) => {
    if (!driverLoc.isAvailable) return;

    const distance = calculateDistance(lat, lng, driverLoc.lat, driverLoc.lng);
    if (distance <= radius) {
      nearbyDrivers.push({ driverId, distance });
    }
  });

  // Sort by distance
  nearbyDrivers.sort((a, b) => a.distance - b.distance);

  // Emit to nearby drivers
  nearbyDrivers.forEach(({ driverId, distance }) => {
    emitToUser('driver', driverId, event, { ...data, distance });
  });

  console.log(`Broadcast to ${nearbyDrivers.length} nearby drivers`, { event, location, radius });

  return nearbyDrivers;
}

// Haversine formula for distance calculation
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// ==================== SOCKET CONNECTION HANDLER ====================
io.on("connection", (socket) => {
  console.log(`New connection: ${socket.id}`);

  // ==================== USER CONNECTION MANAGEMENT ====================

  // Rider joins
  socket.on('rider:join', (data) => {
    const { riderId, metadata } = data;
    if (!riderId) {
      socket.emit('error', { message: 'riderId is required' });
      return;
    }

    // Disconnect previous socket if exists
    const existingSocketId = connections.riders.get(riderId);
    if (existingSocketId && existingSocketId !== socket.id) {
      const existingSocket = io.sockets.sockets.get(existingSocketId);
      if (existingSocket) {
        existingSocket.emit('rider:session-replaced', { message: 'New session started', riderId });
        existingSocket.disconnect(true);
      }
    }

    connections.riders.set(riderId, socket.id);
    connections.sockets.set(socket.id, { type: 'rider', id: riderId, metadata });

    socket.join(`rider:${riderId}`);

    console.log(`Rider ${riderId} joined`, { socketId: socket.id, metadata });

    socket.emit('rider:connected', { riderId, socketId: socket.id });
  });

  // Driver joins
  socket.on('driver:join', (data) => {
    const { driverId, location, metadata } = data;
    if (!driverId) {
      socket.emit('error', { message: 'driverId is required' });
      return;
    }

    // Disconnect previous socket if exists
    const existingSocketId = connections.drivers.get(driverId);
    if (existingSocketId && existingSocketId !== socket.id) {
      const existingSocket = io.sockets.sockets.get(existingSocketId);
      if (existingSocket) {
        existingSocket.emit('driver:session-replaced', { message: 'New session started', driverId });
        existingSocket.disconnect(true);
      }
    }

    connections.drivers.set(driverId, socket.id);
    connections.sockets.set(socket.id, { type: 'driver', id: driverId, metadata });

    socket.join(`driver:${driverId}`);

    // Normalize browser/native coordinate shapes before using them for matching.
    const lat = Number(location?.lat ?? location?.latitude);
    const lng = Number(location?.lng ?? location?.longitude);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      driverLocations.set(driverId, {
        ...location,
        lat,
        lng,
        timestamp: Date.now(),
        isAvailable: metadata?.isAvailable || false
      });
    }

    console.log(`Driver ${driverId} joined`, { socketId: socket.id, location, metadata });

    socket.emit('driver:connected', { driverId, socketId: socket.id });
  });

  // Conductor joins
  socket.on('conductor:join', (data) => {
    const { conductorId, metadata } = data;
    if (!conductorId) {
      socket.emit('error', { message: 'conductorId is required' });
      return;
    }

    const existingSocketId = connections.conductors.get(conductorId);
    if (existingSocketId && existingSocketId !== socket.id) {
      const existingSocket = io.sockets.sockets.get(existingSocketId);
      if (existingSocket) {
        existingSocket.emit('conductor:session-replaced', { message: 'New session started', conductorId });
        existingSocket.disconnect(true);
      }
    }

    connections.conductors.set(conductorId, socket.id);
    connections.sockets.set(socket.id, { type: 'conductor', id: conductorId, metadata });

    socket.join(`conductor:${conductorId}`);

    console.log(`Conductor ${conductorId} joined`, { socketId: socket.id });

    socket.emit('conductor:connected', { conductorId, socketId: socket.id });
  });

  // Delivery personnel joins
  socket.on('delivery:join', (data) => {
    const { deliveryPersonId, location, metadata } = data;
    if (!deliveryPersonId) {
      socket.emit('error', { message: 'deliveryPersonId is required' });
      return;
    }

    const existingSocketId = connections.delivery.get(deliveryPersonId);
    if (existingSocketId && existingSocketId !== socket.id) {
      const existingSocket = io.sockets.sockets.get(existingSocketId);
      if (existingSocket) {
        existingSocket.emit('delivery:session-replaced', { message: 'New session started', deliveryPersonId });
        existingSocket.disconnect(true);
      }
    }

    connections.delivery.set(deliveryPersonId, socket.id);
    connections.sockets.set(socket.id, { type: 'delivery', id: deliveryPersonId, metadata });

    socket.join(`delivery:${deliveryPersonId}`);

    if (location && location.lat && location.lng) {
      driverLocations.set(deliveryPersonId, {
        ...location,
        timestamp: Date.now(),
        isAvailable: metadata?.isAvailable || false
      });
    }

    console.log(`Delivery person ${deliveryPersonId} joined`, { socketId: socket.id });

    socket.emit('delivery:connected', { deliveryPersonId, socketId: socket.id });
  });
  // ==================== DELIVERY REQUEST & MATCHING ====================

  socket.on('delivery:request:created', (data) => {
    const { deliveryId, senderId } = data;
    activeRides.set(`del:${deliveryId}`, { senderId, status: 'pending', createdAt: Date.now() });
    emitToUser('rider', senderId, 'delivery:request:created', data);
  });

  socket.on('delivery:request:sent', (data) => {
    const { deliveryId, driverIds, requestData } = data;
    driverIds.forEach(driverId => {
      emitToUser('driver', driverId, 'delivery:request:received', { deliveryId, ...requestData });
    });
  });

  socket.on('delivery:accepted', (data) => {
    const { deliveryId, delivererId } = data;
    const del = activeRides.get(`del:${deliveryId}`);
    if (del) {
      del.delivererId = delivererId;
      del.status = 'accepted';
      activeRides.set(`del:${deliveryId}`, del);
      emitToUser('rider', del.senderId, 'delivery:accepted', data);
      if (data.partnerId) {
        emitToUser('partner', data.partnerId, 'delivery:accepted', {
          deliveryId: data.deliveryId,
          delivererId: data.delivererId,
          timestamp: Date.now(),
        });
      }
    }
  });

  socket.on('delivery:taken', (data) => {
    const { deliveryId, driverIds } = data;
    driverIds.forEach(driverId => {
      emitToUser('driver', driverId, 'delivery:taken', { deliveryId });
    });
  });

  socket.on('delivery:driver:arrived', (data) => {
    const { deliveryId, delivererId } = data;
    const del = activeRides.get(`del:${deliveryId}`);
    if (del) {
      del.status = 'arrived';
      activeRides.set(`del:${deliveryId}`, del);
      emitToUser('rider', del.senderId, 'delivery:driver:arrived', data);
      emitToUser('driver', delivererId, 'delivery:driver:arrived', data);
    }
  });

  socket.on('delivery:started', (data) => {
    const { deliveryId, delivererId } = data;
    const del = activeRides.get(`del:${deliveryId}`);
    if (del) {
      del.status = 'in_transit';
      activeRides.set(`del:${deliveryId}`, del);
      emitToUser('rider', del.senderId, 'delivery:started', data);
      emitToUser('driver', delivererId, 'delivery:started', data);
    }
  });

  socket.on('delivery:payment:requested', (data) => {
    const { deliveryId, senderId, delivererId } = data;
    if (senderId) emitToUser('rider', senderId, 'delivery:payment:requested', data);
    if (delivererId) emitToUser('driver', delivererId, 'delivery:payment:requested', data);
  });

  socket.on('delivery:completed', (data) => {
    const { deliveryId, delivererId } = data;
    const del = activeRides.get(`del:${deliveryId}`);
    if (del) {
      del.status = 'completed';
      del.completedAt = Date.now();
      emitToUser('rider', del.senderId, 'delivery:completed', data);
      emitToUser('driver', delivererId, 'delivery:completed', data);
      if (data.partnerId) {
        emitToUser('partner', data.partnerId, 'delivery:completed', {
          deliveryId: data.deliveryId,
          delivererId: data.delivererId,
          finalFare: data.finalFare,
          tripCompletedAt: data.tripCompletedAt,
        });
      }
      setTimeout(() => activeRides.delete(`del:${deliveryId}`), 300000);
    }
  });

  socket.on('delivery:cancelled', (data) => {
    const { deliveryId, cancelledBy, reason, cancellationFee } = data;
    const del = activeRides.get(`del:${deliveryId}`);
    if (del) {
      del.status = 'cancelled';
      if (del.senderId) emitToUser('rider', del.senderId, 'delivery:cancelled', data);
      if (del.delivererId) emitToUser('driver', del.delivererId, 'delivery:cancelled', data);
      if (data.partnerId) {
        emitToUser('partner', data.partnerId, 'delivery:cancelled', {
          deliveryId: data.deliveryId,
          cancelledBy: data.cancelledBy,
          reason: data.reason,
        });
      }
      setTimeout(() => activeRides.delete(`del:${deliveryId}`), 60000);
    }
  });

  socket.on('delivery:no_drivers', (data) => {
    const { deliveryId, senderId } = data;
    if (senderId) emitToUser('rider', senderId, 'delivery:no_drivers', { deliveryId });
  });
  // Admin joins
  socket.on('admin:join', (data) => {
    const { adminId, metadata } = data;
    if (!adminId) {
      socket.emit('error', { message: 'adminId is required' });
      return;
    }

    connections.admins.set(adminId, socket.id);
    connections.sockets.set(socket.id, { type: 'admin', id: adminId, metadata });

    socket.join(`admin:${adminId}`);
    socket.join('admin:all'); // All admins room

    console.log(`Admin ${adminId} joined`, { socketId: socket.id });

    socket.emit('admin:connected', { adminId, socketId: socket.id });
  });

  // ==================== RIDE REQUEST & MATCHING ====================

  // From Strapi: New ride request created
  socket.on('ride:request:created', (data) => {
    const { rideId, riderId, rideType } = data;

    console.log(`New ride request: ${rideId}`, { riderId, rideType });

    // Track this ride
    activeRides.set(rideId, {
      riderId,
      status: 'pending',
      createdAt: Date.now()
    });

    // Notify rider
    emitToUser('rider', riderId, 'ride:request:created', data);
  });

  // From Strapi: Ride request sent to specific drivers
  socket.on('ride:request:sent', (data) => {
    const { rideId, driverIds, requestData } = data;
    const ride = activeRides.get(rideId);
    if (ride && ride.status === 'pending') {
      ride.requestedDriverIds = [...new Set((driverIds || []).map(String))];
      activeRides.set(rideId, ride);
    }

    driverIds.forEach(driverId => {
      emitToUser('driver', driverId, 'ride:request:received', {
        rideId,
        ...requestData
      });
    });

    console.log(`Ride request sent to ${driverIds.length} drivers`, { rideId, driverIds });
  });

  // Driver accepts ride
  socket.on('ride:accept', (data) => {
    const { rideId } = data;
    const connection = connections.sockets.get(socket.id);
    const driverId = data.driverId || (connection?.type === 'driver' ? connection.id : null);

    const ride = activeRides.get(rideId);
    if (!ride || ride.status !== 'pending' || !driverId) {
      socket.emit('error', { message: 'Ride not found' });
      return;
    }

    // Update ride tracking
    ride.driverId = driverId;
    ride.status = 'accepted';
    ride.acceptedAt = Date.now();
    activeRides.set(rideId, ride);

    // Join ride room
    socket.join(`ride:${rideId}`);

    // Notify rider
    emitToUser('rider', ride.riderId, 'ride:accepted', { rideId, driverId });

    // notify partner dashboard if partnerId provided
    if (data.partnerId) {
      emitToUser('partner', data.partnerId, 'ride:accepted', {
        rideId: data.rideId,
        driverId: data.driverId,
        timestamp: Date.now(),
      });
    }
    // Notify every driver that received this request, not just room members.
    (ride.requestedDriverIds || [])
      .filter(requestedDriverId => requestedDriverId !== String(driverId))
      .forEach(requestedDriverId => {
        emitToUser('driver', requestedDriverId, 'ride:taken', { rideId, driverId });
      });

    console.log(`Ride ${rideId} accepted by driver ${driverId}`);

    socket.emit('ride:accept:success', { rideId, driverId });
  });

  // Strapi emits this after its authenticated accept-ride endpoint succeeds.
  socket.on('ride:taken', (data) => {
    const { rideId, driverId } = data || {};
    if (!rideId || !Array.isArray(data?.driverIds)) return;
    const ride = activeRides.get(rideId);
    if (ride) {
      ride.status = 'accepted';
      ride.driverId = driverId;
      activeRides.set(rideId, ride);
    }
    data.driverIds
      .filter(driverIdToNotify => String(driverIdToNotify) !== String(driverId))
      .forEach(driverIdToNotify => {
        emitToUser('driver', driverIdToNotify, 'ride:taken', { rideId, driverId });
      });
  });

  // Driver declines ride
  socket.on('ride:decline', (data) => {
    const { rideId, driverId, reason } = data;

    console.log(`Driver ${driverId} declined ride ${rideId}`, { reason });

    socket.emit('ride:decline:success', { rideId, driverId });

    // This event should trigger Strapi to send request to next driver
  });

  // From Strapi: Driver arrived at pickup
  socket.on('ride:driver:arrived', (data) => {
    const { rideId, driverId } = data;

    const ride = activeRides.get(rideId);
    if (ride) {
      ride.status = 'arrived';
      ride.arrivedAt = Date.now();
      activeRides.set(rideId, ride);

      emitToUser('rider', ride.riderId, 'ride:driver:arrived', { rideId, driverId });
      emitToUser('driver', driverId, 'ride:driver:arrived', { rideId, riderId: ride.riderId });
    }

    console.log(`Driver ${driverId} arrived for ride ${rideId}`);
  });

  // From Strapi: Trip started
  socket.on('ride:trip:started', (data) => {
    const { rideId, driverId } = data;

    const ride = activeRides.get(rideId);
    if (ride) {
      ride.status = 'in_progress';
      ride.startedAt = Date.now();
      activeRides.set(rideId, ride);

      emitToUser('rider', ride.riderId, 'ride:trip:started', { rideId, driverId });
      emitToUser('driver', driverId, 'ride:trip:started', { rideId, riderId: ride.riderId });
      if (data.partnerId) {
        emitToUser('partner', data.partnerId, 'ride:trip:started', {
          rideId: data.rideId,
          driverId: data.driverId,
          tripStartedAt: data.tripStartedAt,
        });
      }
    }

    console.log(`Trip started for ride ${rideId}`);
  });

  // From Strapi: Trip completed
  socket.on('ride:trip:completed', (data) => {
    const { rideId, driverId, finalFare, distance, duration } = data;

    const ride = activeRides.get(rideId);
    if (ride) {
      ride.status = 'completed';
      ride.completedAt = Date.now();

      emitToUser('rider', ride.riderId, 'ride:trip:completed', {
        rideId,
        driverId,
        finalFare,
        distance,
        duration
      });
      emitToUser('driver', driverId, 'ride:trip:completed', {
        rideId,
        riderId: ride.riderId,
        finalFare,
        distance,
        duration
      });

      if (data.partnerId) {
        emitToUser('partner', data.partnerId, 'ride:trip:completed', {
          rideId: data.rideId,
          driverId: data.driverId,
          finalFare: data.finalFare,
          distance: data.distance,
          duration: data.duration,
          tripCompletedAt: data.tripCompletedAt,
        });
      }

      // Clean up after a delay
      setTimeout(() => {
        activeRides.delete(rideId);
      }, 300000); // 5 minutes
    }

    console.log(`Trip completed for ride ${rideId}`, { finalFare, distance, duration });
  });

  socket.on('ride:payment:requested', (data) => {
    const { rideId, driverId } = data;

    const ride = activeRides.get(rideId);
    if (ride) {
      // Mark ride as awaiting_payment in our local tracking
      ride.status = 'awaiting_payment';
      ride.paymentRequestedAt = Date.now();
      activeRides.set(rideId, ride);

      // Notify rider
      emitToUser('rider', ride.riderId, 'ride:payment:requested', {
        rideId,
        driverId,
        riderId: ride.riderId,
        finalFare: data.finalFare,
      });

      // Also notify driver (for their own UI confirmation)
      emitToUser('driver', driverId, 'ride:payment:requested', {
        rideId,
        driverId,
        riderId: ride.riderId,
        finalFare: data.finalFare,
      });
    }

    console.log(`Payment requested by driver ${driverId} for ride ${rideId}`);
  })

  socket.on('payment:received', (data) => {
    console.log('[MainSocket] payment:received from client socket', socket.id, data);

    const { rideId, riderId, driverId } = data;

    // Update activeRides map if you maintain one
    if (rideId && activeRides && activeRides[rideId]) {
      activeRides[rideId].paymentStatus = 'completed';
      activeRides[rideId].rideStatus = 'completed';
    }

    // Broadcast to both parties
    if (riderId) {
      emitToUser('rider', riderId, 'payment:received', data);
    }
    if (driverId) {
      emitToUser('driver', driverId, 'payment:received', data);
    }
  })


  // From Strapi: Ride cancelled
  socket.on('ride:cancelled', (data) => {
    const { rideId, cancelledBy, reason, cancellationFee } = data;

    const ride = activeRides.get(rideId);
    if (ride) {
      ride.status = 'cancelled';
      ride.cancelledAt = Date.now();

      // Emit to both rider and driver
      if (ride.riderId) {
        emitToUser('rider', ride.riderId, 'ride:cancelled', {
          rideId,
          cancelledBy,
          reason,
          cancellationFee
        });
      }
      if (ride.driverId) {
        emitToUser('driver', ride.driverId, 'ride:cancelled', {
          rideId,
          cancelledBy,
          reason,
          cancellationFee
        });
      }

      if (data.partnerId) {
        emitToUser('partner', data.partnerId, 'ride:cancelled', {
          rideId: data.rideId,
          cancelledBy: data.cancelledBy,
          reason: data.reason,
          cancellationFee: data.cancellationFee,
        });
      }

      // Clean up
      setTimeout(() => {
        activeRides.delete(rideId);
      }, 60000); // 1 minute
    }

    console.log(`Ride ${rideId} cancelled by ${cancelledBy}`, { reason });
  });

  // ==================== LIVE LOCATION TRACKING ====================

  // Driver location update
  socket.on('driver:location:update', (data) => {
    const { driverId, location, heading, speed } = data;
    const lat = Number(location?.lat ?? location?.latitude);
    const lng = Number(location?.lng ?? location?.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

    // Update location cache
    const existingLoc = driverLocations.get(driverId) || {};
    driverLocations.set(driverId, {
      ...existingLoc,
      lat,
      lng,
      heading,
      speed,
      timestamp: Date.now()
    });

    // If driver is on an active ride, broadcast to rider
    activeRides.forEach((ride, rideId) => {
      if (ride.driverId === driverId && ride.status !== 'completed' && ride.status !== 'cancelled') {
        emitToUser('rider', ride.riderId, 'driver:location:updated', {
          rideId,
          driverId,
          location,
          heading,
          speed
        })
      }
    })
  })

  // Rider location update
  socket.on('rider:location:update', (data) => {
    const { riderId, location } = data;

    // If rider is on an active ride, broadcast to driver
    activeRides.forEach((ride, rideId) => {
      if (ride.riderId === riderId && ride.driverId && ride.status !== 'completed' && ride.status !== 'cancelled') {
        emitToUser('driver', ride.driverId, 'rider:location:updated', {
          rideId,
          riderId,
          location
        });
      }
    });
  });

  // ==================== DRIVER AVAILABILITY ====================

  // Driver goes online
  socket.on('driver:online', (data) => {
    const { driverId, location } = data;

    const driverLoc = driverLocations.get(driverId) || {};
    driverLocations.set(driverId, {
      ...driverLoc,
      lat: location?.lat || driverLoc.lat,
      lng: location?.lng || driverLoc.lng,
      isAvailable: true,
      timestamp: Date.now()
    });

    console.log(`Driver ${driverId} is now online`);

    socket.emit('driver:online:success', { driverId });
  });

  // Driver goes offline
  socket.on('driver:offline', (data) => {
    const { driverId } = data;

    const driverLoc = driverLocations.get(driverId);
    if (driverLoc) {
      driverLoc.isAvailable = false;
      driverLocations.set(driverId, driverLoc);
    }

    console.log(`Driver ${driverId} is now offline`);

    socket.emit('driver:offline:success', { driverId });
  });


  // ==================== PARTNER JOINS ====================

  socket.on('partner:join', ({ partnerId, metadata }) => {
    if (!partnerId) {
      socket.emit('error', { message: 'partnerId is required' });
      return;
    }

    // Replace any existing session for this partner
    const existingSocketId = connections.partners.get(partnerId);
    if (existingSocketId && existingSocketId !== socket.id) {
      const existingSocket = io.sockets.sockets.get(existingSocketId);
      if (existingSocket) {
        existingSocket.emit('partner:session-replaced', {
          message: 'A new dashboard session has started',
        });
        existingSocket.disconnect(true);
      }
    }

    connections.partners.set(partnerId, socket.id);
    connections.sockets.set(socket.id, { type: 'partner', id: partnerId, metadata });

    socket.join(`partner:${partnerId}`);

    console.log(`Partner ${partnerId} joined`, { socketId: socket.id });

    socket.emit('partner:connected', { partnerId, socketId: socket.id });
  });

  // From Strapi: Driver forced offline (subscription expired, etc.)
  socket.on('driver:forced:offline', (data) => {
    const { driverId, reason, message } = data;

    const driverLoc = driverLocations.get(driverId);
    if (driverLoc) {
      driverLoc.isAvailable = false;
      driverLocations.set(driverId, driverLoc);
    }

    emitToUser('driver', driverId, 'driver:forced:offline', { reason, message });

    logger.warn(`Driver ${driverId} forced offline`, { reason });
  });

  // ==================== SUBSCRIPTION UPDATES ====================

  // From Strapi: Subscription expiring soon
  socket.on('subscription:expiring:warning', (data) => {
    const { driverId, daysRemaining, expiresAt, planName } = data;

    emitToUser('driver', driverId, 'subscription:expiring:warning', {
      daysRemaining,
      expiresAt,
      planName
    });
  });

  // From Strapi: Subscription expired
  socket.on('subscription:expired', (data) => {
    const { driverId, expiredAt, message } = data;

    emitToUser('driver', driverId, 'subscription:expired', {
      expiredAt,
      message
    });
  });

  // From Strapi: Subscription activated/renewed
  socket.on('subscription:activated', (data) => {
    const { driverId, planName, expiresAt } = data;

    emitToUser('driver', driverId, 'subscription:activated', {
      planName,
      expiresAt
    });
  });

  // ==================== PAYMENT NOTIFICATIONS ====================

  // From Strapi: Payment successful
  socket.on('payment:success', (data) => {
    const { userId, userType, amount, transactionId, type } = data;

    emitToUser(userType, userId, 'payment:success', {
      amount,
      transactionId,
      type
    });
  });

  // From Strapi: Payment failed
  socket.on('payment:failed', (data) => {
    const { userId, userType, amount, reason, transactionId } = data;

    emitToUser(userType, userId, 'payment:failed', {
      amount,
      reason,
      transactionId
    });
  });

  // From Strapi: Withdrawal processed
  socket.on('withdrawal:processed', (data) => {
    const { driverId, amount, method, transactionId } = data;

    emitToUser('driver', driverId, 'withdrawal:processed', {
      amount,
      method,
      transactionId
    });
  });

  // ==================== RATING REQUESTS ====================

  // From Strapi: Request rating from rider
  socket.on('rating:request:rider', (data) => {
    const { riderId, rideId, driverId } = data;

    emitToUser('rider', riderId, 'rating:request', {
      rideId,
      driverId,
      ratingType: 'driver'
    });
  });

  // From Strapi: Request rating from driver
  socket.on('rating:request:driver', (data) => {
    const { driverId, rideId, riderId } = data;

    emitToUser('driver', driverId, 'rating:request', {
      rideId,
      riderId,
      ratingType: 'rider'
    });
  });

  // From Strapi: Rating submitted confirmation
  socket.on('rating:submitted', (data) => {
    const { userId, userType, rideId, rating } = data;

    emitToUser(userType, userId, 'rating:submitted', {
      rideId,
      rating
    });
  });

  // ==================== NOTIFICATIONS ====================

  // From Strapi: Generic notification
  socket.on('notification:send', (data) => {
    const { userId, userType, notification } = data;

    emitToUser(userType, userId, 'notification:new', notification);
  });

  // From Strapi: Broadcast to all users of a type
  socket.on('notification:broadcast', (data) => {
    const { userType, notification } = data;

    if (userType === 'all') {
      io.emit('notification:broadcast', notification);
    } else {
      connections[`${userType}s`]?.forEach((socketId, userId) => {
        emitToUser(userType, userId, 'notification:broadcast', notification);
      });
    }

    console.log(`Broadcast notification to ${userType}`, { notification });
  });

  // ==================== SOS & EMERGENCY ====================

  // SOS alert triggered
  socket.on('sos:trigger', (data) => {
    const { userId, userType, location, rideId, type } = data;

    // Notify all admins immediately
    emitToRoom('admin:all', 'sos:alert', {
      userId,
      userType,
      location,
      rideId,
      type,
      timestamp: Date.now()
    });

    // Notify emergency contacts (handled by Strapi)

    logger.error(`SOS ALERT from ${userType} ${userId}`, { location, rideId, type });

    // Send confirmation back to user
    const alertId = `SOS-${Date.now()}`;
    socket.emit('sos:triggered', { alertId, userId });

    // Also emit to device socket server
    io.emit('sos:triggered', { alertId, userId, userType });
  });

  // From Strapi: SOS alert acknowledged
  socket.on('sos:acknowledged', (data) => {
    const { alertId, userId, userType, acknowledgedBy } = data;

    emitToUser(userType, userId, 'sos:acknowledged', {
      alertId,
      acknowledgedBy
    });
  });

  // ==================== BUS ROUTE TRACKING ====================

  // Bus driver starts route
  socket.on('bus:route:started', (data) => {
    const { driverId, routeId, busId } = data;

    socket.join(`bus:route:${routeId}`);

    // Notify passengers waiting on this route
    emitToRoom(`bus:route:${routeId}`, 'bus:route:started', {
      driverId,
      routeId,
      busId
    });

    // Also emit to device socket server
    io.emit('bus:route:started', { driverId, routeId, busId, userType: 'driver', userId: driverId });

    console.log(`Bus route ${routeId} started by driver ${driverId}`);
  });

  // Bus location update
  socket.on('bus:location:update', (data) => {
    const { driverId, routeId, location, nextStation, eta } = data;

    // Broadcast to all passengers tracking this route
    emitToRoom(`bus:route:${routeId}`, 'bus:location:updated', {
      driverId,
      location,
      nextStation,
      eta
    });

    // Also emit to device socket server
    io.emit('bus:location:updated', {
      driverId,
      location,
      nextStation,
      eta,
      routeId
    });
  });

  // Passenger tracking bus route
  socket.on('bus:route:track', (data) => {
    const { riderId, routeId } = data;

    socket.join(`bus:route:${routeId}`);

    console.log(`Rider ${riderId} tracking bus route ${routeId}`);
  });

  // Stop tracking bus route
  socket.on('bus:route:untrack', (data) => {
    const { routeId } = data;

    socket.leave(`bus:route:${routeId}`);
  });

  // ==================== AFFILIATE NOTIFICATIONS ====================

  // From Strapi: Referral signup
  socket.on('affiliate:referral:signup', (data) => {
    const { affiliateId, referredUser, points } = data;

    emitToUser('rider', affiliateId, 'affiliate:referral:signup', {
      referredUser,
      points
    });
  });

  // From Strapi: Commission earned
  socket.on('affiliate:commission:earned', (data) => {
    const { affiliateId, amount, rideId, points } = data;

    emitToUser('rider', affiliateId, 'affiliate:commission:earned', {
      amount,
      rideId,
      points
    });
  });

  // ==================== PARTNER FLEET EVENTS ====================

  // From Strapi: partner wallet balance changed (top-up or float distribution)
  socket.on('partner:float:updated', (data) => {
    const { partnerId, newPartnerBalance, driverId, action, amount, partnerProfileId } = data;

    if (!partnerId) return;

    emitToUser('partner', partnerId, 'partner:float:updated', {
      newPartnerBalance,
      driverId: driverId || null,
      action,
      amount,
      partnerProfileId,
    });

    console.log(`Partner ${partnerId} float updated — action: ${action}, amount: ${amount}`);
  });

  // From Strapi: a fleet driver's float has dropped below the alert threshold
  socket.on('partner:driver:low-float', (data) => {
    const { partnerId, driverId, driverName, floatBalance, threshold } = data;

    if (!partnerId) return;

    emitToUser('partner', partnerId, 'partner:driver:low-float', {
      driverId,
      driverName,
      floatBalance,
      threshold,
      timestamp: Date.now(),
    });

    console.log(
      `Low-float alert → partner ${partnerId}: driver ${driverName} (${driverId}) at ${floatBalance}`,
    );
  });

  // From Strapi: a fleet driver's online/offline status changed
  // Strapi must include partnerId in the driver:status:changed payload
  socket.on('driver:status:changed', (data) => {
    const { driverId, status, partnerId } = data;

    // Route to the owning partner dashboard if partnerId is supplied
    if (partnerId) {
      emitToUser('partner', partnerId, 'driver:status:changed', {
        driverId,
        status,
        timestamp: Date.now(),
      });
    }

    console.log(`Driver ${driverId} status → ${status}${partnerId ? ` (partner ${partnerId})` : ''}`);
  });

  // ==================== ADMIN OPERATIONS ====================

  // From Strapi: System announcement
  socket.on('admin:announcement', (data) => {
    const { targetAudience, message, priority } = data;

    if (targetAudience === 'all') {
      io.emit('system:announcement', { message, priority });
    } else {
      connections[`${targetAudience}s`]?.forEach((socketId, userId) => {
        emitToUser(targetAudience, userId, 'system:announcement', { message, priority });
      });
    }

    console.log('System announcement sent', { targetAudience, priority });
  });

  // Admin monitoring - watch all rides
  socket.on('admin:monitor:rides', () => {
    socket.join('admin:monitor:rides');

    // Send current active rides
    const rides = Array.from(activeRides.entries()).map(([rideId, ride]) => ({
      rideId,
      ...ride
    }));

    socket.emit('admin:monitor:rides:data', { rides });
  });

  // Admin monitoring - watch all drivers
  socket.on('admin:monitor:drivers', () => {
    socket.join('admin:monitor:drivers');

    // Send current driver locations
    const drivers = Array.from(driverLocations.entries()).map(([driverId, location]) => ({
      driverId,
      ...location
    }));

    socket.emit('admin:monitor:drivers:data', { drivers });
  });

  // ==================== HEARTBEAT / PING ====================

  socket.on('ping', () => {
    socket.emit('pong', { timestamp: Date.now() });
  });

  // ==================== DISCONNECT HANDLER ====================

  socket.on('disconnect', (reason) => {
    console.log(`Socket disconnected: ${socket.id}`, { reason });

    const entityInfo = connections.sockets.get(socket.id);
    if (entityInfo) {
      const { type, id } = entityInfo;

      // Clean up connection tracking
      connections[`${type}s`]?.delete(id);
      connections.sockets.delete(socket.id);

      // Clean up driver location if driver disconnects
      if (type === 'driver' || type === 'delivery') {
        const loc = driverLocations.get(id);
        if (loc) {
          loc.isAvailable = false;
          driverLocations.set(id, loc);
        }
      }

      console.log(`Cleaned up ${type} ${id}`);
    }
  });

  // ==================== ERROR HANDLING ====================

  socket.on('error', (error) => {
    logger.error(`Socket error: ${socket.id}`, { error: error.message });
  });
});

// ==================== HTTP HEALTH CHECK ====================
httpServer.on('request', (req, res) => {
  if (req.url?.startsWith('/socket.io/')) return;

  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'ok',
      environment,
      connections: {
        riders: connections.riders.size,
        drivers: connections.drivers.size,
        conductors: connections.conductors.size,
        delivery: connections.delivery.size,
        admins: connections.admins.size,
        partners: connections.partners.size,
        total: connections.sockets.size
      },
      activeRides: activeRides.size,
      availableDrivers: Array.from(driverLocations.values()).filter(loc => loc.isAvailable).length,
      timestamp: new Date().toISOString()
    }));
  } else if (req.url === '/stats') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      connections: {
        riders: connections.riders.size,
        drivers: connections.drivers.size,
        conductors: connections.conductors.size,
        delivery: connections.delivery.size,
        admins: connections.admins.size,
        partners: connections.partners.size,
        total: connections.sockets.size
      },
      rides: {
        active: activeRides.size,
        pending: Array.from(activeRides.values()).filter(r => r.status === 'pending').length,
        inProgress: Array.from(activeRides.values()).filter(r => r.status === 'in_progress').length,
      },
      drivers: {
        total: driverLocations.size,
        available: Array.from(driverLocations.values()).filter(loc => loc.isAvailable).length,
        offline: Array.from(driverLocations.values()).filter(loc => !loc.isAvailable).length,
      },
      timestamp: new Date().toISOString()
    }));
  } else {
    res.writeHead(404);
    res.end('Not Found');
  }
});

// ==================== PERIODIC CLEANUP ====================
setInterval(() => {
  const now = Date.now();
  const staleThreshold = 5 * 60 * 1000; // 5 minutes

  // Clean up stale driver locations
  driverLocations.forEach((location, driverId) => {
    if (now - location.timestamp > staleThreshold) {
      logger.warn(`Removing stale location for driver ${driverId}`);
      driverLocations.delete(driverId);
    }
  });

  // Clean up old completed/cancelled rides
  activeRides.forEach((ride, rideId) => {
    if ((ride.status === 'completed' || ride.status === 'cancelled') &&
      now - (ride.completedAt || ride.cancelledAt || ride.createdAt) > staleThreshold) {
      console.log(`Cleaning up old ride ${rideId}`);
      activeRides.delete(rideId);
    }
  });
}, 60000); // Run every minute

// ==================== SERVER START ====================
const PORT = process.env.PORT || 3005;

httpServer.listen(PORT, () => {
  console.log(`🚀 OkraRides Socket Server started`);
  console.log(`📡 Listening on port ${PORT}`);
  console.log(`🌍 Environment: ${environment}`);
  console.log(`🔐 Allowed origins: ${allowedOrigins.join(', ')}`);
});

// ==================== GRACEFUL SHUTDOWN ====================
process.on('SIGTERM', () => {
  console.log('SIGTERM received, closing server gracefully...');
  httpServer.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received, closing server gracefully...');
  httpServer.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

expo native app inspirations of structure and how some stuff like file structure and location and sockets are handled, notifications as well

// index.ts or App.tsx root
import AppContent from 'AppContent';
import { SafeAreaProvider } from 'react-native-safe-area-context';

export default function App() {
  return (
    <SafeAreaProvider>
      <AppContent />
    </SafeAreaProvider>
  );
}

//OkraApp\AppContent.tsx
import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  StatusBar, Platform, AppState, StyleSheet, View, Text, BackHandler, TouchableOpacity,
  Image,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import NetInfo from '@react-native-community/netinfo';

import FloatingBubbleService from './src/services/FloatingBubbleService';
import BackgroundService from './src/services/BackgroundService';
import DeviceSocketService from './src/services/DeviceSocketService';
import LocationService from './src/services/LocationService';
import NotificationService from './src/services/NotificationService';
import PermissionManager from './src/services/PermissionManager';
import AudioService from './src/services/AudioService';
import { getDeviceInfo } from './src/utils/device-info';
import { logger } from './src/utils/logger';
import { SOCKET_EVENTS, WEBVIEW_EVENTS, CONSTANTS } from './src/utils/constants';
import type { WebViewMessage } from './src/types/messages';
import { RideRequestModal } from './src/components/RideRequestModal';
import { DeliveryRequestModal } from './src/components/DeliveryRequestModal';
import { LinearGradient } from 'expo-linear-gradient';
import PermissionsVideoModal from './src/components/PermissionsVideoModal'
import { ConnectionLostBanner } from './src/components/ConnectionLostBanner';
import OfflineScreen from '@components/OfflineScreen';

// ─────────────────────────────────────────────────────────────────────────────
// MODULE-LEVEL BRIDGES
//
// Socket handlers execute in a native-bridge callback context detached from
// React 18's scheduler.  Writing to a plain JS object and flushing via
// setInterval (which IS on the React JS thread) guarantees state commits.
// ─────────────────────────────────────────────────────────────────────────────
const _bridge = {
  // Ride
  pendingRideRequest: null as any,
  pendingVisible: null as boolean | null,
  // Delivery
  pendingDeliveryRequest: null as any,
  pendingDeliveryVisible: null as boolean | null,
  // Shared
  webViewRef: null as React.RefObject<WebView | null> | null,
};
// ─────────────────────────────────────────────────────────────────────────────

TaskManager.defineTask(CONSTANTS.TASKS.NOTIFICATION_HANDLER, async ({ data, error }: any) => {
  if (error) { logger.error('Background notification task error:', error); return; }
  if (data) { await NotificationService.handleBackgroundNotification(data); }
});

const API_URL = CONSTANTS.BACKEND_URL
const FRONTEND_URL = CONSTANTS.FRONTEND_URLS.landing

const getFrontendUrls = async () => {
  try {
    const response = await fetch(`${API_URL}/frontend-url`);
    if (!response.ok) throw new Error('Failed to fetch URLs');
    const res = await response.json();
    return res?.data?.paths || {};
  } catch (error) {
    logger.error('Error fetching frontend URLs:', error);
    return {};
  }
}


export default function AppContent() {
  const webViewRef = useRef<WebView>(null);
  const [appState, setAppState] = useState(AppState.currentState);
  const [servicesInitialized, setServicesInitialized] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [isConnected, setIsConnected] = useState(true);
  const [showFloatingBubble, setShowFloatingBubble] = useState(false)
  const [appBackGroundColor, setAppBackGroundColor] = useState('#FFFFFF');
  const [is404, setIs404] = useState(false);
  const [currentUrl, setCurrentUrl] = useState(FRONTEND_URL);

  const deviceIdRef = useRef<string | null>(null);
  const userIdRef = useRef<string | number | null>(null);
  const frontendNameRef = useRef<string | null>(null);
  const isOnlineRef = useRef<boolean>(false);

  // ── Ride request modal state ──
  const [showRideRequestModal, setShowRideRequestModal] = useState(false);
  const [currentRideRequest, setCurrentRideRequest] = useState<any>(null);
  const [frontendUrl, setFrontendUrl] = useState(FRONTEND_URL)
  // ── Delivery request modal state ──
  const [showDeliveryRequestModal, setShowDeliveryRequestModal] = useState(false);
  const [currentDeliveryRequest, setCurrentDeliveryRequest] = useState<any>(null);

  useEffect(() => {
    const getFrontendUrl = async () => { // even though we have the frotend url set in the constants file, sometimes we could change the frontend url depending on branding or company needs
      const urls = await getFrontendUrls();
      setFrontendUrl(urls['okra-frontend-app'] || FRONTEND_URL)
    }
    getFrontendUrl()
  }, [])

  // Keep bridge webViewRef current
  useEffect(() => { _bridge.webViewRef = webViewRef; }, []);

  // ─────────────────────────────────────────────────────────────────────────
  // HARDWARE BACK BUTTON
  // ─────────────────────────────────────────────────────────────────────────
  const [canGoBack, setCanGoBack] = useState(false);

  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      // 1. If a modal is visible, close it first
      if (showRideRequestModal) {
        setShowRideRequestModal(false);
        return true;
      }
      if (showDeliveryRequestModal) {
        setShowDeliveryRequestModal(false);
        return true;
      }
      // 2. If showing the 404 screen, reset it and reload
      if (is404) {
        setIs404(false)
        // webViewRef.current?.reload();
        webViewRef.current?.injectJavaScript(`window.location = ""`);
        return true;
      }
      // 3. Navigate back in the WebView if possible
      if (canGoBack && webViewRef.current) {
        webViewRef.current.goBack();
        return true;
      }
      // 4. Let the system handle it (exit app)
      return false;
    });
    return () => backHandler.remove();
  }, [showRideRequestModal, showDeliveryRequestModal, is404, canGoBack]);
  // ─────────────────────────────────────────────────────────────────────────

  // ─────────────────────────────────────────────────────────────────────────
  // BRIDGE FLUSH — 300 ms interval on the React JS thread
  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    const id = setInterval(() => {
      // Ride flush
      if (_bridge.pendingVisible !== null) {
        const visible = _bridge.pendingVisible;
        const data = _bridge.pendingRideRequest;
        _bridge.pendingVisible = null;
        _bridge.pendingRideRequest = null;
        logger.info('[Bridge flush] ride modal rideId:', data?.rideId);
        setCurrentRideRequest(data);
        setShowRideRequestModal(visible);
      }
      // Delivery flush
      if (_bridge.pendingDeliveryVisible !== null) {
        const visible = _bridge.pendingDeliveryVisible;
        const data = _bridge.pendingDeliveryRequest;
        _bridge.pendingDeliveryVisible = null;
        _bridge.pendingDeliveryRequest = null;
        logger.info('[Bridge flush] delivery modal deliveryId:', data?.deliveryId);
        setCurrentDeliveryRequest(data);
        setShowDeliveryRequestModal(visible);
      }
    }, 300);
    return () => clearInterval(id);
  }, []);
  // ─────────────────────────────────────────────────────────────────────────



  const sendToWebView = useCallback((data: any) => {
    if (!webViewRef.current) { logger.warn('Cannot send to WebView: ref is null'); return; }
    webViewRef.current.postMessage(JSON.stringify({ type: data.type, payload: data.payload ?? {} }));
  }, []);

  // ─── Normalize raw delivery data into the shape DeliveryRequestModal expects ───
  const normalizeDeliveryRequest = (raw: any): any => {
    const pickup = raw.pickupLocation || raw.pickup || {};
    const dropoff = raw.dropoffLocation || raw.dropoff || {};
    return {
      deliveryId: raw.deliveryId || raw.id,
      rideCode: raw.rideCode || `DEL-${raw.deliveryId || raw.id}`,
      senderName: raw.senderName || raw.sender?.name,
      sender: {
        name: raw.senderName || raw.sender?.name || 'Sender',
        rating: raw.sender?.rating || 5.0,
        totalDeliveries: raw.sender?.totalDeliveries || 0,
      },
      pickupLocation: {
        address: pickup.address || raw.pickupAddress || 'Pickup location',
        lat: pickup.lat || 0,
        lng: pickup.lng || 0,
        name: pickup.name,
      },
      dropoffLocation: {
        address: dropoff.address || raw.dropoffAddress || 'Dropoff location',
        lat: dropoff.lat || 0,
        lng: dropoff.lng || 0,
        name: dropoff.name,
      },
      distance: raw.distance || 0,
      estimatedFare: raw.estimatedFare || raw.fare || 0,
      packageType: raw.packageType || null,
      isFragile: raw.isFragile || false,
      weightKg: raw.weightKg || null,
      recipientName: raw.recipientName || raw.recipient?.name || null,
    };
  };

  const normalizeRideRequest = (raw: any): any => {
    const pickup = raw.pickupLocation || raw.pickup || {};
    const dropoff = raw.dropoffLocation || raw.dropoff || {};
    return {
      rideId: raw.rideId || raw.id,
      rideCode: raw.rideCode || `RIDE-${raw.rideId || raw.id}`,
      riderName: raw.riderName || raw.rider?.name,
      rider: {
        name: raw.riderName || raw.rider?.name || 'Rider',
        rating: raw.rider?.rating || 5.0,
        totalRides: raw.rider?.totalRides || 0,
      },
      pickupLocation: {
        address: pickup.address || raw.pickupAddress || 'Pickup location',
        lat: pickup.lat || 0, lng: pickup.lng || 0, name: pickup.name,
      },
      dropoffLocation: {
        address: dropoff.address || raw.dropoffAddress || 'Dropoff location',
        lat: dropoff.lat || 0, lng: dropoff.lng || 0, name: dropoff.name,
      },
      distance: raw.distance || 0,
      estimatedFare: raw.estimatedFare || raw.fare || 0,
    };
  };

  const showBubbleTemporarily = async (data: any, type: String) => {
    if (currentRideRequest || currentDeliveryRequest || showRideRequestModal || showDeliveryRequestModal) {
      await FloatingBubbleService.stop()
      return // don't have the draw over overlay the request overlay
    }
    try {
      if (type === "ride") {
        const dataObject = { ...data }
        console.log('request data dataObject', dataObject)
        await FloatingBubbleService.showRideCard(data)
      }
      else { // type === "delivery"
        console.log('request data delivery', data)
        await FloatingBubbleService.showDeliveryCard(normalizeDeliveryRequest(data));
      }
      //await FloatingBubbleService.start(); // show the bubble

      setTimeout(async () => {
        try {
          await FloatingBubbleService.stop(); // hide after 10s
        } catch (err) {
          console.log('Error stopping bubble:', err);
        }
      }, 10000); // 10,000ms = 10 seconds
    } catch (err) {
      console.log('Error starting bubble:', err);
    }
  }

  // ─── Accept Ride ─────────────────────────────────────────────────────────
  const handleAcceptRide = async (rideId: string) => {
    logger.info('Accepting ride:', rideId);
    if (!currentRideRequest) { logger.error('No current ride request data'); return; }
    setShowRideRequestModal(false);
    try {
      setIsLoading(true);
      const { deviceId } = await getDeviceInfo();
      const response = await fetch(`${API_URL}/devices/acceptride/${deviceId}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
      });
      if (!response.ok) throw new Error('Failed to accept ride');
      const result = await response.json();
      logger.info('Ride accepted successfully:', result);
      await FloatingBubbleService.decrementBadge();
      await DeviceSocketService.emit(SOCKET_EVENTS.RIDE.ACCEPTED, { rideId });
      const urls = await getFrontendUrls()
      const userType = currentRideRequest.userType;
      let targetUrl = '';
      if (userType === 'driver') targetUrl = urls['okra-driver-app'] || 'http://10.196.215.23:3002';
      else if (userType === 'delivery') targetUrl = urls['okra-delivery-app'] || 'http://10.196.215.23:3003';
      else if (userType === 'conductor') targetUrl = urls['okra-conductor-app'] || 'http://10.196.215.23:3004';
      else targetUrl = urls['okra-driver-app'] || 'http://10.196.215.23:3002';
      if (webViewRef.current) {
        webViewRef.current.injectJavaScript(`window.location.href = "${targetUrl}/active-ride/${rideId}";`);
      }
      setCurrentRideRequest(null);
    } catch (error) {
      logger.error('Error accepting ride:', error);
      setShowRideRequestModal(true);
    } finally {
      setIsLoading(false);
    }
  };

  // ─── Decline Ride ─────────────────────────────────────────────────────────
  const handleDeclineRide = async (rideId: string) => {
    logger.info('Declining ride:', rideId);
    if (!currentRideRequest) return;
    setShowRideRequestModal(false);
    try {
      setIsLoading(true);
      const response = await fetch(`${API_URL}/rides/${rideId}/decline`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: 'Driver declined' }),
      });
      if (!response.ok) throw new Error('Failed to decline ride');
      await FloatingBubbleService.decrementBadge();
      await DeviceSocketService.emit(SOCKET_EVENTS.RIDE.DECLINE, { rideId, reason: 'Driver declined' });
      setCurrentRideRequest(null);
    } catch (error) {
      logger.error('Error declining ride:', error);
      setCurrentRideRequest(null);
    } finally {
      setIsLoading(false);
    }
  };

  // ─── Accept Delivery ──────────────────────────────────────────────────────
  const handleAcceptDelivery = async (deliveryId: string) => {
    logger.info('Accepting delivery:', deliveryId);
    if (!currentDeliveryRequest) { logger.error('No current delivery request data'); return; }
    setShowDeliveryRequestModal(false);
    try {
      setIsLoading(true);
      const { deviceId } = await getDeviceInfo();
      // Re-use the same device accept endpoint — pass deliveryId instead of rideId
      const response = await fetch(`${API_URL}/devices/acceptdelivery/${deviceId}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deliveryId }),
      }); // becasue if you accepted the ride straight up, you would be unauthorized, since modal exist outside the frontend which has token

      if (!response.ok) throw new Error('Failed to accept delivery');
      await FloatingBubbleService.decrementBadge();
      await DeviceSocketService.emit(SOCKET_EVENTS.DELIVERY.ACCEPTED, { deliveryId });
      const urls = await getFrontendUrls();
      const targetUrl = urls['okra-delivery-app'] || 'http://10.196.215.23:3003';
      if (webViewRef.current) {
        webViewRef.current.injectJavaScript(`window.location.href = "${targetUrl}/active-delivery/${deliveryId}";`);
      }
      setCurrentDeliveryRequest(null);
    } catch (error) {
      logger.error('Error accepting delivery:', error);
      setShowDeliveryRequestModal(true);
    } finally {
      setIsLoading(false);
    }
  };

  // ─── Decline Delivery ─────────────────────────────────────────────────────
  const handleDeclineDelivery = async (deliveryId: string) => {
    logger.info('Declining delivery:', deliveryId);
    if (!currentDeliveryRequest) return;
    setShowDeliveryRequestModal(false);
    try {
      setIsLoading(true);
      await fetch(`${API_URL}/deliveries/${deliveryId}/decline`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: 'Driver declined' }),
      });
      await FloatingBubbleService.decrementBadge();
      await DeviceSocketService.emit(SOCKET_EVENTS.DELIVERY.TAKEN, { deliveryId });
      setCurrentDeliveryRequest(null);
    } catch (error) {
      logger.error('Error declining delivery:', error);
      setCurrentDeliveryRequest(null);
    } finally {
      setIsLoading(false);
    }
  };

  const handleActiveRide = async () => {
    try {
      const { deviceId } = await getDeviceInfo();
      const rideResponse = await fetch(`${API_URL}/devices/activeride/${deviceId}`);
      if (!rideResponse.ok) return;
      const rideRes = await rideResponse.json();
      if (!rideRes.data || !rideRes.success) return;
      const urls = await getFrontendUrls();
      const ride = rideRes.data;
      if (rideRes.userRole === 'rider') {
        if (ride.rideStatus === 'pending') {
          webViewRef.current?.injectJavaScript(`window.location.href = "${urls['okra-rider-app']}/finding-driver?rideId=${ride.id}";`);
        } else if (['accepted', 'arrived', 'passenger_onboard'].includes(ride.rideStatus)) {
          webViewRef.current?.injectJavaScript(`window.location.href = "${urls['okra-rider-app']}/tracking?rideId=${ride.id}";`);
        }
      } else if (rideRes.userRole === 'driver') {
        if (['accepted', 'arrived', 'passenger_onboard'].includes(ride.rideStatus)) {
          webViewRef.current?.injectJavaScript(`window.location.href = "${urls['okra-driver-app']}/active-ride/${ride.id}";`);
        }
      } else if (rideRes.userRole === 'delivery') {
        if (['accepted', 'arrived', 'passenger_onboard'].includes(ride.rideStatus)) {
          webViewRef.current?.injectJavaScript(`window.location.href = "${urls['okra-delivery-app']}/active-delivery/${ride.id}";`);
        }
      } else if (rideRes.userRole === 'conductor') {
        if (['accepted', 'arrived', 'passenger_onboard'].includes(ride.rideStatus)) {
          webViewRef.current?.injectJavaScript(`window.location.href = "${urls['okra-conductor-app']}/active-ride/${ride.id}";`);
        }
      }
    } catch (error) { logger.error('Error handling active ride:', error); }
  };

  const fetchPendingRideRequest = async () => {
    try {
      const { deviceId } = await getDeviceInfo();
      const response = await fetch(`${API_URL}/devices/pending-ride/${deviceId}`);
      const result = await response.json();
      if (result.success && result.data?.length > 0) {
        const pendingRide = result.data[0];
        if (pendingRide?.rideStatus && pendingRide?.rideStatus !== "pending") {
          setShowRideRequestModal(false);
        }
        setCurrentRideRequest({
          rideId: pendingRide.rideId, rideCode: pendingRide.rideCode,
          riderName: pendingRide.rider?.name,
          rider: { name: pendingRide.rider?.name, rating: 5.0, totalRides: 0 },
          pickupLocation: pendingRide.pickupLocation,
          dropoffLocation: pendingRide.dropoffLocation,
          distance: pendingRide.distance, estimatedFare: pendingRide.estimatedFare,
        })
      }
    } catch (error) { logger.error('Error fetching pending ride request:', error); }
  };

  const fetchPendingDeliveryRequest = async () => {
    try {
      const { deviceId } = await getDeviceInfo();
      const response = await fetch(`${API_URL}/devices/pending-delivery/${deviceId}`);
      const result = await response.json();
      if (result.success && result.data?.length > 0) {
        const pending = result.data[0];
        if (pending?.rideStatus && pending?.rideStatus !== "pending") {
          setShowDeliveryRequestModal(false)
        }
        setCurrentDeliveryRequest(normalizeDeliveryRequest({
          deliveryId: pending.deliveryId,
          rideCode: pending.rideCode,
          senderName: pending.sender?.name,
          sender: pending.sender,
          pickupLocation: pending.pickupLocation,
          dropoffLocation: pending.dropoffLocation,
          distance: pending.distance,
          estimatedFare: pending.estimatedFare,
          packageType: pending.package?.packageType,
          isFragile: pending.package?.fragile,
          weightKg: pending.package?.weight,
          recipientName: pending.package?.recipientName,
        }));
        setShowDeliveryRequestModal(true);
      }
    } catch (error) {
      logger.error('Error fetching pending delivery request:', error);
    }
  };

  // ── Notifications init ──
  useEffect(() => {
    NotificationService.initialize(sendToWebView);

    // Register action button categories for ride & delivery requests
    const registerCategories = async () => {
      await Notifications.setNotificationCategoryAsync('ride_request', [
        {
          identifier: 'accept',
          buttonTitle: '✅ Accept',
          options: { opensAppToForeground: true },
        },
        {
          identifier: 'decline',
          buttonTitle: '❌ Decline',
          options: { opensAppToForeground: false, isDestructive: true },
        },
      ]);

      await Notifications.setNotificationCategoryAsync('delivery_request', [
        {
          identifier: 'accept',
          buttonTitle: '✅ Accept',
          options: { opensAppToForeground: true },
        },
        {
          identifier: 'decline',
          buttonTitle: '❌ Decline',
          options: { opensAppToForeground: false, isDestructive: true },
        },
      ]);
    };

    registerCategories();
    return () => { NotificationService.cleanup(); };
  }, [sendToWebView]);

  // ── Notification response listener ──
  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener(response => {
      const { actionIdentifier, notification } = response;
      const data = notification.request.content.data;
      if (data.type === 'ride_request') {
        if (actionIdentifier === 'accept') { setCurrentRideRequest(data); handleAcceptRide(String(data.rideId)); }
        else if (actionIdentifier === 'decline') { setCurrentRideRequest(data); handleDeclineRide(String(data.rideId)); }
        else if (actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER) { setCurrentRideRequest(data); setShowRideRequestModal(true); }
      }
      if (data.type === 'delivery_request') {
        if (actionIdentifier === 'accept') { setCurrentDeliveryRequest(normalizeDeliveryRequest(data)); handleAcceptDelivery(String(data.deliveryId)); }
        else if (actionIdentifier === 'decline') { setCurrentDeliveryRequest(normalizeDeliveryRequest(data)); handleDeclineDelivery(String(data.deliveryId)); }
        else if (actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER) { setCurrentDeliveryRequest(normalizeDeliveryRequest(data)); setShowDeliveryRequestModal(true); }
      }
    });
    return () => subscription.remove();
  }, []);

  // ── Network + active ride check ──
  useEffect(() => {
    handleActiveRide();
    fetchPendingRideRequest();
    fetchPendingDeliveryRequest();
    const unsubscribe = NetInfo.addEventListener(state => {
      setIsConnected(state.isConnected ?? false);
      if (state.isConnected && servicesInitialized && !DeviceSocketService.isConnected()) {
        DeviceSocketService.reconnect();
      }
    });
    return () => unsubscribe();
  }, [servicesInitialized]);

  // ── App state listener ──
  useEffect(() => {
    const subscription = AppState.addEventListener('change', async (nextAppState) => {
      if (appState.match(/inactive|background/) && nextAppState === 'active') {
        handleActiveRide();
        fetchPendingRideRequest();
        fetchPendingDeliveryRequest();
        if (await FloatingBubbleService.isShowing()) await FloatingBubbleService.stop();
        if (servicesInitialized && !DeviceSocketService.isConnected()) await DeviceSocketService.reconnect();
        sendToWebView({ type: WEBVIEW_EVENTS.APP_RESUMED, payload: {} });
      } else if (nextAppState === 'background') {
        if (servicesInitialized && Platform.OS === 'android' && frontendNameRef.current !== 'rider') {
          await BackgroundService.ensureForegroundService();
        }
      }
      setAppState(nextAppState);
    });
    return () => subscription.remove();
  }, [appState, servicesInitialized, sendToWebView]);


  // ── Socket listeners ──────────────────────────────────────────────────────
  const setupSocketListeners = useCallback((deviceId: string, frontendName: string) => {
    logger.info(`Setting up socket listeners for ${frontendName}`);

    // ── Location request from backend ─────────────────────────────────────
    DeviceSocketService.on(SOCKET_EVENTS.CONNECTION.GET_CURRENT_LOCATION, async () => {
      try {
        const location = await LocationService.getCurrentLocation();
        if (location && _bridge.webViewRef?.current) {
          _bridge.webViewRef.current.postMessage(JSON.stringify({
            type: WEBVIEW_EVENTS.LOCATION_UPDATE,
            payload: {
              lat: location.coords.latitude, lng: location.coords.longitude,
              accuracy: location.coords.accuracy, heading: location.coords.heading, speed: location.coords.speed,
            },
          }));
        }
      } catch (error) { logger.error('Error getting location on request:', error); }
    });

    DeviceSocketService.on('showNotification', async (notification: any) => {
      await NotificationService.show(notification);
      sendToWebView({ type: WEBVIEW_EVENTS.NOTIFICATION_RECEIVED, payload: notification });
    });

    // ── Draw-over (Android, non-rider) ────────────────────────────────────
    if (Platform.OS === 'android' && frontendName !== 'rider') {
      DeviceSocketService.on('showDrawOver', async (overlayData: any) => {
        console.log('socketlog- showDrawOver:', overlayData?.rideId ?? overlayData?.deliveryId);

        // Delivery draw-over — forward as delivery request
        if (overlayData.deliveryId) {
          await AudioService.playAlert('ride_request');
          await FloatingBubbleService.incrementBadge();
          await FloatingBubbleService.showRipple();
          const hasPermission = await PermissionManager.checkDrawOverPermission();
          if (hasPermission) await BackgroundService.showRideRequest(overlayData, 'delivery');
          let senderName = overlayData
            ? (overlayData.senderName || 'Sender')
            : 'Sender';
          if (senderName === "null null") {
            senderName = "Sender"
          }
          await NotificationService.showRideRequest({
            rideId: overlayData.deliveryId, rideCode: overlayData.rideCode,
            riderName: senderName,
            pickupAddress: overlayData.pickupLocation?.address || 'Pickup',
            dropoffAddress: overlayData.dropoffLocation?.address || 'Dropoff',
            estimatedFare: overlayData.estimatedFare || 0, distance: overlayData.distance || 0,
            pickupLocation: overlayData.pickupLocation, dropoffLocation: overlayData.dropoffLocation,
          });
          sendToWebView({ type: WEBVIEW_EVENTS.DELIVERY_REQUEST_RECEIVED, payload: overlayData });
          return;
        }

        // Ride draw-over (original logic)
        if (overlayData.shouldDrawOver === false) {
          let riderName = overlayData
            ? (overlayData.riderName || 'Passenger')
            : 'Passenger';
          if (riderName === "null null") {
            riderName = "Passenger"
          }
          await FloatingBubbleService.incrementBadge();
          await FloatingBubbleService.showRipple();
          await NotificationService.showRideRequest({
            rideId: overlayData.rideId, rideCode: overlayData.rideCode, riderName: riderName,
            pickupAddress: overlayData.pickupLocation?.address || overlayData.pickupAddress || 'Pickup',
            dropoffAddress: overlayData.dropoffLocation?.address || overlayData.dropoffAddress || 'Dropoff',
            estimatedFare: overlayData.estimatedFare || 0, distance: overlayData.distance || 0,
            pickupLocation: overlayData.pickupLocation, dropoffLocation: overlayData.dropoffLocation,
          });
          sendToWebView({ type: WEBVIEW_EVENTS.RIDE_REQUEST_NEW, payload: overlayData });
          return;
        }
        await AudioService.playAlert('ride_request');
        await FloatingBubbleService.incrementBadge();
        await FloatingBubbleService.showRipple();
        const hasPermission = await PermissionManager.checkDrawOverPermission();
        if (hasPermission) await BackgroundService.showRideRequest(overlayData);
        let riderName = overlayData
          ? (overlayData.riderName || 'Passenger')
          : 'Passenger';
        if (riderName === "null null") {
          riderName = "Passenger"
        }
        await NotificationService.showRideRequest({
          rideId: overlayData.rideId, rideCode: overlayData.rideCode, riderName: riderName,
          pickupAddress: overlayData.pickupLocation?.address || overlayData.pickupAddress || 'Pickup',
          dropoffAddress: overlayData.dropoffLocation?.address || overlayData.dropoffAddress || 'Dropoff',
          estimatedFare: overlayData.estimatedFare || 0, distance: overlayData.distance || 0,
          pickupLocation: overlayData.pickupLocation, dropoffLocation: overlayData.dropoffLocation,
        });
        sendToWebView({ type: WEBVIEW_EVENTS.RIDE_REQUEST_NEW, payload: overlayData });
      });
    }

    // ═════════════════════════════════════════════════════════════════════
    // RIDE EVENTS (unchanged)
    // ═════════════════════════════════════════════════════════════════════

    DeviceSocketService.on(SOCKET_EVENTS.RIDE.REQUEST_CREATED, (data: any) => {
      console.log('socketlog- ride:request:created');
      sendToWebView({ type: WEBVIEW_EVENTS.RIDE_REQUEST_CREATED, payload: data });
    });

    DeviceSocketService.on(SOCKET_EVENTS.RIDE.REQUEST_NEW, async (data: any) => {
      console.log('socketlog- ride:request:new — writing to bridge, rideId:', data?.rideId);
      if (frontendNameRef.current === "rider") {
        return
      }
      await AudioService.playAlert('ride_request');
      await FloatingBubbleService.incrementBadge();
      await FloatingBubbleService.showRipple();
      _bridge.pendingRideRequest = data;
      _bridge.pendingVisible = true;
      let riderName = data
        ? (data.riderName || 'Passenger')
        : 'Passenger';
      if (riderName === "null null") {
        riderName = "Passenger"
      }
      await NotificationService.showRideRequest({
        rideId: data.rideId, rideCode: data.rideCode, riderName: riderName,
        pickupAddress: data.pickupLocation?.address || data.pickupAddress || 'Pickup',
        dropoffAddress: data.dropoffLocation?.address || data.dropoffAddress || 'Dropoff',
        estimatedFare: data.estimatedFare || 0, distance: data.distance || 0,
        pickupLocation: data.pickupLocation, dropoffLocation: data.dropoffLocation,
      });
      const hasPermission = await PermissionManager.checkDrawOverPermission();
      if (hasPermission) await BackgroundService.showRideRequest(data);
      sendToWebView({ type: WEBVIEW_EVENTS.RIDE_REQUEST_NEW, payload: data });
    })

    DeviceSocketService.on(SOCKET_EVENTS.RIDE.REQUEST_RECEIVED, async (data: any) => {
      if (frontendNameRef.current === "rider") {
        return
      }
      console.log('socketlog- ride:request:received — writing to bridge, rideId:', data?.rideId);
      await AudioService.playAlert('ride_request');
      showBubbleTemporarily(data, 'ride')
      await FloatingBubbleService.incrementBadge();
      await FloatingBubbleService.showRipple();
      _bridge.pendingRideRequest = normalizeRideRequest(data);
      _bridge.pendingVisible = true;
      let riderName = data
        ? (data.riderName || 'Passenger')
        : 'Passenger';
      if (riderName === "null null") {
        riderName = "Passenger"
      }
      await NotificationService.showRideRequest({
        rideId: data.rideId, rideCode: data.rideCode, riderName: riderName,
        pickupAddress: data.pickupLocation?.address || data.pickupAddress || 'Pickup',
        dropoffAddress: data.dropoffLocation?.address || data.dropoffAddress || 'Dropoff',
        estimatedFare: data.estimatedFare || 0, distance: data.distance || 0,
        pickupLocation: data.pickupLocation, dropoffLocation: data.dropoffLocation,
      });
      const hasPermission = await PermissionManager.checkDrawOverPermission();
      if (hasPermission) await BackgroundService.showRideRequest(data);
      sendToWebView({ type: WEBVIEW_EVENTS.RIDE_REQUEST_RECEIVED, payload: data });
    });

    DeviceSocketService.on(SOCKET_EVENTS.RIDE.ACCEPTED, async (data: any) => {
      const urls = await getFrontendUrls();
      if (webViewRef.current && frontendNameRef.current !== 'rider') {
        webViewRef.current?.injectJavaScript(`window.location.href = "${urls['okra-rider-app']}/"`);
      }
      await NotificationService.showHighPriority({ title: 'Ride Accepted', body: 'Your driver has accepted the ride request', data });
      sendToWebView({ type: WEBVIEW_EVENTS.RIDE_ACCEPTED, payload: data });
    });

    DeviceSocketService.on(SOCKET_EVENTS.RIDE.TAKEN, (data: any) => {
      if (frontendNameRef.current === "rider") {
        return
      }
      sendToWebView({ type: WEBVIEW_EVENTS.RIDE_TAKEN, payload: data });
    });
    DeviceSocketService.on(SOCKET_EVENTS.RIDE.TRIP_STARTED, async (data: any) => {
      await NotificationService.show({ title: 'Trip Started', body: 'Your trip has begun. Safe travels!', data });
      if (frontendNameRef.current !== "rider") {
        return
      }
      sendToWebView({ type: WEBVIEW_EVENTS.TRIP_STARTED, payload: data });
    })
    DeviceSocketService.on(SOCKET_EVENTS.RIDE.TRIP_COMPLETED, async (data: any) => { await NotificationService.show({ title: 'Trip Completed', body: `Fare: K${data.finalFare?.toFixed(2) || 0}`, data }); sendToWebView({ type: WEBVIEW_EVENTS.TRIP_COMPLETED, payload: data }); });
    DeviceSocketService.on(SOCKET_EVENTS.RIDE.CANCELLED, async (data: any) => {
      setShowRideRequestModal(false)
      await NotificationService.show({ title: 'Ride Cancelled', body: data.reason || 'The ride has been cancelled', data });
      sendToWebView({ type: WEBVIEW_EVENTS.RIDE_CANCELLED, payload: data });
    })
    DeviceSocketService.on(SOCKET_EVENTS.RIDE.ACCEPT_SUCCESS, (data: any) => {
      sendToWebView({ type: WEBVIEW_EVENTS.RIDE_ACCEPT_SUCCESS, payload: data })
    });
    DeviceSocketService.on(SOCKET_EVENTS.RIDE.DECLINE_SUCCESS, (data: any) => { sendToWebView({ type: WEBVIEW_EVENTS.RIDE_DECLINE_SUCCESS, payload: data }); });

    DeviceSocketService.on(SOCKET_EVENTS.DRIVER.ARRIVED, async (data: any) => {
      const urls = await getFrontendUrls();
      // if (webViewRef.current && frontendNameRef.current === 'rider') {
      //   webViewRef.current?.injectJavaScript(`window.location.href = "${urls['okra-rider-app']}/"`);
      // }
      if (webViewRef.current && frontendNameRef.current !== 'rider') {
        return
      }
      await AudioService.playAlert('driver_arrived');
      await NotificationService.showHighPriority({ title: 'Driver Arrived', body: 'Your driver is waiting for you', data });
      sendToWebView({ type: WEBVIEW_EVENTS.DRIVER_ARRIVED, payload: data });
    });

    DeviceSocketService.on(SOCKET_EVENTS.RIDE.PAYMENT_REQUESTED, async (data: any) => {
      await NotificationService.showHighPriority({ title: 'Payment Required', body: `Please pay K${data.finalFare?.toFixed(2) || '0.00'} for your trip`, data });
      sendToWebView({ type: WEBVIEW_EVENTS.PAYMENT_REQUESTED, payload: data });
    });

    // ═════════════════════════════════════════════════════════════════════
    // DELIVERY EVENTS — new block
    // ═════════════════════════════════════════════════════════════════════

    // Delivery request sent to driver — show modal via bridge (same pattern as rides)
    DeviceSocketService.on(SOCKET_EVENTS.DELIVERY.REQUEST_SENT, async (data: any) => {
      console.log('socketlog- delivery:request:sent — writing to bridge, deliveryId:', data?.deliveryId);
      if (frontendNameRef.current === "rider") {
        return
      }
      await AudioService.playAlert('ride_request');
      await FloatingBubbleService.incrementBadge();
      await FloatingBubbleService.showRipple();
      _bridge.pendingDeliveryRequest = normalizeDeliveryRequest(data);
      _bridge.pendingDeliveryVisible = true;
      let senderName = data
        ? (data.senderName || 'Sender')
        : 'Sender';
      if (senderName === "null null") {
        senderName = "Sender"
      }
      await NotificationService.showRideRequest({
        rideId: data.deliveryId, rideCode: data.rideCode,
        riderName: senderName,
        pickupAddress: data.pickupLocation?.address || 'Pickup',
        dropoffAddress: data.dropoffLocation?.address || 'Dropoff',
        estimatedFare: data.estimatedFare || 0, distance: data.distance || 0,
        pickupLocation: data.pickupLocation, dropoffLocation: data.dropoffLocation,
      });
      const hasPermission = await PermissionManager.checkDrawOverPermission();
      if (hasPermission) await BackgroundService.showRideRequest({ ...data, rideId: data.deliveryId }, 'delivery');
      sendToWebView({ type: WEBVIEW_EVENTS.DELIVERY_REQUEST_SENT, payload: data });
    });

    DeviceSocketService.on(SOCKET_EVENTS.DELIVERY.REQUEST_RECEIVED, async (data: any) => {
      console.log('socketlog- delivery:request:received — writing to bridge, deliveryId:', data?.deliveryId);
      if (frontendNameRef.current === "rider") {
        return
      }
      await AudioService.playAlert('ride_request');
      showBubbleTemporarily(data, 'delivery')
      await FloatingBubbleService.incrementBadge();
      await FloatingBubbleService.showRipple();
      _bridge.pendingDeliveryRequest = normalizeDeliveryRequest(data);
      _bridge.pendingDeliveryVisible = true;
      let senderName = data
        ? (data.senderName || 'Sender')
        : 'Sender';
      if (senderName === "null null") {
        senderName = "Sender"
      }
      await NotificationService.showRideRequest({
        rideId: data.deliveryId, rideCode: data.rideCode,
        riderName: senderName,
        pickupAddress: data.pickupLocation?.address || 'Pickup',
        dropoffAddress: data.dropoffLocation?.address || 'Dropoff',
        estimatedFare: data.estimatedFare || 0, distance: data.distance || 0,
        pickupLocation: data.pickupLocation, dropoffLocation: data.dropoffLocation,
      });
      sendToWebView({ type: WEBVIEW_EVENTS.DELIVERY_REQUEST_RECEIVED, payload: data });
    });

    DeviceSocketService.on(SOCKET_EVENTS.DELIVERY.ACCEPTED, async (data: any) => {
      await NotificationService.showHighPriority({ title: 'Delivery Accepted', body: 'Your delivery request has been accepted', data });
      if (frontendNameRef.current !== "rider") {
        return
      }
      sendToWebView({ type: WEBVIEW_EVENTS.DELIVERY_ACCEPTED, payload: data });
    });

    DeviceSocketService.on(SOCKET_EVENTS.DELIVERY.TAKEN, (data: any) => {
      if (frontendNameRef.current === "rider") {
        return
      }
      sendToWebView({ type: WEBVIEW_EVENTS.DELIVERY_TAKEN, payload: data });
    });

    DeviceSocketService.on(SOCKET_EVENTS.DELIVERY.DRIVER_ARRIVED, async (data: any) => {
      await AudioService.playAlert('driver_arrived');
      if (frontendNameRef.current !== "rider") {
        return
      }
      await NotificationService.showHighPriority({ title: 'Deliverer Arrived', body: 'Your deliverer has arrived at the pickup', data });
      sendToWebView({ type: WEBVIEW_EVENTS.DELIVERY_DRIVER_ARRIVED, payload: data });
    });

    DeviceSocketService.on(SOCKET_EVENTS.DELIVERY.STARTED, async (data: any) => {
      await NotificationService.show({ title: 'Package Picked Up', body: 'Your package is on its way!', data });
      if (frontendNameRef.current !== "rider") {
        return
      }
      sendToWebView({ type: WEBVIEW_EVENTS.DELIVERY_STARTED, payload: data });
    });

    DeviceSocketService.on(SOCKET_EVENTS.DELIVERY.COMPLETED, async (data: any) => {
      await NotificationService.show({ title: 'Delivery Completed', body: `Fare: K${data.finalFare?.toFixed(2) || 0}`, data });
      sendToWebView({ type: WEBVIEW_EVENTS.DELIVERY_COMPLETED, payload: data });
    });

    DeviceSocketService.on(SOCKET_EVENTS.DELIVERY.CANCELLED, async (data: any) => {
      setShowDeliveryRequestModal(false)
      await NotificationService.show({ title: 'Delivery Cancelled', body: data.reason || 'The delivery has been cancelled', data });
      sendToWebView({ type: WEBVIEW_EVENTS.DELIVERY_CANCELLED, payload: data });
    });

    DeviceSocketService.on(SOCKET_EVENTS.DELIVERY.NO_DRIVERS, async (data: any) => {
      if (frontendNameRef.current !== "rider") {
        return
      }
      await NotificationService.show({ title: 'No Deliverers Available', body: 'No deliverers found in your area. Please try again.', data });
      sendToWebView({ type: WEBVIEW_EVENTS.DELIVERY_NO_DRIVERS, payload: data });
    });

    DeviceSocketService.on(SOCKET_EVENTS.DELIVERY.PAYMENT_REQUESTED, async (data: any) => {
      await NotificationService.showHighPriority({ title: 'Payment Required', body: `Please pay K${data.finalFare?.toFixed(2) || '0.00'} for your delivery`, data });
      sendToWebView({ type: WEBVIEW_EVENTS.DELIVERY_PAYMENT_REQUESTED, payload: data });
    });

    DeviceSocketService.on(SOCKET_EVENTS.DELIVERY.PAYMENT_RECEIVED, async (data: any) => {
      await NotificationService.show({ title: 'Payment Received', body: `K${data.amount ?? data.finalFare ?? ''} received`, data });
      sendToWebView({ type: WEBVIEW_EVENTS.DELIVERY_PAYMENT_RECEIVED, payload: data });
    });

    DeviceSocketService.on(SOCKET_EVENTS.DELIVERY.ONLINE_SUCCESS, (data: any) => {
      sendToWebView({ type: WEBVIEW_EVENTS.DELIVERY_DRIVER_ONLINE_SUCCESS, payload: data });
    });

    DeviceSocketService.on(SOCKET_EVENTS.DELIVERY.OFFLINE_SUCCESS, (data: any) => {
      sendToWebView({ type: WEBVIEW_EVENTS.DELIVERY_DRIVER_OFFLINE_SUCCESS, payload: data });
    });

    DeviceSocketService.on(SOCKET_EVENTS.DELIVERY.FORCED_OFFLINE, async (data: any) => {
      await NotificationService.showHighPriority({ title: 'Account Status', body: data.message || 'You have been taken offline', data });
      sendToWebView({ type: WEBVIEW_EVENTS.DELIVERY_DRIVER_FORCED_OFFLINE, payload: data });
    });

    DeviceSocketService.on(SOCKET_EVENTS.DELIVERY.LOCATION_UPDATED, (data: any) => {
      sendToWebView({ type: WEBVIEW_EVENTS.DELIVERY_LOCATION_UPDATED, payload: data });
    });

    DeviceSocketService.on(SOCKET_EVENTS.DELIVERY.SESSION_REPLACED, async (data: any) => {
      await NotificationService.show({ title: 'Session Replaced', body: data.message || 'You have logged in on another device', data });
      sendToWebView({ type: WEBVIEW_EVENTS.SESSION_REPLACED, payload: data });
    });

    // ═════════════════════════════════════════════════════════════════════
    // SHARED EVENTS (location, payment, subscription, etc.)
    // ═════════════════════════════════════════════════════════════════════

    DeviceSocketService.on(SOCKET_EVENTS.DRIVER.LOCATION_UPDATED, (data: any) => { sendToWebView({ type: WEBVIEW_EVENTS.DRIVER_LOCATION_UPDATED, payload: data }); });
    DeviceSocketService.on(SOCKET_EVENTS.RIDER.LOCATION_UPDATED, (data: any) => { sendToWebView({ type: WEBVIEW_EVENTS.RIDER_LOCATION_UPDATED, payload: data }); });
    DeviceSocketService.on(SOCKET_EVENTS.DRIVER.ONLINE_SUCCESS, (data: any) => { sendToWebView({ type: WEBVIEW_EVENTS.DRIVER_ONLINE_SUCCESS, payload: data }); });
    DeviceSocketService.on(SOCKET_EVENTS.DRIVER.OFFLINE_SUCCESS, (data: any) => { sendToWebView({ type: WEBVIEW_EVENTS.DRIVER_OFFLINE_SUCCESS, payload: data }); });
    DeviceSocketService.on(SOCKET_EVENTS.DRIVER.FORCED_OFFLINE, async (data: any) => {
      await NotificationService.showHighPriority({ title: 'Account Status', body: data.message || 'You have been taken offline', data });
      sendToWebView({ type: WEBVIEW_EVENTS.DRIVER_FORCED_OFFLINE, payload: data });
    });

    DeviceSocketService.on(SOCKET_EVENTS.PAYMENT.PAYMENT_RECEIVED, async (data: any) => {
      await NotificationService.show({ title: 'Payment Received', body: `K${data.amount ?? data.finalFare ?? ''} received via ${data.method === 'cash' ? 'Cash' : 'OkraPay'}`, data });
      sendToWebView({ type: WEBVIEW_EVENTS.PAYMENT_RECEIVED, payload: data });
    });
    DeviceSocketService.on(SOCKET_EVENTS.PAYMENT.SUCCESS, async (data: any) => { await NotificationService.show({ title: 'Payment Successful', body: `K${data.amount?.toFixed(2) || 0} - ${data.type}`, data }); sendToWebView({ type: WEBVIEW_EVENTS.PAYMENT_SUCCESS, payload: data }); });
    DeviceSocketService.on(SOCKET_EVENTS.PAYMENT.FAILED, async (data: any) => { await NotificationService.show({ title: 'Payment Failed', body: data.reason || 'Your payment could not be processed', data }); sendToWebView({ type: WEBVIEW_EVENTS.PAYMENT_FAILED, payload: data }); });

    DeviceSocketService.on(SOCKET_EVENTS.WITHDRAWAL.PROCESSED, async (data: any) => {
      await NotificationService.show({ title: 'Withdrawal Processed', body: `K${data.amount?.toFixed(2) || 0} via ${data.method}`, data });
      sendToWebView({ type: WEBVIEW_EVENTS.WITHDRAWAL_PROCESSED, payload: data });
    });

    DeviceSocketService.on(SOCKET_EVENTS.SUBSCRIPTION.EXPIRING_WARNING, async (data: any) => { await NotificationService.show({ title: 'Subscription Expiring Soon', body: `Your ${data.planName} plan expires in ${data.daysRemaining} days`, data }); sendToWebView({ type: WEBVIEW_EVENTS.SUBSCRIPTION_EXPIRING, payload: data }); });
    DeviceSocketService.on(SOCKET_EVENTS.SUBSCRIPTION.EXPIRED, async (data: any) => { await NotificationService.showHighPriority({ title: 'Subscription Expired', body: data.message || 'Your subscription has expired', data }); sendToWebView({ type: WEBVIEW_EVENTS.SUBSCRIPTION_EXPIRED, payload: data }); });
    DeviceSocketService.on(SOCKET_EVENTS.SUBSCRIPTION.ACTIVATED, async (data: any) => { await NotificationService.show({ title: 'Subscription Activated', body: `Your ${data.planName} plan is now active`, data }); sendToWebView({ type: WEBVIEW_EVENTS.SUBSCRIPTION_ACTIVATED, payload: data }); });

    DeviceSocketService.on(SOCKET_EVENTS.RATING.REQUEST, async (data: any) => { await NotificationService.show({ title: 'Rate Your Experience', body: `Please rate your recent trip`, data }); sendToWebView({ type: WEBVIEW_EVENTS.RATING_REQUEST, payload: data }); });
    DeviceSocketService.on(SOCKET_EVENTS.RATING.SUBMITTED, (data: any) => { sendToWebView({ type: WEBVIEW_EVENTS.RATING_SUBMITTED, payload: data }); });

    DeviceSocketService.on(SOCKET_EVENTS.NOTIFICATION.NEW, async (data: any) => { await NotificationService.show(data); sendToWebView({ type: WEBVIEW_EVENTS.NOTIFICATION_NEW, payload: data }); });
    DeviceSocketService.on(SOCKET_EVENTS.NOTIFICATION.BROADCAST, async (data: any) => { await NotificationService.show({ title: data.title || 'Announcement', body: data.message || data.body, data }); sendToWebView({ type: WEBVIEW_EVENTS.NOTIFICATION_BROADCAST, payload: data }); });

    DeviceSocketService.on(SOCKET_EVENTS.SOS.TRIGGERED, async (data: any) => { await NotificationService.showHighPriority({ title: 'SOS Alert Sent', body: 'Emergency services have been notified', data }); sendToWebView({ type: WEBVIEW_EVENTS.SOS_TRIGGERED, payload: data }); });
    DeviceSocketService.on(SOCKET_EVENTS.SOS.ACKNOWLEDGED, async (data: any) => { await NotificationService.show({ title: 'SOS Acknowledged', body: `Your alert has been acknowledged by ${data.acknowledgedBy}`, data }); sendToWebView({ type: WEBVIEW_EVENTS.SOS_ACKNOWLEDGED, payload: data }); });

    DeviceSocketService.on(SOCKET_EVENTS.AFFILIATE.REFERRAL_SIGNUP, async (data: any) => { await NotificationService.show({ title: 'Referral Signup', body: `${data.referredUser} signed up! +${data.points} points`, data }); sendToWebView({ type: WEBVIEW_EVENTS.AFFILIATE_REFERRAL_SIGNUP, payload: data }); });
    DeviceSocketService.on(SOCKET_EVENTS.AFFILIATE.COMMISSION_EARNED, async (data: any) => { await NotificationService.show({ title: 'Commission Earned', body: `K${data.amount?.toFixed(2) || 0} commission earned`, data }); sendToWebView({ type: WEBVIEW_EVENTS.AFFILIATE_COMMISSION_EARNED, payload: data }); });

    DeviceSocketService.on(SOCKET_EVENTS.SYSTEM.ANNOUNCEMENT, async (data: any) => {
      if (data.priority === 'high' || data.priority === 'urgent') await NotificationService.showHighPriority({ title: 'Important Announcement', body: data.message, data });
      else await NotificationService.show({ title: 'Announcement', body: data.message, data });
      sendToWebView({ type: WEBVIEW_EVENTS.SYSTEM_ANNOUNCEMENT, payload: data });
    });

    DeviceSocketService.on(SOCKET_EVENTS.RIDER.SESSION_REPLACED, async (data: any) => { await NotificationService.show({ title: 'Session Replaced', body: data.message || 'You have logged in on another device', data }); sendToWebView({ type: WEBVIEW_EVENTS.SESSION_REPLACED, payload: data }); });
    DeviceSocketService.on(SOCKET_EVENTS.DRIVER.SESSION_REPLACED, async (data: any) => { await NotificationService.show({ title: 'Session Replaced', body: data.message || 'You have logged in on another device', data }); sendToWebView({ type: WEBVIEW_EVENTS.SESSION_REPLACED, payload: data }); });
    DeviceSocketService.on(SOCKET_EVENTS.CONDUCTOR.SESSION_REPLACED, async (data: any) => { await NotificationService.show({ title: 'Session Replaced', body: data.message || 'You have logged in on another device', data }); sendToWebView({ type: WEBVIEW_EVENTS.SESSION_REPLACED, payload: data }); });

    DeviceSocketService.on(SOCKET_EVENTS.CONNECTED, () => { console.log('socketlog- connected'); sendToWebView({ type: WEBVIEW_EVENTS.SOCKET_CONNECTED, payload: {} }); });
    DeviceSocketService.on(SOCKET_EVENTS.DISCONNECTED, (data: any) => { console.log('socketlog- disconnected:', data?.reason); sendToWebView({ type: WEBVIEW_EVENTS.SOCKET_DISCONNECTED, payload: data }); });
    DeviceSocketService.on('socket_error', (data: any) => { console.log('socketlog- socket_error:', data); sendToWebView({ type: WEBVIEW_EVENTS.SOCKET_ERROR, payload: data }); });

    logger.info('✅ All socket event listeners registered');
  }, [sendToWebView]);

  const handleRetry = useCallback(() => {
    setHasError(false);
    webViewRef.current?.injectJavaScript(`window.location = ""`);
    // webViewRef.current?.reload();
  }, []);

  // ── WebView message handler ──────────────────────────────────────────────
  const onMessage = async (event: any) => {
    try {
      const message: WebViewMessage = JSON.parse(event.nativeEvent.data);
      const { type, requestId, payload } = message;
      logger.info(`Received message from WebView: ${type}`);
      let response: any = null;
      switch (type) {
        case 'INITIALIZE_SERVICES': response = await handleInitializeServices(payload); break;
        case 'LOG_DATA': response = await handleLogDataFromWebView(payload); break;
        case 'REQUEST_PERMISSION': response = await handleRequestPermission(payload); break;
        case 'CHECK_PERMISSION': response = await handleCheckPermission(payload); break;
        case 'GET_CURRENT_LOCATION': response = await handleGetCurrentLocation(); break;
        case 'START_LOCATION_TRACKING': response = await handleStartLocationTracking(payload); break;
        case 'STOP_LOCATION_TRACKING': response = await handleStopLocationTracking(); break;
        case 'SHOW_NOTIFICATION': response = await handleShowNotification(payload); break;
        case 'PLAY_AUDIO': response = await handlePlayAudio(payload); break;
        case 'GO_ONLINE': response = await handleGoOnline(payload); break;
        case 'GO_OFFLINE': response = await handleGoOffline(payload); break;
        case 'RECONNECT_SOCKET': response = await handleReconnectSocket(payload); break;
        case 'DISCONNECT_SOCKET': response = await handleDisconnectSocket(payload); break;
        case 'THEME_MODE_CHANGE': response = await handleChangeThemeMode(payload); break;
        default: logger.warn(`Unknown message type: ${type}`); response = { error: 'Unknown message type' };
      }
      if (requestId && webViewRef.current) {
        webViewRef.current.postMessage(JSON.stringify({ type, requestId, payload: response?.error ? null : response, error: response?.error || undefined }));
      }
    } catch (error: any) {
      logger.error('Error handling WebView message:', error);
      try {
        const { requestId, type } = JSON.parse(event.nativeEvent.data);
        if (requestId && webViewRef.current) {
          webViewRef.current.postMessage(JSON.stringify({ type, requestId, payload: null, error: error.message }));
        }
      } catch { }
    }
  };

  const handleInitializeServices = async (payload: any) => {
    try {
      const { userId, frontendName, socketServerUrl } = payload;
      logger.info(`Initializing services for ${frontendName}, user: ${userId}`);
      if (servicesInitialized) return { success: true, reason: 'already_initialized' };
      const deviceInfo = await getDeviceInfo();
      const deviceId = deviceInfo.deviceId;
      deviceIdRef.current = deviceId;
      userIdRef.current = userId;
      frontendNameRef.current = frontendName;
      LocationService.setDeviceId(deviceId);
      const permissionsGranted = await PermissionManager.requestCriticalPermissions(frontendName);
      if (!permissionsGranted.location) return { success: false, error: 'Location permission required', permissions: permissionsGranted };
      const socketUrl = socketServerUrl || CONSTANTS.DEVICE_SOCKET_URL;
      const servicesStarted = await BackgroundService.start({ deviceId, userId, frontendName, socketServerUrl: socketUrl });
      if (!servicesStarted) return { success: false, error: 'Failed to start services' };
      setupSocketListeners(deviceId, frontendName);
      setServicesInitialized(true);
      logger.info('✅ Services initialized successfully');
      return { success: true, deviceId, permissions: permissionsGranted, socketConnected: DeviceSocketService.isConnected() };
    } catch (error: any) { return { success: false, error: error.message }; }
  };

  const handleRequestPermission = async (payload: any) => { try { return { status: await PermissionManager.request(payload.permissionType) }; } catch (error: any) { return { status: 'denied', error: error.message }; } };
  const handleCheckPermission = async (payload: any) => ({ status: await PermissionManager.check(payload.permissionType) });
  const handleLogDataFromWebView = async (payload: any) => { console.log('Log from webview', payload); return { success: true }; };
  const handleChangeThemeMode = async (payload: any) => { setAppBackGroundColor(payload.color); return { success: true }; };
  const handleGetCurrentLocation = async () => { try { const l = await LocationService.getCurrentLocation(); if (!l) return { error: 'Could not get location' }; return l; } catch (error: any) { return { error: error.message }; } };
  const handleStartLocationTracking = async (payload: any) => { try { if (!deviceIdRef.current) throw new Error('Device not initialized'); return { success: await LocationService.startPersistentTracking(deviceIdRef.current) }; } catch (error: any) { return { success: false, error: error.message }; } };
  const handleStopLocationTracking = async () => { try { await LocationService.stopPersistentTracking(); return { success: true }; } catch (error: any) { return { success: false, error: error.message }; } };
  const handleShowNotification = async (payload: any) => { try { await NotificationService.show(payload); return { success: true }; } catch (error: any) { return { success: false, error: error.message }; } };
  const handlePlayAudio = async (payload: any) => { try { await AudioService.playAlert(payload.soundFile); return { success: true }; } catch (error: any) { return { success: false, error: error.message }; } };

  const teardownSocketListeners = useCallback(() => {
    logger.info('Tearing down socket listeners');
    // Remove every event you registered in setupSocketListeners
    DeviceSocketService.off(SOCKET_EVENTS.CONNECTION.GET_CURRENT_LOCATION);
    DeviceSocketService.off('showNotification');
    DeviceSocketService.off('showDrawOver');

    // Ride events
    DeviceSocketService.off(SOCKET_EVENTS.RIDE.REQUEST_CREATED);
    DeviceSocketService.off(SOCKET_EVENTS.RIDE.REQUEST_NEW);
    DeviceSocketService.off(SOCKET_EVENTS.RIDE.REQUEST_RECEIVED);
    DeviceSocketService.off(SOCKET_EVENTS.RIDE.ACCEPTED);
    DeviceSocketService.off(SOCKET_EVENTS.RIDE.TAKEN);
    DeviceSocketService.off(SOCKET_EVENTS.RIDE.TRIP_STARTED);
    DeviceSocketService.off(SOCKET_EVENTS.RIDE.TRIP_COMPLETED);
    DeviceSocketService.off(SOCKET_EVENTS.RIDE.CANCELLED);
    DeviceSocketService.off(SOCKET_EVENTS.RIDE.ACCEPT_SUCCESS);
    DeviceSocketService.off(SOCKET_EVENTS.RIDE.DECLINE_SUCCESS);
    DeviceSocketService.off(SOCKET_EVENTS.RIDE.PAYMENT_REQUESTED);

    // Driver events
    DeviceSocketService.off(SOCKET_EVENTS.DRIVER.ARRIVED);
    DeviceSocketService.off(SOCKET_EVENTS.DRIVER.LOCATION_UPDATED);
    DeviceSocketService.off(SOCKET_EVENTS.DRIVER.ONLINE_SUCCESS);
    DeviceSocketService.off(SOCKET_EVENTS.DRIVER.OFFLINE_SUCCESS);
    DeviceSocketService.off(SOCKET_EVENTS.DRIVER.FORCED_OFFLINE);
    DeviceSocketService.off(SOCKET_EVENTS.DRIVER.SESSION_REPLACED);

    // Rider events
    DeviceSocketService.off(SOCKET_EVENTS.RIDER.LOCATION_UPDATED);
    DeviceSocketService.off(SOCKET_EVENTS.RIDER.SESSION_REPLACED);

    // Delivery events
    DeviceSocketService.off(SOCKET_EVENTS.DELIVERY.REQUEST_SENT);
    DeviceSocketService.off(SOCKET_EVENTS.DELIVERY.REQUEST_RECEIVED);
    DeviceSocketService.off(SOCKET_EVENTS.DELIVERY.ACCEPTED);
    DeviceSocketService.off(SOCKET_EVENTS.DELIVERY.TAKEN);
    DeviceSocketService.off(SOCKET_EVENTS.DELIVERY.DRIVER_ARRIVED);
    DeviceSocketService.off(SOCKET_EVENTS.DELIVERY.STARTED);
    DeviceSocketService.off(SOCKET_EVENTS.DELIVERY.COMPLETED);
    DeviceSocketService.off(SOCKET_EVENTS.DELIVERY.CANCELLED);
    DeviceSocketService.off(SOCKET_EVENTS.DELIVERY.NO_DRIVERS);
    DeviceSocketService.off(SOCKET_EVENTS.DELIVERY.PAYMENT_REQUESTED);
    DeviceSocketService.off(SOCKET_EVENTS.DELIVERY.PAYMENT_RECEIVED);
    DeviceSocketService.off(SOCKET_EVENTS.DELIVERY.ONLINE_SUCCESS);
    DeviceSocketService.off(SOCKET_EVENTS.DELIVERY.OFFLINE_SUCCESS);
    DeviceSocketService.off(SOCKET_EVENTS.DELIVERY.FORCED_OFFLINE);
    DeviceSocketService.off(SOCKET_EVENTS.DELIVERY.LOCATION_UPDATED);
    DeviceSocketService.off(SOCKET_EVENTS.DELIVERY.SESSION_REPLACED);

    // Shared events
    DeviceSocketService.off(SOCKET_EVENTS.PAYMENT.PAYMENT_RECEIVED);
    DeviceSocketService.off(SOCKET_EVENTS.PAYMENT.SUCCESS);
    DeviceSocketService.off(SOCKET_EVENTS.PAYMENT.FAILED);
    DeviceSocketService.off(SOCKET_EVENTS.WITHDRAWAL.PROCESSED);
    DeviceSocketService.off(SOCKET_EVENTS.SUBSCRIPTION.EXPIRING_WARNING);
    DeviceSocketService.off(SOCKET_EVENTS.SUBSCRIPTION.EXPIRED);
    DeviceSocketService.off(SOCKET_EVENTS.SUBSCRIPTION.ACTIVATED);
    DeviceSocketService.off(SOCKET_EVENTS.RATING.REQUEST);
    DeviceSocketService.off(SOCKET_EVENTS.RATING.SUBMITTED);
    DeviceSocketService.off(SOCKET_EVENTS.NOTIFICATION.NEW);
    DeviceSocketService.off(SOCKET_EVENTS.NOTIFICATION.BROADCAST);
    DeviceSocketService.off(SOCKET_EVENTS.SOS.TRIGGERED);
    DeviceSocketService.off(SOCKET_EVENTS.SOS.ACKNOWLEDGED);
    DeviceSocketService.off(SOCKET_EVENTS.AFFILIATE.REFERRAL_SIGNUP);
    DeviceSocketService.off(SOCKET_EVENTS.AFFILIATE.COMMISSION_EARNED);
    DeviceSocketService.off(SOCKET_EVENTS.SYSTEM.ANNOUNCEMENT);
    DeviceSocketService.off(SOCKET_EVENTS.CONDUCTOR.SESSION_REPLACED);
    DeviceSocketService.off(SOCKET_EVENTS.CONNECTED);
    DeviceSocketService.off(SOCKET_EVENTS.DISCONNECTED);
    DeviceSocketService.off('socket_error');

    logger.info('✅ All socket listeners removed');
  }, [])

  const handleDisconnectSocket = async (payload: any) => {
    try {
      const { userId, frontendName } = payload;
      logger.info(`Socket disconnected for ${frontendName}, user: ${userId}`);
      DeviceSocketService.disconnect();
      teardownSocketListeners() // remove all redundunt socket event listeners
      userIdRef.current = null;
      frontendNameRef.current = null;
      logger.info('✅ Socket re-initialized successfully');
      return { success: true, socketConnected: DeviceSocketService.isConnected() };
    } catch (error: any) { return { success: false, error: error.message }; }
  }


  const handleReconnectSocket = async (payload: any) => {
    try {
      const { userId, frontendName, socketServerUrl } = payload;
      logger.info(`Socket re-initializing for ${frontendName}, user: ${userId}`);
      await handleDisconnectSocket({ userId, frontendName }) // first disconnect socket and remove all listerners and handlers, then proceed
      const deviceInfo = await getDeviceInfo()
      const deviceId = deviceInfo.deviceId
      deviceIdRef.current = deviceId
      userIdRef.current = userId
      frontendNameRef.current = frontendName;
      LocationService.setDeviceId(deviceId);
      const socketUrl = socketServerUrl || CONSTANTS.DEVICE_SOCKET_URL;
      //await BackgroundService.start({ deviceId, userId, frontendName, socketServerUrl: socketUrl });
      await DeviceSocketService.connect(socketUrl)
      setupSocketListeners(deviceId, frontendName)
      await DeviceSocketService.registerDevice({ deviceId, userId, userType: frontendName, frontendName, notificationToken: null, deviceInfo, socketServerUrl: socketUrl });
      logger.info('✅ Socket re-initialized successfully');
      return { success: true, deviceId, socketConnected: DeviceSocketService.isConnected() };
    } catch (error: any) { return { success: false, error: error.message }; }
  }

  const handleGoOnline = async (payload: any) => {
    try {
      const location = await LocationService.getCurrentLocation();
      if (!location) throw new Error('Cannot get current location');
      await DeviceSocketService.emit(SOCKET_EVENTS.DRIVER.ONLINE, { driverId: userIdRef.current, location: { lat: location.coords.latitude, lng: location.coords.longitude } });
      if (deviceIdRef.current) {
        const trackingStarted = await LocationService.startPersistentTracking(deviceIdRef.current);
        if (trackingStarted) { isOnlineRef.current = true; await FloatingBubbleService.start(); }
      }
      return { success: true, location: { lat: location.coords.latitude, lng: location.coords.longitude } };
    } catch (error: any) { return { success: false, error: error.message }; }
  };

  const handleGoOffline = async (payload: any) => {
    try {
      await DeviceSocketService.emit(SOCKET_EVENTS.DRIVER.OFFLINE, { driverId: userIdRef.current });
      if (isOnlineRef.current) { await LocationService.stopPersistentTracking(); await FloatingBubbleService.stop(); isOnlineRef.current = false; }
      return { success: true };
    } catch (error: any) { return { success: false, error: error.message }; }
  };

  const renderCustomLoader = () => (
    <View style={styles.loaderContainer}>
      {/* Use your GIF or a Lottie animation here */}
      <Image
        source={require('./assets/splash.png')}
        style={styles.loaderGif}
      />
    </View>
  )

  // ─────────────────────────────────────────────────────────────────────────
  // 404 SCREEN
  // ─────────────────────────────────────────────────────────────────────────
  if (is404) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>🔍 Sorry</Text>
        <Text style={styles.errorText}>Screen not found</Text>
        <Text style={styles.errorSubtext}>
          The requested screen could not be found on this app.
        </Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={() => {
            setIs404(false);
            webViewRef.current?.injectJavaScript(`window.location = ""`);
            //webViewRef.current?.reload();
          }}
        >
          <Text style={styles.retryButtonText}>Try Again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // if (hasError) {
  //   return (
  //    <OfflineScreen
  //     onRetry={() => {
  //       webViewRef.current?.injectJavaScript(`window.location = ""`);
  //       //webViewRef.current?.reload();
  //     }}
  //   />
  //   )
  // }

  if (!isConnected) {
    return (
      <OfflineScreen
        onRetry={() => {
          webViewRef.current?.injectJavaScript(`window.location = ""`);
          //webViewRef.current?.reload();
        }}
      />
    )
  }


  return (
    <LinearGradient
      colors={[appBackGroundColor, appBackGroundColor, appBackGroundColor]}
      start={{ x: 0.0, y: 0.25 }}
      end={{ x: 0.5, y: 1.0 }}
      locations={[0, 0.5, 1]}           // control color stops
      style={{ flex: 1 }}
    >
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      {/* ← add this */}
      <ConnectionLostBanner
        visible={hasError || !isConnected}
        onRetry={handleRetry}
        message={!isConnected ? 'No internet connection' : 'Connection lost'}
      />
      <SafeAreaView style={[styles.container, { backgroundColor: appBackGroundColor }]}>

        <WebView
          ref={webViewRef}
          source={{ uri: FRONTEND_URL }}
          onShouldStartLoadWithRequest={(request) => {
            const url = request.url;
            // Handle phone calls
            if (url.startsWith('tel:') || url.includes('wa.me') || url.startsWith('mailto:')) {
              Linking.openURL(url);
              return false;
            }

            return true;
          }}
          onMessage={onMessage}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          geolocationEnabled={true}
          startInLoadingState={true}
          renderLoading={renderCustomLoader}
          originWhitelist={['*']}
          allowsInlineMediaPlayback={true}
          mediaPlaybackRequiresUserAction={false}
          style={styles.webview}
          onNavigationStateChange={(navState) => {
            setCurrentUrl(navState.url)
            setCanGoBack(navState.canGoBack)
          }}
          onLoadStart={() => {
            setHasError(false)
            setIs404(false)
          }}
          onError={(e) => { logger.error('WebView error:', e.nativeEvent); setHasError(true); }}
          onLoadEnd={() => { logger.info('loading ended'); setIsLoading(false); }}
          onHttpError={(e) => {
            const statusCode = e.nativeEvent.statusCode;
            const errorUrl = e.nativeEvent.url;
            logger.error('WebView HTTP error:', statusCode);
            if (statusCode === 404 && (errorUrl === currentUrl || errorUrl === FRONTEND_URL)) {
              setIs404(true);
            } else {
              logger.warn('HTTP error on subresource or non-404:', statusCode, errorUrl);
            }
          }}
          cacheEnabled={true}
          cacheMode="LOAD_DEFAULT"
          mixedContentMode="always"
          allowFileAccess={false}
          allowUniversalAccessFromFileURLs={false}
        />
      </SafeAreaView>
      {/* Ride request modal */}
      {frontendNameRef.current === "rider" ? null : <RideRequestModal
        open={showRideRequestModal}
        rideRequest={currentRideRequest}
        onAccept={handleAcceptRide}
        onDecline={handleDeclineRide}
      />}

      {/* Delivery request modal */}
      {frontendNameRef.current === "rider" ? null : <DeliveryRequestModal
        open={showDeliveryRequestModal}
        deliveryRequest={currentDeliveryRequest}
        onAccept={handleAcceptDelivery}
        onDecline={handleDeclineDelivery}
      />}
      <PermissionsVideoModal frontendBaseUrl={FRONTEND_URL} />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  webview: { flex: 1 },
  errorContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFFFFF', padding: 24 },
  errorTitle: { fontSize: 48, marginBottom: 16 },
  errorText: { fontSize: 18, fontWeight: '600', color: '#1A1A1A', textAlign: 'center', marginBottom: 8 },
  errorSubtext: { fontSize: 14, color: '#666666', textAlign: 'center', marginBottom: 24 },
  retryButton: { backgroundColor: '#667eea', paddingHorizontal: 32, paddingVertical: 12, borderRadius: 8 },
  retryButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  offlineContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFFFFF', padding: 24 },
  offlineTitle: { fontSize: 48, marginBottom: 16 },
  offlineText: { fontSize: 16, color: '#666666', textAlign: 'center' },
  loaderContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff', // Change this to match your splash color
    zIndex: 999, // Ensures it stays on top of the webview
  },
  loaderGif: {
    width: 200, // Adjust size as needed
    height: 200,
  }
});
//okraapp\src\components\RideRequestModal.tsx
import React, { useState, useEffect, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Vibration,
  Dimensions,
  ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const { width, height } = Dimensions.get('window');

interface Location {
  address: string;
  name?: string;
  lat: number;
  lng: number;
}

interface Rider {
  name?: string;
  rating?: number;
  totalRides?: number;
}

interface RideRequest {
  rideId: string;
  riderName?: string;
  rider?: Rider;
  pickupLocation: Location;
  dropoffLocation: Location;
  distance: number;
  estimatedFare: number;
}

interface Props {
  open: boolean;
  rideRequest: RideRequest | null;
  onAccept: (rideId: string) => void;
  onDecline: (rideId: string) => void;
}

const formatCurrency = (amount: number) => `K${amount.toFixed(2)}`;

const formatDistance = (meters: number) => {
  const km = meters / 1000;
  return km >= 1 ? `${km.toFixed(1)} km` : `${meters.toFixed(0)} m`;
};

const formatETA = (minutes: number) => {
  if (!minutes && minutes !== 0) return 'Calculating...';
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (remainingMinutes === 0) return `${hours} hr`;
  return `${hours} hr ${remainingMinutes} min`;
};

export const RideRequestModal: React.FC<Props> = ({
  open,
  rideRequest,
  onAccept,
  onDecline,
}) => {
  const [countdown, setCountdown] = useState(30);
  const progressAnim = useRef(new Animated.Value(1)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const pulseLoopRef = useRef<Animated.CompositeAnimation | null>(null);

  // Vibrate when modal opens with a valid request
  useEffect(() => {
    if (open && rideRequest) {
      Vibration.vibrate([200, 100, 200, 100, 200]);
    }
    return () => { Vibration.cancel(); };
  }, [open, rideRequest]);

  // Countdown timer — resets every time a new request arrives
  useEffect(() => {
    if (!open || !rideRequest) return;

    setCountdown(30);

    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          handleDecline();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [open, rideRequest?.rideId]); // key on rideId so a new request resets cleanly

  // Progress bar animation
  useEffect(() => {
    if (open && rideRequest) {
      progressAnim.setValue(1);
      Animated.timing(progressAnim, {
        toValue: 0,
        duration: 30000,
        useNativeDriver: false,
      }).start();
    } else {
      progressAnim.setValue(1);
    }
  }, [open, rideRequest?.rideId]);

  // Pulse animation
  useEffect(() => {
    if (open && rideRequest) {
      pulseLoopRef.current = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.05, duration: 500, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
        ])
      );
      pulseLoopRef.current.start();
    } else {
      pulseLoopRef.current?.stop();
      pulseAnim.setValue(1);
    }
    return () => { pulseLoopRef.current?.stop(); };
  }, [open, rideRequest?.rideId]);

  const handleAccept = () => {
    Vibration.cancel();
    if (rideRequest) onAccept(rideRequest.rideId);
  };

  const handleDecline = () => {
    Vibration.cancel();
    if (rideRequest) onDecline(rideRequest.rideId);
  };

  const estimatedDuration = rideRequest ? Math.round((rideRequest.distance / 40) * 60) : 0;
  let riderName = rideRequest
    ? (rideRequest.riderName || rideRequest.rider?.name || 'Passenger')
    : 'Passenger';
  
  if(riderName === "null null"){
    riderName = "Passenger"
  }
  // ✅ The Modal always renders when open=true.
  // The null guard is INSIDE the Modal so it mounts and triggers animationType="slide"
  // even if rideRequest arrives in a separate render cycle from open=true.
  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={handleDecline}
    >
      {rideRequest ? (
        <View style={styles.overlay}>
          <Animated.View style={[styles.modalContainer, { transform: [{ scale: pulseAnim }] }]}>

            {/* Header */}
            <LinearGradient colors={['#2563eb', '#1e40af']} style={styles.header}>
              <Text style={styles.headerIcon}>🚗</Text>
              <Text style={styles.headerTitle}>New Ride Request!</Text>
              <TouchableOpacity onPress={handleDecline} style={styles.closeButton}>
                <Text style={styles.closeIcon}>✕</Text>
              </TouchableOpacity>
            </LinearGradient>

            <Text style={styles.timerText}>
              Accept or decline in {countdown} seconds
            </Text>

            {/* Progress Bar */}
            <View style={styles.progressContainer}>
              <Animated.View
                style={[
                  styles.progressBar,
                  {
                    width: progressAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
                    backgroundColor: countdown > 10 ? '#10b981' : '#ef4444',
                  },
                ]}
              />
            </View>

            {/* Content */}
            <ScrollView
              style={styles.scrollView}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
            >
              {/* Rider Info */}
              <View style={styles.riderCard}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{riderName[0]?.toUpperCase()}</Text>
                </View>
                <View style={styles.riderInfo}>
                  <Text style={styles.riderName}>{riderName}</Text>
                  <Text style={styles.riderMeta}>
                    ⭐ {rideRequest.rider?.rating?.toFixed(1) || '5.0'} • {rideRequest.rider?.totalRides || 0} rides
                  </Text>
                </View>
              </View>

              {/* Locations */}
              <View style={styles.section}>
                <View style={styles.locationRow}>
                  <View style={[styles.locationIcon, styles.pickupIconBg]}>
                    <Text style={styles.locationIconText}>📍</Text>
                  </View>
                  <View style={styles.locationDetails}>
                    <Text style={styles.locationLabel}>PICKUP</Text>
                    <Text style={styles.locationAddress}>{rideRequest.pickupLocation.address}</Text>
                    {rideRequest.pickupLocation.name && (
                      <Text style={styles.locationName}>{'> '}{rideRequest.pickupLocation.name}</Text>
                    )}
                  </View>
                </View>

                <View style={styles.connectingLine} />

                <View style={styles.locationRow}>
                  <View style={[styles.locationIcon, styles.dropoffIconBg]}>
                    <Text style={styles.locationIconText}>🎯</Text>
                  </View>
                  <View style={styles.locationDetails}>
                    <Text style={styles.locationLabel}>DROPOFF</Text>
                    <Text style={styles.locationAddress}>{rideRequest.dropoffLocation.address}</Text>
                    {rideRequest.dropoffLocation.name && (
                      <Text style={styles.locationName}>{'> '}{rideRequest.dropoffLocation.name}</Text>
                    )}
                  </View>
                </View>
              </View>

              {/* Stats */}
              <View style={styles.statsContainer}>
                <View style={styles.statCard}>
                  <Text style={styles.statValue}>{formatDistance(rideRequest.distance * 1000)}</Text>
                  <Text style={styles.statLabel}>Distance</Text>
                </View>
                <View style={[styles.statCard, styles.statCardMiddle]}>
                  <Text style={styles.statValue}>{formatETA(estimatedDuration)}</Text>
                  <Text style={styles.statLabel}>Duration</Text>
                </View>
                <View style={[styles.statCard, styles.fareCard]}>
                  <Text style={[styles.statValue, styles.fareValue]}>{formatCurrency(rideRequest.estimatedFare)}</Text>
                  <Text style={styles.statLabel}>Fare</Text>
                </View>
              </View>
            </ScrollView>

            {/* Buttons */}
            <View style={styles.buttonContainer}>
              <TouchableOpacity style={[styles.button, styles.declineButton]} onPress={handleDecline} activeOpacity={0.8}>
                <Text style={styles.declineButtonText}>Decline</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.button, styles.acceptButton]} onPress={handleAccept} activeOpacity={0.8}>
                <Text style={styles.acceptButtonText}>Accept</Text>
              </TouchableOpacity>
            </View>

          </Animated.View>
        </View>
      ) : null}
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 40,
  },
  modalContainer: {
    width: width - 32,
    maxWidth: 420,
    minHeight: 560,
    maxHeight: height - 100,
    backgroundColor: '#ffffff',
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 24,
    elevation: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  headerIcon: { fontSize: 24, marginRight: 8 },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#ffffff' },
  closeButton: {
    position: 'absolute',
    right: 16,
    top: 16,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeIcon: { fontSize: 18, color: '#ffffff', fontWeight: '600' },
  timerText: {
    textAlign: 'center',
    fontSize: 14,
    color: '#64748b',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  progressContainer: {
    height: 4,
    backgroundColor: '#e2e8f0',
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBar: { height: '100%', borderRadius: 2 },
  scrollView: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 8 },
  riderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    marginBottom: 16,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#2563eb',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: { fontSize: 24, fontWeight: '700', color: '#ffffff' },
  riderInfo: { flex: 1 },
  riderName: { fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 4 },
  riderMeta: { fontSize: 14, color: '#64748b' },
  section: { marginBottom: 16 },
  locationRow: { flexDirection: 'row' },
  locationIcon: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  pickupIconBg: { backgroundColor: '#10b98120' },
  dropoffIconBg: { backgroundColor: '#ef444420' },
  locationIconText: { fontSize: 18 },
  locationDetails: { flex: 1 },
  locationLabel: { fontSize: 11, fontWeight: '700', color: '#64748b', letterSpacing: 0.5, marginBottom: 4 },
  locationAddress: { fontSize: 14, fontWeight: '500', color: '#1e293b', marginBottom: 2 },
  locationName: { fontSize: 13, fontWeight: '300', color: '#64748b' },
  connectingLine: { width: 2, height: 16, backgroundColor: '#cbd5e1', marginLeft: 17, marginVertical: 8 },
  statsContainer: { flexDirection: 'row', marginBottom: 8 },
  statCard: { flex: 1, padding: 12, backgroundColor: '#f8fafc', borderRadius: 12, alignItems: 'center' },
  statCardMiddle: { marginHorizontal: 8 },
  fareCard: { backgroundColor: '#10b98110' },
  statValue: { fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 4 },
  fareValue: { color: '#10b981' },
  statLabel: { fontSize: 11, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5 },
  buttonContainer: {
    flexDirection: 'row',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    backgroundColor: '#ffffff',
  },
  button: { flex: 1, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  declineButton: { backgroundColor: '#ffffff', borderWidth: 2, borderColor: '#ef4444', marginRight: 8 },
  declineButtonText: { fontSize: 16, fontWeight: '700', color: '#ef4444' },
  acceptButton: { backgroundColor: '#10b981', marginLeft: 8 },
  acceptButtonText: { fontSize: 16, fontWeight: '700', color: '#ffffff' },
})
// OkraApp\src\components\PermissionsVideoModal.tsx
import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  StatusBar,
  ActivityIndicator,
  Platform,
  PanResponder,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEvent } from 'expo';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

// ─────────────────────────────────────────────────────────────────────────────
// VIDEO SOURCES (LOCAL BUNDLED ASSETS)
// ─────────────────────────────────────────────────────────────────────────────
const VIDEO_MAIN = require('assets/how-to-set-draw-over-permissions-hd.mp4');
const VIDEO_SAMSUNG = require('assets/sumsung-permissions-video.mp4');
const VIDEO_IOS = require('assets/how-to-set-background-running-ios.mp4');

// ─────────────────────────────────────────────────────────────────────────────
// GLOBAL HANDLER REGISTRATION
// ─────────────────────────────────────────────────────────────────────────────
type ShowPromptFn = () => void;
let _showPromptHandler: ShowPromptFn | null = null;

export function registerPermissionsVideoHandler(fn: ShowPromptFn): void {
  _showPromptHandler = fn;
}

export function showPermissionsVideoPrompt(): void {
  _showPromptHandler?.();
}

// ─────────────────────────────────────────────────────────────────────────────
// TOAST
// ─────────────────────────────────────────────────────────────────────────────
function BottomToast({
  visible,
  onHide,
}: {
  visible: boolean;
  onHide: () => void;
}) {
  const slideAnim = useRef(new Animated.Value(120)).current;

  useEffect(() => {
    if (visible) {
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 60,
        friction: 10,
      }).start();
      const t = setTimeout(() => {
        Animated.timing(slideAnim, {
          toValue: 120,
          duration: 300,
          useNativeDriver: true,
        }).start(onHide);
      }, 5000);
      return () => clearTimeout(t);
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <Animated.View
      style={[styles.toast, { transform: [{ translateY: slideAnim }] }]}
    >
      <Text style={styles.toastText}>
        💡 You can watch the video again from the Help page — tap the{' '}
        <Text style={styles.toastBold}>"?" icon</Text> at the top right of your screen.
      </Text>
      <TouchableOpacity onPress={onHide} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
        <Text style={styles.toastClose}>✕</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// FULL-SCREEN VIDEO PLAYER
// ─────────────────────────────────────────────────────────────────────────────
function VideoPlayer({
  source,
  title,
  onClose,
}: {
  source: any;
  title: string;
  onClose: () => void;
}) {
  const player = useVideoPlayer(source, (p) => {
    p.loop = false;
    p.play();
  });

  const { isPlaying } = useEvent(player, 'playingChange', {
    isPlaying: player.playing,
  });

  const { status, error } = useEvent(player, 'statusChange', {
    status: player.status,
  });

  useEffect(() => {
    if (error) {
      console.error('🎬 VideoPlayer error:', error);
    }
  }, [error]);

  const isLoading = status === 'loading';

  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => {
      const duration = player.duration;
      const current = player.currentTime;
      if (duration && duration > 0) {
        setProgress(current / duration);
      }
    }, 500);
    return () => clearInterval(interval);
  }, [player]);

  const togglePlay = () => {
    if (isPlaying) {
      player.pause();
    } else {
      player.play();
    }
  };

  return (
    <View style={styles.playerContainer}>
      <StatusBar hidden />

      {/* Video */}
      <VideoView
        player={player}
        style={styles.video}
        contentFit="contain"
        nativeControls={false}
      />

      {/* Loading spinner */}
      {isLoading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#fff" />
        </View>
      )}

      {/* Controls overlay */}
      <View style={styles.controlsOverlay}>
        {/* Top bar */}
        <View style={styles.controlsTop}>
          <Text style={styles.videoTitle} numberOfLines={1}>{title}</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Text style={styles.closeBtnText}>✕ Close</Text>
          </TouchableOpacity>
        </View>

        {/* Centre play/pause */}
        <TouchableOpacity onPress={togglePlay} style={styles.playPauseBtn} activeOpacity={0.7}>
          <Text style={styles.playPauseIcon}>{isPlaying ? '⏸' : '▶'}</Text>
        </TouchableOpacity>

        {/* Progress bar */}
        <View style={styles.progressContainer}>
          <View style={styles.progressTrack}>
            <LinearGradient
              colors={['#FFD54F', '#FFC107']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.progressFill, { width: `${progress * 100}%` }]}
            />
          </View>
        </View>
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────────────────────────────────────
export default function PermissionsVideoModal({
  frontendBaseUrl = '',
}: {
  frontendBaseUrl?: string;
}) {
  const [showPrompt, setShowPrompt] = useState(false);
  // overlayMounted stays true during close animation so sheet isn't cut off
  const [overlayMounted, setOverlayMounted] = useState(false);
  const [activeVideo, setActiveVideo] = useState<{
    source: any;
    title: string;
  } | null>(null);
  const [showToast, setShowToast] = useState(false);

  const panY = useRef(new Animated.Value(SCREEN_H)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;

  // ── Open / close helpers ─────────────────────────────────────────────────
  const open = () => {
    setOverlayMounted(true);
    panY.setValue(SCREEN_H);
    Animated.parallel([
      Animated.spring(panY, { toValue: 0, useNativeDriver: true, tension: 55, friction: 9 }),
      Animated.timing(backdropOpacity, { toValue: 1, duration: 250, useNativeDriver: true }),
    ]).start();
  };

  const close = (onDone?: () => void) => {
    Animated.parallel([
      Animated.timing(panY, { toValue: SCREEN_H, duration: 260, useNativeDriver: true }),
      Animated.timing(backdropOpacity, { toValue: 0, duration: 220, useNativeDriver: true }),
    ]).start(() => {
      setOverlayMounted(false);
      setShowPrompt(false);
      onDone?.();
    });
  };

  // ── Swipe-to-dismiss — no Modal means PanResponder works perfectly ────────
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gs) =>
        gs.dy > 8 && Math.abs(gs.dy) > Math.abs(gs.dx),

      onPanResponderGrant: () => {
        panY.stopAnimation();
        panY.extractOffset();
      },

      onPanResponderMove: (_, gs) => {
        if (gs.dy > 0) panY.setValue(gs.dy);
      },

      onPanResponderRelease: (_, gs) => {
        panY.flattenOffset();
        if (gs.dy > 80 || gs.vy > 0.4) {
          close();
        } else {
          Animated.spring(panY, { toValue: 0, useNativeDriver: true, tension: 80, friction: 12 }).start();
        }
      },

      onPanResponderTerminate: () => {
        panY.flattenOffset();
        Animated.spring(panY, { toValue: 0, useNativeDriver: true, tension: 80, friction: 12 }).start();
      },
    })
  ).current;

  useEffect(() => {
    registerPermissionsVideoHandler(() => setShowPrompt(true));
  }, []);

  useEffect(() => {
    if (showPrompt) open();
  }, [showPrompt]);

  const openVideo = (source: any, title: string) => {
    close(() => setActiveVideo({ source, title }));
  };

  const dismissPrompt = () => close();

  const closePlayer = () => {
    setActiveVideo(null);
    setShowToast(true);
  };

  return (
    <>
      {/* ── Prompt sheet — plain absolute overlay, NOT a Modal ── */}
      {overlayMounted && (
        <View style={styles.overlayRoot} pointerEvents="box-none">
          {/* Dimmed backdrop */}
          <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]}>
            <TouchableOpacity style={{ flex: 1 }} onPress={dismissPrompt} activeOpacity={1} />
          </Animated.View>

          {/* Draggable sheet */}
          <Animated.View
            style={[styles.sheet, { transform: [{ translateY: panY }] }]}
            {...panResponder.panHandlers}
          >
            {/* Handle bar — amber gradient */}
            <View style={styles.handleContainer}>
              <LinearGradient
                colors={['#FFD54F', '#FFC107', '#FFB300']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.handle}
              />
            </View>

            <View style={styles.iconCircle}>
              <Text style={styles.iconEmoji}>🎬</Text>
            </View>

            <Text style={styles.promptTitle}>Watch Setup Video?</Text>

            {/* ── iOS ── */}
            {Platform.OS === 'ios' ? (
              <>
                <Text style={styles.promptSubtitle}>
                  See a short guide showing exactly how to set the app to run
                  properly in the background so Okra Rides keeps working when
                  you're not actively using it.
                </Text>
                <TouchableOpacity
                  style={styles.videoBtnPrimaryWrapper}
                  onPress={() => openVideo(VIDEO_IOS, 'How to Set the App to Run Properly in the Background')}
                  activeOpacity={0.85}
                >
                  <LinearGradient
                    colors={['#FFD54F', '#FFC107', '#FFB300']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.videoBtnGradient}
                  >
                    <Text style={styles.videoBtnIcon}>▶</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.videoBtnLabel}>Watch Setup Video</Text>
                      <Text style={styles.videoBtnSub}>How to enable background running</Text>
                    </View>
                  </LinearGradient>
                </TouchableOpacity>
              </>
            ) : (
              /* ── Android ── */
              <>
                <Text style={styles.promptSubtitle}>
                  See a short guide showing exactly how to enable the required permissions
                  for Okra Rides to work properly.
                </Text>
                <TouchableOpacity
                  style={styles.videoBtnPrimaryWrapper}
                  onPress={() => openVideo(VIDEO_MAIN, 'How to Set Display Over Apps Permission')}
                  activeOpacity={0.85}
                >
                  <LinearGradient
                    colors={['#FFD54F', '#FFC107', '#FFB300']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.videoBtnGradient}
                  >
                    <Text style={styles.videoBtnIcon}>▶</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.videoBtnLabel}>Watch Setup Video</Text>
                      <Text style={styles.videoBtnSub}>How to enable "Display over apps"</Text>
                    </View>
                  </LinearGradient>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.videoBtnSecondaryWrapper}
                  onPress={() => openVideo(VIDEO_SAMSUNG, 'Samsung: How to Set Permissions')}
                  activeOpacity={0.85}
                >
                  <LinearGradient
                    colors={['#FFF8E1', '#FFF3CD']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={[styles.videoBtnGradient, styles.videoBtnGradientSecondary]}
                  >
                    <Text style={styles.videoBtnIconAlt}>▶</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.videoBtnLabelAlt}>
                        Watch this if you can't find "Display over apps"
                      </Text>
                      <Text style={styles.videoBtnSubAlt}>For Samsung devices</Text>
                    </View>
                  </LinearGradient>
                </TouchableOpacity>
              </>
            )}

            <TouchableOpacity onPress={dismissPrompt} style={styles.skipBtn} activeOpacity={0.7}>
              <Text style={styles.skipText}>Skip for now</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      )}

      {/* ── Full-screen video player ── */}
      <Modal
        visible={!!activeVideo}
        transparent={false}
        animationType="slide"
        statusBarTranslucent
        supportedOrientations={['portrait']}
        onRequestClose={closePlayer}
      >
        {activeVideo && (
          <VideoPlayer
            source={activeVideo.source}
            title={activeVideo.title}
            onClose={closePlayer}
          />
        )}
      </Modal>

      {/* ── Bottom toast ── */}
      <BottomToast visible={showToast} onHide={() => setShowToast(false)} />
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  overlayRoot: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9998,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 40,
    alignItems: 'center',
  },

  // ── Handle bar ──
  handleContainer: {
    width: 56,
    marginBottom: 20,
    borderRadius: 3,
    overflow: 'hidden',
  },
  handle: {
    width: '100%',
    height: 6,
    borderRadius: 3,
  },

  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FFF8E1',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  iconEmoji: { fontSize: 30 },
  promptTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1a1a1a',
    marginBottom: 8,
    textAlign: 'center',
  },
  promptSubtitle: {
    fontSize: 14,
    color: '#555',
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: 8,
  },

  // ── Video buttons — wrapper + gradient fill ──
  videoBtnPrimaryWrapper: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 12,
    // Amber shadow
    shadowColor: '#FFC107',
    shadowOpacity: 0.45,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    elevation: 5,
  },
  videoBtnSecondaryWrapper: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 20,
    borderWidth: 1.5,
    borderColor: '#FFC107',
  },
  videoBtnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
  },
  videoBtnGradientSecondary: {
    // no extra override needed; colors prop handles it
  },
  videoBtnIcon: { fontSize: 20, color: '#1a1a1a' },
  videoBtnLabel: { fontSize: 15, fontWeight: '700', color: '#1a1a1a' },
  videoBtnSub: { fontSize: 12, color: 'rgba(0,0,0,0.55)', marginTop: 2 },
  videoBtnIconAlt: { fontSize: 20, color: '#996600' },
  videoBtnLabelAlt: { fontSize: 14, fontWeight: '700', color: '#333' },
  videoBtnSubAlt: { fontSize: 12, color: '#888', marginTop: 2 },

  // ── Skip button — large pill ──
  skipBtn: {
    width: '100%',
    borderRadius: 14,
    paddingVertical: 15,
    paddingHorizontal: 24,
    borderWidth: 2,
    borderColor: '#FF3B30',
    backgroundColor: 'rgba(255,59,48,0.06)',
    alignItems: 'center',
    marginTop: 4,
  },
  skipText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FF3B30',
    letterSpacing: 0.3,
  },

  // ── Video player ──
  playerContainer: {
    flex: 1,
    backgroundColor: '#000',
    position: 'relative',
  },
  video: {
    width: SCREEN_W,
    height: SCREEN_H,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  controlsOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 54 : 40,
    paddingBottom: 32,
    paddingHorizontal: 20,
  },
  controlsTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  videoTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
    marginRight: 12,
  },
  closeBtn: {
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  closeBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  playPauseBtn: {
    alignSelf: 'center',
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playPauseIcon: { fontSize: 28, color: '#fff' },
  progressContainer: { paddingHorizontal: 4 },
  progressTrack: {
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },

  // ── Toast ──
  toast: {
    position: 'absolute',
    bottom: 24,
    left: 16,
    right: 16,
    backgroundColor: '#1a1a2e',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
    zIndex: 9999,
  },
  toastText: { flex: 1, fontSize: 13, color: '#fff', lineHeight: 19 },
  toastBold: { fontWeight: '800', color: '#FFC107' },
  toastClose: { color: '#aaa', fontSize: 16, paddingLeft: 4 },
});
//OkraApp\src\components\DrawOverView.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Animated,
} from 'react-native';
import DeviceSocketService from '../services/DeviceSocketService';
import DeepLinkService from '../services/DeepLinkService';

interface DrawOverViewProps {
  rideId: number | string;
  rideCode: string;
  pickupAddress: string;
  dropoffAddress: string;
  estimatedFare: number;
  distance: number;
  riderName: string;
  autoTimeout: number;
  onDismiss: () => void;
}

const { width, height } = Dimensions.get('window');

export const DrawOverView: React.FC<DrawOverViewProps> = ({
  rideId,
  rideCode,
  pickupAddress,
  dropoffAddress,
  estimatedFare,
  distance,
  riderName,
  autoTimeout,
  onDismiss,
}) => {
  const [timeLeft, setTimeLeft] = useState(Math.floor(autoTimeout / 1000));
  const fadeAnim = new Animated.Value(0);

  useEffect(() => {
    // Fade in animation
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();

    // Countdown timer
    const interval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          handleDecline();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const handleAccept = async () => {
    try {
      // Send acceptance to backend via socket
      await DeviceSocketService.emit('ride:accept', {
        rideId,
        rideCode,
      });

      // Notify WebView
      DeepLinkService.handleDrawOverAction('accept', { rideId, rideCode }, null);

      // Dismiss overlay
      onDismiss();
    } catch (error) {
      console.error('Error accepting ride:', error);
    }
  };

  const handleDecline = async () => {
    try {
      // Send decline to backend via socket
      await DeviceSocketService.emit('ride:decline', {
        rideId,
        rideCode,
      });

      // Notify WebView
      DeepLinkService.handleDrawOverAction('decline', { rideId, rideCode }, null);

      // Dismiss overlay
      onDismiss();
    } catch (error) {
      console.error('Error declining ride:', error);
    }
  };

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
      <View style={styles.overlay}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>New Ride Request</Text>
          <View style={styles.timer}>
            <Text style={styles.timerText}>{timeLeft}s</Text>
          </View>
        </View>

        {/* Ride Code */}
        <Text style={styles.rideCode}>#{rideCode}</Text>

        {/* Rider Info */}
        <View style={styles.infoSection}>
          <Text style={styles.label}>Rider</Text>
          <Text style={styles.value}>{riderName}</Text>
        </View>

        {/* Pickup */}
        <View style={styles.infoSection}>
          <Text style={styles.label}>📍 Pickup</Text>
          <Text style={styles.value} numberOfLines={2}>{pickupAddress}</Text>
        </View>

        {/* Dropoff */}
        <View style={styles.infoSection}>
          <Text style={styles.label}>🎯 Drop-off</Text>
          <Text style={styles.value} numberOfLines={2}>{dropoffAddress}</Text>
        </View>

        {/* Distance & Fare */}
        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>Distance</Text>
            <Text style={styles.statValue}>{distance.toFixed(1)} km</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>Estimated Fare</Text>
            <Text style={styles.statValue}>K{estimatedFare.toFixed(2)}</Text>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.button, styles.declineButton]}
            onPress={handleDecline}
          >
            <Text style={styles.declineText}>Decline</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.acceptButton]}
            onPress={handleAccept}
          >
            <Text style={styles.acceptText}>Accept Ride</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  overlay: {
    width: width * 0.9,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
  timer: {
    backgroundColor: '#FF6B00',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  timerText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  rideCode: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FF6B00',
    marginBottom: 20,
  },
  infoSection: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    color: '#666666',
    marginBottom: 4,
  },
  value: {
    fontSize: 16,
    color: '#1A1A1A',
    fontWeight: '500',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
    marginBottom: 24,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    color: '#666666',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  button: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  declineButton: {
    backgroundColor: '#F5F5F5',
  },
  acceptButton: {
    backgroundColor: '#FF6B00',
  },
  declineText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666666',
  },
  acceptText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
// OkraApp\src\components\DrawOverConfirmModal.tsx
//
// Usage in App.tsx:
//   1. Import:  import DrawOverConfirmModal from './src/components/DrawOverConfirmModal';
//   2. Render:  <DrawOverConfirmModal /> anywhere inside your root view
//
// PermissionManager calls this automatically — no props needed.

import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  Animated,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { registerDrawOverConfirmHandler } from '../services/PermissionManager';

const { width } = Dimensions.get('window');

// ─────────────────────────────────────────────────────────────────────────────
// Animated toggle component
// Shows a phone screen with a permission toggle being switched ON
// ─────────────────────────────────────────────────────────────────────────────
function ToggleAnimation() {
  const thumbAnim   = useRef(new Animated.Value(0)).current;
  const trackColor  = useRef(new Animated.Value(0)).current;
  const glowAnim    = useRef(new Animated.Value(0)).current;
  const checkAnim   = useRef(new Animated.Value(0)).current;
  const pulseAnim   = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Loop: off → on → pause → repeat
    const runLoop = () => {
      // Reset to OFF
      thumbAnim.setValue(0);
      trackColor.setValue(0);
      glowAnim.setValue(0);
      checkAnim.setValue(0);
      pulseAnim.setValue(1);

      Animated.sequence([
        Animated.delay(800),
        // Slide thumb + color track simultaneously
        Animated.parallel([
          Animated.spring(thumbAnim, {
            toValue: 1,
            useNativeDriver: false,
            tension: 80,
            friction: 6,
          }),
          Animated.timing(trackColor, {
            toValue: 1,
            duration: 300,
            useNativeDriver: false,
          }),
          Animated.timing(glowAnim, {
            toValue: 1,
            duration: 300,
            useNativeDriver: false,
          }),
        ]),
        // Check mark appears
        Animated.timing(checkAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: false,
        }),
        // Pulse the whole toggle
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.12, duration: 150, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1,    duration: 150, useNativeDriver: true }),
        ]),
        Animated.delay(1800),
      ]).start(() => runLoop());
    };

    runLoop();
  }, []);

  const thumbLeft = thumbAnim.interpolate({ inputRange: [0, 1], outputRange: [3, 27] });
  const trackBg   = trackColor.interpolate({ inputRange: [0, 1], outputRange: ['#ccc', '#4CAF50'] });
  const glowOp    = glowAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 0.35] });
  const checkOp   = checkAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });

  return (
    <View style={styles.animWrapper}>
      {/* Phone outline */}
      <View style={styles.phone}>
        {/* Status bar dots */}
        <View style={styles.statusBar}>
          <View style={styles.statusDot} />
          <View style={styles.statusDot} />
          <View style={styles.statusDot} />
        </View>

        {/* Settings row */}
        <View style={styles.settingsRow}>
          <View style={styles.settingIcon}>
            <Text style={styles.settingIconText}>⚙️</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.settingLabel}>Display over apps</Text>
            <Text style={styles.settingSubLabel}>Okra Rides</Text>
          </View>

          {/* Animated toggle */}
          <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
            {/* Glow effect behind track */}
            <Animated.View style={[styles.toggleGlow, { opacity: glowOp }]} />
            <Animated.View style={[styles.track, { backgroundColor: trackBg }]}>
              <Animated.View style={[styles.thumb, { left: thumbLeft }]} />
            </Animated.View>
          </Animated.View>
        </View>

        {/* Check mark row */}
        <Animated.View style={[styles.checkRow, { opacity: checkOp }]}>
          <Text style={styles.checkText}>✓  Permission enabled</Text>
        </Animated.View>
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Modal
// ─────────────────────────────────────────────────────────────────────────────
export default function DrawOverConfirmModal() {
  const [visible,  setVisible]  = useState(false);
  const [resolver, setResolver] = useState<((v: boolean) => void) | null>(null);
  const slideAnim = useRef(new Animated.Value(300)).current;

  useEffect(() => {
    // Register this modal's show function with PermissionManager
    registerDrawOverConfirmHandler(() =>
      new Promise<boolean>((resolve) => {
        setResolver(() => resolve);
        setVisible(true);
      }),
    );
  }, []);

  useEffect(() => {
    if (visible) {
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 60,
        friction: 8,
      }).start();
    } else {
      slideAnim.setValue(300);
    }
  }, [visible]);

  const dismiss = (confirmed: boolean) => {
    Animated.timing(slideAnim, {
      toValue: 300,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      setVisible(false);
      resolver?.(confirmed);
      setResolver(null);
    });
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => { /* prevent hardware back dismiss */ }}
    >
      <View style={styles.overlay}>
        <Animated.View style={[styles.sheet, { transform: [{ translateY: slideAnim }] }]}>

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerEmoji}>🔔</Text>
            <Text style={styles.headerTitle}>Permission Required</Text>
          </View>

          {/* Animation */}
          <ToggleAnimation />

          {/* Message */}
          <Text style={styles.message}>
            You must ensure{' '}
            <Text style={styles.bold}>"Display over other apps"</Text>
            {' '}is enabled for Okra Rides.{'\n\n'}
            This allows Okra to show you incoming ride requests even when you're
            using another app like navigation — so you{' '}
            <Text style={styles.bold}>never miss a ride.</Text>
          </Text>

          {/* Instruction */}
          <View style={styles.instructionBox}>
            <Text style={styles.instructionText}>
              {'1️⃣  Tap "Go Back to Settings"\n'}
              {'2️⃣  Find "Okra Rides" in the list\n'}
              {'3️⃣  Toggle "Allow display over other apps" ON'}
            </Text>
          </View>

          {/* Buttons */}
          <TouchableOpacity
            style={styles.btnPrimary}
            onPress={() => dismiss(true)}
            activeOpacity={0.8}
          >
            <Text style={styles.btnPrimaryText}>✅  Yes, I've Enabled It</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.btnSecondary}
            onPress={() => dismiss(false)}
            activeOpacity={0.8}
          >
            <Text style={styles.btnSecondaryText}>⚙️  Go Back to Settings</Text>
          </TouchableOpacity>

        </Animated.View>
      </View>
    </Modal>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 36,
  },
  header: {
    alignItems: 'center',
    marginBottom: 4,
  },
  headerEmoji: {
    fontSize: 36,
    marginBottom: 6,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1a1a',
  },

  // ── Toggle animation ────────────────────────────────────────────────────
  animWrapper: {
    alignItems: 'center',
    marginVertical: 16,
  },
  phone: {
    width: width * 0.7,
    backgroundColor: '#f4f4f8',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#ddd',
    padding: 12,
  },
  statusBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 10,
    gap: 4,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#bbb',
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 10,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
    gap: 10,
  },
  settingIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#e8f5e9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingIconText: {
    fontSize: 16,
  },
  settingLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  settingSubLabel: {
    fontSize: 10,
    color: '#888',
    marginTop: 1,
  },
  toggleGlow: {
    position: 'absolute',
    top: -6,
    left: -6,
    right: -6,
    bottom: -6,
    borderRadius: 22,
    backgroundColor: '#4CAF50',
  },
  track: {
    width: 52,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
  },
  thumb: {
    position: 'absolute',
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#fff',
    top: 3,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  checkRow: {
    marginTop: 10,
    alignItems: 'center',
  },
  checkText: {
    fontSize: 12,
    color: '#4CAF50',
    fontWeight: '600',
  },

  // ── Message ──────────────────────────────────────────────────────────────
  message: {
    fontSize: 14,
    color: '#333',
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 14,
  },
  bold: {
    fontWeight: '700',
    color: '#1a1a1a',
  },
  instructionBox: {
    backgroundColor: '#f0f4ff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 20,
  },
  instructionText: {
    fontSize: 13,
    color: '#444',
    lineHeight: 22,
  },

  // ── Buttons ──────────────────────────────────────────────────────────────
  btnPrimary: {
    backgroundColor: '#4CAF50',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 10,
  },
  btnPrimaryText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  btnSecondary: {
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  btnSecondaryText: {
    color: '#333',
    fontSize: 15,
    fontWeight: '600',
  },
});
// OkraApp\src\components\ConnectionLostBanner.tsx
import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Animated,
  StyleSheet,
  Platform,
} from 'react-native';

interface ConnectionLostBannerProps {
  visible: boolean;
  onRetry: () => void;
  message?: string;
}

export const ConnectionLostBanner: React.FC<ConnectionLostBannerProps> = ({
  visible,
  onRetry,
  message = 'Connection lost',
}) => {
  const translateY = useRef(new Animated.Value(-80)).current;
  const opacity    = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          tension: 80,
          friction: 10,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: -80,
          duration: 280,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  return (
    <Animated.View
      style={[
        styles.banner,
        { transform: [{ translateY }], opacity },
      ]}
      pointerEvents={visible ? 'auto' : 'none'}
    >
      {/* Left: icon + message */}
      <View style={styles.left}>
        <View style={styles.iconDot}>
          <View style={styles.iconDotInner} />
        </View>
        <Text style={styles.message} numberOfLines={1}>
          {message}
        </Text>
      </View>

      {/* Right: retry button */}
      <TouchableOpacity
        style={styles.retryBtn}
        onPress={onRetry}
        activeOpacity={0.75}
      >
        <Text style={styles.retryText}>Retry</Text>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  banner: {
    position:        'absolute',
    top:             0,
    left:            0,
    right:           0,
    zIndex:          9999,
    backgroundColor: '#D32F2F',        // Material-red 700 — assertive but not neon
    flexDirection:   'row',
    alignItems:      'center',
    justifyContent:  'space-between',
    paddingTop:      Platform.OS === 'ios' ? 54 : 12,   // clears status bar
    paddingBottom:   12,
    paddingHorizontal: 16,
    // subtle depth
    shadowColor:     '#000',
    shadowOffset:    { width: 0, height: 3 },
    shadowOpacity:   0.22,
    shadowRadius:    6,
    elevation:       8,
  },

  left: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           8,
    flex:          1,
  },

  // pulsing red dot indicator
  iconDot: {
    width:           18,
    height:          18,
    borderRadius:    9,
    backgroundColor: 'rgba(255,255,255,0.20)',
    alignItems:      'center',
    justifyContent:  'center',
    flexShrink:      0,
  },
  iconDotInner: {
    width:           8,
    height:          8,
    borderRadius:    4,
    backgroundColor: '#FFFFFF',
  },

  message: {
    color:      '#FFFFFF',
    fontSize:   14,
    fontWeight: '600',
    letterSpacing: 0.1,
    flexShrink: 1,
  },

  retryBtn: {
    backgroundColor:   'rgba(255,255,255,0.18)',
    borderWidth:       1,
    borderColor:       'rgba(255,255,255,0.40)',
    borderRadius:      6,
    paddingHorizontal: 14,
    paddingVertical:   6,
    marginLeft:        12,
    flexShrink:        0,
  },
  retryText: {
    color:      '#FFFFFF',
    fontSize:   13,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});

export default ConnectionLostBanner;
//OkraApp\src\services\AudioService.ts
import { createAudioPlayer, setAudioModeAsync, AudioPlayer, InterruptionMode } from 'expo-audio'
import { logger } from '../utils/logger'

// Define sound sources
const SOUND_SOURCES = {
  // ride_request: require('../../assets/sounds/okra_ride_request_1.wav'),
  ride_request: require('../../assets/sounds/okra_ride_request_2.mpeg'),
  notification: require('../../assets/sounds/okra_notification_1.wav'),
  driver_arrived: require('../../assets/sounds/okra_notification_1.wav')
}

type SoundType = keyof typeof SOUND_SOURCES

class AudioService {
  private players: Map<string, AudioPlayer> = new Map()
  private isInitialized: boolean = false

  /**
   * Initialize audio service
   */
  async initialize(): Promise<void> {
    try {
      if (this.isInitialized) return

      logger.info('Initializing audio service')

      // Set global audio mode for alerts (2026/SDK 54 syntax)
      await setAudioModeAsync({
        playsInSilentMode: true,
        interruptionMode: 'doNotMix' as InterruptionMode,
        shouldRouteThroughEarpiece: false,
      })

      // Pre-load all sounds by creating players
      for (const [key, source] of Object.entries(SOUND_SOURCES)) {
        const player = createAudioPlayer(source)

        player.addListener('playbackStatusUpdate', (status) => {
          if (status.didJustFinish) {
            logger.info(`Audio '${key}' finished playing`)
          }
        })

        this.players.set(key, player)
        logger.info(`Loaded audio: ${key}`)
      }

      this.isInitialized = true
      logger.info('✅ Audio service initialized')
    } catch (error) {
      logger.error('Error initializing audio service:', error)
    }
  }

  /**
   * Play audio alert
   */
  async playAlert(soundType: SoundType = 'ride_request'): Promise<void> {
    try {
      if (!this.isInitialized) {
        await this.initialize()
      }

      const player = this.players.get(soundType)

      if (!player) {
        logger.error(`Audio player not found: ${soundType}`)
        return
      }

      logger.info(`Playing audio alert: ${soundType}`)

      // In expo-audio, if it's already playing, we pause and seek back to 0
      if (player.playing) {
        await Promise.resolve(player.pause())
      }

      await player.seekTo(0)
      await player.play()

      logger.info(`Audio alert '${soundType}' started`)
    } catch (error) {
      logger.error('Error playing audio alert:', error)
    }
  }

  async playRideRequestAlert(): Promise<void> {
    await this.playAlert('ride_request')
  }

  async playNotificationSound(): Promise<void> {
    await this.playAlert('notification')
  }

  /**
   * Stop specific or all alerts
   */
  async stopAlert(soundType?: SoundType): Promise<void> {
    try {
      if (soundType) {
        const player = this.players.get(soundType)
        if (player?.playing) {
          await Promise.resolve(player.pause())
          logger.info(`Audio alert '${soundType}' stopped`)
        }
      } else {
        // Stop all players
        const stopPromises: Promise<void>[] = []
        this.players.forEach((player, key) => {
          if (player.playing) {
            // wrap in Promise.resolve so types align
            stopPromises.push(Promise.resolve(player.pause()))
            logger.info(`Audio alert '${key}' stopped`)
          }
        })
        await Promise.all(stopPromises)
      }
    } catch (error) {
      logger.error('Error stopping audio alert:', error)
    }
  }

  /**
   * Check if any audio is playing
   */
  async isPlaying(): Promise<boolean> {
    for (const player of this.players.values()) {
      if (player.playing) return true
    }
    return false
  }

  /**
   * Check if specific sound is playing
   */
  async isSoundPlaying(soundType: SoundType): Promise<boolean> {
    return this.players.get(soundType)?.playing || false
  }

  /**
   * Cleanup: Unload and release resources
   */
  async cleanup(): Promise<void> {
    try {
      // First, pause all players
      const pausePromises: Promise<void>[] = []
      this.players.forEach((player) => {
        if (player.playing) {
          pausePromises.push(Promise.resolve(player.pause()))
        }
      })
      await Promise.all(pausePromises)

      // Then remove listeners and clear the map
      this.players.forEach((player) => {
        ;(player as any).removeAllListeners()
      })

      this.players.clear()
      this.isInitialized = false
      logger.info('Audio service cleaned up')
    } catch (error) {
      logger.error('Error cleaning up audio:', error)
    }
  }
}

export default new AudioService()
//OkraApp\src\services\BackgroundService.ts
// export default new BackgroundService();
import { Platform } from 'react-native';
import LocationService from './LocationService';
import DeviceSocketService from './DeviceSocketService';
import NotificationService from './NotificationService';
import AudioService from './AudioService';
import PermissionManager from './PermissionManager';
import { logger } from '../utils/logger';

interface ServiceConfig {
  deviceId: string;
  userId: string | number;
  frontendName: string;
  socketServerUrl: string;
}

class BackgroundService {
  private isRunning: boolean = false;
  private config: ServiceConfig | null = null;

  /**
   * Start all background services
   */
  async start(config: ServiceConfig): Promise<boolean> {
    try {
      logger.info('Starting background services');

      if (this.isRunning) {
        logger.warn('Background services already running');
        return true;
      }

      this.config = config;

      // 1. Initialize audio service
      await AudioService.initialize();

      // 2. Notification service is initialized in App.tsx with WebView callback
      logger.info('Notification service already initialized');

      // 3. Connect to device socket
      const socketConnected = await DeviceSocketService.connect(config.socketServerUrl);
      if (!socketConnected) {
        logger.error('Failed to connect to device socket');
        return false;
      }

      // 4. Register device with backend
      const notificationToken = NotificationService.getToken();
      const deviceInfo = await this.getDeviceInfo();

      await DeviceSocketService.registerDevice({
        deviceId: config.deviceId,
        userId: config.userId,
        userType: this.getUserType(config.frontendName),
        frontendName: config.frontendName,
        notificationToken,
        deviceInfo,
        socketServerUrl: config.socketServerUrl,
      });

      // 5. Start persistent location tracking (for non-riders)
      if (config.frontendName !== 'rider') {
        const trackingStarted = await LocationService.startPersistentTracking(config.deviceId);
        
        if (!trackingStarted) {
          logger.error('Failed to start location tracking');
          return false;
        }
      }

      this.isRunning = true;
      logger.info('✅ Background services started successfully');

      return true;
    } catch (error) {
      logger.error('Error starting background services:', error);
      return false;
    }
  }

  /**
   * Stop all background services
   */
  async stop(): Promise<void> {
    try {
      logger.info('Stopping background services');

      // Stop location tracking
      await LocationService.stopPersistentTracking();

      // Disconnect socket
      DeviceSocketService.disconnect();

      // Stop audio
      await AudioService.stopAlert();

      // Cancel notifications
      await NotificationService.cancelAll();

      this.isRunning = false;
      logger.info('✅ Background services stopped');
    } catch (error) {
      logger.error('Error stopping background services:', error);
    }
  }

  /**
   * Show ride request (using notification instead of draw-over)
   */
  async showRideRequest(rideData: any, type="rider"): Promise<void> {
    try {
      logger.info('📱 Showing ride request notification');
      logger.info('📊 Ride data:', JSON.stringify(rideData, null, 2));
      let riderName = rideData
          ? (rideData.riderName || 'Passenger')
          : 'Passenger';
      if(riderName === "null null"){
          riderName = "Passenger"
      }
      if(type === "delivery"){
        if(riderName === "null null"){
           riderName = "Sender"
        }
      }
      // Transform data to match notification format
      const notificationData = {
        rideId: rideData.rideId || rideData.id,
        rideCode: rideData.rideCode || `RIDE-${rideData.rideId}`,
        riderName: riderName || 'Passenger',
        pickupAddress: rideData.pickupLocation?.address || 
                      rideData.pickupLocation?.name || 
                      rideData.pickupAddress || 
                      'Pickup location',
        dropoffAddress: rideData.dropoffLocation?.address || 
                       rideData.dropoffLocation?.name || 
                       rideData.dropoffAddress || 
                       'Dropoff location',
        estimatedFare: rideData.estimatedFare || 0,
        distance: rideData.distance || 0,
        pickupLocation: rideData.pickupLocation,
        dropoffLocation: rideData.dropoffLocation,
      };

      logger.info('📤 Transformed notification data:', JSON.stringify(notificationData, null, 2));

      // Play audio alert
      await AudioService.playAlert('ride_request');

      // Show notification
      await NotificationService.showRideRequest(notificationData);

      logger.info('✅ Ride request notification shown successfully');
    } catch (error) {
      logger.error('❌ Error showing ride request:', error);
      
      if (error instanceof Error) {
        logger.error('Error details:', {
          name: error.name,
          message: error.message,
          stack: error.stack,
        });
      }
    }
  }

  /**
   * Ensure foreground service is running (Android only)
   */
  async ensureForegroundService(): Promise<void> {
    if (Platform.OS !== 'android') {
      return;
    }

    try {
      // Check if location tracking is running
      const isTracking = LocationService.isCurrentlyTracking();
      
      if (!isTracking && this.config) {
        logger.info('Restarting location tracking (foreground service)');
        await LocationService.startPersistentTracking(this.config.deviceId);
      }
    } catch (error) {
      logger.error('Error ensuring foreground service:', error);
    }
  }

  /**
   * Get device info
   */
  private async getDeviceInfo(): Promise<any> {
    const { getDeviceInfo } = require('../utils/device-info');
    return await getDeviceInfo();
  }

  /**
   * Get user type from frontend name
   */
  private getUserType(frontendName: string): 'driver' | 'rider' | 'conductor' | 'delivery' {
    switch (frontendName) {
      case 'driver':
        return 'driver';
      case 'rider':
        return 'rider';
      case 'conductor':
        return 'conductor';
      case 'delivery':
        return 'delivery';
      default:
        return 'driver';
    }
  }

  /**
   * Check if services are running
   */
  isServicesRunning(): boolean {
    return this.isRunning;
  }
}

export default new BackgroundService();
//OkraApp\src\services\DeepLinkService.ts
import { CONSTANTS } from '@utils/constants';
import { logger } from '../utils/logger';

type WebViewSender = ((data: any) => void) | null;

class DeepLinkService {
  /**
   * Handle notification tap and route to correct page
   */
  handleNotification(data: any, sendToWebView: WebViewSender): void {
    try {
      logger.info('Handling notification deep link:', data);

      if (!sendToWebView) {
        logger.warn('sendToWebView not available');
        return;
      }

      let url = '';
      const baseUrls = {
        driver: CONSTANTS.FRONTEND_URLS.driver,
        rider: CONSTANTS.FRONTEND_URLS.rider,
        conductor: CONSTANTS.FRONTEND_URLS.conductor,
        delivery: CONSTANTS.FRONTEND_URLS.delivery,
      };

      // Route based on notification type
      switch (data.type) {
        case 'ride_request':
          url = `${baseUrls.driver}/rides/${data.rideId}`;
          break;

        case 'ride_started':
          url = `${baseUrls.driver}/active-ride/${data.rideId}`;
          break;

        case 'ride_completed':
          url = `${baseUrls.driver}/history/${data.rideId}`;
          break;

        case 'message':
          url = `${baseUrls.driver}/messages/${data.conversationId}`;
          break;

        case 'payment_received':
          url = `${baseUrls.driver}/earnings`;
          break;

        case 'reconnect':
          // Just refresh current page
          url = 'refresh';
          break;

        default:
          logger.warn('Unknown notification type:', data.type);
          return;
      }

      // Send navigation command to WebView
      sendToWebView({
        type: 'NAVIGATE_TO',
        payload: {
          url,
          data,
        },
      });

      logger.info('Navigation command sent to WebView:', url);
    } catch (error) {
      logger.error('Error handling notification deep link:', error);
    }
  }

  /**
   * Handle draw-over action result
   */
  handleDrawOverAction(action: 'accept' | 'decline', data: any, sendToWebView: WebViewSender): void {
    try {
      logger.info(`Draw-over action: ${action}`, data);

      if (!sendToWebView) {
        logger.warn('sendToWebView not available');
        return;
      }

      sendToWebView({
        type: 'RIDE_REQUEST_ACTION',
        payload: {
          action,
          rideId: data.rideId,
          rideCode: data.rideCode,
        },
      });
    } catch (error) {
      logger.error('Error handling draw-over action:', error);
    }
  }
}

export default new DeepLinkService();
//okraapp\src\services\DeviceSocketService.ts
// export default new DeviceSocketService();
import io, { Socket } from 'socket.io-client';
import { logger } from '../utils/logger';
import NetInfo from '@react-native-community/netinfo';
import { SOCKET_EVENTS } from '../utils/constants';

const S = SOCKET_EVENTS; // local alias for brevity

interface DeviceRegistration {
  deviceId: string;
  userId: string | number;
  userType: 'driver' | 'rider' | 'conductor' | 'delivery';
  frontendName: string;
  notificationToken: string | null;
  deviceInfo: any;
  socketServerUrl: string;
}

type EventHandler = (data: any) => void;

class DeviceSocketService {
  private socket: Socket | null = null;
  private serverUrl: string = '';
  private isConnectedState: boolean = false;
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 10;
  private reconnectDelay: number = 1000;
  private eventHandlers: Map<string, Set<EventHandler>> = new Map();
  private deviceRegistration: DeviceRegistration | null = null;
  private heartbeatInterval: NodeJS.Timeout | null = null;

  async connect(serverUrl: string): Promise<boolean> {
    try {
      logger.info(`Connecting to device socket: ${serverUrl}`);
      this.serverUrl = serverUrl;

      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        logger.warn('No network connection available');
        return false;
      }

      if (this.socket) this.socket.close();

      this.socket = io(serverUrl, {
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionDelay: this.reconnectDelay,
        reconnectionAttempts: this.maxReconnectAttempts,
        timeout: 10000,
      });

      this.setupSocketListeners();

      return new Promise((resolve) => {
        const timeout = setTimeout(() => {
          logger.error('Socket connection timeout');
          resolve(false);
        }, 15000);

        this.socket?.once(S.CONNECT, () => {
          clearTimeout(timeout);
          logger.info('✅ Device socket connected');
          this.isConnectedState = true;
          this.reconnectAttempts = 0;
          this.startHeartbeat();
          resolve(true);
        });

        this.socket?.once(S.CONNECTION.CONNECT_ERROR, (error) => {
          clearTimeout(timeout);
          logger.error('Socket connection error:', error);
          resolve(false);
        });
      });
    } catch (error) {
      logger.error('Error connecting to device socket:', error);
      return false;
    }
  }

  private setupSocketListeners() {
    if (!this.socket) return;

    // ── Connection ────────────────────────────────────────────────────────
    this.socket.on(S.CONNECT, () => {
      logger.info('Socket connected');
      this.isConnectedState = true;
      this.reconnectAttempts = 0;
      this.triggerEvent(S.CONNECTED, {});
      if (this.deviceRegistration) this.registerDevice(this.deviceRegistration);
    });

    this.socket.on(S.DISCONNECT, (reason) => {
      logger.warn('Socket disconnected:', reason);
      this.isConnectedState = false;
      this.stopHeartbeat();
      this.triggerEvent(S.DISCONNECTED, { reason });
    });

    this.socket.on(S.CONNECTION.CONNECT_ERROR, (error) => {
      logger.error('Socket connect error:', error);
      this.reconnectAttempts++;
      if (this.reconnectAttempts >= this.maxReconnectAttempts) {
        logger.error('Max reconnect attempts reached');
        this.triggerEvent('max_reconnect_reached', {});
      }
    });

    this.socket.on(S.CONNECTION.ERROR, (error) => {
      logger.error('Socket error:', error);
      console.log('socketlog- error:', JSON.stringify(error, null, 2));
      this.triggerEvent('socket_error', error);
    });

    this.socket.on(S.CONNECTION.PONG, (data) => {
      logger.debug('Received pong:', data);
    });

    // ── Device Registration ───────────────────────────────────────────────
    this.socket.on(S.DEVICE.REGISTER_SUCCESS, (data) => {
      logger.info('Device registered successfully:', data);
      this.triggerEvent('device_registered', data);
    });

    this.socket.on(S.DEVICE.REGISTER_ERROR, (error) => {
      logger.error('Device registration error:', error);
      this.triggerEvent('device_registration_error', error);
    });

    // ── Bridge / Native Requests ──────────────────────────────────────────
    this.socket.on(S.BRIDGE.GET_CURRENT_LOCATION, (data) => {
      console.log('socketlog- getCurrentLocation:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.BRIDGE.GET_CURRENT_LOCATION, data);
    });

    this.socket.on(S.BRIDGE.SHOW_NOTIFICATION, (data) => {
      console.log('socketlog- showNotification:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.BRIDGE.SHOW_NOTIFICATION, data);
    });

    this.socket.on(S.BRIDGE.SHOW_DRAW_OVER, (data) => {
      console.log('socketlog- showDrawOver:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.BRIDGE.SHOW_DRAW_OVER, data);
    });

    // ── Ride Events ───────────────────────────────────────────────────────
    this.socket.on(S.RIDE.REQUEST_CREATED, (data) => {
      console.log('socketlog- ride:request:created:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.RIDE.REQUEST_CREATED, data);
    });

    this.socket.on(S.RIDE.REQUEST_NEW, (data) => {
      console.log('socketlog- ride:request:new:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.RIDE.REQUEST_NEW, data);
    });

    this.socket.on(S.RIDE.REQUEST_RECEIVED, (data) => {
      console.log('socketlog- ride:request:received:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.RIDE.REQUEST_RECEIVED, data);
    });

    this.socket.on(S.RIDE.ACCEPTED, (data) => {
      console.log('socketlog- ride:accepted:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.RIDE.ACCEPTED, data);
    });

    this.socket.on(S.RIDE.TAKEN, (data) => {
      console.log('socketlog- ride:taken:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.RIDE.TAKEN, data);
    });

    this.socket.on(S.DRIVER.ARRIVED, (data) => {
      console.log('socketlog- ride:driver:arrived:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.DRIVER.ARRIVED, data);
    });

    this.socket.on(S.RIDE.TRIP_STARTED, (data) => {
      console.log('socketlog- ride:trip:started:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.RIDE.TRIP_STARTED, data);
    });

    this.socket.on(S.RIDE.TRIP_COMPLETED, (data) => {
      console.log('socketlog- ride:trip:completed:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.RIDE.TRIP_COMPLETED, data);
    });

    this.socket.on(S.RIDE.CANCELLED, (data) => {
      console.log('socketlog- ride:cancelled:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.RIDE.CANCELLED, data);
    });

    this.socket.on(S.RIDE.ACCEPT_SUCCESS, (data) => {
      console.log('socketlog- ride:accept:success:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.RIDE.ACCEPT_SUCCESS, data);
    });

    this.socket.on(S.RIDE.DECLINE_SUCCESS, (data) => {
      console.log('socketlog- ride:decline:success:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.RIDE.DECLINE_SUCCESS, data);
    });

    // ── Delivery Events ───────────────────────────────────────────────────
    this.socket.on(S.DELIVERY.REQUEST_SENT, (data) => {
      console.log('socketlog- delivery:request:sent:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.DELIVERY.REQUEST_SENT, data);
    });

    this.socket.on(S.DELIVERY.REQUEST_RECEIVED, (data) => {
      console.log('socketlog- delivery:request:received:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.DELIVERY.REQUEST_RECEIVED, data);
    });

    this.socket.on(S.DELIVERY.ACCEPTED, (data) => {
      console.log('socketlog- delivery:accepted:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.DELIVERY.ACCEPTED, data);
    });

    this.socket.on(S.DELIVERY.TAKEN, (data) => {
      console.log('socketlog- delivery:taken:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.DELIVERY.TAKEN, data);
    });

    this.socket.on(S.DELIVERY.DRIVER_ARRIVED, (data) => {
      console.log('socketlog- delivery:driver:arrived:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.DELIVERY.DRIVER_ARRIVED, data);
    });

    this.socket.on(S.DELIVERY.STARTED, (data) => {
      console.log('socketlog- delivery:started:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.DELIVERY.STARTED, data);
    });

    this.socket.on(S.DELIVERY.COMPLETED, (data) => {
      console.log('socketlog- delivery:completed:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.DELIVERY.COMPLETED, data);
    });

    this.socket.on(S.DELIVERY.CANCELLED, (data) => {
      console.log('socketlog- delivery:cancelled:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.DELIVERY.CANCELLED, data);
    });

    this.socket.on(S.DELIVERY.NO_DRIVERS, (data) => {
      console.log('socketlog- delivery:no_drivers:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.DELIVERY.NO_DRIVERS, data);
    });

    this.socket.on(S.DELIVERY.PAYMENT_REQUESTED, (data) => {
      console.log('socketlog- delivery:payment:requested:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.DELIVERY.PAYMENT_REQUESTED, data);
    });

    this.socket.on(S.DELIVERY.PAYMENT_RECEIVED, (data) => {
      console.log('socketlog- delivery:payment:received:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.DELIVERY.PAYMENT_RECEIVED, data);
    });

    this.socket.on(S.DELIVERY.ONLINE_SUCCESS, (data) => {
      console.log('socketlog- delivery:driver:online:success:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.DELIVERY.ONLINE_SUCCESS, data);
    });

    this.socket.on(S.DELIVERY.OFFLINE_SUCCESS, (data) => {
      console.log('socketlog- delivery:driver:offline:success:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.DELIVERY.OFFLINE_SUCCESS, data);
    });

    this.socket.on(S.DELIVERY.FORCED_OFFLINE, (data) => {
      console.log('socketlog- delivery:driver:forced:offline:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.DELIVERY.FORCED_OFFLINE, data);
    });

    this.socket.on(S.DELIVERY.LOCATION_UPDATED, (data) => {
      console.log('socketlog- delivery:driver:location:updated:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.DELIVERY.LOCATION_UPDATED, data);
    });

    // ── Location Events ───────────────────────────────────────────────────
    this.socket.on(S.DRIVER.LOCATION_UPDATED, (data) => {
      console.log('socketlog- driver:location:updated:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.DRIVER.LOCATION_UPDATED, data);
    });

    this.socket.on(S.RIDER.LOCATION_UPDATED, (data) => {
      console.log('socketlog- rider:location:updated:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.RIDER.LOCATION_UPDATED, data);
    });

    // ── Driver Availability ───────────────────────────────────────────────
    this.socket.on(S.DRIVER.ONLINE_SUCCESS, (data) => {
      console.log('socketlog- driver:online:success:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.DRIVER.ONLINE_SUCCESS, data);
    });

    this.socket.on(S.DRIVER.OFFLINE_SUCCESS, (data) => {
      console.log('socketlog- driver:offline:success:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.DRIVER.OFFLINE_SUCCESS, data);
    });

    this.socket.on(S.DRIVER.FORCED_OFFLINE, (data) => {
      console.log('socketlog- driver:forced:offline:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.DRIVER.FORCED_OFFLINE, data);
    });

    // ── Subscription Events ───────────────────────────────────────────────
    this.socket.on(S.SUBSCRIPTION.EXPIRING_WARNING, (data) => {
      console.log('socketlog- subscription:expiring:warning:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.SUBSCRIPTION.EXPIRING_WARNING, data);
    });

    this.socket.on(S.SUBSCRIPTION.EXPIRED, (data) => {
      console.log('socketlog- subscription:expired:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.SUBSCRIPTION.EXPIRED, data);
    });

    this.socket.on(S.SUBSCRIPTION.ACTIVATED, (data) => {
      console.log('socketlog- subscription:activated:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.SUBSCRIPTION.ACTIVATED, data);
    });

    // ── Payment Events ────────────────────────────────────────────────────
    this.socket.on(S.RIDE.PAYMENT_REQUESTED, (data) => {
      console.log('socketlog- ride:payment:requested:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.RIDE.PAYMENT_REQUESTED, data);
    });

    this.socket.on(S.PAYMENT.SUCCESS, (data) => {
      console.log('socketlog- payment:success:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.PAYMENT.SUCCESS, data);
    });

    this.socket.on(S.PAYMENT.FAILED, (data) => {
      console.log('socketlog- payment:failed:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.PAYMENT.FAILED, data);
    });

    this.socket.on(S.WITHDRAWAL.PROCESSED, (data) => {
      console.log('socketlog- withdrawal:processed:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.WITHDRAWAL.PROCESSED, data);
    });

    // ── Rating Events ─────────────────────────────────────────────────────
    this.socket.on(S.RATING.REQUEST, (data) => {
      console.log('socketlog- rating:request:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.RATING.REQUEST, data);
    });

    this.socket.on(S.RATING.SUBMITTED, (data) => {
      console.log('socketlog- rating:submitted:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.RATING.SUBMITTED, data);
    });

    // ── Notification Events ───────────────────────────────────────────────
    this.socket.on(S.NOTIFICATION.NEW, (data) => {
      console.log('socketlog- notification:new:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.NOTIFICATION.NEW, data);
    });

    this.socket.on(S.NOTIFICATION.BROADCAST, (data) => {
      console.log('socketlog- notification:broadcast:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.NOTIFICATION.BROADCAST, data);
    });

    // ── SOS Events ────────────────────────────────────────────────────────
    this.socket.on(S.SOS.TRIGGERED, (data) => {
      console.log('socketlog- sos:triggered:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.SOS.TRIGGERED, data);
    });

    this.socket.on(S.SOS.ACKNOWLEDGED, (data) => {
      console.log('socketlog- sos:acknowledged:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.SOS.ACKNOWLEDGED, data);
    });

    // ── Bus Events ────────────────────────────────────────────────────────
    this.socket.on(S.BUS.ROUTE_STARTED, (data) => {
      console.log('socketlog- bus:route:started:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.BUS.ROUTE_STARTED, data);
    });

    this.socket.on(S.BUS.LOCATION_UPDATED, (data) => {
      console.log('socketlog- bus:location:updated:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.BUS.LOCATION_UPDATED, data);
    });

    // ── Affiliate Events ──────────────────────────────────────────────────
    this.socket.on(S.AFFILIATE.REFERRAL_SIGNUP, (data) => {
      console.log('socketlog- affiliate:referral:signup:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.AFFILIATE.REFERRAL_SIGNUP, data);
    });

    this.socket.on(S.AFFILIATE.COMMISSION_EARNED, (data) => {
      console.log('socketlog- affiliate:commission:earned:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.AFFILIATE.COMMISSION_EARNED, data);
    });

    // ── System Events ─────────────────────────────────────────────────────
    this.socket.on(S.SYSTEM.ANNOUNCEMENT, (data) => {
      console.log('socketlog- system:announcement:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.SYSTEM.ANNOUNCEMENT, data);
    });

    // ── Session Replaced Events ───────────────────────────────────────────
    this.socket.on(S.RIDER.SESSION_REPLACED, (data) => {
      console.log('socketlog- rider:session-replaced:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.RIDER.SESSION_REPLACED, data);
    });

    this.socket.on(S.DRIVER.SESSION_REPLACED, (data) => {
      console.log('socketlog- driver:session-replaced:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.DRIVER.SESSION_REPLACED, data);
    });

    this.socket.on(S.CONDUCTOR.SESSION_REPLACED, (data) => {
      console.log('socketlog- conductor:session-replaced:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.CONDUCTOR.SESSION_REPLACED, data);
    });

    this.socket.on(S.DELIVERY.SESSION_REPLACED, (data) => {
      console.log('socketlog- delivery:session-replaced:', JSON.stringify(data, null, 2));
      this.triggerEvent(S.DELIVERY.SESSION_REPLACED, data);
    })

    logger.info('✅ All socket event listeners setup complete');
  }

  async registerDevice(registration: DeviceRegistration): Promise<void> {
    try {
      logger.info('Registering device with backend');
      this.deviceRegistration = registration;

      if (!this.socket || !this.isConnectedState) {
        logger.warn('Socket not connected, cannot register device');
        return;
      }

      this.socket.emit(S.DEVICE.REGISTER, registration);
    } catch (error) {
      logger.error('Error registering device:', error);
    }
  }

  async emit(event: string, data: any): Promise<void> {
    try {
      if (!this.socket || !this.isConnectedState) {
        logger.warn(`Socket not connected, cannot emit ${event}`);
        return;
      }
      this.socket.emit(event, data);
      logger.debug(`Emitted ${event}:`, data);
    } catch (error) {
      logger.error(`Error emitting ${event}:`, error);
    }
  }

  on(event: string, handler: EventHandler): () => void {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, new Set());
    }
    this.eventHandlers.get(event)!.add(handler);
    return () => {
      this.eventHandlers.get(event)?.delete(handler);
    };
  }

  off(event: string, handler?: EventHandler): void {
    if (!handler) {
      // No handler specified — remove ALL listeners for this event
      this.eventHandlers.delete(event);
      return;
    }
    // Remove specific handler
    this.eventHandlers.get(event)?.delete(handler);
    // Clean up empty sets
    if (this.eventHandlers.get(event)?.size === 0) {
      this.eventHandlers.delete(event);
    }
  }
  
  private triggerEvent(event: string, data: any) {
    const handlers = this.eventHandlers.get(event);
    if (handlers) {
      handlers.forEach(handler => {
        try {
          handler(data);
        } catch (error) {
          logger.error(`Error in event handler for ${event}:`, error);
        }
      });
    }
  }

  private startHeartbeat() {
    this.stopHeartbeat();
    this.heartbeatInterval = setInterval(() => {
      if (this.socket && this.isConnectedState) {
        this.socket.emit(S.CONNECTION.PING, { timestamp: Date.now() });
      }
    }, 30000);
    logger.info('Heartbeat started');
  }

  private stopHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  async reconnect(): Promise<boolean> {
    logger.info('Attempting to reconnect...');
    if (this.socket) this.socket.close();
    return this.connect(this.serverUrl);
  }

  disconnect() {
    logger.info('Disconnecting from device socket');
    this.stopHeartbeat();
    this.eventHandlers.clear()
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
    this.isConnectedState = false;
  }

  isConnected(): boolean {
    return this.isConnectedState && this.socket !== null && this.socket.connected;
  }
}

export default new DeviceSocketService();
// OkraApp\src\services\DrawOverModule.ts
import DrawOverNativeModule from '../../modules/expo-draw-over';
import { Platform } from 'react-native';
import { logger } from '../utils/logger';

interface DrawOverData {
  rideId: number | string;
  rideCode: string;
  pickupAddress: string;
  dropoffAddress: string;
  estimatedFare: number;
  distance: number;
  riderName: string;
  autoTimeout: number;
}

class DrawOverModule {
  private isModuleAvailable(): boolean {
    if (Platform.OS !== 'android') {
      return false;
    }

    if (!DrawOverNativeModule) {
      logger.error('❌ DrawOverNativeModule not available');
      return false;
    }

    return true;
  }

  private validateData(data: DrawOverData): boolean {
    const required = ['rideId', 'rideCode', 'pickupAddress', 'dropoffAddress', 'estimatedFare', 'distance', 'riderName', 'autoTimeout'];
    
    for (const field of required) {
      if (data[field as keyof DrawOverData] === undefined || data[field as keyof DrawOverData] === null) {
        logger.error(`❌ Missing field: ${field}`);
        return false;
      }
    }
    return true;
  }

  async show(data: DrawOverData): Promise<void> {
    if (Platform.OS !== 'android') {
      logger.warn('⚠️ Draw-over only on Android');
      return;
    }

    try {
      logger.info('📱 Showing draw-over...');
      logger.info('📊 Data:', JSON.stringify(data, null, 2));

      if (!this.isModuleAvailable()) {
        logger.error('❌ Module not available');
        return;
      }

      if (!this.validateData(data)) {
        logger.error('❌ Invalid data');
        return;
      }

      logger.info('✅ Validated, calling native...');
      await DrawOverNativeModule.showOverlay(data);
      logger.info('✅ Overlay shown!');
    } catch (error) {
      logger.error('❌ Error:', error);
    }
  }

  async hide(): Promise<void> {
    if (!this.isModuleAvailable()) return;
    try {
      await DrawOverNativeModule.hideOverlay();
      logger.info('✅ Hidden');
    } catch (error) {
      logger.error('❌ Hide error:', error);
    }
  }

  async isShowing(): Promise<boolean> {
    if (!this.isModuleAvailable()) return false;
    try {
      return await DrawOverNativeModule.isOverlayShowing();
    } catch (error) {
      logger.error('❌ Status error:', error);
      return false;
    }
  }
}

export default new DrawOverModule();
// OkraApp\src\services\FloatingBubbleService.ts
import { Platform } from 'react-native';
import { logger } from '../utils/logger';
import DrawOverNativeModule from '../../modules/expo-draw-over';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

interface RideCardData {
  rideId?: number | string;
  rideCode?: string;
  riderName?: string;
  pickupAddress?: string;
  dropoffAddress?: string;
  estimatedFare?: number;
  distance?: number;
  pickupLocation?: { lat: number; lng: number; address?: string; name?: string };
  dropoffLocation?: { lat: number; lng: number; address?: string; name?: string };
}

interface DeliveryCardData {
  deliveryId?: number | string;
  rideCode?: string;
  senderName?: string;
  pickupAddress?: string;
  dropoffAddress?: string;
  estimatedFare?: number;
  distance?: number;
  pickupLocation?: { lat: number; lng: number; address?: string; name?: string };
  dropoffLocation?: { lat: number; lng: number; address?: string; name?: string };
  packageType?: string | null;
  isFragile?: boolean;
  weightKg?: number | null;
  recipientName?: string | null;
}

// ─────────────────────────────────────────────────────────────────────────────

class FloatingBubbleService {
  private pendingRequestCount = 0;

  // ─── Permission helpers ────────────────────────────────────────────────────

  private async ensurePermission(): Promise<boolean> {
    const hasPermission = await DrawOverNativeModule.checkPermission();
    if (hasPermission) return true;

    logger.warn('⚠️ Draw-over permission not granted, requesting…');
    await DrawOverNativeModule.requestPermission();
    await new Promise(resolve => setTimeout(resolve, 900));

    const granted = await DrawOverNativeModule.checkPermission();
    if (!granted) logger.error('❌ Draw-over permission denied by user');
    return granted;
  }

  // ─── Start (generic, no ride data) ────────────────────────────────────────

  /**
   * Start the floating card without ride details.
   * Typically called when the driver goes online.
   */
  async start(): Promise<boolean> {
    if (Platform.OS !== 'android') {
      logger.warn('⚠️ Floating card only supported on Android');
      return false;
    }

    try {
      if (!DrawOverNativeModule) {
        logger.error('❌ DrawOverNativeModule not available');
        return false;
      }

      const permitted = await this.ensurePermission();
      if (!permitted) return false;

      await DrawOverNativeModule.startFloatingBubble();

      const showing = await DrawOverNativeModule.isFloatingBubbleShowing();
      if (showing) {
        logger.info('✅ Floating card started');
        return true;
      }

      logger.error('❌ Card not showing after start');
      return false;
    } catch (error) {
      logger.error('❌ Error starting floating card:', error);
      return false;
    }
  }

  // ─── Show card with ride details ──────────────────────────────────────────

  /**
   * Show (or refresh) the floating card populated with ride request details.
   *
   * Native module requirement:
   *   DrawOverNativeModule must expose `showRideCard(json: string): Promise<void>`.
   *   In modules/expo-draw-over add:
   *     AsyncFunction("showRideCard") { json: String ->
   *         FloatingBubbleService.showRideCard(context, json)
   *     }
   *
   * Falls back to `startFloatingBubble()` if the method is not yet wired up.
   */
  async showRideCard(data: RideCardData): Promise<boolean> {
    if (Platform.OS !== 'android') return false;

    try {
      if (!DrawOverNativeModule) return false;

      const permitted = await this.ensurePermission();
      if (!permitted) return false;
      
      let riderName = data
          ? (data.riderName || 'Passenger')
          : 'Passenger';
      if(riderName === "null null"){
          riderName = "Passenger"
      }
      const json = JSON.stringify({
        type:           'ride_request',
        rideId:         data.rideId,
        rideCode:       data.rideCode,
        riderName:      riderName,
        // Always prefer the nested location objects so the Kotlin side
        // can read `.address` from `pickupLocation` / `dropoffLocation`
        pickupAddress:  data.pickupLocation?.address ?? data.pickupAddress ?? 'Pickup',
        dropoffAddress: data.dropoffLocation?.address ?? data.dropoffAddress ?? 'Dropoff',
        pickupLocation:  data.pickupLocation,
        dropoffLocation: data.dropoffLocation,
        estimatedFare:  data.estimatedFare ?? 0,
        distance:       data.distance ?? 0,
      });

      if (typeof (DrawOverNativeModule as any).showRideCard === 'function') {
        await (DrawOverNativeModule as any).showRideCard(json);
      } else {
        // Fallback until native method is wired — shows card without details
        logger.warn('⚠️ showRideCard not on native module yet, using startFloatingBubble fallback');
        await DrawOverNativeModule.startFloatingBubble();
      }

      logger.info('✅ Floating ride card shown for ride:', data.rideId);
      return true;
    } catch (error) {
      logger.error('❌ Error showing ride card:', error);
      return false;
    }
  }

  /**
   * Show (or refresh) the floating card populated with delivery request details.
   * Same native requirement as showRideCard above.
   */
  async showDeliveryCard(data: DeliveryCardData): Promise<boolean> {
    if (Platform.OS !== 'android') return false;

    try {
      if (!DrawOverNativeModule) return false;

      const permitted = await this.ensurePermission();
      if (!permitted) return false;
      let senderName = data
          ? (data.senderName || 'Sender')
          : 'Sender';
      if(senderName === "null null"){
          senderName = "Sender"
      }
      const json = JSON.stringify({
        type:           'delivery_request',
        deliveryId:     data.deliveryId,
        rideCode:       data.rideCode,
        senderName:     senderName,
        pickupAddress:  data.pickupLocation?.address ?? data.pickupAddress ?? 'Pickup',
        dropoffAddress: data.dropoffLocation?.address ?? data.dropoffAddress ?? 'Dropoff',
        pickupLocation:  data.pickupLocation,
        dropoffLocation: data.dropoffLocation,
        estimatedFare:  data.estimatedFare ?? 0,
        distance:       data.distance ?? 0,
        packageType:    data.packageType,
        isFragile:      data.isFragile,
        weightKg:       data.weightKg,
        recipientName:  data.recipientName,
      });

      if (typeof (DrawOverNativeModule as any).showRideCard === 'function') {
        await (DrawOverNativeModule as any).showRideCard(json);
      } else {
        logger.warn('⚠️ showRideCard not on native module yet, using startFloatingBubble fallback');
        await DrawOverNativeModule.startFloatingBubble();
      }

      logger.info('✅ Floating delivery card shown for delivery:', data.deliveryId);
      return true;
    } catch (error) {
      logger.error('❌ Error showing delivery card:', error);
      return false;
    }
  }

  // ─── Stop ─────────────────────────────────────────────────────────────────

  async stop(): Promise<boolean> {
    if (Platform.OS !== 'android') return false;

    try {
      await DrawOverNativeModule.stopFloatingBubble();
      this.pendingRequestCount = 0;
      logger.info('✅ Floating card stopped');
      return true;
    } catch (error) {
      logger.error('❌ Error stopping floating card:', error);
      return false;
    }
  }

  // ─── Status ───────────────────────────────────────────────────────────────

  async isShowing(): Promise<boolean> {
    if (Platform.OS !== 'android') return false;
    try {
      return await DrawOverNativeModule.isFloatingBubbleShowing();
    } catch {
      return false;
    }
  }

  // ─── Badge ────────────────────────────────────────────────────────────────

  async updateBadge(count: number): Promise<void> {
    if (Platform.OS !== 'android') return;
    try {
      this.pendingRequestCount = count;
      await DrawOverNativeModule.updateBubbleBadge(count);
      logger.info(`✅ Badge updated: ${count}`);
    } catch (error) {
      logger.error('❌ Error updating badge:', error);
    }
  }

  async incrementBadge(): Promise<void> {
    await this.updateBadge(this.pendingRequestCount + 1);
  }

  async decrementBadge(): Promise<void> {
    await this.updateBadge(Math.max(0, this.pendingRequestCount - 1));
  }

  async resetBadge(): Promise<void> {
    await this.updateBadge(0);
  }

  getBadgeCount(): number {
    return this.pendingRequestCount;
  }

  // ─── Ripple ───────────────────────────────────────────────────────────────

  async showRipple(): Promise<void> {
    if (Platform.OS !== 'android') return;
    try {
      await DrawOverNativeModule.showBubbleRipple();
      logger.info('✅ Ripple triggered');
    } catch (error) {
      logger.error('❌ Error showing ripple:', error);
    }
  }
}

export default new FloatingBubbleService();
//OkraApp/src/services/LocationService.ts (Fixed)
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import DeviceSocketService from './DeviceSocketService';
import { logger } from '../utils/logger';
import { CONSTANTS } from '@utils/constants';

const LOCATION_TASK_NAME = 'background-location-task';

interface LocationConfig {
  accuracy: Location.LocationAccuracy;
  timeInterval: number;
  distanceInterval: number;
  showsBackgroundLocationIndicator: boolean;
  foregroundService?: {
    notificationTitle: string;
    notificationBody: string;
    notificationColor: string;
  };
}

// Global variable to store deviceId for background task
let globalDeviceId: string | null = null;

class LocationService {
  private isTracking: boolean = false;
  private deviceId: string | null = null;
  private watchSubscription: Location.LocationSubscription | null = null;

  /**
   * Helper function to send location update to backend
   */
  private async sendLocationUpdate(location: Location.LocationObject, deviceId: string): Promise<void> {
    if (!DeviceSocketService.isConnected()) {
      logger.warn('Socket not connected, cannot send location update');
      return;
    }

    try {
      await DeviceSocketService.emit('device:location:update', {
        deviceId,
        location: {
          lat: location.coords.latitude,
          lng: location.coords.longitude,
          accuracy: location.coords.accuracy,
          altitude: location.coords.altitude,
          altitudeAccuracy: location.coords.altitudeAccuracy,
          heading: location.coords.heading,
          speed: location.coords.speed,
        },
        timestamp: location.timestamp,
      });
      logger.debug('Location sent to backend via socket');
    } catch (error) {
      logger.error('Error sending location to backend:', error);
    }
  }

  /**
   * Start persistent location tracking (Google Best Practices 2026)
   * - Android: Uses Foreground Service
   * - iOS: Uses Background Location Session with indicator
   * 
   * IMPORTANT: Once started, this continuously sends location updates via socket
   * at the interval specified by backend admin settings (or default 10 seconds)
   * 
   * Location updates are sent as 'device:location:update' events through DeviceSocketService
   */
  async startPersistentTracking(deviceId: string, intervalOverride?: number): Promise<boolean> {
    try {
      logger.info('🚀 Starting persistent location tracking');
      this.deviceId = deviceId;
      globalDeviceId = deviceId; // Store globally for background task

      // Check permissions
      const { status } = await Location.getForegroundPermissionsAsync();
      if (status !== 'granted') {
        logger.error('❌ Location permission not granted');
        return false;
      }

      // For background tracking, need background permission
      const backgroundStatus = await Location.getBackgroundPermissionsAsync();
      if (backgroundStatus.status !== 'granted') {
        logger.warn('⚠️ Background location permission not granted - tracking may be limited');
        // Continue anyway for foreground tracking
      }

      // Define background task if not already defined
      const isTaskDefined = await TaskManager.isTaskDefined(LOCATION_TASK_NAME);
      if (!isTaskDefined) {
        this.defineLocationTask();
      }

      // Fetch interval from backend if not provided
      let updateInterval = intervalOverride || 10000; // Default 10 seconds

      if (!intervalOverride) {
        try {
          logger.info('📡 Fetching location update interval from backend...');
          const response = await fetch(`${CONSTANTS.BACKEND_URL}/admn-setting`);
          if (response.ok) {
            const data = await response.json();
            const intervalSecs = data?.data?.attributes?.getOnlineDriverCurrentLocationCronIntervalInSecs || 10;
            updateInterval = intervalSecs * 1000;
            logger.info(`✅ Using location interval from backend: ${intervalSecs}s (${updateInterval}ms)`);
          } else {
            logger.warn(`⚠️ Backend returned status ${response.status}, using default interval: 10s`);
          }
        } catch (error) {
          logger.warn('⚠️ Could not fetch location interval from backend, using default: 10s', error);
        }
      } else {
        logger.info(`📍 Using override interval: ${intervalOverride}ms`);
      }

      // Configuration following Google's best practices
      const config: LocationConfig = {
        accuracy: Location.Accuracy.High,
        timeInterval: updateInterval, // Continuous updates at this interval
        distanceInterval: 10, // OR if device moves 10+ meters
        showsBackgroundLocationIndicator: true,
        foregroundService: Platform.OS === 'android' ? {
          notificationTitle: 'Okra App: You\'re Online',
          notificationBody: 'Receiving ride requests in your area',
          notificationColor: '#FF6B00',
        } : undefined,
      };

      logger.info('📍 Location tracking configuration:', {
        interval: `${updateInterval}ms (${updateInterval / 1000}s)`,
        distanceInterval: '10m',
        accuracy: 'High',
        platform: Platform.OS,
      });

      // Start background location updates
      // This will trigger the background task continuously based on:
      // - timeInterval: every N seconds
      // - distanceInterval: OR when device moves 10+ meters
      await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
        accuracy: config.accuracy,
        timeInterval: config.timeInterval,
        distanceInterval: config.distanceInterval,
        showsBackgroundLocationIndicator: config.showsBackgroundLocationIndicator,
        foregroundService: config.foregroundService,
        // Android-specific
        deferredUpdatesInterval: Platform.OS === 'android' ? 5000 : undefined,
        // iOS-specific
        activityType: Platform.OS === 'ios' ? Location.ActivityType.AutomotiveNavigation : undefined,
        pausesUpdatesAutomatically: false, // Never pause - always track
      });

      this.isTracking = true;
      logger.info('✅ Persistent location tracking started successfully');
      logger.info(`📡 Location updates will be sent every ${updateInterval / 1000}s via socket`);
      logger.info('🔄 Background task will continuously emit "device:location:update" events');
      
      return true;
    } catch (error) {
      logger.error('❌ Error starting persistent tracking:', error);
      return false;
    }
  }

  /**
   * Define background location task
   * This runs continuously when tracking is active (user is online)
   * Sends location updates via socket at the configured interval
   */
  private defineLocationTask() {
    TaskManager.defineTask(LOCATION_TASK_NAME, async ({ data, error }: any) => {
      if (error) {
        logger.error('❌ Background location task error:', error);
        return;
      }

      if (!data) {
        logger.warn('No data received in background location task');
        return;
      }

      const { locations } = data;
      if (!locations || locations.length === 0) {
        logger.warn('No locations in background task data');
        return;
      }

      // Process the most recent location
      const location = locations[0];
      
      logger.debug('📍 Background location received:', {
        lat: location.coords.latitude,
        lng: location.coords.longitude,
        accuracy: location.coords.accuracy,
        timestamp: new Date(location.timestamp).toISOString(),
      });

      // Use global deviceId since 'this' context is not available in background task
      const deviceId = globalDeviceId;
      
      if (!deviceId) {
        logger.error('❌ Device ID not set - cannot send background location update');
        return;
      }

      // Check socket connection before sending
      if (!DeviceSocketService.isConnected()) {
        logger.warn('⚠️ Socket disconnected - background location update skipped');
        // TODO: Implement queue for offline updates if needed
        return;
      }

      // Send location update to backend via WebSocket
      // This happens continuously based on timeInterval/distanceInterval settings
      try {
        await DeviceSocketService.emit('device:location:update', {
          deviceId: deviceId,
          location: {
            lat: location.coords.latitude,
            lng: location.coords.longitude,
            accuracy: location.coords.accuracy,
            altitude: location.coords.altitude,
            altitudeAccuracy: location.coords.altitudeAccuracy,
            heading: location.coords.heading,
            speed: location.coords.speed,
          },
          timestamp: location.timestamp,
        });

        logger.debug('✅ Background location sent to backend via socket', {
          deviceId,
          lat: location.coords.latitude,
          lng: location.coords.longitude,
        });
      } catch (error) {
        logger.error('❌ Error sending background location to backend:', error);
        // Continue running - don't stop tracking on socket errors
      }
    });

    logger.info('✅ Background location task defined - will send updates continuously when tracking is active');
  }

  /**
   * Stop persistent tracking
   * 
   * This stops the continuous location updates and socket emissions
   * Called when:
   * - Driver goes offline
   * - App is being closed
   * - User manually stops tracking
   */
  async stopPersistentTracking(): Promise<void> {
    try {
      logger.info('🛑 Stopping persistent location tracking...');

      const isTaskDefined = await TaskManager.isTaskDefined(LOCATION_TASK_NAME);
      if (isTaskDefined) {
        const hasStarted = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME);
        if (hasStarted) {
          await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
          logger.info('✅ Background location updates stopped');
        } else {
          logger.info('ℹ️ Background location updates were not running');
        }
      } else {
        logger.info('ℹ️ Location task was not defined');
      }

      if (this.watchSubscription) {
        this.watchSubscription.remove();
        this.watchSubscription = null;
        logger.info('✅ Foreground location watch stopped');
      }

      this.isTracking = false;
      this.deviceId = null;
      globalDeviceId = null; // Clear global device ID
      
      logger.info('✅ Location tracking stopped completely');
      logger.info('📡 Continuous socket emissions stopped');
    } catch (error) {
      logger.error('❌ Error stopping location tracking:', error);
    }
  }

  /**
   * Get current location (one-time request)
   * 
   * This is used for:
   * - Initial location when going online
   * - On-demand location requests from backend (via socket 'getCurrentLocation' event)
   * - Manual location requests from the app
   * 
   * Note: For continuous location tracking, use startPersistentTracking() which
   * automatically sends updates at configured intervals via background task
   */
  async getCurrentLocation(): Promise<Location.LocationObject | null> {
    try {
      const { status } = await Location.getForegroundPermissionsAsync();
      if (status !== 'granted') {
        logger.error('❌ Location permission not granted');
        return null;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      logger.debug('📍 Got current location:', {
        lat: location.coords.latitude,
        lng: location.coords.longitude,
        accuracy: location.coords.accuracy,
      });

      // Send location to backend via WebSocket (one-time)
      // Background tracking (if active) handles continuous updates separately
      if (this.deviceId && DeviceSocketService.isConnected()) {
        await this.sendLocationUpdate(location, this.deviceId);
        logger.debug('✅ One-time location update sent to backend');
      } else if (!this.deviceId) {
        logger.warn('⚠️ Device ID not set, cannot send location update');
      } else {
        logger.warn('⚠️ Socket not connected, location update not sent');
      }

      return location;
    } catch (error) {
      logger.error('❌ Error getting current location:', error);
      return null;
    }
  }

  /**
   * Set device ID (called during initialization or when going online)
   */
  setDeviceId(deviceId: string): void {
    this.deviceId = deviceId;
    globalDeviceId = deviceId;
    logger.info('Device ID set for LocationService:', deviceId);
  }

  /**
   * Check if currently tracking
   */
  isCurrentlyTracking(): boolean {
    return this.isTracking;
  }

  /**
   * Start foreground location watching (for when app is active)
   */
  async startForegroundWatch(callback: (location: Location.LocationObject) => void): Promise<void> {
    try {
      if (this.watchSubscription) {
        this.watchSubscription.remove();
      }

      this.watchSubscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 3000, // More frequent when in foreground
          distanceInterval: 5,
        },
        callback
      );

      logger.info('Foreground location watch started');
    } catch (error) {
      logger.error('Error starting foreground watch:', error);
    }
  }

  /**
   * Stop foreground watch
   */
  stopForegroundWatch(): void {
    if (this.watchSubscription) {
      this.watchSubscription.remove();
      this.watchSubscription = null;
      logger.info('Foreground location watch stopped');
    }
  }
}

export default new LocationService();
// export default new NotificationService();
//OkraApp\src\services\NotificationService.ts
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { logger } from '../utils/logger';
import DeepLinkService from './DeepLinkService';
import { EXPO_PUBLIC_PROJECT_ID } from '@utils/constants';

// Set notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

type WebViewSender = (data: any) => void;

interface RideRequestData {
  rideId: number | string;
  rideCode: string;
  riderName: string;
  pickupAddress: string;
  dropoffAddress: string;
  estimatedFare: number;
  distance: number;
  pickupLocation?: {
    lat: number;
    lng: number;
    name?: string;
    address?: string;
  };
  dropoffLocation?: {
    lat: number;
    lng: number;
    name?: string;
    address?: string;
  };
}

interface DeliveryRequestData {
  deliveryId: number | string;
  rideCode?: string;
  senderName?: string;
  pickupAddress: string;
  dropoffAddress: string;
  estimatedFare: number;
  distance: number;
  pickupLocation?: { lat: number; lng: number; name?: string; address?: string };
  dropoffLocation?: { lat: number; lng: number; name?: string; address?: string };
  packageType?: string | null;
  isFragile?: boolean;
  weightKg?: number | null;
  recipientName?: string | null;
}

class NotificationService {
  private notificationToken: string | null = null;
  private sendToWebView: WebViewSender | null = null;
  private notificationListener: Notifications.Subscription | null = null;
  private responseListener: Notifications.Subscription | null = null;

  /**
   * Initialize notification service
   */
  async initialize(sendToWebView: WebViewSender): Promise<void> {
    try {
      logger.info('Initializing notification service');

      this.sendToWebView = sendToWebView;

      // Request permissions
      const { status } = await this.requestPermissions();

      if (status !== 'granted') {
        logger.warn('Notification permission not granted');
        return;
      }

      // Get notification token
      await this.registerForPushNotifications();

      // Setup notification listeners
      this.setupListeners();

      // Register action button categories for both iOS and Android
      await this.registerNotificationCategories();

      logger.info('✅ Notification service initialized');
    } catch (error) {
      logger.error('Error initializing notifications:', error);
    }
  }

  /**
   * Request notification permissions
   */
  async requestPermissions(): Promise<{ status: string }> {
    try {
      if (!Device.isDevice) {
        logger.warn('Notifications require physical device');
        return { status: 'denied' };
      }

      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        logger.warn('Notification permission denied');
        return { status: 'denied' };
      }

      logger.info('Notification permission granted');
      return { status: 'granted' };
    } catch (error) {
      logger.error('Error requesting notification permissions:', error);
      return { status: 'denied' };
    }
  }

  /**
   * Register for push notifications
   */
  async registerForPushNotifications(): Promise<string | null> {
    try {
      if (!Device.isDevice) {
        return null;
      }

      // Get Expo push token
      const token = await Notifications.getExpoPushTokenAsync({
        projectId: EXPO_PUBLIC_PROJECT_ID || 'your-project-id',
      });

      this.notificationToken = token.data;
      logger.info('Got notification token:', this.notificationToken);

      // Android-specific channel setup
      if (Platform.OS === 'android') {
        await this.setupAndroidChannels();
      }

      return this.notificationToken;
    } catch (error) {
      logger.error('Error getting push token:', error);
      return null;
    }
  }

  /**
   * Setup Android notification channels only (no categories here)
   */
  private async setupAndroidChannels() {
    try {
      // High priority channel for ride requests
      await Notifications.setNotificationChannelAsync('ride-requests', {
        name: 'Ride Requests',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        sound: 'okra_ride_request_1.wav',
        lightColor: '#FF6B00',
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
        bypassDnd: true,
        enableLights: true,
        enableVibrate: true,
        showBadge: true,
      });

      // Default channel
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Default',
        importance: Notifications.AndroidImportance.DEFAULT,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF6B00',
      });

      logger.info('✅ Android notification channels created');
    } catch (error) {
      logger.error('Error setting up Android channels:', error);
    }
  }

  /**
   * Register notification categories with Accept/Decline action buttons.
   *
   * Both buttons use opensAppToForeground: true so the app is always in the
   * foreground when the response listener fires. Without this the WebView
   * hasn't mounted yet and sendToWebView silently fails ("permission not set").
   * The in-app ride/delivery modal handles the actual accept or decline action.
   */
  private async registerNotificationCategories(): Promise<void> {
    try {
      // Single action — opens the app so the in-app modal handles both
      // accept and decline. Two separate buttons are removed on purpose:
      // tapping from the notification shade still requires the WebView to
      // be mounted, so one CTA that always brings the app to the foreground
      // is the correct pattern.
      await Notifications.setNotificationCategoryAsync('ride_request', [
        {
          identifier: 'open',
          buttonTitle: 'Tap to Accept or Decline Ride',
          options: {
            opensAppToForeground: true,
            isDestructive: false,
            isAuthenticationRequired: false,
          },
        },
      ]);

      await Notifications.setNotificationCategoryAsync('delivery_request', [
        {
          identifier: 'open',
          buttonTitle: 'Tap to Accept or Decline Delivery',
          options: {
            opensAppToForeground: true,
            isDestructive: false,
            isAuthenticationRequired: false,
          },
        },
      ]);

      logger.info('✅ Notification categories registered (ride_request + delivery_request)');
    } catch (error) {
      logger.error('Error registering notification categories:', error);
    }
  }

  /**
   * Setup notification listeners
   */
  private setupListeners() {
    // Notification received while app in foreground
    this.notificationListener = Notifications.addNotificationReceivedListener(notification => {
      logger.info('📨 Notification received (foreground):', notification.request.content.data);

      if (this.sendToWebView) {
        this.sendToWebView({
          type: 'NOTIFICATION_RECEIVED',
          payload: {
            title: notification.request.content.title,
            body: notification.request.content.body,
            data: notification.request.content.data,
          },
        });
      }
    });

    // User tapped notification or tapped an action button
    this.responseListener = Notifications.addNotificationResponseReceivedListener(response => {
      logger.info('👆 Notification tapped:', response.notification.request.content.data);

      const data = response.notification.request.content.data;
      const actionIdentifier = response.actionIdentifier;

      // ── Ride request actions ──────────────────────────────────────────────
      if (data.type === 'ride_request') {
        // Both the 'open' action button and tapping the notification body
        // bring the app to the foreground — the modal handles everything.
        if (
          actionIdentifier === 'open' ||
          actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER
        ) {
          logger.info('📱 User tapped ride notification — opening modal:', data.rideId);
          if (this.sendToWebView) {
            this.sendToWebView({
              type: 'RIDE_NOTIFICATION_TAPPED',
              payload: { rideId: data.rideId, rideCode: data.rideCode, ...data },
            });
          }
        }
      }

      // ── Delivery request actions ──────────────────────────────────────────
      if (data.type === 'delivery_request') {
        // Same pattern as ride_request — one button, app modal handles the rest.
        if (
          actionIdentifier === 'open' ||
          actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER
        ) {
          logger.info('📱 User tapped delivery notification — opening modal:', data.deliveryId);
          if (this.sendToWebView) {
            this.sendToWebView({
              type: 'DELIVERY_NOTIFICATION_TAPPED',
              payload: { deliveryId: data.deliveryId, rideCode: data.rideCode, ...data },
            });
          }
        }
      }

      // Handle deep linking for other notification types
      DeepLinkService.handleNotification(data, this.sendToWebView);
    });

    logger.info('✅ Notification listeners setup');
  }

  /**
   * Show local notification
   */
  async show(notification: {
    title: string;
    body: string;
    data?: any;
    sound?: string;
    priority?: 'default' | 'high' | 'max';
    channelId?: string;
  }): Promise<void> {
    try {
      const notificationContent: Notifications.NotificationContentInput = {
        title: notification.title,
        body: notification.body,
        data: notification.data || {},
        sound: notification.sound || 'default',
        priority: notification.priority === 'max'
          ? Notifications.AndroidNotificationPriority.MAX
          : notification.priority === 'high'
          ? Notifications.AndroidNotificationPriority.HIGH
          : Notifications.AndroidNotificationPriority.DEFAULT,
      };

      const notificationRequest: Notifications.NotificationRequestInput = {
        content: notificationContent,
        trigger: null,
      };

      if (Platform.OS === 'android' && notification.channelId) {
        notificationRequest.identifier = notification.channelId;
      }

      await Notifications.scheduleNotificationAsync(notificationRequest);

      logger.info('✅ Notification shown:', notification.title);
    } catch (error) {
      logger.error('❌ Error showing notification:', error);
    }
  }

  /**
   * Show high-priority notification
   */
  async showHighPriority(notification: {
    title: string;
    body: string;
    data: any;
  }): Promise<void> {
    await this.show({
      ...notification,
      priority: 'max',
      channelId: 'ride-requests',
      sound: 'okra_ride_request_1.wav',
    });
  }

  /**
   * Show ride request notification with Accept / Decline action buttons
   */
  async showRideRequest(data: RideRequestData): Promise<void> {
    try {
      logger.info('🚗 Showing ride request notification:', data.rideCode);
      let riderName = data
          ? (data.riderName || 'Passenger')
          : 'Passenger';
      if(riderName === "null null"){
          riderName = "Passenger"
      }
      const content: Notifications.NotificationContentInput = {
        title: '🚗 New Ride Request!',
        body: `${data.rideCode} - ${data.riderName}\n📍 ${data.pickupAddress}\n🎯 ${data.dropoffAddress}\n💰 K${data.estimatedFare.toFixed(2)} • ${data.distance.toFixed(1)} km`,
        data: {
          type: 'ride_request',
          rideId: data.rideId,
          rideCode: data.rideCode,
          riderName: riderName,
          pickupAddress: data.pickupAddress,
          dropoffAddress: data.dropoffAddress,
          estimatedFare: data.estimatedFare,
          distance: data.distance,
          pickupLocation: data.pickupLocation,
          dropoffLocation: data.dropoffLocation,
        },
        sound: 'okra_ride_request_1.wav',
        categoryIdentifier: 'ride_request',
        badge: 1,
        ...(Platform.OS === 'android' && {
          priority: Notifications.AndroidNotificationPriority.MAX,
          vibrate: [0, 250, 250, 250],
        }),
      };

      await Notifications.scheduleNotificationAsync({
        content,
        trigger: null,
        identifier: `ride-${data.rideId}`,
      });

      logger.info('✅ Ride request notification shown');

      if (this.sendToWebView) {
        this.sendToWebView({
          type: 'RIDE_REQUEST_NOTIFICATION_SHOWN',
          payload: { ...data },
        });
      }
    } catch (error) {
      logger.error('❌ Error showing ride request notification:', error);
    }
  }

  /**
   * Show delivery request notification with Accept / Decline action buttons
   */
  async showDeliveryRequest(data: DeliveryRequestData): Promise<void> {
    try {
      logger.info('📦 Showing delivery request notification:', data.rideCode);
      let senderName = data
          ? (data.senderName || 'Sender')
          : 'Sender';
      if(senderName === "null null"){
          senderName = "Sender"
      }
      const content: Notifications.NotificationContentInput = {
        title: '📦 New Delivery Request!',
        body: `${data.rideCode ?? ''} - ${data.senderName ?? 'Sender'}\n📍 ${data.pickupAddress}\n🎯 ${data.dropoffAddress}\n💰 K${data.estimatedFare.toFixed(2)} • ${data.distance.toFixed(1)} km`,
        data: {
          type: 'delivery_request',
          deliveryId: data.deliveryId,
          rideCode: data.rideCode,
          senderName: senderName,
          pickupAddress: data.pickupAddress,
          dropoffAddress: data.dropoffAddress,
          estimatedFare: data.estimatedFare,
          distance: data.distance,
          pickupLocation: data.pickupLocation,
          dropoffLocation: data.dropoffLocation,
          packageType: data.packageType,
          isFragile: data.isFragile,
          weightKg: data.weightKg,
          recipientName: data.recipientName,
        },
        sound: 'okra_ride_request_1.wav',
        categoryIdentifier: 'delivery_request',
        badge: 1,
        ...(Platform.OS === 'android' && {
          priority: Notifications.AndroidNotificationPriority.MAX,
          vibrate: [0, 250, 250, 250],
        }),
      };

      await Notifications.scheduleNotificationAsync({
        content,
        trigger: null,
        identifier: `delivery-${data.deliveryId}`,
      });

      logger.info('✅ Delivery request notification shown');

      if (this.sendToWebView) {
        this.sendToWebView({
          type: 'DELIVERY_REQUEST_NOTIFICATION_SHOWN',
          payload: { ...data },
        });
      }
    } catch (error) {
      logger.error('❌ Error showing delivery request notification:', error);
    }
  }

  /**
   * Cancel all notifications
   */
  async cancelAll(): Promise<void> {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
      await Notifications.dismissAllNotificationsAsync();
      logger.info('✅ All notifications cancelled');
    } catch (error) {
      logger.error('❌ Error cancelling notifications:', error);
    }
  }

  /**
   * Cancel specific notification
   */
  async cancel(notificationId: string): Promise<void> {
    try {
      await Notifications.dismissNotificationAsync(notificationId);
      logger.info('✅ Notification cancelled:', notificationId);
    } catch (error) {
      logger.error('❌ Error cancelling notification:', error);
    }
  }

  /**
   * Get notification token
   */
  getToken(): string | null {
    return this.notificationToken;
  }

  /**
   * Handle background notification (when app is killed/backgrounded)
   */
  async handleBackgroundNotification(notification: any): Promise<void> {
    try {
      logger.info('📱 Handling background notification:', notification.data);

      const data = notification.data;

      if (data.type === 'reconnect') {
        logger.info('🔄 Reconnect notification received');
      } else if (data.type === 'wake_up') {
        logger.info('⏰ Wake up notification received');
      } else if (data.type === 'ride_request') {
        logger.info('🚗 Ride request notification in background');
        await this.showRideRequest(data);
      } else if (data.type === 'delivery_request') {
        logger.info('📦 Delivery request notification in background');
        await this.showDeliveryRequest(data);
      }
    } catch (error) {
      logger.error('❌ Error handling background notification:', error);
    }
  }

  /**
   * Check if notification service is ready
   */
  isReady(): boolean {
    return this.notificationToken !== null;
  }

  /**
   * Cleanup
   */
  cleanup() {
    if (this.notificationListener) {
      this.notificationListener.remove();
      this.notificationListener = null;
    }
    if (this.responseListener) {
      this.responseListener.remove();
      this.responseListener = null;
    }
    logger.info('✅ Notification service cleaned up');
  }
}

export default new NotificationService();
// OkraApp\src\services\PermissionManager.ts
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { Platform, Linking, Alert, NativeModules } from 'react-native';
import * as IntentLauncher from 'expo-intent-launcher';
import { logger } from '../utils/logger';
import { showPermissionsVideoPrompt } from '../components/PermissionsVideoModal';

// ─────────────────────────────────────────────────────────────────────────────
// DRAW-OVER CONFIRM HANDLER
// DrawOverConfirmModal registers itself here on mount.
// Returns: true = user confirmed enabled, false = go back to settings
// ─────────────────────────────────────────────────────────────────────────────
let _drawOverConfirmHandler: (() => Promise<boolean>) | null = null;

export function registerDrawOverConfirmHandler(handler: () => Promise<boolean>): void {
  _drawOverConfirmHandler = handler;
}

// ─────────────────────────────────────────────────────────────────────────────
// IN-MEMORY CACHE
// ─────────────────────────────────────────────────────────────────────────────
const _cache: { drawOver: boolean | null; battery: boolean | null } = {
  drawOver: null,
  battery:  null,
};

// ─────────────────────────────────────────────────────────────────────────────
// NATIVE MODULE HELPERS  (best-effort)
// ─────────────────────────────────────────────────────────────────────────────
const tryNativeDrawOverCheck = async (): Promise<boolean | null> => {
  try {
    const mod =
      NativeModules.OverlayPermission     ||
      NativeModules.DrawOverlayPermission ||
      null;
    if (mod?.isGranted)       return await mod.isGranted();
    if (mod?.canDrawOverlays) return await mod.canDrawOverlays();
    return null;
  } catch { return null; }
};

const tryNativeBatteryCheck = async (): Promise<boolean | null> => {
  try {
    const mod =
      NativeModules.BatteryOptimization ||
      NativeModules.PowerManager        ||
      null;
    if (mod?.isIgnoringBatteryOptimizations)
      return await mod.isIgnoringBatteryOptimizations();
    return null;
  } catch { return null; }
};

// ─────────────────────────────────────────────────────────────────────────────

export interface PermissionStatus {
  location:            boolean;
  backgroundLocation:  boolean;
  notification:        boolean;
  drawOver:            boolean;
  batteryOptimization: boolean;
}

class PermissionManager {

  // ───────────────────────────────────────────────────────────────────────────
  // PUBLIC: Request all critical permissions
  // ───────────────────────────────────────────────────────────────────────────

  /**
   * Requests every permission the app needs.
   * After all prompts complete, shows the "Watch setup video?" modal.
   */
  async requestCriticalPermissions(frontendName: string): Promise<PermissionStatus> {
    logger.info(`Requesting critical permissions for ${frontendName}`);

    const permissions: PermissionStatus = {
      location:            false,
      backgroundLocation:  false,
      notification:        false,
      drawOver:            false,
      batteryOptimization: false,
    };

    permissions.location = await this.requestLocationPermission();

    if (frontendName !== 'rider') {
      permissions.backgroundLocation = await this.requestBackgroundLocationPermission();
    } else {
      permissions.backgroundLocation = true;
    }

    permissions.notification = await this.requestNotificationPermission();

    if (Platform.OS === 'android' && frontendName !== 'rider') {
      permissions.drawOver = await this.requestDrawOverPermission();
    } else {
      permissions.drawOver = true;
    }

    if (Platform.OS === 'android' && frontendName !== 'rider') {
      permissions.batteryOptimization = await this.requestBatteryOptimizationExemption();
    } else {
      permissions.batteryOptimization = true;
    }

    logger.info('Permission request results:', permissions);

    // After ALL permission prompts complete, show the "Watch setup video?" modal.
    // Small delay so the last permission dialog has fully dismissed.
    setTimeout(() => {
      showPermissionsVideoPrompt();
    }, 600);

    return permissions;
  }

  // ───────────────────────────────────────────────────────────────────────────
  // RE-CHECK ON APP RESUME
  // ───────────────────────────────────────────────────────────────────────────

  async recheckOnResume(): Promise<{ drawOver: boolean; batteryOptimization: boolean }> {
    if (Platform.OS !== 'android') return { drawOver: true, batteryOptimization: true };
    _cache.drawOver = null;
    _cache.battery  = null;
    const drawOver            = await this._resolveDrawOverState();
    const batteryOptimization = await this._resolveBatteryState();
    logger.info(`[recheckOnResume] drawOver=${drawOver}, battery=${batteryOptimization}`);
    return { drawOver, batteryOptimization };
  }

  // ───────────────────────────────────────────────────────────────────────────
  // FOREGROUND LOCATION
  // ───────────────────────────────────────────────────────────────────────────

  async requestLocationPermission(): Promise<boolean> {
    try {
      const { status: existing } = await Location.getForegroundPermissionsAsync();
      if (existing === 'granted') { logger.info('✅ Foreground location already granted'); return true; }

      const { status, canAskAgain } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') { logger.info('✅ Foreground location granted'); return true; }

      if (!canAskAgain) {
        await this._loopUntilGranted(
          'Location Required',
          'Okra Rides cannot work without location access.\n\nTap "Open Settings" and enable Location for Okra Rides.',
          async () => (await Location.getForegroundPermissionsAsync()).status === 'granted',
        );
        return (await Location.getForegroundPermissionsAsync()).status === 'granted';
      }

      logger.warn('Foreground location denied');
      return false;
    } catch (error) { logger.error('Error requesting foreground location:', error); return false; }
  }

  // ───────────────────────────────────────────────────────────────────────────
  // BACKGROUND LOCATION
  // ───────────────────────────────────────────────────────────────────────────

  async requestBackgroundLocationPermission(): Promise<boolean> {
    try {
      const { status: existing } = await Location.getBackgroundPermissionsAsync();
      if (existing === 'granted') { logger.info('✅ Background location already granted'); return true; }

      const { status: fgStatus } = await Location.getForegroundPermissionsAsync();
      if (fgStatus !== 'granted') { logger.warn('Foreground must be granted before background'); return false; }

      const { status } = await Location.requestBackgroundPermissionsAsync();
      if (status === 'granted') { logger.info('✅ Background location granted'); return true; }

      const message = Platform.OS === 'android'
        ? 'Okra Rides needs "Allow all the time" location access.\n\nTap "Open Settings" → Location → "Allow all the time".'
        : 'Okra Rides needs "Always" location access.\n\nTap "Open Settings" → Location → "Always".';

      await this._loopUntilGranted(
        'Background Location Required',
        message,
        async () => (await Location.getBackgroundPermissionsAsync()).status === 'granted',
      );

      return (await Location.getBackgroundPermissionsAsync()).status === 'granted';
    } catch (error) { logger.error('Error requesting background location:', error); return false; }
  }

  // ───────────────────────────────────────────────────────────────────────────
  // NOTIFICATIONS
  // ───────────────────────────────────────────────────────────────────────────

  async requestNotificationPermission(): Promise<boolean> {
    try {
      const { status: existing } = await Notifications.getPermissionsAsync();
      if (existing === 'granted') { logger.info('✅ Notifications already granted'); return true; }

      const { status, canAskAgain } = await Notifications.requestPermissionsAsync();
      if (status === 'granted') { logger.info('✅ Notifications granted'); return true; }

      if (!canAskAgain) {
        await this._loopUntilGranted(
          'Notifications Required',
          'Okra Rides needs notifications for ride and delivery alerts.\n\nTap "Open Settings" and enable Notifications for Okra Rides.',
          async () => (await Notifications.getPermissionsAsync()).status === 'granted',
        );
        return (await Notifications.getPermissionsAsync()).status === 'granted';
      }

      logger.warn('Notification permission denied');
      return false;
    } catch (error) { logger.error('Error requesting notification permission:', error); return false; }
  }

  // ───────────────────────────────────────────────────────────────────────────
  // DRAW OVER OTHER APPS  (Android only)
  // ───────────────────────────────────────────────────────────────────────────

  async requestDrawOverPermission(): Promise<boolean> {
    if (Platform.OS !== 'android') return false;
    try {
      if (await this._resolveDrawOverState()) {
        logger.info('✅ Draw-over already granted — skipping prompt');
        return true;
      }

      logger.info('Requesting draw-over permission (loops until granted)');

      // eslint-disable-next-line no-constant-condition
      while (true) {
        if (await this._resolveDrawOverState()) break;

        await new Promise<void>((resolve) => {
          Alert.alert(
            'Display Over Other Apps Required',
            'Okra Rides must show ride requests over other apps (e.g. navigation) so you never miss one.\n\nTap "Open Settings" and enable "Display over other apps" for Okra Rides.',
            [{
              text: 'Open Settings',
              onPress: async () => {
                await this._openOverlaySettings();
                resolve();
              },
            }],
            { cancelable: false },
          );
        });

        await new Promise((r) => setTimeout(r, 400));

        if (await this._resolveDrawOverState()) break;

        const confirmed = await this._showDrawOverConfirm();
        if (confirmed) {
          _cache.drawOver = true;
          break;
        }
      }

      return this._resolveDrawOverState();
    } catch (error) {
      logger.error('Error requesting draw-over permission:', error);
      return false;
    }
  }

  // ───────────────────────────────────────────────────────────────────────────
  // BATTERY OPTIMIZATION EXEMPTION  (Android only)
  // ───────────────────────────────────────────────────────────────────────────

  async requestBatteryOptimizationExemption(): Promise<boolean> {
    if (Platform.OS !== 'android') return false;
    try {
      if (await this._resolveBatteryState()) {
        logger.info('✅ Battery optimization already exempted — skipping prompt');
        return true;
      }

      logger.info('Requesting battery optimization exemption (loops until granted)');

      await this._loopUntilGranted(
        'Battery Optimization Must Be Disabled',
        "Android's battery optimization stops Okra Rides from receiving ride requests in the background.\n\nTap \"Open Settings\", find Okra Rides, and select \"Don't optimize\" or \"Unrestricted\".",
        () => this._resolveBatteryState(),
        () => this._openBatterySettings(),
      );

      return this._resolveBatteryState();
    } catch (error) {
      logger.error('Error requesting battery optimization exemption:', error);
      return false;
    }
  }

  // ───────────────────────────────────────────────────────────────────────────
  // PUBLIC: check / request by name
  // ───────────────────────────────────────────────────────────────────────────

  async check(permissionType: string): Promise<string> {
    try {
      switch (permissionType) {
        case 'location':           return (await Location.getForegroundPermissionsAsync()).status;
        case 'backgroundLocation': return (await Location.getBackgroundPermissionsAsync()).status;
        case 'notification':       return (await Notifications.getPermissionsAsync()).status;
        case 'drawOver':           return (await this._resolveDrawOverState()) ? 'granted' : 'denied';
        case 'batteryOptimization':return (await this._resolveBatteryState())  ? 'granted' : 'denied';
        default: return 'unsupported';
      }
    } catch (error) { logger.error(`Error checking ${permissionType}:`, error); return 'denied'; }
  }

  async request(permissionType: string): Promise<string> {
    try {
      switch (permissionType) {
        case 'location':           return (await this.requestLocationPermission())           ? 'granted' : 'denied';
        case 'backgroundLocation': return (await this.requestBackgroundLocationPermission()) ? 'granted' : 'denied';
        case 'notification':       return (await this.requestNotificationPermission())       ? 'granted' : 'denied';
        case 'drawOver':           return (await this.requestDrawOverPermission())           ? 'granted' : 'denied';
        case 'batteryOptimization':return (await this.requestBatteryOptimizationExemption()) ? 'granted' : 'denied';
        default: return 'unsupported';
      }
    } catch (error) { logger.error(`Error requesting ${permissionType}:`, error); return 'denied'; }
  }

  async checkDrawOverPermission(): Promise<boolean> {
    if (Platform.OS !== 'android') return false;
    return this._resolveDrawOverState();
  }

  // ───────────────────────────────────────────────────────────────────────────
  // CORE LOOP
  // ───────────────────────────────────────────────────────────────────────────

  private async _loopUntilGranted(
    title: string,
    message: string,
    isGranted: () => Promise<boolean>,
    openSettings?: () => Promise<void>,
  ): Promise<void> {
    // eslint-disable-next-line no-constant-condition
    while (true) {
      if (await isGranted()) return;

      await new Promise<void>((resolve) => {
        Alert.alert(
          title,
          message,
          [{
            text: 'Open Settings',
            onPress: async () => {
              if (openSettings) await openSettings();
              else await this.openAppSettings();
              resolve();
            },
          }],
          { cancelable: false },
        );
      });

      await new Promise((r) => setTimeout(r, 400));
    }
  }

  // ───────────────────────────────────────────────────────────────────────────
  // DRAW-OVER CONFIRM MODAL
  // ───────────────────────────────────────────────────────────────────────────

  private async _showDrawOverConfirm(): Promise<boolean> {
    if (_drawOverConfirmHandler) {
      try { return await _drawOverConfirmHandler(); } catch { /* fall through */ }
    }
    return new Promise<boolean>((resolve) => {
      Alert.alert(
        'Did You Enable It?',
        'You must ensure "Display over other apps" is set for Okra Rides.\n\nOkra needs this to show you ride requests when you are not in the app.',
        [
          { text: 'Go Back to Settings', style: 'cancel', onPress: () => resolve(false) },
          { text: "Yes, I've Enabled It",                 onPress: () => resolve(true)  },
        ],
        { cancelable: false },
      );
    });
  }

  // ───────────────────────────────────────────────────────────────────────────
  // SETTINGS OPENERS
  // ───────────────────────────────────────────────────────────────────────────

  private async _openOverlaySettings(): Promise<void> {
    try {
      await IntentLauncher.startActivityAsync(
        IntentLauncher.ActivityAction.MANAGE_OVERLAY_PERMISSION,
        { data: 'package:com.okraapp' },
      );
    } catch (error) {
      logger.error('Error opening overlay settings, falling back:', error);
      await this.openAppSettings();
    }
  }

  private async _openBatterySettings(): Promise<void> {
    const directUrl =
      'intent:#Intent;' +
      'action=android.settings.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS;' +
      'data=package:com.okraapp;' +
      'end';

    try {
      const canOpen = await Linking.canOpenURL(directUrl);
      if (canOpen) {
        await Linking.openURL(directUrl);
        _cache.battery = true;
        return;
      }
    } catch (e) { logger.warn('Direct battery intent URL failed:', e); }

    const listUrl =
      'intent:#Intent;' +
      'action=android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS;' +
      'end';

    try {
      const canOpen = await Linking.canOpenURL(listUrl);
      if (canOpen) {
        await Linking.openURL(listUrl);
        _cache.battery = true;
        return;
      }
    } catch (e) { logger.warn('Battery list intent URL failed:', e); }

    await this.openAppSettings();
    _cache.battery = true;
  }

  // ───────────────────────────────────────────────────────────────────────────
  // STATE RESOLVERS
  // ───────────────────────────────────────────────────────────────────────────

  private async _resolveDrawOverState(): Promise<boolean> {
    if (_cache.drawOver === true) return true;
    const nativeResult = await tryNativeDrawOverCheck();
    if (nativeResult !== null) {
      if (nativeResult) _cache.drawOver = true;
      return nativeResult;
    }
    return false;
  }

  private async _resolveBatteryState(): Promise<boolean> {
    if (_cache.battery === true) return true;
    const nativeResult = await tryNativeBatteryCheck();
    if (nativeResult !== null) {
      if (nativeResult) _cache.battery = true;
      return nativeResult;
    }
    return false;
  }

  // ───────────────────────────────────────────────────────────────────────────
  // OPEN APP SETTINGS
  // ───────────────────────────────────────────────────────────────────────────

  async openAppSettings(): Promise<void> {
    try {
      if (Platform.OS === 'ios') {
        await Linking.openURL('app-settings:');
      } else {
        await IntentLauncher.startActivityAsync(
          IntentLauncher.ActivityAction.APPLICATION_DETAILS_SETTINGS,
          { data: 'package:com.okraapp' },
        );
      }
    } catch (error) {
      logger.error('Error opening app settings:', error);
      Alert.alert('Error', 'Could not open settings. Please open them manually.');
    }
  }
}

export default new PermissionManager();
//okraapp\src\utils\constants.ts
//const environment = "local"
const environment = "production" as string

export const EXPO_PUBLIC_PROJECT_ID = "9dbb3dbf-f0c1-44fb-86df-e4681a1771cf"
export const SOCKET_EVENTS = {
  // Connection Events
  CONNECT: 'connect',
  DISCONNECT: 'disconnect',
  CONNECTED: 'connected',
  DISCONNECTED: 'disconnected',

  // Rider Events
  RIDER: {
    JOIN: 'rider:join',
    CONNECTED: 'rider:connected',
    SESSION_REPLACED: 'rider:session-replaced',
    LOCATION_UPDATE: 'rider:location:update',
    LOCATION_UPDATED: 'rider:location:updated',
  },

  // Driver Events
  DRIVER: {
    JOIN: 'driver:join',
    CONNECTED: 'driver:connected',
    SESSION_REPLACED: 'driver:session-replaced',
    LOCATION_UPDATE: 'driver:location:update',
    LOCATION_UPDATED: 'driver:location:updated',
    ONLINE: 'driver:online',
    OFFLINE: 'driver:offline',
    ONLINE_SUCCESS: 'driver:online:success',
    OFFLINE_SUCCESS: 'driver:offline:success',
    FORCED_OFFLINE: 'driver:forced:offline',
    ARRIVED: 'ride:driver:arrived',
  },

  // Conductor Events
  CONDUCTOR: {
    SESSION_REPLACED: 'conductor:session-replaced',
  },

  // Delivery Driver Events
  DELIVERY: {
    // Connection / session
    JOIN: 'delivery:join',
    CONNECTED: 'delivery:connected',
    SESSION_REPLACED: 'delivery:session-replaced',

    // Location
    LOCATION_UPDATE: 'delivery:driver:location:update',
    LOCATION_UPDATED: 'delivery:driver:location:updated',

    // Online / offline
    ONLINE_SUCCESS: 'delivery:driver:online:success',
    OFFLINE_SUCCESS: 'delivery:driver:offline:success',
    FORCED_OFFLINE: 'delivery:driver:forced:offline',

    // Delivery request lifecycle
    REQUEST_SENT: 'delivery:request:sent',
    REQUEST_RECEIVED: 'delivery:request:received',
    ACCEPTED: 'delivery:accepted',
    TAKEN: 'delivery:taken',
    DRIVER_ARRIVED: 'delivery:driver:arrived',
    STARTED: 'delivery:started',
    COMPLETED: 'delivery:completed',
    CANCELLED: 'delivery:cancelled',
    NO_DRIVERS: 'delivery:no_drivers',

    // Payment
    PAYMENT_REQUESTED: 'delivery:payment:requested',
    PAYMENT_RECEIVED: 'delivery:payment:received',

    // Status
    STATUS_CHANGED: 'delivery-driver:status:changed',
  },

  // Ride Lifecycle Events
  RIDE: {
    REQUEST_NEW: 'ride:request:new',
    REQUEST_CREATED: 'ride:request:created',
    REQUEST_SENT: 'ride:request:sent',
    REQUEST_RECEIVED: 'ride:request:received',
    ACCEPT: 'ride:accept',
    ACCEPTED: 'ride:accepted',
    ACCEPT_SUCCESS: 'ride:accept:success',
    DECLINE: 'ride:decline',
    DECLINED: 'ride:declined',
    DECLINE_SUCCESS: 'ride:decline:success',
    CANCELLED: 'ride:cancelled',
    TAKEN: 'ride:taken',
    TRIP_STARTED: 'ride:trip:started',
    TRIP_COMPLETED: 'ride:trip:completed',
    NO_DRIVERS: 'ride:no_drivers',
    PAYMENT_REQUESTED: 'ride:payment:requested',
  },

  // Subscription Events
  SUBSCRIPTION: {
    EXPIRING_WARNING: 'subscription:expiring:warning',
    EXPIRED: 'subscription:expired',
    ACTIVATED: 'subscription:activated',
  },

  // Payment Events
  PAYMENT: {
    SUCCESS: 'payment:success',
    FAILED: 'payment:failed',
    PAYMENT_RECEIVED: 'payment:received',
  },

  // Withdrawal Events
  WITHDRAWAL: {
    PROCESSED: 'withdrawal:processed',
  },

  // Rating Events
  RATING: {
    REQUEST: 'rating:request',
    SUBMITTED: 'rating:submitted',
  },

  // Notification Events
  NOTIFICATION: {
    NEW: 'notification:new',
    BROADCAST: 'notification:broadcast',
  },

  // SOS Events
  SOS: {
    TRIGGER: 'sos:trigger',
    TRIGGERED: 'sos:triggered',
    ALERT: 'sos:alert',
    ACKNOWLEDGED: 'sos:acknowledged',
  },

  // Affiliate Events
  AFFILIATE: {
    REFERRAL_SIGNUP: 'affiliate:referral:signup',
    COMMISSION_EARNED: 'affiliate:commission:earned',
  },

  // System Events
  SYSTEM: {
    ANNOUNCEMENT: 'system:announcement',
  },

  // Bus Events
  BUS: {
    ROUTE_STARTED: 'bus:route:started',
    LOCATION_UPDATED: 'bus:location:updated',
  },

  // Device Registration Events
  DEVICE: {
    REGISTER: 'device:register',
    REGISTER_SUCCESS: 'device:register:success',
    REGISTER_ERROR: 'device:register:error',
  },

  // Native / WebView bridge Events (camelCase — bridge events, not socket strings)
  BRIDGE: {
    GET_CURRENT_LOCATION: 'getCurrentLocation',
    SHOW_NOTIFICATION: 'showNotification',
    SHOW_DRAW_OVER: 'showDrawOver',
  },

  // Connection Utilities
  CONNECTION: {
    PING: 'ping',
    PONG: 'pong',
    ERROR: 'error',
    CONNECT_ERROR: 'connect_error',
    GET_CURRENT_LOCATION: 'GET_CURRENT_LOCATION',
  },
};

// ─── WebView Message Types ─────────────────────────────────────────────────
// Messages sent FROM the native app TO the WebView (downstream)
export const WEBVIEW_EVENTS = {
  // ── Ride events ──────────────────────────────────────────────────────────
  RIDE_REQUEST_CREATED: 'RIDE_REQUEST_CREATED',
  RIDE_REQUEST_NEW: 'RIDE_REQUEST_NEW',
  RIDE_REQUEST_RECEIVED: 'RIDE_REQUEST_RECEIVED',
  RIDE_ACCEPTED: 'RIDE_ACCEPTED',
  RIDE_TAKEN: 'RIDE_TAKEN',
  RIDE_CANCELLED: 'RIDE_CANCELLED',
  RIDE_ACCEPT_SUCCESS: 'RIDE_ACCEPT_SUCCESS',
  RIDE_DECLINE_SUCCESS: 'RIDE_DECLINE_SUCCESS',
  PAYMENT_REQUESTED: 'PAYMENT_REQUESTED',
  DRIVER_ARRIVED: 'DRIVER_ARRIVED',
  TRIP_STARTED: 'TRIP_STARTED',
  TRIP_COMPLETED: 'TRIP_COMPLETED',

  // ── Delivery events ───────────────────────────────────────────────────────
  DELIVERY_REQUEST_SENT: 'DELIVERY_REQUEST_SENT',
  DELIVERY_REQUEST_RECEIVED: 'DELIVERY_REQUEST_RECEIVED',
  DELIVERY_ACCEPTED: 'DELIVERY_ACCEPTED',
  DELIVERY_TAKEN: 'DELIVERY_TAKEN',           // another driver got it
  DELIVERY_DRIVER_ARRIVED: 'DELIVERY_DRIVER_ARRIVED',
  DELIVERY_STARTED: 'DELIVERY_STARTED',         // package picked up
  DELIVERY_COMPLETED: 'DELIVERY_COMPLETED',
  DELIVERY_CANCELLED: 'DELIVERY_CANCELLED',
  DELIVERY_NO_DRIVERS: 'DELIVERY_NO_DRIVERS',
  DELIVERY_PAYMENT_REQUESTED: 'DELIVERY_PAYMENT_REQUESTED',
  DELIVERY_PAYMENT_RECEIVED: 'DELIVERY_PAYMENT_RECEIVED',
  DELIVERY_DRIVER_ONLINE_SUCCESS: 'DELIVERY_DRIVER_ONLINE_SUCCESS',
  DELIVERY_DRIVER_OFFLINE_SUCCESS: 'DELIVERY_DRIVER_OFFLINE_SUCCESS',
  DELIVERY_DRIVER_FORCED_OFFLINE: 'DELIVERY_DRIVER_FORCED_OFFLINE',

  // ── Location ──────────────────────────────────────────────────────────────
  DRIVER_LOCATION_UPDATED: 'DRIVER_LOCATION_UPDATED',
  RIDER_LOCATION_UPDATED: 'RIDER_LOCATION_UPDATED',
  DELIVERY_LOCATION_UPDATED: 'DELIVERY_LOCATION_UPDATED',
  LOCATION_UPDATE: 'LOCATION_UPDATE',

  // ── Driver availability ───────────────────────────────────────────────────
  DRIVER_ONLINE_SUCCESS: 'DRIVER_ONLINE_SUCCESS',
  DRIVER_OFFLINE_SUCCESS: 'DRIVER_OFFLINE_SUCCESS',
  DRIVER_FORCED_OFFLINE: 'DRIVER_FORCED_OFFLINE',

  // ── Subscription ──────────────────────────────────────────────────────────
  SUBSCRIPTION_EXPIRING: 'SUBSCRIPTION_EXPIRING',
  SUBSCRIPTION_EXPIRED: 'SUBSCRIPTION_EXPIRED',
  SUBSCRIPTION_ACTIVATED: 'SUBSCRIPTION_ACTIVATED',

  // ── Payment ───────────────────────────────────────────────────────────────
  PAYMENT_RECEIVED: 'PAYMENT_RECEIVED',
  PAYMENT_SUCCESS: 'PAYMENT_SUCCESS',
  PAYMENT_FAILED: 'PAYMENT_FAILED',
  WITHDRAWAL_PROCESSED: 'WITHDRAWAL_PROCESSED',

  // ── Rating ────────────────────────────────────────────────────────────────
  RATING_REQUEST: 'RATING_REQUEST',
  RATING_SUBMITTED: 'RATING_SUBMITTED',

  // ── Notifications ─────────────────────────────────────────────────────────
  NOTIFICATION_NEW: 'NOTIFICATION_NEW',
  NOTIFICATION_BROADCAST: 'NOTIFICATION_BROADCAST',
  NOTIFICATION_RECEIVED: 'NOTIFICATION_RECEIVED',

  // ── SOS ───────────────────────────────────────────────────────────────────
  SOS_TRIGGERED: 'SOS_TRIGGERED',
  SOS_ACKNOWLEDGED: 'SOS_ACKNOWLEDGED',

  // ── Affiliate ─────────────────────────────────────────────────────────────
  AFFILIATE_REFERRAL_SIGNUP: 'AFFILIATE_REFERRAL_SIGNUP',
  AFFILIATE_COMMISSION_EARNED: 'AFFILIATE_COMMISSION_EARNED',

  // ── System / session ──────────────────────────────────────────────────────
  SYSTEM_ANNOUNCEMENT: 'SYSTEM_ANNOUNCEMENT',
  SESSION_REPLACED: 'SESSION_REPLACED',

  // ── Socket state ──────────────────────────────────────────────────────────
  SOCKET_CONNECTED: 'SOCKET_CONNECTED',
  SOCKET_DISCONNECTED: 'SOCKET_DISCONNECTED',
  SOCKET_ERROR: 'SOCKET_ERROR',

  // ── App lifecycle ─────────────────────────────────────────────────────────
  APP_RESUMED: 'APP_RESUMED',
  DEVICE_INFO: 'DEVICE_INFO',
  PERMISSION_RESULT: 'PERMISSION_RESULT',
};

// ─── Native Message Types ──────────────────────────────────────────────────
// Messages sent FROM the WebView TO the native app (upstream)
export const NATIVE_EVENTS = {
  INITIALIZE_SERVICES: 'INITIALIZE_SERVICES',
  REQUEST_PERMISSION: 'REQUEST_PERMISSION',
  CHECK_PERMISSION: 'CHECK_PERMISSION',
  GET_CURRENT_LOCATION: 'GET_CURRENT_LOCATION',
  START_LOCATION_TRACKING: 'START_LOCATION_TRACKING',
  STOP_LOCATION_TRACKING: 'STOP_LOCATION_TRACKING',
  SHOW_NOTIFICATION: 'SHOW_NOTIFICATION',
  PLAY_AUDIO: 'PLAY_AUDIO',
  GO_ONLINE: 'GO_ONLINE',
  GO_OFFLINE: 'GO_OFFLINE',
  LOG_DATA: 'LOG_DATA',
};


//  environment  is either "local" or "production"
export const CONSTANTS = {
  APP_NAME: 'OkraApp',
  APP_VERSION: '1.0.0',
  DEVICE_SOCKET_URL: environment === "local" ? "http://10.125.70.23:3008" : "https://devicesocket.okratech.online",
  MAIN_SOCKET_URL: environment === "local" ? "http://10.125.70.23:3005" : "https://socket.okratech.online",
  BACKEND_URL: environment === "local" ? "http://10.125.70.23:1343/api" : "https://backend.okratech.online/api",

  FRONTEND_URLS: {
    landing: environment === "local" ? "http://10.125.70.23:3000" : "https://okratech.online",
    rider: environment === "local" ? "http://10.125.70.23:3001" : "https://rider.okratech.online",
    driver: environment === "local" ? "http://10.125.70.23:3002" : "https://driver.okratech.online",
    delivery: environment === "local" ? "http://10.125.70.23:3003" : "https://delivery.okratech.online",
    admin: environment === "local" ? "http://10.125.70.23:3007" : "https://admin.okratech.online",
    conductor: environment === "local" ? "http://10.125.70.23:3004" : "https://socket.okratech.online",
  },

  LOCATION: {
    BACKGROUND_UPDATE_INTERVAL: 5000,
    BACKGROUND_DISTANCE_INTERVAL: 10,
    FOREGROUND_UPDATE_INTERVAL: 3000,
    ACCURACY: 'high' as const,
  },

  NOTIFICATION: {
    RIDE_REQUEST_TIMEOUT: 30000,
    HEARTBEAT_INTERVAL: 30000,
  },

  AUDIO: {
    RIDE_REQUEST_SOUND: 'ride_request',
    NOTIFICATION_SOUND: 'notification',
  },

  TASKS: {
    LOCATION_UPDATE: 'background-location-task',
    NOTIFICATION_HANDLER: 'background-notification-task',
  },
};

export default {
  SOCKET_EVENTS,
  WEBVIEW_EVENTS,
  NATIVE_EVENTS,
  CONSTANTS,
};
//okraapp\src\utils\device-info.ts
import * as Device from 'expo-device';
import * as Application from 'expo-application';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Random from 'expo-random';

export async function getDeviceInfo(): Promise<any> {
  try {
    const deviceInfo = {
      deviceId: await getDeviceId(),
      deviceName: Device.deviceName || 'Unknown Device',
      platform: Platform.OS,
      platformVersion: Platform.Version,
      manufacturer: Device.manufacturer || 'Unknown',
      modelName: Device.modelName || 'Unknown',
      osName: Device.osName || Platform.OS,
      osVersion: Device.osVersion || String(Platform.Version),
      appVersion: Application.nativeApplicationVersion || '1.0.0',
      buildNumber: Application.nativeBuildVersion || '1',
      expoVersion: Constants.expoVersion || 'Unknown',
      isDevice: Device.isDevice,
      totalMemory: Device.totalMemory,
    }

    return deviceInfo;
  } catch (error) {
    console.error('Error getting device info:', error);
    return {
      deviceId: 'unknown',
      platform: Platform.OS,
    };
  }
}


async function getDeviceId(): Promise<string> {
  try {
    // Android - use getAndroidId (async in newer Expo versions)
    if (Platform.OS === 'android') {
      const androidId = await Application.getAndroidId();
      if (androidId) {
        return androidId;
      }
    }

    // iOS - use getIosIdForVendorAsync
    if (Platform.OS === 'ios') {
      const iosId = await Application.getIosIdForVendorAsync();
      if (iosId) {
        return iosId;
      }
    }

    // Fallback to Constants installationId if available
    if (Constants.installationId) {
      return Constants.installationId;
    }

    // Last resort - generate unique ID based on device info
    const uniqueId = `${Platform.OS}-${Device.modelName}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    return uniqueId;
  } catch (error) {
    console.error('Error getting device ID:', error);
    // Generate fallback ID
    return `${Platform.OS}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}

/**
 * Get a persistent device identifier
 * This ID persists across app reinstalls on the same device
 */
export async function getPersistentDeviceId(): Promise<string> {
  try {
    let deviceId = '';

    if (Platform.OS === 'android') {
      // Android ID - persists across app reinstalls but resets on factory reset
      deviceId = (await Application.getAndroidId()) || '';
    } else if (Platform.OS === 'ios') {
      // iOS Vendor ID - persists until all apps from vendor are uninstalled
      deviceId = (await Application.getIosIdForVendorAsync()) || '';
    }

    // If we got a valid ID, return it
    if (deviceId) {
      return deviceId;
    }

    // Fallback
    return Constants.installationId || `fallback-${Date.now()}`;
  } catch (error) {
    console.error('Error getting persistent device ID:', error);
    return `error-${Date.now()}`;
  }
}

/**
 * Get installation-specific ID
 * This changes when app is reinstalled
 */
export function getInstallationId(): string {
  return Constants.installationId || `install-${Date.now()}`;
}
//okraapp\src\utils\navigation.ts
import { logger } from './logger';

export class NavigationHelper {
  /**
   * Inject navigation command into WebView
   */
  static injectNavigationScript(webViewRef: any, url: string, data?: any): void {
    if (!webViewRef.current) {
      logger.warn('WebView ref not available for navigation');
      return;
    }

    const script = `
      (function() {
        try {
          // Check if we should just refresh
          if ('${url}' === 'refresh') {
            window.location.reload();
            return;
          }

          // Check if URL is different from current
          if (window.location.href !== '${url}') {
            window.location.href = '${url}';
          }

          // Dispatch custom event with data
          ${data ? `
          window.dispatchEvent(new CustomEvent('navigate', {
            detail: ${JSON.stringify(data)}
          }));
          ` : ''}
        } catch(e) {
          console.error('Navigation error:', e);
        }
      })();
      true;
    `;

    webViewRef.current.injectJavaScript(script);
    logger.info(`Navigation injected: ${url}`);
  }

  /**
   * Send message to WebView
   */
  static sendMessage(webViewRef: any, type: string, payload: any): void {
    if (!webViewRef.current) {
      logger.warn('WebView ref not available for message');
      return;
    }

    const script = `
      (function() {
        try {
          window.dispatchEvent(new MessageEvent('message', {
            data: ${JSON.stringify({ type, payload })}
          }));
        } catch(e) {
          console.error('Message dispatch error:', e);
        }
      })();
      true;
    `;

    webViewRef.current.injectJavaScript(script);
    logger.debug(`Message sent to WebView: ${type}`);
  }
}
//okraapp\src\types\services.ts
export interface LocationData {
  lat: number;
  lng: number;
  accuracy: number;
  altitude: number | null;
  altitudeAccuracy: number | null;
  heading: number | null;
  speed: number | null;
  timestamp: number;
}

export interface NotificationData {
  title: string;
  body: string;
  data?: any;
  sound?: string;
  priority?: 'default' | 'high' | 'max';
}

export interface RideRequestData {
  rideId: number | string;
  rideCode: string;
  pickupAddress: string;
  dropoffAddress: string;
  estimatedFare: number;
  distance: number;
  riderName: string;
  shouldDrawOver?: boolean;
  autoTimeout?: number;
}
//okraapp\src\types\notifications.ts
export type NotificationType =
  | 'ride_request'
  | 'ride_started'
  | 'ride_completed'
  | 'message'
  | 'payment_received'
  | 'reconnect'
  | 'wake_up';

export interface NotificationPayload {
  type: NotificationType;
  rideId?: number | string;
  rideCode?: string;
  conversationId?: number | string;
  action?: string;
  [key: string]: any;
}
//okraapp\src\types\messages.ts
export interface WebViewMessage {
  type: string;
  requestId?: string;
  payload?: any;
}

export interface NativeResponse {
  type: string;
  requestId?: string;
  payload?: any;
  error?: string;
}

export type MessageType =
  | 'INITIALIZE_SERVICES'
  | 'REQUEST_PERMISSION'
  | 'CHECK_PERMISSION'
  | 'GET_CURRENT_LOCATION'
  | 'START_LOCATION_TRACKING'
  | 'STOP_LOCATION_TRACKING'
  | 'SHOW_NOTIFICATION'
  | 'PLAY_AUDIO'
  | 'GO_ONLINE'
  | 'GO_OFFLINE'
  | 'NAVIGATE_TO'
  | 'LOCATION_UPDATE'
  | 'RIDE_REQUEST'
  | 'NOTIFICATION_RECEIVED'
  | 'SOCKET_CONNECTED'
  | 'SOCKET_DISCONNECTED'
  | 'APP_RESUMED';
//okraapp\src\types\device.ts
export interface DeviceInfo {
  deviceId: string;
  deviceName: string;
  platform: string;
  platformVersion: string | number;
  manufacturer: string;
  modelName: string;
  osName: string;
  osVersion: string;
  appVersion: string;
  buildNumber: string;
  expoVersion: string;
  isDevice: boolean;
  totalMemory: number | null;
}
//okraapp\package.json
{
  "name": "okraapp",
  "version": "1.0.0",
  "main": "index.ts",
  "scripts": {
    "start": "expo start",
    "android": "expo run:android",
    "ios": "expo run:ios",
    "web": "expo start --web"
  },
  "dependencies": {
    "@react-native-community/netinfo": "^11.4.1",
    "expo": "~54.0.33",
    "expo-application": "^7.0.8",
    "expo-asset": "~12.0.12",
    "expo-audio": "~1.1.1",
    "expo-av": "^16.0.8",
    "expo-battery": "~10.0.8",
    "expo-constants": "^18.0.13",
    "expo-dev-client": "~6.0.20",
    "expo-device": "^8.0.10",
    "expo-draw-over": "file:./modules/expo-draw-over",
    "expo-intent-launcher": "^13.0.8",
    "expo-linear-gradient": "~15.0.8",
    "expo-location": "^19.0.8",
    "expo-notifications": "^0.32.16",
    "expo-random": "^14.0.1",
    "expo-secure-store": "~15.0.8",
    "expo-status-bar": "~3.0.9",
    "expo-system-ui": "~6.0.9",
    "expo-task-manager": "^14.0.9",
    "expo-video": "~3.0.16",
    "react": "19.1.0",
    "react-native": "0.81.5",
    "react-native-battery-optimization-check": "^1.0.8",
    "react-native-reanimated": "~4.1.1",
    "react-native-safe-area-context": "~5.6.0",
    "react-native-webview": "13.15.0",
    "react-native-worklets": "0.5.1",
    "socket.io-client": "^4.8.3"
  },
  "devDependencies": { 
    "@types/react": "~19.1.0",
    "babel-plugin-module-resolver": "^5.0.2",
    "babel-preset-expo": "^54.0.10",
    "typescript": "~5.9.2"
  },
  "private": true
}
