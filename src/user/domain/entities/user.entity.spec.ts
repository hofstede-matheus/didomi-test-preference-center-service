import { v4 as uuidv4 } from 'uuid';
import { InvalidIdError, InvalidUserEmailError } from '../errors/errors';
import { User } from './user.entity';

describe('User', () => {
  const email = 'valid@email.com';

  it('keeps an explicit id and consents', () => {
    const id = uuidv4();
    const consents = [{ id: 'email_notifications' as const, enabled: true }];

    const user = new User({ id, email, consents });

    expect(user.id).toBe(id);
    expect(user.email).toBe(email);
    expect(user.consents).toEqual(consents);
  });

  it('assigns a generated id and empty consents', () => {
    const user = new User({ email });

    expect(user.id).toBeDefined();
    expect(user.consents).toEqual([]);
  });

  it('updates email and consents', () => {
    const user = new User({ email });
    const consents = [{ id: 'sms_notifications' as const, enabled: false }];

    user.email = 'other@email.com';
    user.consents = consents;

    expect(user.email).toBe('other@email.com');
    expect(user.consents).toEqual(consents);
  });

  it('rejects an invalid email on update', () => {
    const user = new User({ email });

    expect(() => {
      user.email = 'invalid-email';
    }).toThrow(InvalidUserEmailError);
  });

  it('rejects an invalid id', () => {
    expect(() => new User({ id: 'invalid-id', email })).toThrow(InvalidIdError);
  });
});
