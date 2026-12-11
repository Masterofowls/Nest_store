import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { queryMock } from '../../test/query.mock';
import { DatabaseService } from '../db/database/database.service';
import { AddressesService, maximumAddresses } from './addresses.service';

const address = {
  id: '00000000-0000-4000-8000-000000000001',
  label: 'Home',
  address: 'Moscow, Tverskaya street 1',
  lat: '55.757000',
  lng: '37.615000',
  isDefault: true,
  createdAt: new Date('2026-01-01'),
};
const input = {
  label: 'Home',
  address: 'Moscow, Tverskaya street 1',
  lat: 55.757,
  lng: 37.615,
};

describe('AddressesService', () => {
  let existing: ReturnType<typeof queryMock<{ id: string }>>;
  let mutation: ReturnType<typeof queryMock<typeof address>>;
  let update: ReturnType<typeof queryMock<typeof address>>;
  let service: AddressesService;

  async function build(rows: { id: string }[], returned = [address]) {
    existing = queryMock(rows);
    mutation = queryMock(returned);
    update = queryMock(returned);
    const tx = {
      select: () => existing,
      insert: () => mutation,
      update: () => update,
      delete: () => mutation,
    };
    const module = await Test.createTestingModule({
      providers: [
        AddressesService,
        {
          provide: DatabaseService,
          useValue: {
            db: {
              select: () => existing,
              transaction: (callback: (value: typeof tx) => unknown) =>
                callback(tx),
            },
          },
        },
      ],
    }).compile();
    service = module.get(AddressesService);
  }

  it('makes the first address the default and stores fixed coordinates', async () => {
    await build([]);
    await expect(service.create('buyer', input)).resolves.toEqual(address);
    expect(existing.for).toHaveBeenCalledWith('update');
    expect(update.set).toHaveBeenCalledWith({ isDefault: false });
    expect(mutation.values).toHaveBeenCalledWith({
      userId: 'buyer',
      label: 'Home',
      address: input.address,
      lat: '55.757000',
      lng: '37.615000',
      isDefault: true,
    });
  });

  it('keeps later addresses non-default unless asked', async () => {
    await build([{ id: 'a' }]);
    await service.create('buyer', input);
    expect(update.set).not.toHaveBeenCalled();
    expect(mutation.values).toHaveBeenCalledWith(
      expect.objectContaining({ isDefault: false }),
    );
  });

  it('rejects more than the address limit', async () => {
    await build(
      Array.from({ length: maximumAddresses }, (_, id) => ({
        id: String(id),
      })),
    );
    await expect(service.create('buyer', input)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('returns 404 for an address the user does not own', async () => {
    await build([], []);
    await expect(
      service.update('buyer', address.id, { label: 'Work' }),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.remove('buyer', address.id)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('promotes the oldest remaining address after deleting the default', async () => {
    await build([{ id: 'next' }]);
    await service.remove('buyer', address.id);
    expect(update.set).toHaveBeenCalledWith({ isDefault: true });
  });
});
