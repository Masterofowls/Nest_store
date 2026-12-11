import { createAddressSchema, updateAddressSchema } from './address.schema';

const valid = {
  label: 'Home',
  address: 'Moscow, Tverskaya street 1',
  lat: 55.757,
  lng: 37.615,
};

describe('Address input', () => {
  it('trims text and accepts coordinates within range', () => {
    expect(
      createAddressSchema.parse({ ...valid, label: '  Home  ' }).label,
    ).toBe('Home');
  });

  it.each([
    ['latitude above 90', { lat: 91 }],
    ['longitude below -180', { lng: -181 }],
    ['non-finite latitude', { lat: Number.NaN }],
    ['short address', { address: 'abc' }],
    ['empty label', { label: '   ' }],
    ['server-controlled field', { userId: 'other' }],
  ])('rejects %s', (_name, change) => {
    expect(createAddressSchema.safeParse({ ...valid, ...change }).success).toBe(
      false,
    );
  });

  it('requires at least one field on update', () => {
    expect(updateAddressSchema.safeParse({}).success).toBe(false);
    expect(updateAddressSchema.parse({ isDefault: true })).toEqual({
      isDefault: true,
    });
  });
});
