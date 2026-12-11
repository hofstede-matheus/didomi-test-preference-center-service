import { v4 as uuidv4 } from 'uuid';
import { InvalidIdError, InvalidUserConsentIdError } from '../errors/errors';
import { UserConsent } from './user-consent.entity';

describe('UserConsent', () => {
  const userId = uuidv4();

  it('keeps an explicit id and sms consent', () => {
    const id = uuidv4();
    const consent = new UserConsent({
      id,
      consentId: 'sms_notifications',
      enabled: true,
      userId,
    });

    expect(consent.id).toBe(id);
    expect(consent.consentId).toBe('sms_notifications');
    expect(consent.enabled).toBe(true);
    expect(consent.userId).toBe(userId);
  });

  it('assigns a generated id for email notifications', () => {
    const consent = new UserConsent({
      consentId: 'email_notifications',
      enabled: false,
      userId,
    });

    expect(consent.id).toBeDefined();
    expect(consent.consentId).toBe('email_notifications');
    expect(consent.enabled).toBe(false);
  });

  it('updates consent id, enabled, and user id', () => {
    const consent = new UserConsent({
      consentId: 'email_notifications',
      enabled: false,
      userId,
    });
    const nextUserId = uuidv4();

    consent.consentId = 'sms_notifications';
    consent.enabled = true;
    consent.userId = nextUserId;

    expect(consent.consentId).toBe('sms_notifications');
    expect(consent.enabled).toBe(true);
    expect(consent.userId).toBe(nextUserId);
  });

  it('rejects an invalid consent id on update', () => {
    const consent = new UserConsent({
      consentId: 'email_notifications',
      enabled: true,
      userId,
    });

    expect(() => {
      consent.consentId = 'invalid-id';
    }).toThrow(InvalidUserConsentIdError);
  });

  it('rejects an invalid id', () => {
    expect(
      () =>
        new UserConsent({
          id: 'invalid-id',
          consentId: 'email_notifications',
          enabled: true,
          userId,
        }),
    ).toThrow(InvalidIdError);
  });
});
