import User from '../src/models/user.js';

describe('User model', () => {
  it('normalizes names and email addresses and timestamps records', () => {
    const user = new User({
      name: '  Ada Lovelace  ',
      email: ' ADA@EXAMPLE.COM ',
      passwordHash: 'hashed-password',
    });

    expect(user.name).toBe('Ada Lovelace');
    expect(user.email).toBe('ada@example.com');
    expect(User.schema.options.timestamps).toBe(true);
    expect(User.schema.path('email').options.unique).toBe(true);
  });

  it('excludes passwordHash from default queries', () => {
    expect(User.schema.path('passwordHash').options.select).toBe(false);
  });
});
